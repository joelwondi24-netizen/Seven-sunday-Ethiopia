import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { dispatchTransactionalEmail } from './server/emailService.ts';
import {
  appendAuditLog,
  ensureDirs,
  getSessionSecret,
  hashPassword,
  loadDb,
  OrderItemSnapshot,
  OrderRecord,
  resolveSafeUploadPath,
  saveDb,
  UPLOAD_IMAGE_DIR,
  UserRole,
  verifyPassword,
} from './server/storage.ts';

interface AuthSessionUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
}

const SESSION_COOKIE_NAME = 'ss_ethiopia_session';

// Simple sliding-window in-memory rate limiter for sensitive endpoints
const rateBuckets = new Map<string, number[]>();
function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.path}:${req.ip || 'local'}`;
    const now = Date.now();
    const history = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
    if (history.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
      return;
    }
    history.push(now);
    rateBuckets.set(key, history);
    next();
  };
}

function signToken(payload: AuthSessionUser, secret: string): string {
  const data = Buffer.from(
    JSON.stringify({
      ...payload,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string | undefined, secret: string): AuthSessionUser | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8')) as AuthSessionUser & { exp?: number };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!parsed.id || !parsed.email || !parsed.role) return null;
    return {
      id: parsed.id,
      fullName: parsed.fullName,
      email: parsed.email,
      phone: parsed.phone,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function setSessionCookie(res: Response, token: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `post-${crypto.randomUUID().slice(0, 6)}`
  );
}

async function startServer(): Promise<void> {
  ensureDirs();
  const sessionSecret = getSessionSecret();
  loadDb();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));
  app.use('/uploads', express.static(UPLOAD_IMAGE_DIR));

  // Prevent search engines from indexing private dashboards, APIs, and account portals
  app.use((req: Request, res: Response, next: NextFunction) => {
    const p = req.path.toLowerCase();
    const pageParam = typeof req.query.page === 'string' ? req.query.page.toLowerCase() : '';
    if (
      p.startsWith('/api/') ||
      p.startsWith('/admin') ||
      p.startsWith('/employee') ||
      p.startsWith('/customer/dashboard') ||
      pageParam === 'admin' ||
      pageParam === 'auth'
    ) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    next();
  });

  // Explicitly serve crawler files in both dev and production
  app.get('/robots.txt', (_req: Request, res: Response) => {
    res.type('text/plain; charset=utf-8');
    res.sendFile(path.resolve(process.cwd(), 'public', 'robots.txt'));
  });

  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    res.type('application/xml; charset=utf-8');
    res.sendFile(path.resolve(process.cwd(), 'public', 'sitemap.xml'));
  });

  const attachUser = (req: Request & { currentUser?: AuthSessionUser | null }, _res: Response, next: NextFunction) => {
    const cookies = parseCookies(req.headers.cookie);
    req.currentUser = verifyToken(cookies[SESSION_COOKIE_NAME], sessionSecret);
    next();
  };
  app.use(attachUser);

  const requireAdmin = (
    req: Request & { currentUser?: AuthSessionUser | null },
    res: Response,
    next: NextFunction
  ) => {
    if (!req.currentUser || req.currentUser.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  };

  // Safe image upload for admin product / logo / blog photos
  const ALLOWED_IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
  const imageUpload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => {
        ensureDirs();
        cb(null, UPLOAD_IMAGE_DIR);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `img_${crypto.randomUUID().slice(0, 12)}${ext}`);
      },
    }),
    limits: { fileSize: 8 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!ALLOWED_IMAGE_EXT.has(ext)) {
        cb(new Error('Only PNG, JPG, WEBP, or SVG images are allowed.'));
        return;
      }
      cb(null, true);
    },
  });

  // --- HEALTH ---
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'Seven Sunday Ethiopia API', timestamp: new Date().toISOString() });
  });

  // --- PUBLIC SETTINGS, CATEGORIES, PRODUCTS ---
  app.get('/api/settings/public', (_req: Request, res: Response) => {
    const db = loadDb();
    res.json({ settings: db.settings });
  });

  app.get('/api/categories', (_req: Request, res: Response) => {
    const db = loadDb();
    const categories = [...db.categories]
      .filter((c) => c.enabled)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    res.json({ categories });
  });

  app.get('/api/products', (req: Request, res: Response) => {
    const db = loadDb();
    const categoryId = String(req.query.categoryId || '').trim();
    const search = String(req.query.search || '').trim().toLowerCase();
    const featuredOnly = req.query.featured === 'true';

    let items = db.products.filter((p) => p.enabled);
    if (categoryId) {
      items = items.filter((p) => p.categoryId === categoryId);
    }
    if (featuredOnly) {
      items = items.filter((p) => p.featured);
    }
    if (search) {
      items = items.filter((p) => {
        const cat = db.categories.find((c) => c.id === p.categoryId);
        return (
          p.name.toLowerCase().includes(search) ||
          p.amharicName.toLowerCase().includes(search) ||
          p.sku.toLowerCase().includes(search) ||
          p.shortDescription.toLowerCase().includes(search) ||
          Boolean(cat && (cat.name.toLowerCase().includes(search) || cat.englishName.toLowerCase().includes(search)))
        );
      });
    }
    res.json({ products: items });
  });

  app.get('/api/products/:productId', (req: Request, res: Response) => {
    const db = loadDb();
    const product = db.products.find((p) => p.id === req.params.productId && p.enabled);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const category = db.categories.find((c) => c.id === product.categoryId) || null;
    res.json({ product, category });
  });

  // --- BLOG, FAQ, HELP, STAFF, VIDEOS ---
  app.get('/api/blog', (_req: Request, res: Response) => {
    const db = loadDb();
    res.json({ posts: db.blogPosts.filter((b) => b.published) });
  });

  app.get('/api/blog/:slug', (req: Request, res: Response) => {
    const db = loadDb();
    const post = db.blogPosts.find((b) => b.slug === req.params.slug && b.published);
    if (!post) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    res.json({ post });
  });

  app.get('/api/faq', (_req: Request, res: Response) => {
    const db = loadDb();
    const faqs = [...db.faqs].filter((f) => f.published).sort((a, b) => a.displayOrder - b.displayOrder);
    res.json({ faqs });
  });

  app.get('/api/staff', (_req: Request, res: Response) => {
    const db = loadDb();
    const staff = [...db.staff].filter((s) => s.published).sort((a, b) => a.displayOrder - b.displayOrder);
    res.json({ staff });
  });

  app.get('/api/videos', (_req: Request, res: Response) => {
    const db = loadDb();
    res.json({ videos: db.videos.filter((v) => v.published) });
  });

  // --- ORDERS ---
  app.post(
    '/api/orders',
    createRateLimiter(20, 60_000),
    async (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
      const db = loadDb();
      if (!db.settings.allowGuestCheckout && !req.currentUser) {
        res.status(401).json({ error: 'Please sign in before placing an order.' });
        return;
      }

      const customerName = String(req.body?.customerName ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const phone = String(req.body?.phone ?? '').trim();
      const deliveryAddress = String(req.body?.deliveryAddress ?? '').trim();
      const deliveryPreference = String(req.body?.deliveryPreference ?? 'Standard Delivery').trim();
      const additionalNotes = String(req.body?.additionalNotes ?? '').trim();
      const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

      if (customerName.length < 2 || !email.includes('@') || phone.length < 7 || deliveryAddress.length < 3) {
        res.status(400).json({ error: 'Please complete your name, valid email, phone number, and delivery address.' });
        return;
      }
      if (rawItems.length === 0) {
        res.status(400).json({ error: 'Please select at least one product to order.' });
        return;
      }

      const snapshots: OrderItemSnapshot[] = [];
      let hasUnpricedItem = false;
      let numericSubtotal = 0;

      for (const raw of rawItems) {
        const productId = String(raw?.productId ?? '');
        const product = db.products.find((p) => p.id === productId && p.enabled);
        if (!product) {
          res.status(400).json({ error: `Selected product (${productId}) is unavailable.` });
          return;
        }
        const category = db.categories.find((c) => c.id === product.categoryId);
        const qty = Math.max(1, Math.min(500, Math.floor(Number(raw?.quantity) || 1)));
        const requestedSize = String(raw?.size ?? product.size).trim() || product.size;

        // Server validates official price from catalog (never trust client price!)
        const unitPrice = product.priceEtb;
        const lineTotal = unitPrice !== null ? unitPrice * qty : null;
        if (lineTotal === null) {
          hasUnpricedItem = true;
        } else {
          numericSubtotal += lineTotal;
        }

        snapshots.push({
          productId: product.id,
          sku: product.sku,
          name: product.name,
          categoryName: category?.name || 'Catalog',
          size: requestedSize,
          quantity: qty,
          unitPriceEtb: unitPrice,
          lineTotalEtb: lineTotal,
          image: product.image,
        });
      }

      // Unique server-generated order reference
      const year = new Date().getFullYear();
      const rand = crypto.randomInt(10000, 99999);
      const orderReference = `SS-${year}-${rand}`;
      const now = new Date().toISOString();

      const itemSummaryLines = snapshots.map(
        (it) =>
          `• ${it.name} | Size: ${it.size} | Qty: ${it.quantity} | ${
            it.lineTotalEtb !== null ? `ETB ${it.lineTotalEtb === 0 ? '00,000' : it.lineTotalEtb.toLocaleString('en-US')}` : 'Contact for Price'
          }`
      );

      // Dispatch customer confirmation + company notification emails gracefully
      const customerEmailLog = await dispatchTransactionalEmail({
        recipient: email,
        subject: `Order Confirmation ${orderReference} — ${db.settings.brandName}`,
        templateType: 'order_confirmation',
        title: `Order Received: ${orderReference}`,
        paragraphs: [
          `Dear ${customerName},`,
          db.settings.emailTemplates.orderConfirmationNote,
          ...itemSummaryLines,
          `Delivery Address: ${deliveryAddress} (${deliveryPreference})`,
          hasUnpricedItem
            ? 'Note: One or more items are marked Contact for Price. Our team will confirm exact pricing shortly.'
            : `Order Subtotal: ETB ${numericSubtotal === 0 ? '00,000' : numericSubtotal.toLocaleString('en-US')}`,
        ],
      });

      await dispatchTransactionalEmail({
        recipient: db.settings.orderNotificationEmail || db.settings.email,
        subject: `New Order ${orderReference} from ${customerName}`,
        templateType: 'company_order_alert',
        title: `New Customer Order: ${orderReference}`,
        paragraphs: [
          `Customer: ${customerName} (${phone} / ${email})`,
          `Delivery: ${deliveryAddress} (${deliveryPreference})`,
          ...itemSummaryLines,
          additionalNotes ? `Notes: ${additionalNotes}` : 'No additional notes provided.',
        ],
      });

      const order: OrderRecord = {
        id: `ord_${crypto.randomUUID().slice(0, 10)}`,
        orderReference,
        userId: req.currentUser?.id ?? null,
        customerName,
        email,
        phone,
        deliveryAddress,
        deliveryPreference,
        additionalNotes,
        items: snapshots,
        subtotalEtb: hasUnpricedItem ? null : numericSubtotal,
        status: 'Pending',
        emailStatus: customerEmailLog.status,
        createdAt: now,
        updatedAt: now,
      };

      const freshDb = loadDb();
      freshDb.orders.unshift(order);
      saveDb(freshDb);

      res.status(201).json({ order });
    }
  );

  app.get('/api/orders/mine', (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
    if (!req.currentUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const db = loadDb();
    const myOrders = db.orders.filter(
      (o) => o.userId === req.currentUser?.id || o.email.toLowerCase() === req.currentUser?.email.toLowerCase()
    );
    res.json({ orders: myOrders });
  });

  app.get('/api/orders/:orderReference', (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
    const db = loadDb();
    const order = db.orders.find((o) => o.orderReference.toUpperCase() === req.params.orderReference.toUpperCase());
    if (!order) {
      res.status(404).json({ error: 'Order reference not found.' });
      return;
    }
    const verificationEmail = String(req.query.email || '').trim().toLowerCase();
    const isAdmin = req.currentUser?.role === 'admin';
    const isOwner =
      (req.currentUser && (order.userId === req.currentUser.id || order.email === req.currentUser.email)) ||
      (verificationEmail && order.email.toLowerCase() === verificationEmail);

    if (!isAdmin && !isOwner) {
      res.status(403).json({ error: 'Please provide the matching order email address or sign in to view order details.' });
      return;
    }

    res.json({ order });
  });

  // --- CONTACT & REPAIR SERVICE ---
  app.post('/api/contact', createRateLimiter(12, 60_000), async (req: Request, res: Response) => {
    const type: 'contact' | 'repair' = req.body?.type === 'repair' ? 'repair' : 'contact';
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const phone = String(req.body?.phone ?? '').trim();
    const subject = String(req.body?.subject ?? (type === 'repair' ? 'Repair Service Inquiry' : 'Website Inquiry')).trim();
    const message = String(req.body?.message ?? '').trim();

    if (name.length < 2 || !email.includes('@') || message.length < 5) {
      res.status(400).json({ error: 'Please provide your name, valid email address, and message.' });
      return;
    }

    const db = loadDb();
    const entry = {
      id: `cnt_${crypto.randomUUID().slice(0, 10)}`,
      type,
      name,
      email,
      phone,
      subject,
      message,
      createdAt: new Date().toISOString(),
    };
    db.contacts.unshift(entry);
    saveDb(db);

    await dispatchTransactionalEmail({
      recipient: email,
      subject: `We received your message — ${db.settings.brandName}`,
      templateType: 'contact_acknowledgement',
      title: 'Inquiry Received',
      paragraphs: [
        `Hello ${name},`,
        `Thank you for contacting ${db.settings.companyName} regarding "${subject}".`,
        'Our support team has recorded your request and will follow up shortly.',
      ],
    });

    res.status(201).json({ contact: entry });
  });

  // --- NEWSLETTER ---
  app.post('/api/newsletter/subscribe', createRateLimiter(15, 60_000), async (req: Request, res: Response) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const consentGiven = Boolean(req.body?.consentGiven);

    if (name.length < 2 || !email.includes('@') || !consentGiven) {
      res.status(400).json({ error: 'Please enter your name, valid email, and accept marketing consent.' });
      return;
    }

    const db = loadDb();
    const existing = db.subscribers.find((s) => s.email.toLowerCase() === email);
    if (existing && existing.subscribed) {
      res.status(409).json({ error: 'This email address is already subscribed.' });
      return;
    }

    const token = crypto.randomBytes(16).toString('hex');
    const now = new Date().toISOString();
    if (existing) {
      existing.name = name;
      existing.subscribed = true;
      existing.consentGiven = true;
      existing.consentTimestamp = now;
      existing.unsubscribedAt = null;
      existing.unsubscribeToken = token;
    } else {
      db.subscribers.unshift({
        id: `sub_${crypto.randomUUID().slice(0, 10)}`,
        name,
        email,
        consentGiven: true,
        consentTimestamp: now,
        subscribed: true,
        unsubscribeToken: token,
        unsubscribedAt: null,
      });
    }
    saveDb(db);

    await dispatchTransactionalEmail({
      recipient: email,
      subject: `Newsletter Subscription Confirmed — ${db.settings.brandName}`,
      templateType: 'newsletter_subscribe',
      title: 'Newsletter Subscription Confirmed',
      paragraphs: [
        `Hello ${name},`,
        'You are now subscribed to product updates and company announcements from Seven Sunday Ethiopia.',
      ],
      footerNote: db.settings.emailTemplates.newsletterFooterNote,
    });

    res.status(201).json({ ok: true, message: 'Subscribed successfully.' });
  });

  app.post('/api/newsletter/unsubscribe', async (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!email.includes('@')) {
      res.status(400).json({ error: 'Valid email is required.' });
      return;
    }
    const db = loadDb();
    const sub = db.subscribers.find((s) => s.email.toLowerCase() === email && s.subscribed);
    if (!sub) {
      res.status(404).json({ error: 'No active subscription found for this email.' });
      return;
    }
    sub.subscribed = false;
    sub.unsubscribedAt = new Date().toISOString();
    saveDb(db);

    await dispatchTransactionalEmail({
      recipient: email,
      subject: `Unsubscribed — ${db.settings.brandName}`,
      templateType: 'newsletter_unsubscribe',
      title: 'You Have Unsubscribed',
      paragraphs: [
        `Hello ${sub.name},`,
        'Your email has been removed from Seven Sunday Ethiopia newsletter campaigns.',
      ],
    });

    res.json({ ok: true, message: 'You have been unsubscribed.' });
  });

  // --- AUTHENTICATION ---
  app.get('/api/auth/me', (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
    res.json({ user: req.currentUser ?? null });
  });

  app.post('/api/auth/register', createRateLimiter(10, 60_000), async (req: Request, res: Response) => {
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const phone = String(req.body?.phone ?? '').trim();
    const password = String(req.body?.password ?? '');
    const confirmPassword = String(req.body?.confirmPassword ?? '');
    const termsAccepted = Boolean(req.body?.termsAccepted);

    if (fullName.length < 2 || !email.includes('@') || phone.length < 7) {
      res.status(400).json({ error: 'Valid full name, email, and phone number are required.' });
      return;
    }
    if (password.length < 8 || password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords must match and be at least 8 characters long.' });
      return;
    }
    if (!termsAccepted) {
      res.status(400).json({ error: 'You must accept the Terms & Privacy Policy.' });
      return;
    }

    const db = loadDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const verificationToken = crypto.randomBytes(16).toString('hex');
    const newUser = {
      id: `usr_${crypto.randomUUID().slice(0, 10)}`,
      fullName,
      email,
      phone,
      role: 'customer' as UserRole,
      passwordHash: hashPassword(password),
      emailVerified: false,
      verificationToken,
      termsAcceptedAt: now,
      createdAt: now,
    };
    db.users.push(newUser);
    saveDb(db);

    await dispatchTransactionalEmail({
      recipient: email,
      subject: `Welcome to ${db.settings.brandName}`,
      templateType: 'registration_confirmation',
      title: 'Account Created',
      paragraphs: [
        `Hello ${fullName},`,
        db.settings.emailTemplates.registrationNote,
        `Verification Code: ${verificationToken}`,
      ],
    });

    const sessionUser: AuthSessionUser = {
      id: newUser.id,
      fullName: newUser.fullName,
      email: newUser.email,
      phone: newUser.phone,
      role: newUser.role,
    };
    setSessionCookie(res, signToken(sessionUser, sessionSecret));
    res.status(201).json({ user: sessionUser, verificationToken });
  });

  app.post('/api/auth/login', createRateLimiter(15, 60_000), (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const sessionUser: AuthSessionUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
    };
    setSessionCookie(res, signToken(sessionUser, sessionSecret));
    res.json({ user: sessionUser });
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.json({ ok: true });
  });

  app.post('/api/auth/forgot-password', createRateLimiter(8, 60_000), async (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const db = loadDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (user) {
      const token = crypto.randomInt(100000, 999999).toString();
      db.passwordResets.unshift({
        token,
        userId: user.id,
        email: user.email,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        used: false,
      });
      saveDb(db);
      await dispatchTransactionalEmail({
        recipient: user.email,
        subject: `Password Reset Code — ${db.settings.brandName}`,
        templateType: 'password_reset',
        title: 'Password Reset Request',
        paragraphs: [`Your password reset verification code is: ${token}`, 'This code expires in 30 minutes.'],
      });
    }
    res.json({
      ok: true,
      message: 'If an account matches this email, a reset verification code has been issued.',
    });
  });

  app.post('/api/auth/reset-password', createRateLimiter(10, 60_000), (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const token = String(req.body?.token ?? '').trim();
    const newPassword = String(req.body?.newPassword ?? '');

    if (!email || !token || newPassword.length < 8) {
      res.status(400).json({ error: 'Valid email, reset code, and new password (8+ chars) are required.' });
      return;
    }

    const db = loadDb();
    const reset = db.passwordResets.find(
      (r) => r.email === email && r.token === token && !r.used && new Date(r.expiresAt).getTime() > Date.now()
    );
    if (!reset) {
      res.status(400).json({ error: 'Invalid or expired password reset code.' });
      return;
    }

    const user = db.users.find((u) => u.id === reset.userId);
    if (!user) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }

    user.passwordHash = hashPassword(newPassword);
    reset.used = true;
    saveDb(db);
    res.json({ ok: true, message: 'Password updated. You may now sign in.' });
  });

  // --- HELP CENTER CHATBOT (Deterministic Catalog & FAQ Grounded + Optional Server Gemini) ---
  app.post('/api/chat', createRateLimiter(25, 60_000), async (req: Request, res: Response) => {
    const message = String(req.body?.message ?? '').trim();
    if (!message) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const db = loadDb();
    const lower = message.toLowerCase();

    // Deterministic matching against live products & FAQs first
    const matchedProducts = db.products
      .filter(
        (p) =>
          p.enabled &&
          (p.name.toLowerCase().includes(lower) ||
            p.amharicName.toLowerCase().includes(lower) ||
            lower.split(/\s+/).some((w) => w.length > 3 && p.name.toLowerCase().includes(w)))
      )
      .slice(0, 3);

    const matchedFaq = db.faqs.find(
      (f) =>
        f.published &&
        lower
          .split(/\s+/)
          .filter((w) => w.length > 3)
          .some((w) => f.question.toLowerCase().includes(w) || f.answer.toLowerCase().includes(w))
    );

    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const context = {
          company: db.settings.companyName,
          phone: db.settings.phone,
          whatsapp: db.settings.whatsapp,
          email: db.settings.email,
          categories: db.categories.map((c) => c.name),
          matchedProducts: matchedProducts.map((p) => ({
            name: p.name,
            size: p.size,
            priceEtb: p.priceEtb === 0 ? '00,000 birr' : (p.priceEtb ?? 'Contact for Price'),
          })),
          faqs: db.faqs.filter((f) => f.published).map((f) => ({ q: f.question, a: f.answer })),
        };
        const resp = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `You are the Seven Sunday Ethiopia Help Assistant. Only state facts present in the verified JSON context below. Never invent delivery dates, order confirmations, or unconfigured prices.\nContext: ${JSON.stringify(context)}\nVisitor question: ${message}`,
        });
        if (resp.text) {
          res.json({ reply: resp.text, source: 'ai' });
          return;
        }
      } catch {
        // Fall through cleanly to deterministic fallback
      }
    }

    if (matchedProducts.length > 0) {
      const list = matchedProducts
        .map(
          (p) =>
            `${p.name} (Size: ${p.size}, Price: ${
              p.priceEtb !== null ? `ETB ${p.priceEtb === 0 ? '00,000' : p.priceEtb.toLocaleString('en-US')}` : 'Contact for Price'
            })`
        )
        .join('; ');
      res.json({
        reply: `Matching products in our catalog: ${list}. Click "Order Now" on any product to submit an order request.`,
        source: 'catalog',
      });
      return;
    }

    if (matchedFaq) {
      res.json({ reply: `${matchedFaq.question} — ${matchedFaq.answer}`, source: 'faq' });
      return;
    }

    res.json({
      reply: `You can reach ${db.settings.brandName} at Phone ${db.settings.phone}, WhatsApp ${db.settings.whatsapp}, or ${db.settings.email}. Browse all 8 categories on the Products page or use the Order page to submit an order.`,
      source: 'fallback',
    });
  });

  // --- ADMIN PROTECTED ROUTES ---
  app.get('/api/admin/overview', requireAdmin, (_req: Request, res: Response) => {
    const db = loadDb();
    res.json({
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
      },
      orders: db.orders,
      products: db.products,
      categories: db.categories,
      blogPosts: db.blogPosts,
      staff: db.staff,
      faqs: db.faqs,
      videos: db.videos,
      subscribers: db.subscribers,
      contacts: db.contacts,
      emailLogs: db.emailLogs,
      auditLogs: db.auditLogs,
      settings: db.settings,
    });
  });

  app.post(
    '/api/admin/upload-image',
    requireAdmin,
    (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
      imageUpload.single('image')(req, res, (err: unknown) => {
        if (err) {
          res.status(400).json({ error: err instanceof Error ? err.message : 'Image upload failed.' });
          return;
        }
        if (!req.file) {
          res.status(400).json({ error: 'No image file provided.' });
          return;
        }
        try {
          resolveSafeUploadPath(req.file.filename);
          const url = `/uploads/${req.file.filename}`;
          const db = loadDb();
          appendAuditLog(
            db,
            req.currentUser?.email || 'admin',
            'UPLOAD_IMAGE',
            'media',
            req.file.filename,
            `Uploaded image ${req.file.originalname}`
          );
          saveDb(db);
          res.status(201).json({ url });
        } catch {
          res.status(400).json({ error: 'Invalid upload file reference.' });
        }
      });
    }
  );

  // Admin Products CRUD
  app.post('/api/admin/products', requireAdmin, (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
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
      image: String(req.body?.image || '/assets/aistudio/trase_1_aebb5dc9.png').trim(),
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

  app.put(
    '/api/admin/products/:id',
    requireAdmin,
    (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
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
        image: req.body?.image !== undefined ? String(req.body.image).trim() : existing.image,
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
    }
  );

  app.delete(
    '/api/admin/products/:id',
    requireAdmin,
    (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
      const db = loadDb();
      const idx = db.products.findIndex((p) => p.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      const removed = db.products[idx];
      db.products.splice(idx, 1);
      appendAuditLog(db, req.currentUser?.email || 'admin', 'DELETE_PRODUCT', 'product', removed.id, `Deleted ${removed.name}`);
      saveDb(db);
      res.json({ ok: true });
    }
  );

  // Admin Categories Update
  app.put(
    '/api/admin/categories/:id',
    requireAdmin,
    (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
      const db = loadDb();
      const cat = db.categories.find((c) => c.id === req.params.id);
      if (!cat) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }
      Object.assign(cat, {
        name: req.body?.name ?? cat.name,
        englishName: req.body?.englishName ?? cat.englishName,
        description: req.body?.description ?? cat.description,
        image: req.body?.image ?? cat.image,
        enabled: req.body?.enabled !== undefined ? Boolean(req.body.enabled) : cat.enabled,
      });
      appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_CATEGORY', 'category', cat.id, `Updated ${cat.name}`);
      saveDb(db);
      res.json({ category: cat });
    }
  );

  // Admin Orders Status & Export
  app.patch(
    '/api/admin/orders/:id/status',
    requireAdmin,
    async (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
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
        paragraphs: [
          `Hello ${order.customerName},`,
          `Your order ${order.orderReference} status is now: ${status}.`,
        ],
      });

      res.json({ order });
    }
  );

  app.get('/api/admin/orders/export', requireAdmin, (_req: Request, res: Response) => {
    const db = loadDb();
    const header = 'OrderReference,CustomerName,Email,Phone,Address,SubtotalETB,Status,CreatedAt\n';
    const rows = db.orders
      .map((o) =>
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

  // Admin Blog CRUD
  app.post('/api/admin/blog', requireAdmin, (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
    const db = loadDb();
    const title = String(req.body?.title || 'Untitled Article').trim();
    const post = {
      id: `blog_${crypto.randomUUID().slice(0, 8)}`,
      slug: slugify(req.body?.slug || title),
      title,
      summary: String(req.body?.summary || '').trim(),
      content: String(req.body?.content || '').trim(),
      bannerImage: String(req.body?.bannerImage || '/assets/aistudio/branding_of_seven_sunday_website_banner_0f7f444b.png'),
      seoTitle: String(req.body?.seoTitle || title).trim(),
      seoDescription: String(req.body?.seoDescription || req.body?.summary || '').trim(),
      published: req.body?.published !== false,
      publishedAt: String(req.body?.publishedAt || new Date().toISOString().slice(0, 10)),
      updatedAt: new Date().toISOString(),
    };
    db.blogPosts.unshift(post);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'CREATE_BLOG', 'blog', post.id, `Created blog ${post.title}`);
    saveDb(db);
    res.status(201).json({ post });
  });

  app.put('/api/admin/blog/:id', requireAdmin, (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
    const db = loadDb();
    const post = db.blogPosts.find((b) => b.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    Object.assign(post, {
      title: req.body?.title ?? post.title,
      summary: req.body?.summary ?? post.summary,
      content: req.body?.content ?? post.content,
      bannerImage: req.body?.bannerImage ?? post.bannerImage,
      seoTitle: req.body?.seoTitle ?? post.seoTitle,
      seoDescription: req.body?.seoDescription ?? post.seoDescription,
      published: req.body?.published !== undefined ? Boolean(req.body.published) : post.published,
      updatedAt: new Date().toISOString(),
    });
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_BLOG', 'blog', post.id, `Updated blog ${post.title}`);
    saveDb(db);
    res.json({ post });
  });

  app.delete('/api/admin/blog/:id', requireAdmin, (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
    const db = loadDb();
    const idx = db.blogPosts.findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    const [removed] = db.blogPosts.splice(idx, 1);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'DELETE_BLOG', 'blog', removed.id, `Deleted blog ${removed.title}`);
    saveDb(db);
    res.json({ ok: true });
  });

  // Admin Staff, FAQ, Videos, Settings, Newsletter Campaign, Email Retry
  app.put('/api/admin/staff/:id', requireAdmin, (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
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
      photo: req.body?.photo ?? member.photo,
      displayOrder: req.body?.displayOrder !== undefined ? Number(req.body.displayOrder) : member.displayOrder,
      published: req.body?.published !== undefined ? Boolean(req.body.published) : member.published,
      isPlaceholder: req.body?.isPlaceholder !== undefined ? Boolean(req.body.isPlaceholder) : false,
    });
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_STAFF', 'staff', member.id, `Updated ${member.name}`);
    saveDb(db);
    res.json({ member });
  });

  app.put('/api/admin/faq/:id', requireAdmin, (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
    const db = loadDb();
    const faq = db.faqs.find((f) => f.id === req.params.id);
    if (!faq) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    Object.assign(faq, {
      question: req.body?.question ?? faq.question,
      answer: req.body?.answer ?? faq.answer,
      published: req.body?.published !== undefined ? Boolean(req.body.published) : faq.published,
    });
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_FAQ', 'faq', faq.id, `Updated FAQ ${faq.id}`);
    saveDb(db);
    res.json({ faq });
  });

  app.post('/api/admin/videos', requireAdmin, (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
    const db = loadDb();
    const video = {
      id: `vid_${crypto.randomUUID().slice(0, 8)}`,
      title: String(req.body?.title || 'Company Video').trim(),
      caption: String(req.body?.caption || '').trim(),
      category: (req.body?.category || 'Product Demo') as 'Introduction' | 'Manufacturing' | 'Product Demo' | 'Installation & Repair',
      videoUrl: String(req.body?.videoUrl || '').trim(),
      isEmbed: Boolean(req.body?.isEmbed),
      posterImage: String(req.body?.posterImage || '/assets/aistudio/branding_of_seven_sunday_barannd_6d23adff.png').trim(),
      published: req.body?.published !== false,
      createdAt: new Date().toISOString(),
    };
    if (!video.videoUrl) {
      res.status(400).json({ error: 'Video URL is required.' });
      return;
    }
    db.videos.unshift(video);
    appendAuditLog(db, req.currentUser?.email || 'admin', 'ADD_VIDEO', 'video', video.id, `Added video ${video.title}`);
    saveDb(db);
    res.status(201).json({ video });
  });

  app.delete('/api/admin/videos/:id', requireAdmin, (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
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

  app.put('/api/admin/settings', requireAdmin, (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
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
    };
    appendAuditLog(db, req.currentUser?.email || 'admin', 'UPDATE_SETTINGS', 'settings', 'global', 'Updated site settings');
    saveDb(db);
    res.json({ settings: db.settings });
  });

  app.post(
    '/api/admin/newsletter/campaign',
    requireAdmin,
    async (req: Request & { currentUser?: AuthSessionUser | null }, res: Response) => {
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
    }
  );

  // Error handler
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    res.status(400).json({ error: err instanceof Error ? err.message : 'Request failed.' });
  });

  // Static & Vite middleware
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Seven Sunday Ethiopia platform running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
