import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { dispatchTransactionalEmail } from './emailService.ts';
import {
  ADMIN_ROLE_IDS,
  generateBackupCodes,
  generateTotpSecret,
  isAdminRole,
  normalizeAdminRole,
  resolveUserPermissions,
  sanitizePublicUrl,
  validatePasswordStrength,
  verifyFileMagicBytes,
  verifySameOriginCsrf,
  verifyTotpCode,
} from './security.ts';
import {
  AdminRoleId,
  appendAuditLog,
  appendNotification,
  BACKUP_DIR,
  BackupRecord,
  DatabaseSchema,
  ensureDirs,
  hashPassword,
  loadDb,
  MediaItemRecord,
  OrderRecord,
  resolveSafeUploadPath,
  saveDb,
  UPLOAD_IMAGE_DIR,
  UPLOAD_VIDEO_DIR,
  UserRecord,
  UserRole,
  verifyPassword,
} from './storage.ts';

export interface AuthSessionUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  normalizedRole?: AdminRoleId | 'customer';
  permissions?: string[];
  twoFactorEnabled?: boolean;
  suspended?: boolean;
}

export type AuthedRequest = Request & { currentUser?: AuthSessionUser | null; dbUser?: UserRecord | null };

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${crypto.randomUUID().slice(0, 6)}`
  );
}

function resolveSafeBackupPath(fileName: string): string {
  const safeName = path.basename(fileName);
  if (!safeName || safeName !== fileName) {
    throw new Error('Invalid backup file reference.');
  }
  const base = path.resolve(BACKUP_DIR);
  const full = path.resolve(base, safeName);
  if (!full.startsWith(base + path.sep)) {
    throw new Error('Path traversal rejected.');
  }
  return full;
}

function sanitizeDbForDownload(db: DatabaseSchema): Record<string, unknown> {
  return {
    exportedAt: new Date().toISOString(),
    brand: db.settings.brandName,
    categories: db.categories,
    products: db.products,
    services: db.services,
    blogPosts: db.blogPosts,
    faqs: db.faqs,
    videos: db.videos,
    staff: db.staff,
    mediaLibrary: db.mediaLibrary,
    mediaFolders: db.mediaFolders,
    mediaGalleries: db.mediaGalleries,
    websitePages: db.websitePages,
    websiteSections: db.websiteSections,
    settings: db.settings,
    ordersCount: db.orders.length,
    orders: db.orders,
    subscribers: db.subscribers.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      subscribed: s.subscribed,
      consentTimestamp: s.consentTimestamp,
    })),
    contacts: db.contacts,
    adminRoles: db.adminRoles,
    // Credentials, passwordHashes, 2FA secrets, session secrets & reset tokens are intentionally omitted
    usersSummary: db.users.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      role: u.role,
      suspended: Boolean(u.suspended),
      createdAt: u.createdAt,
    })),
  };
}

export function createBackupFile(
  db: DatabaseSchema,
  type: BackupRecord['type'],
  createdBy: string
): BackupRecord {
  ensureDirs();
  const id = `bkp_${crypto.randomUUID().slice(0, 10)}`;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `sevensunday-${type}-${stamp}.json`;
  const fullPath = resolveSafeBackupPath(fileName);

  // Store full recoverable DB internally on server backup directory with chmod 0o600
  const payload = JSON.stringify({
    meta: { id, type, createdBy, createdAt: new Date().toISOString() },
    data: db,
  }, null, 2);
  fs.writeFileSync(fullPath, payload, { encoding: 'utf-8', mode: 0o600 });

  const stat = fs.statSync(fullPath);
  const checksum = crypto.createHash('sha256').update(payload).digest('hex').slice(0, 16);

  const record: BackupRecord = {
    id,
    fileName,
    type,
    sizeBytes: stat.size,
    checksum,
    createdBy,
    includesDatabase: true,
    includesConfig: true,
    createdAt: new Date().toISOString(),
  };
  db.backups.unshift(record);
  if (db.backups.length > 30) {
    const removed = db.backups.splice(30);
    for (const old of removed) {
      try {
        const oldPath = resolveSafeBackupPath(old.fileName);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      } catch {
        // ignore cleanup failure
      }
    }
  }
  return record;
}

export function runScheduledBackupIfDue(): void {
  try {
    const db = loadDb();
    const schedule = db.settings.operations?.backupSchedule || 'off';
    if (schedule === 'off') return;
    const intervalMs = schedule === 'daily' ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
    const last = db.settings.operations?.lastScheduledBackupAt
      ? new Date(db.settings.operations.lastScheduledBackupAt).getTime()
      : 0;
    if (!last || Date.now() - last >= intervalMs) {
      createBackupFile(db, 'scheduled', 'system-scheduler');
      if (db.settings.operations) {
        db.settings.operations.lastScheduledBackupAt = new Date().toISOString();
      }
      saveDb(db);
    }
  } catch {
    // Non-fatal background check
  }
}

export function createAdminRouter(): express.Router {
  const router = express.Router();

  // Enforce server-side session, active account status & CSRF check on every /api/admin/* route
  router.use(verifySameOriginCsrf);

  router.use((req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.currentUser) {
      res.status(401).json({ error: 'Administrator sign-in required.' });
      return;
    }
    const db = loadDb();
    const dbUser = db.users.find((u) => u.id === req.currentUser?.id);
    if (!dbUser || dbUser.suspended || !isAdminRole(dbUser.role)) {
      res.status(403).json({ error: 'Authorized active administrator access required.' });
      return;
    }
    req.dbUser = dbUser;
    req.currentUser = {
      id: dbUser.id,
      fullName: dbUser.fullName,
      email: dbUser.email,
      phone: dbUser.phone,
      role: dbUser.role,
      normalizedRole: normalizeAdminRole(dbUser.role) || 'editor',
      permissions: resolveUserPermissions(db, dbUser),
      twoFactorEnabled: Boolean(dbUser.twoFactorEnabled),
      suspended: Boolean(dbUser.suspended),
    };
    next();
  });

  const requirePermission = (permKey: string) => {
    return (req: AuthedRequest, res: Response, next: NextFunction) => {
      const perms = req.currentUser?.permissions || [];
      if (req.currentUser?.normalizedRole === 'super_admin' || perms.includes(permKey)) {
        next();
        return;
      }
      res.status(403).json({ error: `Insufficient permissions (${permKey} required).` });
    };
  };

  // Multi-file Media Upload configuration (images + videos)
  const ALLOWED_IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg']);
  const ALLOWED_VIDEO_EXT = new Set(['.mp4', '.webm']);
  const ALLOWED_MEDIA_EXT = new Set([...ALLOWED_IMAGE_EXT, ...ALLOWED_VIDEO_EXT]);

  const mediaUpload = multer({
    storage: multer.diskStorage({
      destination: (_req, file, cb) => {
        ensureDirs();
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, ALLOWED_VIDEO_EXT.has(ext) ? UPLOAD_VIDEO_DIR : UPLOAD_IMAGE_DIR);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const prefix = ALLOWED_VIDEO_EXT.has(ext) ? 'vid' : 'img';
        cb(null, `${prefix}_${crypto.randomUUID().slice(0, 12)}${ext}`);
      },
    }),
    limits: { fileSize: 50 * 1024 * 1024, files: 12 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!ALLOWED_MEDIA_EXT.has(ext)) {
        cb(new Error('Allowed formats: JPG, JPEG, PNG, WEBP, GIF, SVG, MP4, WEBM.'));
        return;
      }
      cb(null, true);
    },
  });

  // --- ADMIN OVERVIEW ---
  router.get('/overview', requirePermission('overview.view'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const adminUsers = db.users
      .filter((u) => isAdminRole(u.role))
      .map((u) => ({
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        role: u.role,
        normalizedRole: normalizeAdminRole(u.role) || 'editor',
        permissionsOverride: u.permissionsOverride || [],
        suspended: Boolean(u.suspended),
        twoFactorEnabled: Boolean(u.twoFactorEnabled),
        lastLoginAt: u.lastLoginAt || null,
        createdAt: u.createdAt,
      }));

    res.json({
      currentUser: req.currentUser,
      stats: {
        totalOrders: db.orders.length,
        pendingOrders: db.orders.filter((o) => o.status === 'Pending').length,
        confirmedOrders: db.orders.filter((o) => o.status === 'Confirmed').length,
        completedOrders: db.orders.filter((o) => o.status === 'Completed').length,
        cancelledOrders: db.orders.filter((o) => o.status === 'Cancelled').length,
        totalProducts: db.products.length,
        lowStockProducts: db.products.filter((p) => p.stockStatus === 'Low Stock' || p.stockQty <= 5).length,
        registeredCustomers: db.users.filter((u) => u.role === 'customer').length,
        newsletterSubscribers: db.subscribers.filter((s) => s.subscribed).length,
        totalVisitors: db.visitorStats.totalVisits,
        totalPublishedArticles: db.blogPosts.filter((b) => b.published).length,
        pendingDrafts: db.blogPosts.filter((b) => !b.published || b.status === 'draft' || b.status === 'scheduled').length,
        totalImages: db.mediaLibrary.filter((m) => m.type === 'image').length,
        totalVideos: db.mediaLibrary.filter((m) => m.type === 'video').length,
        totalAdmins: adminUsers.length,
        unreadNotifications: db.notifications.filter((n) => !n.read).length,
      },
      visitorStats: db.visitorStats,
      orders: db.orders,
      products: db.products,
      categories: db.categories,
      services: db.services,
      blogPosts: db.blogPosts,
      staff: db.staff,
      faqs: db.faqs,
      videos: db.videos,
      mediaLibrary: db.mediaLibrary,
      mediaFolders: db.mediaFolders,
      mediaGalleries: db.mediaGalleries,
      websitePages: db.websitePages,
      websiteSections: db.websiteSections,
      admins: adminUsers,
      adminRoles: db.adminRoles,
      adminPermissions: db.adminPermissions,
      notifications: db.notifications,
      loginActivity: db.loginActivity.slice(0, 100),
      backups: db.backups,
      subscribers: db.subscribers,
      contacts: db.contacts,
      emailLogs: db.emailLogs,
      auditLogs: db.auditLogs,
      settings: db.settings,
    });
  });

  // --- NOTIFICATIONS ---
  router.patch('/notifications/:id/read', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const item = db.notifications.find((n) => n.id === req.params.id);
    if (item) {
      item.read = true;
      saveDb(db);
    }
    res.json({ ok: true });
  });

  router.post('/notifications/read-all', (_req: AuthedRequest, res: Response) => {
    const db = loadDb();
    db.notifications.forEach((n) => {
      n.read = true;
    });
    saveDb(db);
    res.json({ ok: true });
  });

  // --- ADMIN PROFILE & OWN 2FA ---
  router.put('/profile', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.currentUser?.id);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const fullName = String(req.body?.fullName ?? user.fullName).trim();
    const phone = String(req.body?.phone ?? user.phone).trim();
    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }
    user.fullName = fullName;
    user.phone = phone;
    appendAuditLog(db, user.email, 'UPDATE_PROFILE', 'admin', user.id, `Updated own profile`);
    saveDb(db);
    res.json({ ok: true, fullName: user.fullName, phone: user.phone });
  });

  router.post('/profile/password', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.currentUser?.id);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');
    if (!verifyPassword(currentPassword, user.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    const policyErr = validatePasswordStrength(newPassword);
    if (policyErr) {
      res.status(400).json({ error: policyErr });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    appendAuditLog(db, user.email, 'CHANGE_PASSWORD', 'admin', user.id, 'Changed own password');
    saveDb(db);
    res.json({ ok: true });
  });

  router.post('/profile/2fa/setup', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.currentUser?.id);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const secret = generateTotpSecret();
    user.twoFactorSecret = secret;
    saveDb(db);
    const otpauthUrl = `otpauth://totp/SevenSundayEthiopia:${encodeURIComponent(user.email)}?secret=${secret}&issuer=SevenSundayEthiopia`;
    res.json({ secret, otpauthUrl });
  });

  router.post('/profile/2fa/enable', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.currentUser?.id);
    if (!user || !user.twoFactorSecret) {
      res.status(400).json({ error: 'Start 2FA setup first.' });
      return;
    }
    const code = String(req.body?.code ?? '');
    if (!verifyTotpCode(user.twoFactorSecret, code)) {
      res.status(400).json({ error: 'Invalid 6-digit authenticator code.' });
      return;
    }
    const backupCodes = generateBackupCodes();
    user.twoFactorEnabled = true;
    user.backupCodes = backupCodes;
    appendAuditLog(db, user.email, 'ENABLE_2FA', 'admin', user.id, 'Enabled Two-Factor Authentication');
    saveDb(db);
    res.json({ ok: true, backupCodes });
  });

  router.post('/profile/2fa/disable', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.currentUser?.id);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const password = String(req.body?.password ?? '');
    if (!verifyPassword(password, user.passwordHash)) {
      res.status(400).json({ error: 'Password verification required to disable 2FA.' });
      return;
    }
    user.twoFactorEnabled = false;
    user.twoFactorSecret = null;
    user.backupCodes = [];
    appendAuditLog(db, user.email, 'DISABLE_2FA', 'admin', user.id, 'Disabled Two-Factor Authentication');
    saveDb(db);
    res.json({ ok: true });
  });

  // --- MEDIA MANAGEMENT CENTER ---
  router.post('/upload-image', requirePermission('media.write'), (req: AuthedRequest, res: Response) => {
    mediaUpload.single('image')(req, res, (err: unknown) => {
      if (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Image upload failed.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No image file provided.' });
        return;
      }
      const ext = path.extname(req.file.originalname).toLowerCase();
      if (!verifyFileMagicBytes(req.file.path, ext)) {
        try { fs.unlinkSync(req.file.path); } catch { /* ignore */ }
        res.status(400).json({ error: 'Uploaded file failed security content verification.' });
        return;
      }
      const url = `/uploads/${req.file.filename}`;
      const db = loadDb();
      const now = new Date().toISOString();
      const mediaItem: MediaItemRecord = {
        id: `med_${crypto.randomUUID().slice(0, 10)}`,
        title: req.file.originalname.replace(/\.[^.]+$/, ''),
        description: '',
        altText: req.file.originalname.replace(/\.[^.]+$/, ''),
        url,
        type: 'image',
        mimeType: req.file.mimetype,
        fileName: req.file.filename,
        folder: 'general',
        sizeBytes: req.file.size,
        tags: ['uploaded'],
        uploadedBy: req.currentUser?.email || 'admin',
        createdAt: now,
        updatedAt: now,
      };
      db.mediaLibrary.unshift(mediaItem);
      appendAuditLog(db, req.currentUser?.email || 'admin', 'UPLOAD_IMAGE', 'media', mediaItem.id, `Uploaded ${req.file.originalname}`);
      saveDb(db);
      res.status(201).json({ url, mediaItem });
    });
  });

  router.post('/media/upload', requirePermission('media.write'), (req: AuthedRequest, res: Response) => {
    mediaUpload.array('files', 12)(req, res, (err: unknown) => {
      if (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Media upload failed.' });
        return;
      }
      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        res.status(400).json({ error: 'Please select at least one file to upload.' });
        return;
      }
      const folder = slugify(String(req.body?.folder || 'general'));
      const db = loadDb();
      const now = new Date().toISOString();
      const created: MediaItemRecord[] = [];
      const rejected: string[] = [];

      for (const f of files) {
        const ext = path.extname(f.originalname).toLowerCase();
        if (!verifyFileMagicBytes(f.path, ext)) {
          try { fs.unlinkSync(f.path); } catch { /* ignore */ }
          rejected.push(f.originalname);
          continue;
        }
        const isVideo = ALLOWED_VIDEO_EXT.has(ext);
        const url = isVideo ? `/uploads/videos/${f.filename}` : `/uploads/${f.filename}`;
        const cleanTitle = f.originalname.replace(/\.[^.]+$/, '');
        const item: MediaItemRecord = {
          id: `med_${crypto.randomUUID().slice(0, 10)}`,
          title: cleanTitle,
          description: String(req.body?.description || ''),
          altText: cleanTitle,
          url,
          type: isVideo ? 'video' : 'image',
          mimeType: f.mimetype || (isVideo ? 'video/mp4' : 'image/png'),
          fileName: f.filename,
          folder,
          sizeBytes: f.size,
          tags: [isVideo ? 'video' : 'image', folder],
          uploadedBy: req.currentUser?.email || 'admin',
          createdAt: now,
          updatedAt: now,
        };
        db.mediaLibrary.unshift(item);
        created.push(item);
      }

      if (created.length === 0) {
        res.status(400).json({ error: `All files rejected by security verification: ${rejected.join(', ')}` });
        return;
      }

      appendAuditLog(
        db,
        req.currentUser?.email || 'admin',
        'UPLOAD_MEDIA',
        'media',
        created[0].id,
        `Uploaded ${created.length} media file(s) to ${folder}`
      );
      saveDb(db);
      res.status(201).json({ items: created, rejected });
    });
  });

  router.post('/media/:id/replace', requirePermission('media.write'), (req: AuthedRequest, res: Response) => {
    mediaUpload.single('file')(req, res, (err: unknown) => {
      if (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Replace upload failed.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Replacement file is required.' });
        return;
      }
      const ext = path.extname(req.file.originalname).toLowerCase();
      if (!verifyFileMagicBytes(req.file.path, ext)) {
        try { fs.unlinkSync(req.file.path); } catch { /* ignore */ }
        res.status(400).json({ error: 'Replacement file failed security validation.' });
        return;
      }
      const db = loadDb();
      const media = db.mediaLibrary.find((m) => m.id === req.params.id);
      if (!media) {
        try { fs.unlinkSync(req.file.path); } catch { /* ignore */ }
        res.status(404).json({ error: 'Media item not found.' });
        return;
      }

      const isVideo = ALLOWED_VIDEO_EXT.has(ext);
      const oldUrl = media.url;
      const newUrl = isVideo ? `/uploads/videos/${req.file.filename}` : `/uploads/${req.file.filename}`;

      // Safely update references across products/categories/blogs/services/settings so replacements reflect publicly immediately!
      for (const prod of db.products) {
        if (prod.image === oldUrl) prod.image = newUrl;
        if (Array.isArray(prod.gallery)) {
          prod.gallery = prod.gallery.map((g) => (g === oldUrl ? newUrl : g));
        }
      }
      for (const cat of db.categories) {
        if (cat.image === oldUrl) cat.image = newUrl;
      }
      for (const post of db.blogPosts) {
        if (post.bannerImage === oldUrl) post.bannerImage = newUrl;
        if (post.videoUrl === oldUrl) post.videoUrl = newUrl;
      }
      for (const srv of db.services) {
        if (srv.image === oldUrl) srv.image = newUrl;
        if (srv.videoUrl === oldUrl) srv.videoUrl = newUrl;
      }
      if (db.settings.heroBannerImage === oldUrl) db.settings.heroBannerImage = newUrl;
      if (db.settings.logoUrl === oldUrl) db.settings.logoUrl = newUrl;
      if (db.settings.footer && db.settings.footer.logoUrl === oldUrl) db.settings.footer.logoUrl = newUrl;
      if (db.settings.seo.ogImage === oldUrl) db.settings.seo.ogImage = newUrl;

      media.url = newUrl;
      media.type = isVideo ? 'video' : 'image';
      media.mimeType = req.file.mimetype;
      media.fileName = req.file.filename;
      media.sizeBytes = req.file.size;
      media.updatedAt = new Date().toISOString();

      appendAuditLog(db, req.currentUser?.email || 'admin', 'REPLACE_MEDIA', 'media', media.id, `Replaced asset ${media.title}`);
      saveDb(db);
      res.json({ mediaItem: media });
    });
  });

  router.put('/media/:id', requirePermission('media.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const media = db.mediaLibrary.find((m) => m.id === req.params.id);
    if (!media) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }
    media.title = req.body?.title !== undefined ? String(req.body.title).trim() : media.title;
    media.description = req.body?.description !== undefined ? String(req.body.description).trim() : media.description;
    media.altText = req.body?.altText !== undefined ? String(req.body.altText).trim() : media.altText;
    media.folder = req.body?.folder !== undefined ? slugify(String(req.body.folder)) : media.folder;
    if (Array.isArray(req.body?.tags)) {
      media.tags = req.body.tags.map((t: unknown) => String(t).trim()).filter(Boolean);
    }
    media.updatedAt = new Date().toISOString();
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_MEDIA', 'media', media.id, `Updated metadata for ${media.title}`);
    saveDb(db);
    res.json({ mediaItem: media });
  });

  router.delete('/media/:id', requirePermission('media.delete'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.mediaLibrary.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }
    const [removed] = db.mediaLibrary.splice(idx, 1);
    // Delete uploaded file safely only if inside public/uploads (never touch built-in /assets/aistudio)
    if (removed.url.startsWith('/uploads/')) {
      try {
        if (removed.url.startsWith('/uploads/videos/')) {
          const safe = path.basename(removed.fileName);
          const full = path.resolve(UPLOAD_VIDEO_DIR, safe);
          if (full.startsWith(UPLOAD_VIDEO_DIR + path.sep) && fs.existsSync(full)) fs.unlinkSync(full);
        } else {
          const full = resolveSafeUploadPath(removed.fileName);
          if (fs.existsSync(full)) fs.unlinkSync(full);
        }
      } catch {
        // ignore missing physical file
      }
    }
    db.mediaGalleries.forEach((g) => {
      g.mediaIds = g.mediaIds.filter((id) => id !== removed.id);
    });
    appendAuditLog(db, req.currentUser?.email || 'admin', 'DELETE_MEDIA', 'media', removed.id, `Deleted media ${removed.title}`);
    saveDb(db);
    res.json({ ok: true });
  });

  router.post('/media/folders', requirePermission('media.write'), (req: AuthedRequest, res: Response) => {
    const name = String(req.body?.name || '').trim();
    if (name.length < 2) {
      res.status(400).json({ error: 'Folder name is required.' });
      return;
    }
    const db = loadDb();
    const slug = slugify(name);
    if (db.mediaFolders.some((f) => f.slug === slug)) {
      res.status(409).json({ error: 'Folder already exists.' });
      return;
    }
    const folder = { id: `fld_${crypto.randomUUID().slice(0, 8)}`, name, slug, createdAt: new Date().toISOString() };
    db.mediaFolders.push(folder);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'CREATE_MEDIA_FOLDER', 'media_folder', folder.id, `Created folder ${name}`);
    saveDb(db);
    res.status(201).json({ folder });
  });

  router.delete('/media/folders/:id', requirePermission('media.delete'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.mediaFolders.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Folder not found.' });
      return;
    }
    const [removed] = db.mediaFolders.splice(idx, 1);
    db.mediaLibrary.forEach((m) => {
      if (m.folder === removed.slug) m.folder = 'general';
    });
    saveDb(db);
    res.json({ ok: true });
  });

  router.post('/media/galleries', requirePermission('media.write'), (req: AuthedRequest, res: Response) => {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Gallery name is required.' });
      return;
    }
    const db = loadDb();
    const now = new Date().toISOString();
    const gallery = {
      id: `gal_${crypto.randomUUID().slice(0, 8)}`,
      name,
      description: String(req.body?.description || '').trim(),
      mediaIds: Array.isArray(req.body?.mediaIds) ? req.body.mediaIds.map(String) : [],
      createdAt: now,
      updatedAt: now,
    };
    db.mediaGalleries.unshift(gallery);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'CREATE_GALLERY', 'media_gallery', gallery.id, `Created gallery ${name}`);
    saveDb(db);
    res.status(201).json({ gallery });
  });

  router.put('/media/galleries/:id', requirePermission('media.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const gallery = db.mediaGalleries.find((g) => g.id === req.params.id);
    if (!gallery) {
      res.status(404).json({ error: 'Gallery not found.' });
      return;
    }
    gallery.name = req.body?.name !== undefined ? String(req.body.name).trim() : gallery.name;
    gallery.description = req.body?.description !== undefined ? String(req.body.description).trim() : gallery.description;
    if (Array.isArray(req.body?.mediaIds)) {
      gallery.mediaIds = req.body.mediaIds.map(String);
    }
    gallery.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ gallery });
  });

  router.delete('/media/galleries/:id', requirePermission('media.delete'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.mediaGalleries.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Gallery not found.' });
      return;
    }
    db.mediaGalleries.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- PRODUCTS & CATEGORIES ---
  router.post('/products', requirePermission('products.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const now = new Date().toISOString();
    const rawPrice = req.body?.priceEtb;
    const priceEtb =
      rawPrice === '' || rawPrice === null || rawPrice === undefined ? null : Math.max(0, Number(rawPrice) || 0);
    const id = `prod_${crypto.randomUUID().slice(0, 8)}`;
    const product = {
      id,
      sku: String(req.body?.sku || `SS-${crypto.randomInt(100, 999)}`).trim(),
      categoryId: String(req.body?.categoryId || 'cat-1'),
      name: String(req.body?.name || 'New Product').trim(),
      amharicName: String(req.body?.amharicName || req.body?.name || 'ምርት').trim(),
      size: String(req.body?.size || '120 x 180').trim(),
      priceEtb,
      shortDescription: String(req.body?.shortDescription || '').trim(),
      fullDescription: String(req.body?.fullDescription || req.body?.shortDescription || '').trim(),
      image: sanitizePublicUrl(req.body?.image) || '/assets/aistudio/trase_1_aebb5dc9.png',
      gallery: Array.isArray(req.body?.gallery)
        ? req.body.gallery.map((g: unknown) => sanitizePublicUrl(g)).filter(Boolean)
        : [],
      specifications: Array.isArray(req.body?.specifications)
        ? req.body.specifications
            .map((s: { label?: unknown; value?: unknown }) => ({
              label: String(s?.label || '').trim(),
              value: String(s?.value || '').trim(),
            }))
            .filter((s: { label: string; value: string }) => s.label && s.value)
        : [],
      stockStatus: (req.body?.stockStatus || 'In Stock') as 'In Stock' | 'Made to Order' | 'Low Stock' | 'Out of Stock',
      stockQty: Math.max(0, Number(req.body?.stockQty) || 0),
      featured: Boolean(req.body?.featured),
      enabled: req.body?.enabled !== false,
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };
    db.products.unshift(product);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'CREATE_PRODUCT', 'product', id, `Created ${product.name}`);
    saveDb(db);
    res.status(201).json({ product });
  });

  router.put('/products/:id', requirePermission('products.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const existing = db.products[idx];
    const rawPrice = req.body?.priceEtb;
    const priceEtb =
      rawPrice === '' || rawPrice === null
        ? null
        : rawPrice === undefined
          ? existing.priceEtb
          : Math.max(0, Number(rawPrice) || 0);

    const updated = {
      ...existing,
      sku: req.body?.sku !== undefined ? String(req.body.sku).trim() : existing.sku,
      categoryId: req.body?.categoryId !== undefined ? String(req.body.categoryId) : existing.categoryId,
      name: req.body?.name !== undefined ? String(req.body.name).trim() : existing.name,
      amharicName: req.body?.amharicName !== undefined ? String(req.body.amharicName).trim() : existing.amharicName,
      size: req.body?.size !== undefined ? String(req.body.size).trim() : existing.size,
      priceEtb,
      shortDescription:
        req.body?.shortDescription !== undefined ? String(req.body.shortDescription).trim() : existing.shortDescription,
      fullDescription:
        req.body?.fullDescription !== undefined ? String(req.body.fullDescription).trim() : existing.fullDescription,
      image: req.body?.image !== undefined ? (sanitizePublicUrl(req.body.image) || existing.image) : existing.image,
      gallery: Array.isArray(req.body?.gallery)
        ? req.body.gallery.map((g: unknown) => sanitizePublicUrl(g)).filter(Boolean)
        : existing.gallery,
      specifications: Array.isArray(req.body?.specifications)
        ? req.body.specifications
            .map((s: { label?: unknown; value?: unknown }) => ({
              label: String(s?.label || '').trim(),
              value: String(s?.value || '').trim(),
            }))
            .filter((s: { label: string; value: string }) => s.label && s.value)
        : existing.specifications,
      stockStatus: req.body?.stockStatus !== undefined ? req.body.stockStatus : existing.stockStatus,
      stockQty: req.body?.stockQty !== undefined ? Math.max(0, Number(req.body.stockQty) || 0) : existing.stockQty,
      featured: req.body?.featured !== undefined ? Boolean(req.body.featured) : existing.featured,
      enabled: req.body?.enabled !== undefined ? Boolean(req.body.enabled) : existing.enabled,
      isSample: req.body?.isSample !== undefined ? Boolean(req.body.isSample) : existing.isSample,
      updatedAt: new Date().toISOString(),
    };
    db.products[idx] = updated;
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_PRODUCT', 'product', updated.id, `Updated ${updated.name}`);
    saveDb(db);
    res.json({ product: updated });
  });

  router.delete('/products/:id', requirePermission('products.delete'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const [removed] = db.products.splice(idx, 1);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'DELETE_PRODUCT', 'product', removed.id, `Deleted ${removed.name}`);
    saveDb(db);
    res.json({ ok: true });
  });

  router.post('/categories', requirePermission('categories.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const cat = {
      id: `cat-${db.categories.length + 1}-${crypto.randomUUID().slice(0, 4)}`,
      slug: slugify(name),
      name,
      amharicName: String(req.body?.amharicName || name).trim(),
      englishName: String(req.body?.englishName || name).trim(),
      description: String(req.body?.description || '').trim(),
      image: sanitizePublicUrl(req.body?.image) || '/assets/aistudio/carpat_5_baa57872.jpeg',
      displayOrder: Number(req.body?.displayOrder) || db.categories.length + 1,
      enabled: req.body?.enabled !== false,
    };
    db.categories.push(cat);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'CREATE_CATEGORY', 'category', cat.id, `Created ${cat.name}`);
    saveDb(db);
    res.status(201).json({ category: cat });
  });

  router.put('/categories/:id', requirePermission('categories.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const cat = db.categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    Object.assign(cat, {
      name: req.body?.name ?? cat.name,
      amharicName: req.body?.amharicName ?? cat.amharicName,
      englishName: req.body?.englishName ?? cat.englishName,
      description: req.body?.description ?? cat.description,
      image: req.body?.image !== undefined ? (sanitizePublicUrl(req.body.image) || cat.image) : cat.image,
      displayOrder: req.body?.displayOrder !== undefined ? Number(req.body.displayOrder) : cat.displayOrder,
      enabled: req.body?.enabled !== undefined ? Boolean(req.body.enabled) : cat.enabled,
    });
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_CATEGORY', 'category', cat.id, `Updated ${cat.name}`);
    saveDb(db);
    res.json({ category: cat });
  });

  // --- SERVICES CRUD ---
  router.post('/services', requirePermission('services.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const now = new Date().toISOString();
    const title = String(req.body?.title || '').trim();
    if (!title) {
      res.status(400).json({ error: 'Service title is required.' });
      return;
    }
    const service = {
      id: `srv_${crypto.randomUUID().slice(0, 8)}`,
      title,
      amharicTitle: String(req.body?.amharicTitle || title).trim(),
      shortDescription: String(req.body?.shortDescription || '').trim(),
      fullDescription: String(req.body?.fullDescription || req.body?.shortDescription || '').trim(),
      category: String(req.body?.category || 'Manufacturing').trim(),
      image: sanitizePublicUrl(req.body?.image) || '/assets/aistudio/Asset-3_3845e79a.jpg',
      videoUrl: sanitizePublicUrl(req.body?.videoUrl),
      ctaLabel: String(req.body?.ctaLabel || 'Request Service').trim(),
      ctaPage: String(req.body?.ctaPage || 'contact').trim(),
      displayOrder: Number(req.body?.displayOrder) || db.services.length + 1,
      published: req.body?.published !== false,
      createdAt: now,
      updatedAt: now,
    };
    db.services.push(service);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'CREATE_SERVICE', 'service', service.id, `Created service ${service.title}`);
    saveDb(db);
    res.status(201).json({ service });
  });

  router.put('/services/:id', requirePermission('services.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const srv = db.services.find((s) => s.id === req.params.id);
    if (!srv) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    Object.assign(srv, {
      title: req.body?.title ?? srv.title,
      amharicTitle: req.body?.amharicTitle ?? srv.amharicTitle,
      shortDescription: req.body?.shortDescription ?? srv.shortDescription,
      fullDescription: req.body?.fullDescription ?? srv.fullDescription,
      category: req.body?.category ?? srv.category,
      image: req.body?.image !== undefined ? (sanitizePublicUrl(req.body.image) || srv.image) : srv.image,
      videoUrl: req.body?.videoUrl !== undefined ? sanitizePublicUrl(req.body.videoUrl) : srv.videoUrl,
      ctaLabel: req.body?.ctaLabel ?? srv.ctaLabel,
      ctaPage: req.body?.ctaPage ?? srv.ctaPage,
      displayOrder: req.body?.displayOrder !== undefined ? Number(req.body.displayOrder) : srv.displayOrder,
      published: req.body?.published !== undefined ? Boolean(req.body.published) : srv.published,
      updatedAt: new Date().toISOString(),
    });
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_SERVICE', 'service', srv.id, `Updated service ${srv.title}`);
    saveDb(db);
    res.json({ service: srv });
  });

  router.delete('/services/:id', requirePermission('services.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.services.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    const [removed] = db.services.splice(idx, 1);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'DELETE_SERVICE', 'service', removed.id, `Deleted service ${removed.title}`);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- ORDERS ---
  router.patch('/orders/:id/status', requirePermission('orders.manage'), async (req: AuthedRequest, res: Response) => {
    const status = req.body?.status;
    if (!['Pending', 'Confirmed', 'Completed', 'Cancelled'].includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const db = loadDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();
    appendAuditLog(
      db,
      req.currentUser?.email || 'admin',
      'UPDATE_ORDER_STATUS',
      'order',
      order.orderReference,
      `Set status to ${status}`
    );
    saveDb(db);

    await dispatchTransactionalEmail({
      recipient: order.email,
      subject: `Order ${order.orderReference} Status: ${status}`,
      templateType: 'order_status_update',
      title: `Order ${order.orderReference} Updated`,
      paragraphs: [`Hello ${order.customerName},`, `Your order ${order.orderReference} status is now: ${status}.`],
    });

    res.json({ order });
  });

  router.get('/orders/export', requirePermission('orders.manage'), (_req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const header = 'OrderReference,CustomerName,Email,Phone,Address,SubtotalETB,Status,CreatedAt\n';
    const rows = db.orders
      .map((o: OrderRecord) =>
        [
          o.orderReference,
          `"${o.customerName.replace(/"/g, '""')}"`,
          o.email,
          o.phone,
          `"${o.deliveryAddress.replace(/"/g, '""')}"`,
          o.subtotalEtb ?? 'Contact for Price',
          o.status,
          o.createdAt,
        ].join(',')
      )
      .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="sevensunday-orders.csv"');
    res.send(header + rows);
  });

  // --- BLOG & NEWS ---
  router.post('/blog', requirePermission('blog.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const canPublish = req.currentUser?.normalizedRole === 'super_admin' || req.currentUser?.permissions?.includes('blog.publish');
    const title = String(req.body?.title || 'Untitled Article').trim();
    const requestedStatus = (req.body?.status || (req.body?.published !== false ? 'published' : 'draft')) as
      | 'published'
      | 'draft'
      | 'scheduled';
    const effectiveStatus = !canPublish && requestedStatus === 'published' ? 'draft' : requestedStatus;
    const published = effectiveStatus === 'published' || (effectiveStatus === 'scheduled' && Boolean(canPublish));

    const post = {
      id: `blog_${crypto.randomUUID().slice(0, 8)}`,
      slug: slugify(req.body?.slug || title),
      title,
      summary: String(req.body?.summary || '').trim(),
      content: String(req.body?.content || '').trim(),
      bannerImage: sanitizePublicUrl(req.body?.bannerImage) || '/assets/aistudio/Asset-3_3845e79a.jpg',
      videoUrl: sanitizePublicUrl(req.body?.videoUrl),
      category: String(req.body?.category || 'Company Insights').trim(),
      status: effectiveStatus,
      scheduledAt: req.body?.scheduledAt ? String(req.body.scheduledAt) : null,
      seoTitle: String(req.body?.seoTitle || title).trim(),
      seoDescription: String(req.body?.seoDescription || req.body?.summary || '').trim(),
      published: effectiveStatus === 'draft' ? false : published,
      publishedAt: String(req.body?.publishedAt || new Date().toISOString().slice(0, 10)),
      updatedAt: new Date().toISOString(),
    };
    db.blogPosts.unshift(post);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'CREATE_BLOG', 'blog', post.id, `Created article ${post.title}`);
    saveDb(db);
    res.status(201).json({ post });
  });

  router.put('/blog/:id', requirePermission('blog.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const post = db.blogPosts.find((b) => b.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    const canPublish = req.currentUser?.normalizedRole === 'super_admin' || req.currentUser?.permissions?.includes('blog.publish');
    const nextStatus = req.body?.status || (req.body?.published === false ? 'draft' : req.body?.published === true ? 'published' : post.status);
    const effectivePublished =
      req.body?.published !== undefined
        ? canPublish
          ? Boolean(req.body.published)
          : post.published
        : nextStatus === 'published' || nextStatus === 'scheduled'
          ? canPublish
          : false;

    Object.assign(post, {
      title: req.body?.title ?? post.title,
      summary: req.body?.summary ?? post.summary,
      content: req.body?.content ?? post.content,
      bannerImage: req.body?.bannerImage !== undefined ? (sanitizePublicUrl(req.body.bannerImage) || post.bannerImage) : post.bannerImage,
      videoUrl: req.body?.videoUrl !== undefined ? sanitizePublicUrl(req.body.videoUrl) : post.videoUrl,
      category: req.body?.category ?? post.category,
      status: nextStatus,
      scheduledAt: req.body?.scheduledAt !== undefined ? (req.body.scheduledAt || null) : post.scheduledAt,
      seoTitle: req.body?.seoTitle ?? post.seoTitle,
      seoDescription: req.body?.seoDescription ?? post.seoDescription,
      published: effectivePublished,
      publishedAt: req.body?.publishedAt ?? post.publishedAt,
      updatedAt: new Date().toISOString(),
    });
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_BLOG', 'blog', post.id, `Updated article ${post.title}`);
    saveDb(db);
    res.json({ post });
  });

  router.delete('/blog/:id', requirePermission('blog.publish'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.blogPosts.findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    const [removed] = db.blogPosts.splice(idx, 1);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'DELETE_BLOG', 'blog', removed.id, `Deleted article ${removed.title}`);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- STAFF, FAQ, VIDEOS ---
  router.put('/staff/:id', requirePermission('content.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const member = db.staff.find((s) => s.id === req.params.id);
    if (!member) {
      res.status(404).json({ error: 'Staff profile not found.' });
      return;
    }
    Object.assign(member, {
      name: req.body?.name ?? member.name,
      title: req.body?.title ?? member.title,
      phone: req.body?.phone ?? member.phone,
      email: req.body?.email ?? member.email,
      photo: req.body?.photo !== undefined ? (sanitizePublicUrl(req.body.photo) || member.photo) : member.photo,
      displayOrder: req.body?.displayOrder !== undefined ? Number(req.body.displayOrder) : member.displayOrder,
      published: req.body?.published !== undefined ? Boolean(req.body.published) : member.published,
      isPlaceholder: req.body?.isPlaceholder !== undefined ? Boolean(req.body.isPlaceholder) : false,
    });
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_STAFF', 'staff', member.id, `Updated ${member.name}`);
    saveDb(db);
    res.json({ member });
  });

  router.post('/faq', requirePermission('content.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const question = String(req.body?.question || '').trim();
    const answer = String(req.body?.answer || '').trim();
    if (!question || !answer) {
      res.status(400).json({ error: 'Question and answer are required.' });
      return;
    }
    const faq = {
      id: `faq-${crypto.randomUUID().slice(0, 6)}`,
      question,
      answer,
      category: String(req.body?.category || 'General').trim(),
      displayOrder: db.faqs.length + 1,
      published: req.body?.published !== false,
    };
    db.faqs.push(faq);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'CREATE_FAQ', 'faq', faq.id, `Created FAQ: ${question}`);
    saveDb(db);
    res.status(201).json({ faq });
  });

  router.put('/faq/:id', requirePermission('content.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const faq = db.faqs.find((f) => f.id === req.params.id);
    if (!faq) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    Object.assign(faq, {
      question: req.body?.question ?? faq.question,
      answer: req.body?.answer ?? faq.answer,
      category: req.body?.category ?? faq.category,
      published: req.body?.published !== undefined ? Boolean(req.body.published) : faq.published,
    });
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_FAQ', 'faq', faq.id, `Updated FAQ ${faq.id}`);
    saveDb(db);
    res.json({ faq });
  });

  router.delete('/faq/:id', requirePermission('content.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.faqs.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    db.faqs.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  });

  router.post('/videos', requirePermission('media.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const videoUrl = sanitizePublicUrl(req.body?.videoUrl);
    if (!videoUrl) {
      res.status(400).json({ error: 'Valid Video URL or media path is required.' });
      return;
    }
    const video = {
      id: `vid_${crypto.randomUUID().slice(0, 8)}`,
      title: String(req.body?.title || 'Company Video').trim(),
      caption: String(req.body?.caption || '').trim(),
      category: (req.body?.category || 'Product Demo') as 'Introduction' | 'Manufacturing' | 'Product Demo' | 'Installation & Repair',
      videoUrl,
      isEmbed: Boolean(req.body?.isEmbed),
      posterImage: sanitizePublicUrl(req.body?.posterImage) || '/assets/aistudio/branding_of_seven_sunday_barannd_6d23adff.png',
      published: req.body?.published !== false,
      createdAt: new Date().toISOString(),
    };
    db.videos.unshift(video);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'ADD_VIDEO', 'video', video.id, `Added video ${video.title}`);
    saveDb(db);
    res.status(201).json({ video });
  });

  router.delete('/videos/:id', requirePermission('media.delete'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.videos.findIndex((v) => v.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    const [removed] = db.videos.splice(idx, 1);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'DELETE_VIDEO', 'video', removed.id, `Removed video ${removed.title}`);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- CONTENT CMS: HOMEPAGE / ABOUT / FOOTER ---
  router.put('/content/homepage', requirePermission('content.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const b = req.body ?? {};
    if (b.tagline !== undefined) db.settings.tagline = String(b.tagline);
    if (b.headline !== undefined) db.settings.headline = String(b.headline);
    if (b.heroSubtitle !== undefined) db.settings.heroSubtitle = String(b.heroSubtitle);
    if (b.heroBannerImage !== undefined) db.settings.heroBannerImage = sanitizePublicUrl(b.heroBannerImage) || db.settings.heroBannerImage;
    if (b.repairBannerTitle !== undefined) db.settings.repairBannerTitle = String(b.repairBannerTitle);
    if (b.repairBannerPromo !== undefined) db.settings.repairBannerPromo = String(b.repairBannerPromo);
    if (b.repairDiscountEnabled !== undefined) db.settings.repairDiscountEnabled = Boolean(b.repairDiscountEnabled);
    if (b.homepage) {
      db.settings.homepage = {
        ...db.settings.homepage!,
        ...b.homepage,
      };
    }
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_HOMEPAGE', 'page', 'home', 'Updated homepage content');
    saveDb(db);
    res.json({ settings: db.settings });
  });

  router.put('/content/about', requirePermission('content.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const incoming = req.body ?? {};
    db.settings.about = {
      ...db.settings.about!,
      ...incoming,
      coreValues: Array.isArray(incoming.coreValues) ? incoming.coreValues.map(String) : db.settings.about?.coreValues || [],
      images: Array.isArray(incoming.images)
        ? incoming.images.map((u: unknown) => sanitizePublicUrl(u)).filter(Boolean)
        : db.settings.about?.images || [],
    };
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_ABOUT', 'page', 'about', 'Updated About Us page content');
    saveDb(db);
    res.json({ about: db.settings.about, settings: db.settings });
  });

  router.put('/content/footer', requirePermission('content.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const incoming = req.body ?? {};
    db.settings.footer = {
      ...db.settings.footer!,
      ...incoming,
      logoUrl: incoming.logoUrl !== undefined ? (sanitizePublicUrl(incoming.logoUrl) || db.settings.logoUrl) : db.settings.footer?.logoUrl || db.settings.logoUrl,
    };
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_FOOTER', 'page', 'footer', 'Updated website footer');
    saveDb(db);
    res.json({ footer: db.settings.footer, settings: db.settings });
  });

  // --- LIVE APPEARANCE & SECTION LAYOUT BUILDER ---
  router.put('/appearance', requirePermission('appearance.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const incoming = req.body ?? {};
    if (incoming.logoUrl !== undefined) {
      db.settings.logoUrl = sanitizePublicUrl(incoming.logoUrl) || db.settings.logoUrl;
    }
    if (incoming.heroBannerImage !== undefined) {
      db.settings.heroBannerImage = sanitizePublicUrl(incoming.heroBannerImage) || db.settings.heroBannerImage;
    }
    db.settings.appearance = {
      ...db.settings.appearance!,
      ...(incoming.appearance ?? incoming),
    };
    appendAuditLog(db, req.currentUser?.email || 'admin', 'PUBLISH_APPEARANCE', 'appearance', 'global', 'Published live appearance customization');
    saveDb(db);
    res.json({ settings: db.settings });
  });

  router.put('/sections/reorder', requirePermission('appearance.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const sections = Array.isArray(req.body?.sections) ? req.body.sections : null;
    if (!sections) {
      res.status(400).json({ error: 'Sections array is required.' });
      return;
    }
    db.websiteSections = sections.map((s: Record<string, unknown>, idx: number) => ({
      id: String(s.id || `sec_${idx}`),
      key: String(s.key || 'custom'),
      title: String(s.title || 'Section'),
      subtitle: String(s.subtitle || ''),
      type: s.type === 'custom' ? 'custom' : 'builtin',
      visible: s.visible !== false,
      order: idx + 1,
      body: s.body !== undefined ? String(s.body) : undefined,
      image: s.image !== undefined ? sanitizePublicUrl(s.image) : undefined,
      videoUrl: s.videoUrl !== undefined ? sanitizePublicUrl(s.videoUrl) : undefined,
      ctaLabel: s.ctaLabel !== undefined ? String(s.ctaLabel) : undefined,
      ctaTarget: s.ctaTarget !== undefined ? String(s.ctaTarget) : undefined,
      bgTone: s.bgTone === 'alt' || s.bgTone === 'navy' ? s.bgTone : 'white',
    }));
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_SECTIONS', 'sections', 'home', 'Updated homepage section layout & order');
    saveDb(db);
    res.json({ websiteSections: db.websiteSections });
  });

  router.post('/sections', requirePermission('appearance.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const title = String(req.body?.title || '').trim();
    if (!title) {
      res.status(400).json({ error: 'Section title is required.' });
      return;
    }
    const section = {
      id: `sec_custom_${crypto.randomUUID().slice(0, 6)}`,
      key: `custom_${slugify(title)}`,
      title,
      subtitle: String(req.body?.subtitle || '').trim(),
      type: 'custom' as const,
      visible: req.body?.visible !== false,
      order: db.websiteSections.length + 1,
      body: String(req.body?.body || '').trim(),
      image: sanitizePublicUrl(req.body?.image),
      videoUrl: sanitizePublicUrl(req.body?.videoUrl),
      ctaLabel: String(req.body?.ctaLabel || 'Explore Products').trim(),
      ctaTarget: String(req.body?.ctaTarget || 'products').trim(),
      bgTone: (req.body?.bgTone === 'alt' || req.body?.bgTone === 'navy' ? req.body.bgTone : 'white') as 'white' | 'alt' | 'navy',
    };
    db.websiteSections.push(section);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'ADD_SECTION', 'sections', section.id, `Added custom section ${title}`);
    saveDb(db);
    res.status(201).json({ section, websiteSections: db.websiteSections });
  });

  router.delete('/sections/:id', requirePermission('appearance.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.websiteSections.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Section not found.' });
      return;
    }
    if (db.websiteSections[idx].type === 'builtin') {
      db.websiteSections[idx].visible = false;
    } else {
      db.websiteSections.splice(idx, 1);
    }
    db.websiteSections.forEach((s, i) => {
      s.order = i + 1;
    });
    saveDb(db);
    res.json({ websiteSections: db.websiteSections });
  });

  // --- SEO MANAGEMENT ---
  router.put('/seo', requirePermission('seo.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const incoming = req.body ?? {};
    db.settings.seo = {
      ...db.settings.seo,
      ...incoming,
      ogImage: incoming.ogImage !== undefined ? (sanitizePublicUrl(incoming.ogImage) || db.settings.seo.ogImage) : db.settings.seo.ogImage,
      pageMeta: {
        ...(db.settings.seo.pageMeta ?? {}),
        ...(incoming.pageMeta ?? {}),
      },
    };
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_SEO', 'seo', 'global', 'Updated SEO metadata, sitemap & robots settings');
    saveDb(db);
    res.json({ seo: db.settings.seo, settings: db.settings });
  });

  // --- GLOBAL SETTINGS & OPERATIONS ---
  router.put('/settings', requirePermission('settings.write'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const incoming = req.body ?? {};
    db.settings = {
      ...db.settings,
      ...incoming,
      socialLinks: { ...db.settings.socialLinks, ...(incoming.socialLinks ?? {}) },
      appDownload: { ...db.settings.appDownload, ...(incoming.appDownload ?? {}) },
      policies: { ...db.settings.policies, ...(incoming.policies ?? {}) },
      seo: { ...db.settings.seo, ...(incoming.seo ?? {}) },
      emailTemplates: { ...db.settings.emailTemplates, ...(incoming.emailTemplates ?? {}) },
      operations: { ...db.settings.operations!, ...(incoming.operations ?? {}) },
    };
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_SETTINGS', 'settings', 'global', 'Updated global website settings');
    saveDb(db);
    res.json({ settings: db.settings });
  });

  // --- NEWSLETTER CAMPAIGN ---
  router.post('/newsletter/campaign', requirePermission('marketing.manage'), async (req: AuthedRequest, res: Response) => {
    const subject = String(req.body?.subject ?? '').trim();
    const message = String(req.body?.message ?? '').trim();
    if (!subject || !message) {
      res.status(400).json({ error: 'Campaign subject and message are required.' });
      return;
    }
    const db = loadDb();
    const activeSubs = db.subscribers.filter((s) => s.subscribed && s.consentGiven);
    let processed = 0;
    for (const sub of activeSubs.slice(0, 50)) {
      await dispatchTransactionalEmail({
        recipient: sub.email,
        subject,
        templateType: 'newsletter_campaign',
        title: subject,
        paragraphs: [`Hello ${sub.name},`, message],
        footerNote: db.settings.emailTemplates.newsletterFooterNote,
      });
      processed += 1;
    }
    appendAuditLog(
      db,
      req.currentUser?.email || 'admin',
      'SEND_CAMPAIGN',
      'newsletter',
      subject,
      `Processed campaign for ${processed} consented subscribers`
    );
    saveDb(db);
    res.json({ ok: true, recipientsProcessed: processed });
  });

  // --- USER & ADMIN RBAC MANAGEMENT (SUPER ADMINISTRATOR PROTECTED) ---
  router.post('/admins', requirePermission('admins.manage'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const fullName = String(req.body?.fullName || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '+251-933-77-77-71').trim();
    const role = String(req.body?.role || 'editor') as AdminRoleId;
    const password = String(req.body?.password || '');

    if (fullName.length < 2 || !email.includes('@')) {
      res.status(400).json({ error: 'Valid full name and email are required.' });
      return;
    }
    if (!ADMIN_ROLE_IDS.includes(role)) {
      res.status(400).json({ error: 'Invalid administrator role selected.' });
      return;
    }
    const pwdErr = validatePasswordStrength(password);
    if (pwdErr) {
      res.status(400).json({ error: pwdErr });
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const newAdmin: UserRecord = {
      id: `usr_adm_${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      email,
      phone,
      role,
      passwordHash: hashPassword(password),
      emailVerified: true,
      verificationToken: null,
      termsAcceptedAt: now,
      createdAt: now,
      suspended: false,
      permissionsOverride: Array.isArray(req.body?.permissionsOverride) ? req.body.permissionsOverride.map(String) : [],
      twoFactorEnabled: false,
      twoFactorSecret: null,
      backupCodes: [],
      lastLoginAt: null,
      failedLoginAttempts: 0,
      lockedUntil: null,
    };
    db.users.unshift(newAdmin);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'CREATE_ADMIN', 'admin', newAdmin.id, `Created ${role} account for ${email}`);
    appendNotification(db, 'security', 'New Administrator Created', `${fullName} (${role}) added by ${req.currentUser?.email}`, 'users');
    saveDb(db);

    res.status(201).json({
      admin: {
        id: newAdmin.id,
        fullName: newAdmin.fullName,
        email: newAdmin.email,
        phone: newAdmin.phone,
        role: newAdmin.role,
        normalizedRole: role,
        permissionsOverride: newAdmin.permissionsOverride || [],
        suspended: false,
        twoFactorEnabled: false,
        lastLoginAt: null,
        createdAt: now,
      },
    });
  });

  router.put('/admins/:id', requirePermission('admins.manage'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const target = db.users.find((u) => u.id === req.params.id && isAdminRole(u.role));
    if (!target) {
      res.status(404).json({ error: 'Administrator account not found.' });
      return;
    }

    // Safeguard: cannot suspend or demote the sole remaining active Super Administrator
    const nextRole = req.body?.role ? (String(req.body.role) as AdminRoleId) : normalizeAdminRole(target.role)!;
    if (!ADMIN_ROLE_IDS.includes(nextRole)) {
      res.status(400).json({ error: 'Invalid role specified.' });
      return;
    }
    const nextSuspended = req.body?.suspended !== undefined ? Boolean(req.body.suspended) : Boolean(target.suspended);
    const activeSuperAdmins = db.users.filter((u) => normalizeAdminRole(u.role) === 'super_admin' && !u.suspended);
    if (normalizeAdminRole(target.role) === 'super_admin' && activeSuperAdmins.length <= 1 && (nextSuspended || nextRole !== 'super_admin')) {
      res.status(400).json({ error: 'Cannot suspend or demote the last active Super Administrator.' });
      return;
    }

    if (req.body?.fullName !== undefined) target.fullName = String(req.body.fullName).trim();
    if (req.body?.phone !== undefined) target.phone = String(req.body.phone).trim();
    target.role = nextRole;
    target.suspended = nextSuspended;
    if (Array.isArray(req.body?.permissionsOverride)) {
      target.permissionsOverride = req.body.permissionsOverride.map(String);
    }

    appendAuditLog(
      db,
      req.currentUser?.email || 'admin',
      'UPDATE_ADMIN',
      'admin',
      target.id,
      `Updated ${target.email} (role: ${nextRole}, suspended: ${nextSuspended})`
    );
    saveDb(db);
    res.json({ ok: true });
  });

  router.post('/admins/:id/reset-password', requirePermission('admins.manage'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const target = db.users.find((u) => u.id === req.params.id && isAdminRole(u.role));
    if (!target) {
      res.status(404).json({ error: 'Administrator account not found.' });
      return;
    }
    const newPassword = String(req.body?.newPassword || '');
    const err = validatePasswordStrength(newPassword);
    if (err) {
      res.status(400).json({ error: err });
      return;
    }
    target.passwordHash = hashPassword(newPassword);
    target.failedLoginAttempts = 0;
    target.lockedUntil = null;
    appendAuditLog(db, req.currentUser?.email || 'admin', 'RESET_ADMIN_PASSWORD', 'admin', target.id, `Reset password for ${target.email}`);
    saveDb(db);
    res.json({ ok: true });
  });

  router.post('/admins/:id/reset-2fa', requirePermission('admins.manage'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const target = db.users.find((u) => u.id === req.params.id && isAdminRole(u.role));
    if (!target) {
      res.status(404).json({ error: 'Administrator account not found.' });
      return;
    }
    target.twoFactorEnabled = false;
    target.twoFactorSecret = null;
    target.backupCodes = [];
    appendAuditLog(db, req.currentUser?.email || 'admin', 'RESET_ADMIN_2FA', 'admin', target.id, `Reset 2FA for ${target.email}`);
    saveDb(db);
    res.json({ ok: true });
  });

  router.put('/roles/:id', requirePermission('admins.manage'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const role = db.adminRoles.find((r) => r.id === req.params.id);
    if (!role) {
      res.status(404).json({ error: 'Role not found.' });
      return;
    }
    if (role.id === 'super_admin') {
      res.status(400).json({ error: 'Super Administrator always retains all system permissions.' });
      return;
    }
    if (Array.isArray(req.body?.permissions)) {
      const validKeys = new Set(db.adminPermissions.map((p) => p.key));
      role.permissions = req.body.permissions.map(String).filter((k: string) => validKeys.has(k));
    }
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_ROLE_PERMS', 'role', role.id, `Updated permissions for ${role.name}`);
    saveDb(db);
    res.json({ role });
  });

  // --- BACKUP & RESTORE SYSTEM ---
  router.post('/backups', requirePermission('backups.manage'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const record = createBackupFile(db, 'manual', req.currentUser?.email || 'admin');
    appendAuditLog(db, req.currentUser?.email || 'admin', 'CREATE_BACKUP', 'backup', record.id, `Created backup ${record.fileName}`);
    saveDb(db);
    res.status(201).json({ backup: record });
  });

  router.get('/backups/:id/download', requirePermission('backups.manage'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const bkp = db.backups.find((b) => b.id === req.params.id);
    if (!bkp) {
      res.status(404).json({ error: 'Backup record not found.' });
      return;
    }
    try {
      const fullPath = resolveSafeBackupPath(bkp.fileName);
      if (!fs.existsSync(fullPath)) {
        res.status(404).json({ error: 'Backup archive file missing from storage.' });
        return;
      }
      const raw = JSON.parse(fs.readFileSync(fullPath, 'utf-8')) as { data?: DatabaseSchema };
      const sanitized = sanitizeDbForDownload(raw.data || db);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${bkp.fileName}"`);
      res.send(JSON.stringify(sanitized, null, 2));
    } catch {
      res.status(400).json({ error: 'Unable to read authorized backup archive.' });
    }
  });

  router.post('/backups/:id/restore', requirePermission('backups.restore'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const bkp = db.backups.find((b) => b.id === req.params.id);
    if (!bkp) {
      res.status(404).json({ error: 'Backup record not found.' });
      return;
    }
    try {
      const fullPath = resolveSafeBackupPath(bkp.fileName);
      if (!fs.existsSync(fullPath)) {
        res.status(404).json({ error: 'Backup archive missing on server.' });
        return;
      }
      const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf-8')) as { data?: DatabaseSchema };
      if (!parsed.data || !Array.isArray(parsed.data.products) || !parsed.data.settings) {
        res.status(400).json({ error: 'Backup archive integrity check failed.' });
        return;
      }

      // Take automatic pre-restore safety snapshot
      const preRestore = createBackupFile(db, 'pre_restore', req.currentUser?.email || 'admin');
      const restoredDb: DatabaseSchema = {
        ...parsed.data,
        backups: [preRestore, ...db.backups],
      };
      appendAuditLog(
        restoredDb,
        req.currentUser?.email || 'admin',
        'RESTORE_BACKUP',
        'backup',
        bkp.id,
        `Restored website database & settings from ${bkp.fileName}`
      );
      appendNotification(restoredDb, 'security', 'System Backup Restored', `Restored from ${bkp.fileName}`, 'backups');
      saveDb(restoredDb);
      res.json({ ok: true, preRestoreBackup: preRestore });
    } catch {
      res.status(500).json({ error: 'Restore failed due to invalid backup data.' });
    }
  });

  router.delete('/backups/:id', requirePermission('backups.restore'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.backups.findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Backup not found.' });
      return;
    }
    const [removed] = db.backups.splice(idx, 1);
    try {
      const full = resolveSafeBackupPath(removed.fileName);
      if (fs.existsSync(full)) fs.unlinkSync(full);
    } catch {
      // ignore
    }
    saveDb(db);
    res.json({ ok: true });
  });

  return router;
}
