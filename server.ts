import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { AuthSessionUser, createAdminRouter, runScheduledBackupIfDue } from './server/adminRoutes.ts';
import { dispatchTransactionalEmail } from './server/emailService.ts';
import { isAdminRole, normalizeAdminRole, resolveUserPermissions, verifyTotpCode } from './server/security.ts';
import {
  appendNotification,
  ensureDirs,
  getSessionSecret,
  hashPassword,
  loadDb,
  OrderItemSnapshot,
  OrderRecord,
  saveDb,
  UPLOAD_IMAGE_DIR,
  UPLOAD_VIDEO_DIR,
  UserRole,
  verifyPassword,
} from './server/storage.ts';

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

function signPending2faToken(userId: string, secret: string): string {
  const data = Buffer.from(JSON.stringify({ uid: userId, type: '2fa', exp: Date.now() + 5 * 60 * 1000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyPending2faToken(token: string, secret: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8')) as { uid?: string; type?: string; exp?: number };
    if (parsed.type !== '2fa' || !parsed.uid || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

async function startServer(): Promise<void> {
  ensureDirs();
  const sessionSecret = getSessionSecret();
  loadDb();
  runScheduledBackupIfDue();
  setInterval(runScheduledBackupIfDue, 60 * 60 * 1000);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4mb' }));
  app.use(
    '/uploads/videos',
    express.static(UPLOAD_VIDEO_DIR, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );
  app.use(
    '/uploads',
    express.static(UPLOAD_IMAGE_DIR, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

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

  // Explicitly serve dynamic SEO crawler files in both dev and production
  app.get('/robots.txt', (_req: Request, res: Response) => {
    const db = loadDb();
    res.type('text/plain; charset=utf-8');
    if (db.settings.seo?.robotsTxt && db.settings.seo.robotsTxt.trim()) {
      res.send(db.settings.seo.robotsTxt);
      return;
    }
    res.sendFile(path.resolve(process.cwd(), 'public', 'robots.txt'));
  });

  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    const db = loadDb();
    res.type('application/xml; charset=utf-8');
    if (db.settings.seo?.sitemapEnabled === false) {
      res.status(404).send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');
      return;
    }
    const base = (db.settings.seo?.canonicalBase || 'https://sevensundayethiopia.onrender.com').replace(/\/+$/, '');
    const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const urls = [
      { loc: `${base}/`, priority: '1.0', changefreq: 'weekly' },
      { loc: `${base}/?page=products`, priority: '0.9', changefreq: 'weekly' },
      { loc: `${base}/?page=order`, priority: '0.8', changefreq: 'monthly' },
      { loc: `${base}/?page=blog`, priority: '0.8', changefreq: 'weekly' },
      { loc: `${base}/?page=about`, priority: '0.7', changefreq: 'monthly' },
      { loc: `${base}/?page=contact`, priority: '0.7', changefreq: 'monthly' },
      { loc: `${base}/?page=faq`, priority: '0.6', changefreq: 'monthly' },
      { loc: `${base}/?page=help-center`, priority: '0.6', changefreq: 'monthly' },
    ];
    const now = Date.now();
    for (const post of db.blogPosts) {
      if (post.published && post.status !== 'draft' && (!post.scheduledAt || new Date(post.scheduledAt).getTime() <= now)) {
        urls.push({ loc: `${base}/?page=blog-details&slug=${encodeURIComponent(post.slug)}`, priority: '0.7', changefreq: 'monthly' });
      }
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`)
      .join('\n')}\n</urlset>`;
    res.send(xml);
  });

  const attachUser = (req: Request & { currentUser?: AuthSessionUser | null }, _res: Response, next: NextFunction) => {
    const cookies = parseCookies(req.headers.cookie);
    const decoded = verifyToken(cookies[SESSION_COOKIE_NAME], sessionSecret);
    if (!decoded) {
      req.currentUser = null;
      next();
      return;
    }
    const db = loadDb();
    const dbUser = db.users.find((u) => u.id === decoded.id);
    if (!dbUser || dbUser.suspended) {
      req.currentUser = null;
      next();
      return;
    }
    const normalizedRole = normalizeAdminRole(dbUser.role) || 'customer';
    req.currentUser = {
      id: dbUser.id,
      fullName: dbUser.fullName,
      email: dbUser.email,
      phone: dbUser.phone,
      role: dbUser.role,
      normalizedRole,
      permissions: isAdminRole(dbUser.role) ? resolveUserPermissions(db, dbUser) : [],
      twoFactorEnabled: Boolean(dbUser.twoFactorEnabled),
      suspended: false,
    };
    next();
  };
  app.use(attachUser);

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

  // --- BLOG, FAQ, STAFF, VIDEOS, SERVICES, SECTIONS, ANALYTICS ---
  app.get('/api/blog', (_req: Request, res: Response) => {
    const db = loadDb();
    const now = Date.now();
    const posts = db.blogPosts.filter(
      (b) => b.published && b.status !== 'draft' && (!b.scheduledAt || new Date(b.scheduledAt).getTime() <= now)
    );
    res.json({ posts });
  });

  app.get('/api/blog/:slug', (req: Request, res: Response) => {
    const db = loadDb();
    const now = Date.now();
    const post = db.blogPosts.find(
      (b) =>
        b.slug === req.params.slug &&
        b.published &&
        b.status !== 'draft' &&
        (!b.scheduledAt || new Date(b.scheduledAt).getTime() <= now)
    );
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

  app.get('/api/services', (_req: Request, res: Response) => {
    const db = loadDb();
    const services = [...db.services].filter((s) => s.published).sort((a, b) => a.displayOrder - b.displayOrder);
    res.json({ services });
  });

  app.get('/api/sections', (_req: Request, res: Response) => {
    const db = loadDb();
    const sections = [...db.websiteSections].sort((a, b) => a.order - b.order);
    res.json({ sections });
  });

  app.post('/api/analytics/visit', createRateLimiter(30, 60_000), (_req: Request, res: Response) => {
    const db = loadDb();
    const today = new Date().toISOString().slice(0, 10);
    db.visitorStats.totalVisits = (db.visitorStats.totalVisits || 0) + 1;
    db.visitorStats.daily[today] = (db.visitorStats.daily[today] || 0) + 1;
    saveDb(db);
    res.json({ ok: true });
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
      appendNotification(
        freshDb,
        'order',
        `New Order ${orderReference}`,
        `${customerName} ordered ${snapshots.length} line item(s).`,
        'orders'
      );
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
    const isAdmin = isAdminRole(req.currentUser?.role);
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
    appendNotification(
      db,
      'inquiry',
      type === 'repair' ? 'New Repair Service Request' : 'New Customer Inquiry',
      `${name}: ${subject}`,
      'orders'
    );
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

  app.post('/api/auth/login', createRateLimiter(20, 60_000), (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    const clientIp = String(req.headers['x-forwarded-for'] || req.ip || 'local').split(',')[0].trim();
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 140);

    const logLoginAttempt = (success: boolean, roleLabel: string, reason: string) => {
      db.loginActivity.unshift({
        id: `log_${crypto.randomUUID().slice(0, 10)}`,
        email,
        role: roleLabel,
        success,
        ip: clientIp,
        userAgent,
        reason,
        createdAt: new Date().toISOString(),
      });
      if (db.loginActivity.length > 300) {
        db.loginActivity = db.loginActivity.slice(0, 300);
      }
    };

    if (user?.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      logLoginAttempt(false, user.role, 'Account temporarily locked after failed attempts');
      saveDb(db);
      res.status(423).json({ error: 'Account temporarily locked due to repeated failed attempts. Try again in 15 minutes.' });
      return;
    }

    if (!user || !verifyPassword(password, user.passwordHash)) {
      if (user) {
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
        if (user.failedLoginAttempts >= 5) {
          user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
          appendNotification(
            db,
            'security',
            'Login Lockout Triggered',
            `5 consecutive failed logins detected for ${email}. Account locked for 15 minutes.`,
            'security'
          );
        }
      }
      logLoginAttempt(false, user?.role || 'unknown', 'Invalid credentials');
      saveDb(db);
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (user.suspended) {
      logLoginAttempt(false, user.role, 'Suspended account login rejected');
      saveDb(db);
      res.status(403).json({ error: 'This account has been suspended. Contact the Super Administrator.' });
      return;
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = null;

    if (user.twoFactorEnabled && user.twoFactorSecret) {
      logLoginAttempt(true, user.role, 'Password verified; awaiting 2FA code');
      saveDb(db);
      res.json({
        requires2fa: true,
        pendingToken: signPending2faToken(user.id, sessionSecret),
      });
      return;
    }

    user.lastLoginAt = new Date().toISOString();
    logLoginAttempt(true, user.role, 'Signed in successfully');
    saveDb(db);

    const normalizedRole = normalizeAdminRole(user.role) || 'customer';
    const sessionUser: AuthSessionUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      normalizedRole,
      permissions: isAdminRole(user.role) ? resolveUserPermissions(db, user) : [],
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      suspended: false,
    };
    setSessionCookie(res, signToken(sessionUser, sessionSecret));
    res.json({ user: sessionUser });
  });

  app.post('/api/auth/verify-2fa', createRateLimiter(15, 60_000), (req: Request, res: Response) => {
    const pendingToken = String(req.body?.pendingToken ?? '');
    const code = String(req.body?.code ?? '').trim();
    const userId = verifyPending2faToken(pendingToken, sessionSecret);
    if (!userId) {
      res.status(401).json({ error: '2FA challenge expired. Please sign in again.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user || user.suspended || !user.twoFactorSecret) {
      res.status(403).json({ error: 'Account unavailable for 2FA verification.' });
      return;
    }

    let verified = verifyTotpCode(user.twoFactorSecret, code);
    if (!verified && Array.isArray(user.backupCodes)) {
      const normalizedCode = code.toUpperCase();
      const bIdx = user.backupCodes.indexOf(normalizedCode);
      if (bIdx !== -1) {
        verified = true;
        user.backupCodes.splice(bIdx, 1);
      }
    }

    if (!verified) {
      db.loginActivity.unshift({
        id: `log_${crypto.randomUUID().slice(0, 10)}`,
        email: user.email,
        role: user.role,
        success: false,
        ip: String(req.headers['x-forwarded-for'] || req.ip || 'local').split(',')[0].trim(),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 140),
        reason: 'Invalid 2FA verification code',
        createdAt: new Date().toISOString(),
      });
      saveDb(db);
      res.status(401).json({ error: 'Invalid 2FA verification or backup code.' });
      return;
    }

    user.lastLoginAt = new Date().toISOString();
    db.loginActivity.unshift({
      id: `log_${crypto.randomUUID().slice(0, 10)}`,
      email: user.email,
      role: user.role,
      success: true,
      ip: String(req.headers['x-forwarded-for'] || req.ip || 'local').split(',')[0].trim(),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 140),
      reason: 'Signed in with 2FA',
      createdAt: new Date().toISOString(),
    });
    saveDb(db);

    const normalizedRole = normalizeAdminRole(user.role) || 'customer';
    const sessionUser: AuthSessionUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      normalizedRole,
      permissions: isAdminRole(user.role) ? resolveUserPermissions(db, user) : [],
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      suspended: false,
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

  // --- ENTERPRISE PRIVATE ADMIN ROUTES ---
  app.use('/api/admin', createAdminRouter());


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
