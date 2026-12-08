import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type AdminRoleId =
  | 'super_admin'
  | 'administrator'
  | 'content_manager'
  | 'media_manager'
  | 'editor';

export type UserRole = 'customer' | 'admin' | AdminRoleId;

export interface CategoryRecord {
  id: string;
  slug: string;
  name: string;
  amharicName: string;
  englishName: string;
  description: string;
  image: string;
  displayOrder: number;
  enabled: boolean;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface ProductRecord {
  id: string;
  sku: string;
  categoryId: string;
  name: string;
  amharicName: string;
  size: string;
  priceEtb: number | null; // null => "Contact for Price"
  shortDescription: string;
  fullDescription: string;
  image: string;
  gallery?: string[];
  specifications?: ProductSpecification[];
  stockStatus: 'In Stock' | 'Made to Order' | 'Low Stock' | 'Out of Stock';
  stockQty: number;
  featured: boolean;
  enabled: boolean;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItemSnapshot {
  productId: string;
  sku: string;
  name: string;
  categoryName: string;
  size: string;
  quantity: number;
  unitPriceEtb: number | null;
  lineTotalEtb: number | null;
  image: string;
}

export interface OrderRecord {
  id: string;
  orderReference: string;
  userId: string | null;
  customerName: string;
  email: string;
  phone: string;
  deliveryAddress: string;
  deliveryPreference: string;
  additionalNotes: string;
  items: OrderItemSnapshot[];
  subtotalEtb: number | null;
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
  emailStatus: 'sent' | 'logged_no_smtp' | 'failed';
  createdAt: string;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  passwordHash: string;
  emailVerified: boolean;
  verificationToken: string | null;
  termsAcceptedAt: string;
  createdAt: string;
  suspended?: boolean;
  permissionsOverride?: string[];
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string | null;
  backupCodes?: string[];
  lastLoginAt?: string | null;
  failedLoginAttempts?: number;
  lockedUntil?: string | null;
}

export interface PasswordResetRecord {
  token: string;
  userId: string;
  email: string;
  expiresAt: string;
  used: boolean;
}

export interface BlogPostRecord {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  bannerImage: string;
  videoUrl?: string;
  category?: string;
  status?: 'published' | 'draft' | 'scheduled';
  scheduledAt?: string | null;
  seoTitle: string;
  seoDescription: string;
  published: boolean;
  publishedAt: string;
  updatedAt: string;
}

export interface StaffMemberRecord {
  id: string;
  slotNumber: number;
  name: string;
  title: string;
  phone: string;
  email: string;
  photo: string;
  displayOrder: number;
  published: boolean;
  isPlaceholder: boolean;
}

export interface FaqEntryRecord {
  id: string;
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  published: boolean;
}

export interface VideoDisplayRecord {
  id: string;
  title: string;
  caption: string;
  category: 'Introduction' | 'Manufacturing' | 'Product Demo' | 'Installation & Repair';
  videoUrl: string;
  isEmbed: boolean;
  posterImage: string;
  published: boolean;
  createdAt: string;
}

export interface NewsletterSubscriberRecord {
  id: string;
  name: string;
  email: string;
  consentGiven: boolean;
  consentTimestamp: string;
  subscribed: boolean;
  unsubscribeToken: string;
  unsubscribedAt: string | null;
}

export interface ContactSubmissionRecord {
  id: string;
  type: 'contact' | 'repair';
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface EmailLogRecord {
  id: string;
  recipient: string;
  subject: string;
  templateType: string;
  status: 'sent' | 'logged_no_smtp' | 'failed';
  detail: string;
  htmlBody: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface ServiceRecord {
  id: string;
  title: string;
  amharicTitle: string;
  shortDescription: string;
  fullDescription: string;
  category: string;
  image: string;
  videoUrl: string;
  ctaLabel: string;
  ctaPage: string;
  displayOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MediaItemRecord {
  id: string;
  title: string;
  description: string;
  altText: string;
  url: string;
  type: 'image' | 'video';
  mimeType: string;
  fileName: string;
  folder: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  tags: string[];
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MediaFolderRecord {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

export interface MediaGalleryRecord {
  id: string;
  name: string;
  description: string;
  mediaIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WebsiteSectionRecord {
  id: string;
  key: string;
  title: string;
  subtitle: string;
  type: 'builtin' | 'custom';
  visible: boolean;
  order: number;
  body?: string;
  image?: string;
  videoUrl?: string;
  ctaLabel?: string;
  ctaTarget?: string;
  bgTone?: 'white' | 'alt' | 'navy';
}

export interface WebsitePageRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  published: boolean;
  updatedAt: string;
}

export interface AdminRoleRecord {
  id: AdminRoleId;
  name: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
}

export interface AdminPermissionRecord {
  key: string;
  label: string;
  group: string;
  description: string;
}

export interface AdminNotificationRecord {
  id: string;
  type: 'order' | 'inquiry' | 'stock' | 'security' | 'system' | 'content';
  title: string;
  message: string;
  targetTab: string;
  read: boolean;
  createdAt: string;
}

export interface LoginActivityRecord {
  id: string;
  email: string;
  role: string;
  success: boolean;
  ip: string;
  userAgent: string;
  reason: string;
  createdAt: string;
}

export interface BackupRecord {
  id: string;
  fileName: string;
  type: 'manual' | 'scheduled' | 'pre_restore';
  sizeBytes: number;
  checksum: string;
  createdBy: string;
  includesDatabase: boolean;
  includesConfig: boolean;
  createdAt: string;
}

export interface VisitorStatsRecord {
  totalVisits: number;
  daily: Record<string, number>;
}

export interface CompanySettingsRecord {
  companyName: string;
  brandName: string;
  tagline: string;
  headline: string;
  heroSubtitle: string;
  heroBannerImage: string;
  logoUrl: string;
  phone: string;
  whatsapp: string;
  email: string;
  orderNotificationEmail: string;
  addressText: string;
  mapLat: string;
  mapLng: string;
  mapEmbedUrl: string;
  mapEmbedNote: string;
  supportStatement: string;
  allowGuestCheckout: boolean;
  repairBannerTitle: string;
  repairBannerPromo: string;
  repairDiscountEnabled: boolean;
  repairDiscountPercent: number;
  repairValidFrom: string;
  repairValidUntil: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    tiktok: string;
    youtube: string;
    twitter: string;
    telegram?: string;
    linkedin?: string;
  };
  appDownload: {
    androidApkUrl: string;
    playStoreUrl: string;
    iosAppStoreUrl: string;
    desktopInstallerUrl: string;
    statusMessage: string;
  };
  policies: {
    terms: string;
    privacy: string;
    cookies: string;
  };
  seo: {
    siteTitle: string;
    metaDescription: string;
    keywords?: string;
    canonicalBase: string;
    ogImage?: string;
    socialDescription?: string;
    googleSiteVerification?: string;
    googleAnalyticsId?: string;
    robotsTxt?: string;
    sitemapEnabled?: boolean;
    pageMeta?: Record<string, { title: string; description: string }>;
  };
  emailTemplates: {
    orderConfirmationNote: string;
    registrationNote: string;
    newsletterFooterNote: string;
  };
  homepage?: {
    heroCtaPrimaryLabel: string;
    heroCtaSecondaryLabel: string;
    heroCtaTertiaryLabel: string;
    featuredTitle: string;
    featuredSubtitle: string;
    promoBanners: Array<{ id: string; title: string; subtitle: string; image: string; categoryId: string }>;
  };
  about?: {
    profile: string;
    history: string;
    mission: string;
    vision: string;
    coreValues: string[];
    images: string[];
    showLeadership: boolean;
  };
  footer?: {
    description: string;
    logoUrl: string;
    copyrightText: string;
    newsletterTitle: string;
    newsletterDescription: string;
    quickLinks: Array<{ label: string; page: string }>;
  };
  appearance?: {
    primaryColor: string;
    secondaryColor: string;
    hoverColor: string;
    backgroundColor: string;
    altSurfaceColor: string;
    fontDisplay: string;
    fontBody: string;
    buttonStyle: 'rounded' | 'square' | 'pill';
    faviconUrl: string;
    navLinks: Array<{ id: string; page: string; label: string; visible: boolean; order: number }>;
  };
  operations?: {
    defaultLanguage: string;
    enabledLanguages: string[];
    currencyCode: string;
    currencyLabel: string;
    timezone: string;
    maintenanceMode: boolean;
    maintenanceMessage: string;
    backupSchedule: 'off' | 'daily' | 'weekly';
    lastScheduledBackupAt: string | null;
  };
}

export interface DatabaseSchema {
  categories: CategoryRecord[];
  products: ProductRecord[];
  orders: OrderRecord[];
  users: UserRecord[];
  passwordResets: PasswordResetRecord[];
  blogPosts: BlogPostRecord[];
  staff: StaffMemberRecord[];
  faqs: FaqEntryRecord[];
  videos: VideoDisplayRecord[];
  services: ServiceRecord[];
  mediaLibrary: MediaItemRecord[];
  mediaFolders: MediaFolderRecord[];
  mediaGalleries: MediaGalleryRecord[];
  websitePages: WebsitePageRecord[];
  websiteSections: WebsiteSectionRecord[];
  adminRoles: AdminRoleRecord[];
  adminPermissions: AdminPermissionRecord[];
  notifications: AdminNotificationRecord[];
  loginActivity: LoginActivityRecord[];
  backups: BackupRecord[];
  visitorStats: VisitorStatsRecord;
  subscribers: NewsletterSubscriberRecord[];
  contacts: ContactSubmissionRecord[];
  emailLogs: EmailLogRecord[];
  auditLogs: AuditLogRecord[];
  settings: CompanySettingsRecord;
}

export const STORAGE_ROOT = path.resolve(process.cwd(), 'storage');
export const BACKUP_DIR = path.join(STORAGE_ROOT, 'backups');
export const UPLOAD_IMAGE_DIR = path.resolve(process.cwd(), 'public/uploads');
export const UPLOAD_VIDEO_DIR = path.resolve(UPLOAD_IMAGE_DIR, 'videos');
const DB_PATH = path.join(STORAGE_ROOT, 'sevensunday.db.json');
const SECRET_PATH = path.join(STORAGE_ROOT, '.session-secret');

export function ensureDirs(): void {
  for (const dir of [STORAGE_ROOT, BACKUP_DIR, UPLOAD_IMAGE_DIR, UPLOAD_VIDEO_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

export function resolveSafeUploadPath(fileName: string): string {
  const safeName = path.basename(fileName);
  if (!safeName || safeName !== fileName) {
    throw new Error('Invalid upload file path');
  }
  const base = path.resolve(UPLOAD_IMAGE_DIR);
  const full = path.resolve(base, safeName);
  if (!full.startsWith(base + path.sep)) {
    throw new Error('Path traversal rejected');
  }
  return full;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function getSessionSecret(): string {
  ensureDirs();
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) {
    return process.env.SESSION_SECRET;
  }
  if (fs.existsSync(SECRET_PATH)) {
    const existing = fs.readFileSync(SECRET_PATH, 'utf-8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_PATH, generated, { mode: 0o600 });
  return generated;
}

function buildInitialCategories(): CategoryRecord[] {
  return [
    {
      id: 'cat-1',
      slug: 'mintaf-carpet',
      name: 'ምንጣፍ',
      amharicName: 'ምንጣፍ',
      englishName: 'Woven & Residential Carpets',
      description: 'Durable woven residential and reception carpets manufactured to Ethiopian household standards.',
      image: '/assets/aistudio/Symmetrical_Persian_Floral_Medallion_Rug_c4d73d93.png',
      displayOrder: 1,
      enabled: true,
    },
    {
      id: 'cat-2',
      slug: 'mesgeja',
      name: 'መስገጃ',
      amharicName: 'መስገጃ',
      englishName: 'Prayer & Majlis Mats',
      description: 'Cushioned geometric prayer carpets and hall runners suitable for homes and mosques.',
      image: '/assets/aistudio/Serene_Prayer_on_a_Teal_Islamic_Carpet_38c85b75.png',
      displayOrder: 2,
      enabled: true,
    },
    {
      id: 'cat-3',
      slug: 'aluminum-sheet',
      name: 'አልሙኒየም ሺት',
      amharicName: 'አልሙኒየም ሺት',
      englishName: 'Aluminum Foil & Roof Insulation Sheets',
      description: 'Reflective thermal insulation aluminum rolls engineered for roofing and industrial buildings.',
      image: '/assets/aistudio/almu-1_befc4049.webp',
      displayOrder: 3,
      enabled: true,
    },
    {
      id: 'cat-4',
      slug: 'mattresses',
      name: 'ፍራሽ — Mattresses',
      amharicName: 'ፍራሽ',
      englishName: 'Mattresses',
      description: 'High-density quilted foam and orthopedic mattresses for residential and hospitality use.',
      image: '/assets/aistudio/fom-prodcut_1_7ba28477.webp',
      displayOrder: 4,
      enabled: true,
    },
    {
      id: 'cat-5',
      slug: 'soundproof',
      name: 'ሳውንድ ፕሩፍ — Soundproof',
      amharicName: 'ሳውንድ ፕሩፍ',
      englishName: 'Soundproof',
      description: 'Acoustic isolation rolls, wall absorbers, and high-density sound dampening panels.',
      image: '/assets/aistudio/studio_1_6b523252.webp',
      displayOrder: 5,
      enabled: true,
    },
    {
      id: 'cat-6',
      slug: 'studio-material',
      name: 'የስቲዲዮ ማትሪልያ — Studio Material',
      amharicName: 'የስቲዲዮ ማትሪልያ',
      englishName: 'Studio Material',
      description: 'Professional recording studio acoustic panels, bass traps, and treated flooring finishes.',
      image: '/assets/aistudio/studio_-2_8e8ba578.webp',
      displayOrder: 6,
      enabled: true,
    },
    {
      id: 'cat-7',
      slug: 'tirase',
      name: 'ትራስ — Tirase',
      amharicName: 'ትራስ',
      englishName: 'Tirase',
      description: 'Ergonomic sleeping and decorative pillows — configurable sizing and pricing by administration.',
      image: '/assets/aistudio/trase_1_aebb5dc9.png',
      displayOrder: 7,
      enabled: true,
    },
    {
      id: 'cat-8',
      slug: 'konferete-berede-lebese',
      name: 'ኮንፈርት ብርድልብስ — Konferete berede lebese',
      amharicName: 'ኮንፈርት ብርድልብስ',
      englishName: 'Konferete berede lebese',
      description: 'Soft quilted comforters and warm blankets crafted for all-season comfort.',
      image: '/assets/aistudio/confort_2_bc01e740.png',
      displayOrder: 8,
      enabled: true,
    },
  ];
}

function buildInitialProducts(): ProductRecord[] {
  const now = new Date().toISOString();
  const products: ProductRecord[] = [];

  const cat1Images = [
    '/assets/aistudio/Symmetrical_Persian_Floral_Medallion_Rug_c4d73d93.png',
    '/assets/aistudio/Teal_Geometric_Floral_Tile_Rug_7c680469.png',
    '/assets/aistudio/Vibrant_Green_Floral_Border_Rug_051bfec2.png',
    '/assets/aistudio/Woodgrain_Floral_Medallion_Rug_41d5ffff.png',
    '/assets/aistudio/Symmetrical_Peach_Medallion_Persian_Rug_96847ce1.png',
    '/assets/aistudio/Vivid_Teal_Floral_Medallion_Carpet_da1edcd3.png',
    '/assets/aistudio/carpat-4_23d40b78.webp',
    '/assets/aistudio/carpat_6_975ca969.webp',
  ];
  const cat1Variants = [
    'Royal Medallion Edition',
    'Aegean Coffered Tile',
    'Emerald Botanical Border',
    'Woodgrain Sunburst Weave',
    'Peach Classic Salon',
    'Vivid Teal Geometric',
    'Heritage Sunflower Motif',
    'Executive Modular Series',
  ];

  const cat2Images = [
    '/assets/aistudio/Serene_Prayer_on_a_Teal_Islamic_Carpet_38c85b75.png',
    '/assets/aistudio/Serene_Prayer_Amidst_Geometric_Splendor_42c0a437.png',
    '/assets/aistudio/Luxurious_Blue_and_Gold_Islamic_Majlis_7cd89ba2.png',
    '/assets/aistudio/Premium_Majlis_Carpet_Gathering_fd0bbf28.png',
    '/assets/aistudio/carpat-11_188b6d9e.webp',
    '/assets/aistudio/carpat_9_0a9cc091.webp',
    '/assets/aistudio/IMG_1339__1__464057d2.webp',
    '/assets/aistudio/carpat-12_f6e0bc09.png',
  ];
  const cat2Variants = [
    'Teal Sanctuary Mat',
    'Geometric Mihrab Edition',
    'Royal Blue & Gold Majlis',
    'Grand Gathering Hall Roll',
    'Sapphire Arch Border',
    'Classic Ochre Medallion',
    'Soft Velvet Hall Runner',
    'Mosaic Sapphire Prayer',
  ];

  const cat3Images = [
    '/assets/aistudio/almu-1_befc4049.webp',
    '/assets/aistudio/almu-2_21b63f48.webp',
    '/assets/aistudio/almu-4_9ea20ca6.webp',
    '/assets/aistudio/roof-1_0491376a.jpeg',
    '/assets/aistudio/roof_-2_c3cdead6.jpeg',
    '/assets/aistudio/images__11__91cbf3fc.webp',
    '/assets/aistudio/images__6__e9b751fb.webp',
    '/assets/aistudio/images__7__75c90f53.jpeg',
  ];
  const cat3Variants = [
    'Single-Faced Foil Roll',
    'Warehouse Bulk Aluminum Roll',
    'Roof Truss Thermal Sheet',
    'Commercial Roof Barrier',
    'Heavy Duty Attic Shield',
    'Reflective Bubble Foil',
    'Double-Sided Radiant Roll',
    'Industrial Thermal Stack',
  ];

  const cat4Images = [
    '/assets/aistudio/fom-prodcut_1_7ba28477.webp',
    '/assets/aistudio/fom-prodcut_2_5f6e4748.webp',
    '/assets/aistudio/fom-prodcut_3_7f8d6f55.png',
    '/assets/aistudio/fom-rool_1_e9a28581.webp',
    '/assets/aistudio/frashe_cleanup_018e2b27.webp',
    '/assets/aistudio/IMG_1336__1__439eeb56.webp',
    '/assets/aistudio/IMG_1343_d86fc3eb.webp',
    '/assets/aistudio/stock_-1_669eeee0.webp',
  ];
  const cat4Variants = [
    'Quilted Orthopedic Core',
    'Hospitality Multi-Layer Stack',
    'Boutique Comfort Mattress',
    'High-Density Foam Core',
    'Sealed Quilted Top',
    'Wholesale Foam Batch A',
    'Commercial Warehouse Stack',
    'Standard Home Foam',
  ];

  const cat5Images = [
    '/assets/aistudio/studio_1_6b523252.webp',
    '/assets/aistudio/studio-4_b922af6b.webp',
    '/assets/aistudio/studio-5_e6a82f35.webp',
    '/assets/aistudio/images__5__c6df88d8.webp',
    '/assets/aistudio/fom_1_f0dce360.webp',
    '/assets/aistudio/Woven_Fabric_Roll_with_Red_Accents_658d2680.png',
    '/assets/aistudio/stock-2_cfd9ec31.webp',
    '/assets/aistudio/stock-3_076bd71d.png',
  ];
  const cat5Variants = [
    'Wall Acoustic Isolation Sheet',
    'Layered Felt Absorber Pack',
    'Charcoal Density Baffle',
    'Crimson Acoustic Underlay',
    'Multi-Density Foam Barrier',
    'Reinforced Red Acoustic Roll',
    'Timber-Look Acoustic Vinyl',
    'Neutral Slate Acoustic Roll',
  ];

  const cat6Images = [
    '/assets/aistudio/studio_-2_8e8ba578.webp',
    '/assets/aistudio/studio-3_ced66d30.webp',
    '/assets/aistudio/studio-4_b922af6b.webp',
    '/assets/aistudio/studio-5_e6a82f35.webp',
    '/assets/aistudio/studio_1_6b523252.webp',
    '/assets/aistudio/carpat_7_a34faf23.jpeg',
    '/assets/aistudio/carpet_2_7832134d.webp',
    '/assets/aistudio/Woven_Striped_Rug_Roll_Cutout_586acc2b.png',
  ];
  const cat6Variants = [
    'Mastering Room Wall Treatment',
    'Broadcast Ceiling Cloud Kit',
    'Colored Studio Felt Tiles',
    'Quad Charcoal Bass Traps',
    'Partition Sound Isolation',
    'Booth Acoustic Floor Tile',
    'Studio Wood-Tone Floor Cover',
    'Isolation Carpet Runner',
  ];

  // Category 1: ምንጣፍ (120 x 180, 00,000 birr)
  for (let i = 0; i < 8; i++) {
    products.push({
      id: `prod-c1-${i + 1}`,
      sku: `SS-C1-0${i + 1}`,
      categoryId: 'cat-1',
      name: `ምንጣፍ — ${cat1Variants[i]}`,
      amharicName: 'ምንጣፍ',
      size: '120 x 180',
      priceEtb: 0,
      shortDescription: `Sample listing: ${cat1Variants[i]} in standard 120 x 180 dimension (editable in Admin).`,
      fullDescription: `Seven Sunday ምንጣፍ (${cat1Variants[i]}) crafted for lasting interior wear resistance and vibrant motif retention. Standard initial dimension 120 x 180.`,
      image: cat1Images[i],
      stockStatus: 'In Stock',
      stockQty: 24 + i * 2,
      featured: false,
      enabled: true,
      isSample: i > 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Category 2: መስገጃ (120 x 180, 00,000 birr)
  for (let i = 0; i < 8; i++) {
    products.push({
      id: `prod-c2-${i + 1}`,
      sku: `SS-C2-0${i + 1}`,
      categoryId: 'cat-2',
      name: `መስገጃ — ${cat2Variants[i]}`,
      amharicName: 'መስገጃ',
      size: '120 x 180',
      priceEtb: 0,
      shortDescription: `Sample listing: ${cat2Variants[i]} cushioned prayer surface in 120 x 180.`,
      fullDescription: `Seven Sunday መስገጃ (${cat2Variants[i]}) engineered with plush underfoot support and anti-slip backing for prayer halls and homes.`,
      image: cat2Images[i],
      stockStatus: 'In Stock',
      stockQty: 30 + i,
      featured: false,
      enabled: true,
      isSample: i > 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Category 3: አልሙኒየም ሺት (120 x 180, 00,000 birr)
  for (let i = 0; i < 8; i++) {
    products.push({
      id: `prod-c3-${i + 1}`,
      sku: `SS-C3-0${i + 1}`,
      categoryId: 'cat-3',
      name: `አልሙኒየም ሺት — ${cat3Variants[i]}`,
      amharicName: 'አልሙኒየም ሺት',
      size: '120 x 180',
      priceEtb: 0,
      shortDescription: `Sample listing: ${cat3Variants[i]} reflective thermal barrier (120 x 180).`,
      fullDescription: `Seven Sunday አልሙኒየም ሺት (${cat3Variants[i]}) reduces radiant heat transfer in warehouses, roofs, and residential attics.`,
      image: cat3Images[i],
      stockStatus: 'In Stock',
      stockQty: 18 + i * 3,
      featured: false,
      enabled: true,
      isSample: i > 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Category 4: ፍራሽ — Mattresses (120 x 180, 00,000 birr)
  for (let i = 0; i < 8; i++) {
    products.push({
      id: `prod-c4-${i + 1}`,
      sku: `SS-C4-0${i + 1}`,
      categoryId: 'cat-4',
      name: `ፍራሽ — ${cat4Variants[i]}`,
      amharicName: 'ፍራሽ',
      size: '120 x 180',
      priceEtb: 0,
      shortDescription: `Sample listing: ${cat4Variants[i]} orthopedic mattress (120 x 180).`,
      fullDescription: `Seven Sunday ፍራሽ (${cat4Variants[i]}) manufactured with resilient high-density foam core and breathable quilted knit cover.`,
      image: cat4Images[i],
      stockStatus: i === 6 ? 'Low Stock' : 'In Stock',
      stockQty: i === 6 ? 4 : 15 + i * 2,
      featured: false,
      enabled: true,
      isSample: i > 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Category 5: ሳውንድ ፕሩፍ — Soundproof (120 x 180, 9000 birr)
  for (let i = 0; i < 8; i++) {
    products.push({
      id: `prod-c5-${i + 1}`,
      sku: `SS-C5-0${i + 1}`,
      categoryId: 'cat-5',
      name: `ሳውንድ ፕሩፍ / Soundproof — ${cat5Variants[i]}`,
      amharicName: 'ሳውንድ ፕሩፍ',
      size: '120 x 180',
      priceEtb: 9000,
      shortDescription: `Sample listing: ${cat5Variants[i]} acoustic barrier (120 x 180).`,
      fullDescription: `Seven Sunday ሳውንድ ፕሩፍ (${cat5Variants[i]}) dampens room echo and airborne noise transmission for commercial and studio spaces.`,
      image: cat5Images[i],
      stockStatus: 'In Stock',
      stockQty: 22 + i,
      featured: false,
      enabled: true,
      isSample: i > 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Category 6: የስቲዲዮ ማትሪልያ — Studio Material (200 x 200, 18000 birr)
  for (let i = 0; i < 8; i++) {
    products.push({
      id: `prod-c6-${i + 1}`,
      sku: `SS-C6-0${i + 1}`,
      categoryId: 'cat-6',
      name: `የስቲዲዮ ማትሪልያ / Studio Material — ${cat6Variants[i]}`,
      amharicName: 'የስቲዲዮ ማትሪልያ',
      size: '200 x 200',
      priceEtb: 18000,
      shortDescription: `Sample listing: ${cat6Variants[i]} studio acoustic finish (200 x 200).`,
      fullDescription: `Seven Sunday የስቲዲዮ ማትሪልያ (${cat6Variants[i]}) engineered for podcast booths, music studios, and broadcast control rooms.`,
      image: cat6Images[i],
      stockStatus: 'In Stock',
      stockQty: 14 + i,
      featured: false,
      enabled: true,
      isSample: i > 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Category 7: ትራስ — Tirase (8 listings, Contact for Price & Admin-editable size, 4 featured)
  const tiraseVariants = [
    'Ergonomic Memory Pillow',
    'Soft Fiberfill Standard',
    'Hotel Suite Bolster',
    'Orthopedic Neck Support',
    'Quilted Cotton Cover Pillow',
    'Majlis Cushion Insert',
    'Travel & Lounge Cushion',
    'Executive Bedroom Pack',
  ];
  const tiraseImages = [
    '/assets/aistudio/trase_1_aebb5dc9.png',
    '/assets/aistudio/trase_8ca26266.png',
  ];
  for (let i = 0; i < 8; i++) {
    products.push({
      id: `prod-c7-${i + 1}`,
      sku: `SS-C7-0${i + 1}`,
      categoryId: 'cat-7',
      name: `ትራስ — ${tiraseVariants[i]}`,
      amharicName: 'ትራስ',
      size: 'Configurable (Admin)',
      priceEtb: null,
      shortDescription: `Sample Tirase listing: ${tiraseVariants[i]}. Price and exact size are configured by administration.`,
      fullDescription: `Seven Sunday ትራስ (${tiraseVariants[i]}). Submit an order inquiry or contact our showroom for current wholesale and retail pricing.`,
      image: tiraseImages[i % tiraseImages.length],
      stockStatus: 'Made to Order',
      stockQty: 0,
      featured: i < 4, // 4 featured from Tirase
      enabled: true,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Category 8: ኮንፈርት ብርድልብስ — Konferete berede lebese (8 listings, Contact for Price & Admin-editable size, 4 featured)
  const comforterVariants = [
    'All-Season Quilted Comforter',
    'Royal Navy Microfiber Set',
    'Heavy Winter Warmth Blanket',
    'Soft Cotton Blend Duvet',
    'Family Double Layer Blanket',
    'Hospitality White Comforter',
    'Jacquard Woven Bedspread',
    'Guest Room Luxury Throw',
  ];
  const comforterImages = [
    '/assets/aistudio/confort_2_bc01e740.png',
    '/assets/aistudio/confort_1_6ffbf3de.png',
    '/assets/aistudio/cmfort_dd21a67e.png',
  ];
  for (let i = 0; i < 8; i++) {
    products.push({
      id: `prod-c8-${i + 1}`,
      sku: `SS-C8-0${i + 1}`,
      categoryId: 'cat-8',
      name: `ኮንፈርት ብርድልብስ — ${comforterVariants[i]}`,
      amharicName: 'ኮንፈርት ብርድልብስ',
      size: 'Configurable (Admin)',
      priceEtb: null,
      shortDescription: `Sample Konferete berede lebese listing: ${comforterVariants[i]}. Price and size editable in Admin.`,
      fullDescription: `Seven Sunday ኮንፈርት ብርድልብስ (${comforterVariants[i]}). Request a quote or place a custom order request for sizing and pricing confirmation.`,
      image: comforterImages[i % comforterImages.length],
      stockStatus: 'Made to Order',
      stockQty: 0,
      featured: i < 4, // 4 featured from Comforters => Total 8 featured products!
      enabled: true,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  return products;
}

function buildDefaultAdminPermissions(): AdminPermissionRecord[] {
  return [
    { key: 'overview.view', label: 'View Dashboard Overview', group: 'Dashboard', description: 'Access KPI summary, visitor charts, and operational feeds' },
    { key: 'orders.manage', label: 'Manage Orders & Customers', group: 'Commerce', description: 'View customer orders, update fulfillment status, export CSV' },
    { key: 'products.write', label: 'Create & Edit Products', group: 'Catalog', description: 'Manage product names, prices, specs, galleries, and stock' },
    { key: 'products.delete', label: 'Delete Products', group: 'Catalog', description: 'Remove product listings from the storefront catalog' },
    { key: 'categories.write', label: 'Manage Categories', group: 'Catalog', description: 'Add, rename, reorder, and enable/disable product categories' },
    { key: 'services.write', label: 'Manage Services', group: 'Content', description: 'Create, edit, publish, and remove company services' },
    { key: 'blog.write', label: 'Write & Edit Blog Articles', group: 'Content', description: 'Create drafts, edit articles, and attach images/videos' },
    { key: 'blog.publish', label: 'Publish / Schedule Articles', group: 'Content', description: 'Publish, unpublish, schedule, and delete blog posts' },
    { key: 'content.write', label: 'Edit Website Pages & Sections', group: 'Content', description: 'Edit Homepage, About Us, Contact, FAQ, and Footer content' },
    { key: 'media.read', label: 'Browse Media Library', group: 'Media', description: 'Search, preview, and select files from the Media Center' },
    { key: 'media.write', label: 'Upload & Edit Media', group: 'Media', description: 'Upload images/videos, crop, resize, rotate, compress, and manage folders/galleries' },
    { key: 'media.delete', label: 'Delete Media Files', group: 'Media', description: 'Permanently delete uploaded media library files' },
    { key: 'appearance.write', label: 'Customize Live Appearance', group: 'Appearance', description: 'Edit branding, colors, fonts, navigation, section order, and preview' },
    { key: 'seo.write', label: 'Manage SEO & Sitemaps', group: 'SEO & Config', description: 'Configure titles, meta tags, Open Graph, robots.txt, and sitemap' },
    { key: 'settings.write', label: 'Manage Website Settings', group: 'SEO & Config', description: 'Configure company contact info, policies, language, currency, maintenance mode' },
    { key: 'marketing.manage', label: 'Newsletter & Email Logs', group: 'Communications', description: 'Send newsletter campaigns and review email logs' },
    { key: 'backups.manage', label: 'Manage Backups', group: 'System & Security', description: 'Create and download backups and configure automatic backup schedule' },
    { key: 'backups.restore', label: 'Restore Backups', group: 'System & Security', description: 'Restore system database & configuration from saved backup' },
    { key: 'admins.manage', label: 'Manage Administrators & Roles', group: 'System & Security', description: 'Create/suspend admins, assign roles, reset passwords, manage RBAC' },
    { key: 'security.view', label: 'View Security & Audit Logs', group: 'System & Security', description: 'Inspect login attempts, 2FA status, and audit trail' },
  ];
}

function buildDefaultAdminRoles(): AdminRoleRecord[] {
  const allKeys = buildDefaultAdminPermissions().map((p) => p.key);
  return [
    {
      id: 'super_admin',
      name: 'Super Administrator',
      description: 'Full unrestricted control over administrators, RBAC, security, backups, live customization, and all content.',
      permissions: allKeys,
      isSystem: true,
    },
    {
      id: 'administrator',
      name: 'Administrator',
      description: 'Full operational management across orders, catalog, content, media, SEO, appearance, and backups.',
      permissions: allKeys.filter((k) => k !== 'admins.manage' && k !== 'backups.restore'),
      isSystem: true,
    },
    {
      id: 'content_manager',
      name: 'Content Manager',
      description: 'Manages homepage, about us, services, products, categories, blog articles, FAQs, and SEO.',
      permissions: [
        'overview.view',
        'orders.manage',
        'products.write',
        'categories.write',
        'services.write',
        'blog.write',
        'blog.publish',
        'content.write',
        'media.read',
        'media.write',
        'seo.write',
        'marketing.manage',
      ],
      isSystem: true,
    },
    {
      id: 'media_manager',
      name: 'Media Manager',
      description: 'Manages the Media Management Center, folders, image editing, galleries, and video showcase.',
      permissions: ['overview.view', 'media.read', 'media.write', 'media.delete', 'blog.write'],
      isSystem: true,
    },
    {
      id: 'editor',
      name: 'Editor',
      description: 'Edits drafts, product descriptions, services, FAQs, and selects approved media assets.',
      permissions: ['overview.view', 'products.write', 'services.write', 'blog.write', 'content.write', 'media.read'],
      isSystem: true,
    },
  ];
}

function buildInitialServices(now: string): ServiceRecord[] {
  return [
    {
      id: 'srv-1',
      title: 'Carpet & Majlis Custom Sizing',
      amharicTitle: 'የምንጣፍ እና መስገጃ ልኬት',
      shortDescription: 'Tailored residential, hotel, and mosque carpet roll cutting and binding across Ethiopia.',
      fullDescription: 'Our manufacturing team cuts, binds, and finishes ምንጣፍ and መስገጃ collections to match exact hall and living room blueprints.',
      category: 'Manufacturing',
      image: '/assets/aistudio/Luxurious_Blue_and_Gold_Islamic_Majlis_7cd89ba2.png',
      videoUrl: '/assets/aistudio/1130_95a2670f.mp4',
      ctaLabel: 'Explore Carpets',
      ctaPage: 'products',
      displayOrder: 1,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'srv-2',
      title: 'Studio & Acoustic Soundproofing',
      amharicTitle: 'የስቲዲዮ እና ሳውንድ ፕሩፍ አገልግሎት',
      shortDescription: 'Acoustic isolation consultation and supply for recording studios, offices, and sanctuaries.',
      fullDescription: 'We supply high-density ሳውንድ ፕሩፍ barriers and 200 x 200 የስቲዲዮ ማትሪልያ panels engineered for clear broadcast acoustics.',
      category: 'Acoustic Solutions',
      image: '/assets/aistudio/studio_-2_8e8ba578.webp',
      videoUrl: '',
      ctaLabel: 'Request Acoustic Quote',
      ctaPage: 'contact',
      displayOrder: 2,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'srv-3',
      title: 'Carpet & Mattress Repair Service',
      amharicTitle: 'የምንጣፍ እና ፍራሽ ጥገና አገልግሎት',
      shortDescription: 'Professional carpet re-edging, mattress reconditioning, and insulation maintenance.',
      fullDescription: 'Keep your existing investments performing with Seven Sunday Ethiopia repair and reconditioning assessments.',
      category: 'Repair & Maintenance',
      image: '/assets/aistudio/fom-prodcut_1_7ba28477.webp',
      videoUrl: '',
      ctaLabel: 'Book Repair Service',
      ctaPage: 'contact',
      displayOrder: 3,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'srv-4',
      title: 'Wholesale & Contractor Supply',
      amharicTitle: 'የጅምላ እና የግንባታ አቅርቦት',
      shortDescription: 'Direct factory pricing and coordinated logistics for retailers, builders, and hospitality groups.',
      fullDescription: 'Volume supply of አልሙኒየም ሺት thermal insulation, mattresses, pillows, and comforters with reliable Ethiopian dispatch.',
      category: 'Wholesale',
      image: '/assets/aistudio/roof-1_0491376a.jpeg',
      videoUrl: '',
      ctaLabel: 'Submit Bulk Order',
      ctaPage: 'order',
      displayOrder: 4,
      published: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function buildInitialWebsitePages(now: string): WebsitePageRecord[] {
  return [
    { id: 'home', slug: '/', title: 'Homepage', subtitle: 'Main storefront, categories, featured comfort items, showcase video & map', published: true, updatedAt: now },
    { id: 'about', slug: '/?page=about', title: 'About Us', subtitle: 'Company profile, history, mission, vision & core values', published: true, updatedAt: now },
    { id: 'contact', slug: '/?page=contact', title: 'Contact & Repair', subtitle: 'Phone, WhatsApp, email, Google Map & repair inquiry desk', published: true, updatedAt: now },
    { id: 'footer', slug: '#footer', title: 'Website Footer', subtitle: 'Footer bio, quick links, contact details & copyright', published: true, updatedAt: now },
  ];
}

function buildInitialWebsiteSections(): WebsiteSectionRecord[] {
  return [
    { id: 'sec-hero', key: 'hero', title: 'Main Hero Banner', subtitle: 'Headline, value proposition, CTA buttons & hero media', type: 'builtin', visible: true, order: 1 },
    { id: 'sec-categories', key: 'categories', title: 'Product Categories (8 Collections)', subtitle: 'Grid showcase of all 8 product categories', type: 'builtin', visible: true, order: 2 },
    { id: 'sec-featured', key: 'featured', title: 'Featured Products', subtitle: 'Handpicked Tirase & Konferete berede lebese highlights', type: 'builtin', visible: true, order: 3 },
    { id: 'sec-videos', key: 'videos', title: 'Manufacturing & Product Showcase Video', subtitle: 'Featured showcase video display player', type: 'builtin', visible: true, order: 4 },
    { id: 'sec-benefits', key: 'benefits', title: 'Services & Benefits (Why Partner With Us)', subtitle: '8 customer service & quality advantages', type: 'builtin', visible: true, order: 5 },
    { id: 'sec-repair', key: 'repair_banner', title: 'Repair Service Promotional Banner', subtitle: 'Highlight repair & reconditioning service', type: 'builtin', visible: true, order: 6 },
    { id: 'sec-promos', key: 'promo_banners', title: 'Promotional Collection Banners', subtitle: '3 featured collection visual cards', type: 'builtin', visible: true, order: 7 },
    { id: 'sec-blog', key: 'blog', title: 'Latest Insights & Case Studies', subtitle: 'Recent published articles preview', type: 'builtin', visible: true, order: 8 },
    { id: 'sec-app', key: 'app_download', title: 'Mobile App & PWA Installation', subtitle: 'Direct install prompt for Android, iOS & Desktop', type: 'builtin', visible: true, order: 9 },
    { id: 'sec-newsletter', key: 'newsletter', title: 'Newsletter Subscription', subtitle: 'Consented email subscription form', type: 'builtin', visible: true, order: 10 },
    { id: 'sec-map', key: 'location_map', title: 'Company Location & Google Map', subtitle: 'Interactive map pin and direct showroom contact', type: 'builtin', visible: true, order: 11 },
  ];
}

function buildDefaultFolders(now: string): MediaFolderRecord[] {
  return [
    { id: 'fld-general', name: 'General Assets', slug: 'general', createdAt: now },
    { id: 'fld-branding', name: 'Branding & Logos', slug: 'branding', createdAt: now },
    { id: 'fld-products', name: 'Products & Catalog', slug: 'products', createdAt: now },
    { id: 'fld-videos', name: 'Videos & Showcases', slug: 'videos', createdAt: now },
    { id: 'fld-blog', name: 'Blog & Services', slug: 'blog', createdAt: now },
  ];
}

export function scanExistingAssetsIntoMediaLibrary(existing: MediaItemRecord[], now: string): MediaItemRecord[] {
  const byUrl = new Map<string, MediaItemRecord>(existing.map((m) => [m.url, m]));
  const result = [...existing];
  const dirs: Array<{ dirPath: string; urlPrefix: string }> = [
    { dirPath: path.resolve(process.cwd(), 'public/assets/aistudio'), urlPrefix: '/assets/aistudio' },
    { dirPath: UPLOAD_IMAGE_DIR, urlPrefix: '/uploads' },
    { dirPath: UPLOAD_VIDEO_DIR, urlPrefix: '/uploads/videos' },
  ];

  const inferFolder = (name: string, isVideo: boolean): string => {
    const low = name.toLowerCase();
    if (isVideo) return 'videos';
    if (low.includes('logo') || low.includes('icon') || low.includes('branding') || low.includes('asset-3') || low.includes('barannd')) {
      return 'branding';
    }
    return 'products';
  };

  const inferMime = (ext: string): string => {
    switch (ext) {
      case '.png': return 'image/png';
      case '.jpg':
      case '.jpeg': return 'image/jpeg';
      case '.webp': return 'image/webp';
      case '.gif': return 'image/gif';
      case '.svg': return 'image/svg+xml';
      case '.mp4': return 'video/mp4';
      case '.webm': return 'video/webm';
      default: return 'application/octet-stream';
    }
  };

  for (const { dirPath, urlPrefix } of dirs) {
    if (!fs.existsSync(dirPath)) continue;
    for (const entry of fs.readdirSync(dirPath)) {
      const fullPath = path.join(dirPath, entry);
      let stat: fs.Stats;
      try {
        stat = fs.statSync(fullPath);
      } catch {
        continue;
      }
      if (!stat.isFile()) continue;
      const ext = path.extname(entry).toLowerCase();
      const isVideo = ext === '.mp4' || ext === '.webm';
      const isImage = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'].includes(ext);
      if (!isVideo && !isImage) continue;

      const url = `${urlPrefix}/${entry}`;
      if (byUrl.has(url)) continue;

      const cleanTitle = entry
        .replace(/\.[^.]+$/, '')
        .replace(/_[a-f0-9]{8}$/i, '')
        .replace(/[_-]+/g, ' ')
        .trim();

      const item: MediaItemRecord = {
        id: `med_${crypto.createHash('md5').update(url).digest('hex').slice(0, 10)}`,
        title: cleanTitle || entry,
        description: `Company asset (${entry})`,
        altText: cleanTitle || 'Seven Sunday Ethiopia asset',
        url,
        type: isVideo ? 'video' : 'image',
        mimeType: inferMime(ext),
        fileName: entry,
        folder: inferFolder(entry, isVideo),
        sizeBytes: stat.size,
        tags: [isVideo ? 'video' : 'image'],
        uploadedBy: 'system',
        createdAt: stat.mtime.toISOString() || now,
        updatedAt: now,
      };
      byUrl.set(url, item);
      result.push(item);
    }
  }
  return result;
}

function createInitialDb(): DatabaseSchema {
  const now = new Date().toISOString();
  const initialSettings: CompanySettingsRecord = {
    companyName: 'Seven Sunday Manufacturing & Trading PLC',
    brandName: 'Seven Sunday Ethiopia',
    tagline: 'The Home of Quality Product',
    headline: 'Build an Business with seven Sunday',
    heroSubtitle:
      'A dedicated Ethiopian manufacturing and trading partner supplying carpets, prayer mats, aluminum insulation sheets, mattresses, acoustic soundproofing, studio materials, pillows, and comforters.',
    heroBannerImage: '/assets/aistudio/Asset-3_3845e79a.jpg',
    logoUrl: '/assets/aistudio/Seven_Sunday_Logo_2_desktop_addf2fa7.png',
    phone: '+251-933-77-77-71',
    whatsapp: '+251-933-77-77-71',
    email: 'sevensunday@gmail.com',
    orderNotificationEmail: 'sevensunday@gmail.com',
    addressText: 'Company street address pending verification (configurable in Admin Settings)',
    mapLat: '9.035406',
    mapLng: '38.643268',
    mapEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m21!1m12!1m3!1d3940.310534619984!2d38.64069307406709!3d9.035411288890602!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!4m6!3e6!4m0!4m3!3m2!1d9.035406!2d38.643268!5e0!3m2!1sen!2set!4v1793796105285!5m2!1sen!2set',
    mapEmbedNote: 'Addis Ababa, Ethiopia — Official Seven Sunday Ethiopia Map Pin',
    supportStatement: 'Online & phone assistance during business hours (configurable in Admin).',
    allowGuestCheckout: true,
    repairBannerTitle: 'Repair service',
    repairBannerPromo: '70% off for you',
    repairDiscountEnabled: false,
    repairDiscountPercent: 70,
    repairValidFrom: '',
    repairValidUntil: '',
    socialLinks: {
      facebook: '',
      instagram: '',
      tiktok: '',
      youtube: '',
      twitter: '',
      telegram: '',
      linkedin: '',
    },
    appDownload: {
      androidApkUrl: '',
      playStoreUrl: '',
      iosAppStoreUrl: '',
      desktopInstallerUrl: '',
      statusMessage: 'Native mobile & desktop packages coming soon. Install our Progressive Web App (PWA) directly below.',
    },
    policies: {
      terms:
        '[DRAFT — REQUIRES COMPANY REVIEW BEFORE PUBLICATION]\n\nThese Terms & Conditions govern orders and inquiries placed through Seven Sunday Manufacturing & Trading PLC. Product pricing in ETB and dimensions are confirmed prior to final dispatch.',
      privacy:
        '[DRAFT — REQUIRES COMPANY REVIEW BEFORE PUBLICATION]\n\nSeven Sunday Manufacturing & Trading PLC collects customer contact and delivery details solely to process orders, respond to inquiries, and manage requested accounts. Private customer addresses are never shared publicly.',
      cookies:
        '[DRAFT — REQUIRES COMPANY REVIEW BEFORE PUBLICATION]\n\nEssential cookies are used to maintain authenticated sessions, language preference, theme selection, and basket state.',
    },
    seo: {
      siteTitle: '7Sunday Meet | Seven Sunday Ethiopia Official Website',
      metaDescription:
        'Welcome to Seven Sunday Ethiopia. Discover our manufacturing and trading business, products, customer services, online ordering and 7Sunday Meet communication platform.',
      keywords:
        '7Sunday Meet, Seven Sunday Ethiopia, Seven Sunday Manufacturing and Trading PLC, Seven Sunday Products, Ethiopia Manufacturing, Ethiopia Trading',
      canonicalBase: 'https://sevensundayethiopia.onrender.com',
      ogImage: '/assets/aistudio/Asset-3_3845e79a.jpg',
      socialDescription:
        'Welcome to Seven Sunday Ethiopia. Discover our manufacturing and trading business, products, customer services, online ordering and 7Sunday Meet communication platform.',
      googleSiteVerification: 'Sq2EV1cNL7zEDfamvyFshrGVL9_QPsgcrWrvKqNXjW0',
      googleAnalyticsId: '',
      robotsTxt:
        'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /employee/\nDisallow: /customer/dashboard/\nDisallow: /api/\n\nSitemap: https://sevensundayethiopia.onrender.com/sitemap.xml\n',
      sitemapEnabled: true,
      pageMeta: {
        home: {
          title: '7Sunday Meet | Seven Sunday Ethiopia Official Website',
          description:
            'Welcome to Seven Sunday Ethiopia. Discover our manufacturing and trading business, products, customer services, online ordering and 7Sunday Meet communication platform.',
        },
        products: {
          title: 'Products Catalog | Seven Sunday Ethiopia',
          description: 'Explore carpets, prayer mats, aluminum sheets, mattresses, acoustic soundproofing, studio materials, pillows, and comforters.',
        },
        order: {
          title: 'Online Ordering | Seven Sunday Ethiopia',
          description: 'Submit wholesale or retail orders directly to Seven Sunday Manufacturing & Trading PLC.',
        },
        blog: {
          title: 'Latest Insights & Stories | Seven Sunday Ethiopia',
          description: 'Guides, architectural case studies, and material care insights from Seven Sunday Ethiopia.',
        },
        about: {
          title: 'About Us | Seven Sunday Manufacturing & Trading PLC',
          description: 'Learn about Seven Sunday Manufacturing & Trading PLC — The Home of Quality Product in Ethiopia.',
        },
        contact: {
          title: 'Contact & Service Support | Seven Sunday Ethiopia',
          description: 'Contact Seven Sunday Ethiopia by phone, WhatsApp, email, or visit our showroom location.',
        },
      },
    },
    emailTemplates: {
      orderConfirmationNote: 'Thank you for ordering with Seven Sunday Ethiopia. Keep your Order Reference for tracking.',
      registrationNote: 'Welcome to Seven Sunday Manufacturing & Trading PLC.',
      newsletterFooterNote: 'You received this email because you subscribed with explicit consent at Seven Sunday Ethiopia.',
    },
    homepage: {
      heroCtaPrimaryLabel: 'Explore Products',
      heroCtaSecondaryLabel: 'Order Now',
      heroCtaTertiaryLabel: 'Learn About Us',
      featuredTitle: 'Featured Products',
      featuredSubtitle: 'Handpicked bedding and comfort essentials — Tirase & Konferete berede lebese.',
      promoBanners: [
        {
          id: 'promo-1',
          title: 'Buy quality for life get more',
          subtitle: 'ምንጣፍ & መስገጃ Collections — Built for Homes, Hotels & Mosques',
          image: '/assets/aistudio/carpat_5_baa57872.jpeg',
          categoryId: 'cat-1',
        },
        {
          id: 'promo-2',
          title: 'Buy quality for life get more',
          subtitle: 'ፍራሽ — Mattresses & Bedroom Comfort Engineered for Rest',
          image: '/assets/aistudio/fom_1_f0dce360.webp',
          categoryId: 'cat-4',
        },
        {
          id: 'promo-3',
          title: 'Buy quality for life get more',
          subtitle: 'ሳውንድ ፕሩፍ & የስቲዲዮ ማትሪልያ — Professional Studio Acoustic Solutions',
          image: '/assets/aistudio/studio_1_6b523252.webp',
          categoryId: 'cat-5',
        },
      ],
    },
    about: {
      profile:
        'Seven Sunday Ethiopia operates as a full-scale manufacturing and trading enterprise serving Ethiopian homes, hospitality groups, acoustic studios, construction contractors, and commercial resellers.',
      history:
        'Established to supply dependable Ethiopian-made carpets, bedding, acoustic panels, and thermal roofing insulation, Seven Sunday Manufacturing & Trading PLC continues to expand its production and direct service network across Addis Ababa and regional markets.',
      mission:
        'Deliver durable, transparently priced manufacturing and trading products backed by responsive Ethiopian customer support and nationwide order coordination.',
      vision:
        'To be Ethiopia’s most trusted industrial and household comfort partner under The Home of Quality Product standard.',
      coreValues: [
        'Verified manufacturing consistency and material durability',
        'Honest sizing and transparent ETB & wholesale quotation',
        'Responsive 24/7 customer communication and after-sales repair',
        'Long-term partnerships with Ethiopian builders, retailers, and households',
      ],
      images: [
        '/assets/aistudio/Asset-3_3845e79a.jpg',
        '/assets/aistudio/Luxurious_Blue_and_Gold_Islamic_Majlis_7cd89ba2.png',
        '/assets/aistudio/studio_-2_8e8ba578.webp',
      ],
      showLeadership: false,
    },
    footer: {
      description:
        'Quality carpets, prayer mats, aluminum insulation sheets, mattresses, soundproofing, studio materials, pillows, and comforters.',
      logoUrl: '/assets/aistudio/Seven_Sunday_Logo_2_desktop_addf2fa7.png',
      copyrightText: 'Seven Sunday Manufacturing & Trading PLC. All rights reserved.',
      newsletterTitle: 'Newsletter Preferences',
      newsletterDescription: 'Need to opt out from product and promotion emails?',
      quickLinks: [
        { label: 'Products', page: 'products' },
        { label: 'Order Page', page: 'order' },
        { label: 'Blog & Studies', page: 'blog' },
        { label: 'About Us', page: 'about' },
        { label: 'FAQ', page: 'faq' },
        { label: 'Help Center', page: 'help-center' },
        { label: 'Terms & Conditions', page: 'terms' },
        { label: 'Privacy Policy', page: 'privacy' },
        { label: 'Cookie Policy', page: 'cookies' },
        { label: 'Contact & Map', page: 'contact' },
      ],
    },
    appearance: {
      primaryColor: '#293858',
      secondaryColor: '#1178B9',
      hoverColor: '#0D6096',
      backgroundColor: '#FFFFFF',
      altSurfaceColor: '#F3F5F8',
      fontDisplay: 'Plus Jakarta Sans',
      fontBody: 'Public Sans',
      buttonStyle: 'rounded',
      faviconUrl: '/assets/aistudio/Seven_Sunday_app_icon_e967a609.png',
      navLinks: [
        { id: 'nav-home', page: 'home', label: 'Home', visible: true, order: 1 },
        { id: 'nav-products', page: 'products', label: 'Products', visible: true, order: 2 },
        { id: 'nav-order', page: 'order', label: 'Order', visible: true, order: 3 },
        { id: 'nav-blog', page: 'blog', label: 'Blog', visible: true, order: 4 },
        { id: 'nav-about', page: 'about', label: 'About', visible: true, order: 5 },
        { id: 'nav-contact', page: 'contact', label: 'Contact', visible: true, order: 6 },
        { id: 'nav-faq', page: 'faq', label: 'FAQ', visible: true, order: 7 },
        { id: 'nav-help', page: 'help-center', label: 'Help Center', visible: true, order: 8 },
      ],
    },
    operations: {
      defaultLanguage: 'en',
      enabledLanguages: ['en', 'am', 'om', 'so', 'sw', 'zh'],
      currencyCode: 'ETB',
      currencyLabel: 'birr',
      timezone: 'Africa/Addis_Ababa',
      maintenanceMode: false,
      maintenanceMessage: 'Seven Sunday Ethiopia is performing scheduled system updates. Please check back shortly or contact +251-933-77-77-71.',
      backupSchedule: 'daily',
      lastScheduledBackupAt: null,
    },
  };

  return {
    categories: buildInitialCategories(),
    products: buildInitialProducts(),
    orders: [],
    users: [
      {
        id: 'usr_admin_ss',
        fullName: 'koda gdalya (Admin)',
        email: 'kamilshure07@gmail.com',
        phone: '+251-933-77-77-71',
        role: 'super_admin',
        passwordHash: hashPassword('754747@kam'),
        emailVerified: true,
        verificationToken: null,
        termsAcceptedAt: now,
        createdAt: now,
        suspended: false,
        permissionsOverride: [],
        twoFactorEnabled: false,
        twoFactorSecret: null,
        backupCodes: [],
        lastLoginAt: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
      {
        id: 'usr_cust_ss',
        fullName: 'Abebe Bikila',
        email: 'customer@sevensunday.et',
        phone: '+251911000000',
        role: 'customer',
        passwordHash: hashPassword('Customer@SevenSunday2026'),
        emailVerified: true,
        verificationToken: null,
        termsAcceptedAt: now,
        createdAt: now,
      },
    ],
    passwordResets: [],
    blogPosts: [
      {
        id: 'blog-1',
        slug: 'choosing-right-carpet-for-ethiopian-homes',
        title: 'How to Choose Durable Woven Carpets (ምንጣፍ) for High-Traffic Living Spaces',
        summary: 'A practical guide on carpet pile density, sizing around 120 x 180 layouts, and stain care in Ethiopian homes.',
        content:
          'Selecting the right floor covering balances visual warmth with long-term foot-traffic endurance. At Seven Sunday Manufacturing & Trading PLC, our ምንጣፍ and መስገጃ lines are woven to resist flattening while remaining straightforward to vacuum and maintain.\n\nBefore ordering, measure your seating perimeter so furniture legs rest comfortably along the border without bunching. For mosque and majlis halls, acoustic backing helps dampen room echo.',
        bannerImage: '/assets/aistudio/Luxurious_Blue_and_Gold_Islamic_Majlis_7cd89ba2.png',
        videoUrl: '',
        category: 'Care & Maintenance',
        status: 'published',
        scheduledAt: null,
        seoTitle: 'Choosing Woven Carpets for Ethiopian Homes — Seven Sunday Ethiopia',
        seoDescription: 'Learn how to size and care for Seven Sunday ምንጣፍ carpets.',
        published: true,
        publishedAt: '2026-11-12',
        updatedAt: now,
      },
      {
        id: 'blog-2',
        slug: 'acoustic-soundproofing-and-studio-materials',
        title: 'Case Study: Acoustic Isolation With ሳውንድ ፕሩፍ & የስቲዲዮ ማትሪልያ Panels',
        summary: 'How Ethiopian broadcast studios and offices cut reverberation using 120 x 180 acoustic rolls and 200 x 200 studio panels.',
        content:
          'Controlling reverberation in concrete and tiled rooms requires high-density porous absorption paired with perimeter floor isolation.\n\nSeven Sunday supplies ሳውንድ ፕሩፍ (Soundproof) wall barriers alongside 200 x 200 የስቲዲዮ ማትሪልያ (Studio Material) kits so recording booths, churches, and conference rooms achieve crisp speech clarity.',
        bannerImage: '/assets/aistudio/studio_-2_8e8ba578.webp',
        videoUrl: '',
        category: 'Acoustic Guides',
        status: 'published',
        scheduledAt: null,
        seoTitle: 'Studio Soundproofing Case Study — Seven Sunday Ethiopia',
        seoDescription: 'Practical acoustic installation insights using Seven Sunday soundproof panels.',
        published: true,
        publishedAt: '2026-11-18',
        updatedAt: now,
      },
      {
        id: 'blog-3',
        slug: 'aluminum-roof-insulation-performance',
        title: 'Thermal Comfort With አልሙኒየም ሺት Radiant Barrier Rolls',
        summary: 'Reducing midday indoor heat gain in warehouses and residential roofs using reflective aluminum sheets.',
        content:
          'Metal roofing in warm highland and lowland climates transfers radiant heat rapidly into interior ceilings. Installing reflective አልሙኒየም ሺት beneath roof purlins deflects radiant heat before it warms indoor spaces.\n\nOur technical team supplies standard 120 x 180 roll configurations ready for contractor installation.',
        bannerImage: '/assets/aistudio/roof-1_0491376a.jpeg',
        videoUrl: '',
        category: 'Manufacturing',
        status: 'published',
        scheduledAt: null,
        seoTitle: 'Aluminum Sheet Roof Insulation — Seven Sunday Ethiopia',
        seoDescription: 'Thermal insulation performance with Seven Sunday አልሙኒየም ሺት.',
        published: true,
        publishedAt: '2026-11-24',
        updatedAt: now,
      },
    ],
    staff: [
      {
        id: 'staff-1',
        slotNumber: 1,
        name: 'koda gdalya',
        title: 'CEO',
        phone: '+25874012457',
        email: 'kodagdalya21@gmail.com',
        photo: '/assets/placeholders/staff-avatar.svg',
        displayOrder: 1,
        published: true,
        isPlaceholder: false,
      },
      {
        id: 'staff-2',
        slotNumber: 2,
        name: 'Team Member Slot 2 (Pending Details)',
        title: 'Operations Lead — Editable in Admin',
        phone: 'Not Configured',
        email: 'sevensunday@gmail.com',
        photo: '/assets/placeholders/staff-avatar.svg',
        displayOrder: 2,
        published: true,
        isPlaceholder: true,
      },
      {
        id: 'staff-3',
        slotNumber: 3,
        name: 'Team Member Slot 3 (Pending Details)',
        title: 'Production Lead — Editable in Admin',
        phone: 'Not Configured',
        email: 'sevensunday@gmail.com',
        photo: '/assets/placeholders/staff-avatar.svg',
        displayOrder: 3,
        published: true,
        isPlaceholder: true,
      },
      {
        id: 'staff-4',
        slotNumber: 4,
        name: 'Team Member Slot 4 (Pending Details)',
        title: 'Sales & Client Relations — Editable in Admin',
        phone: 'Not Configured',
        email: 'sevensunday@gmail.com',
        photo: '/assets/placeholders/staff-avatar.svg',
        displayOrder: 4,
        published: true,
        isPlaceholder: true,
      },
      {
        id: 'staff-5',
        slotNumber: 5,
        name: 'Team Member Slot 5 (Pending Details)',
        title: 'Logistics Coordinator — Editable in Admin',
        phone: 'Not Configured',
        email: 'sevensunday@gmail.com',
        photo: '/assets/placeholders/staff-avatar.svg',
        displayOrder: 5,
        published: true,
        isPlaceholder: true,
      },
    ],
    faqs: [
      {
        id: 'faq-1',
        question: 'How can I order a product?',
        answer: 'Click Order Now on any product card or open the Order page, confirm your product size and quantity, fill in your contact and delivery details, and submit to receive a server-generated order reference.',
        category: 'Ordering',
        displayOrder: 1,
        published: true,
      },
      {
        id: 'faq-2',
        question: 'How do I choose the product size?',
        answer: 'Standard initial product dimensions (such as 120 x 180 or 200 x 200) are shown on each listing. You can specify custom or standard dimensions directly in the Order Size field.',
        category: 'Products',
        displayOrder: 2,
        published: true,
      },
      {
        id: 'faq-3',
        question: 'How are product prices displayed?',
        answer: 'Configured catalog prices are displayed in Ethiopian Birr (ETB). Categories whose pricing varies by specification—such as ትራስ (Tirase) and ኮንፈርት ብርድልብስ—display "Contact for Price" until configured by administration.',
        category: 'Pricing',
        displayOrder: 3,
        published: true,
      },
      {
        id: 'faq-4',
        question: 'How can I contact Seven Sunday Ethiopia?',
        answer: 'You can reach us by phone or WhatsApp at +251-933-77-77-71, email at sevensunday@gmail.com, or through the Contact page form.',
        category: 'Contact',
        displayOrder: 4,
        published: true,
      },
      {
        id: 'faq-5',
        question: 'Do you provide delivery?',
        answer: 'Please enter your delivery address on the Order form. Our sales and logistics desk confirms delivery arrangements and scheduling after reviewing your submitted order reference.',
        category: 'Delivery',
        displayOrder: 5,
        published: true,
      },
      {
        id: 'faq-6',
        question: 'Do you offer installation or repair services?',
        answer: 'Yes, you can submit repair or installation requests through the Repair Service page accessible from the promotional banner.',
        category: 'Services',
        displayOrder: 6,
        published: true,
      },
      {
        id: 'faq-7',
        question: 'How can I track my order?',
        answer: 'Use the Order Status Lookup tool on the Order page with your server-generated Order Reference and email address, or sign in to your Customer Account.',
        category: 'Ordering',
        displayOrder: 7,
        published: true,
      },
      {
        id: 'faq-8',
        question: 'How can I cancel or change an order?',
        answer: 'Contact our support desk with your Order Reference as soon as possible by phone or email so our team can update or cancel your order before dispatch.',
        category: 'Ordering',
        displayOrder: 8,
        published: true,
      },
      {
        id: 'faq-9',
        question: 'How do I receive order confirmation?',
        answer: 'Immediately after submitting an order, your unique Order Reference appears on screen and an email confirmation is processed to your provided email address.',
        category: 'Ordering',
        displayOrder: 9,
        published: true,
      },
      {
        id: 'faq-10',
        question: 'How can I subscribe to or unsubscribe from the newsletter?',
        answer: 'Use the newsletter form on the homepage or footer with your consent checkbox, and use the unsubscribe form or email link anytime to opt out.',
        category: 'Newsletter',
        displayOrder: 10,
        published: true,
      },
    ],
    videos: [
      {
        id: 'vid-1',
        title: 'Seven Sunday Ethiopia — Company & Product Showcase',
        caption: 'Overview of Seven Sunday Manufacturing & Trading PLC craftsmanship and quality product lines.',
        category: 'Introduction',
        videoUrl: '/assets/aistudio/1130_95a2670f.mp4',
        isEmbed: false,
        posterImage: '/assets/aistudio/branding_of_seven_sunday_barannd_6d23adff.png',
        published: true,
        createdAt: now,
      },
    ],
    services: buildInitialServices(now),
    mediaLibrary: scanExistingAssetsIntoMediaLibrary([], now),
    mediaFolders: buildDefaultFolders(now),
    mediaGalleries: [
      {
        id: 'gal-featured',
        name: 'Featured Bedding & Comfort',
        description: 'Curated Tirase pillows and Konferete berede lebese showcase images',
        mediaIds: [],
        createdAt: now,
        updatedAt: now,
      },
    ],
    websitePages: buildInitialWebsitePages(now),
    websiteSections: buildInitialWebsiteSections(),
    adminRoles: buildDefaultAdminRoles(),
    adminPermissions: buildDefaultAdminPermissions(),
    notifications: [
      {
        id: 'not_welcome',
        type: 'system',
        title: 'Enterprise Admin Console Ready',
        message: 'Role-based security, Media Center, Live Appearance Editor, SEO Manager, and Backups are active.',
        targetTab: 'overview',
        read: false,
        createdAt: now,
      },
    ],
    loginActivity: [],
    backups: [],
    visitorStats: { totalVisits: 0, daily: {} },
    subscribers: [],
    contacts: [],
    emailLogs: [],
    auditLogs: [],
    settings: initialSettings,
  };
}

let dbCache: DatabaseSchema | null = null;

export function loadDb(): DatabaseSchema {
  ensureDirs();
  if (dbCache) return dbCache;

  if (!fs.existsSync(DB_PATH)) {
    dbCache = createInitialDb();
    saveDb(dbCache);
    return dbCache;
  }

  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const seed = createInitialDb();
    const now = new Date().toISOString();
    const mergedSettings: CompanySettingsRecord = {
      ...seed.settings,
      ...(parsed.settings ?? {}),
      socialLinks: { ...seed.settings.socialLinks, ...(parsed.settings?.socialLinks ?? {}) },
      appDownload: { ...seed.settings.appDownload, ...(parsed.settings?.appDownload ?? {}) },
      policies: { ...seed.settings.policies, ...(parsed.settings?.policies ?? {}) },
      seo: {
        ...seed.settings.seo,
        ...(parsed.settings?.seo ?? {}),
        pageMeta: {
          ...(seed.settings.seo.pageMeta ?? {}),
          ...(parsed.settings?.seo?.pageMeta ?? {}),
        },
      },
      emailTemplates: { ...seed.settings.emailTemplates, ...(parsed.settings?.emailTemplates ?? {}) },
      homepage: { ...seed.settings.homepage!, ...(parsed.settings?.homepage ?? {}) },
      about: { ...seed.settings.about!, ...(parsed.settings?.about ?? {}) },
      footer: { ...seed.settings.footer!, ...(parsed.settings?.footer ?? {}) },
      appearance: { ...seed.settings.appearance!, ...(parsed.settings?.appearance ?? {}) },
      operations: { ...seed.settings.operations!, ...(parsed.settings?.operations ?? {}) },
    };

    let migrated = false;
    if (!parsed.settings?.homepage || !parsed.settings?.about || !parsed.settings?.footer || !parsed.settings?.appearance || !parsed.settings?.operations) {
      migrated = true;
    }
    if (mergedSettings.heroBannerImage === '/assets/aistudio/branding_of_seven_sunday_website_banner_0f7f444b.png') {
      mergedSettings.heroBannerImage = seed.settings.heroBannerImage;
      migrated = true;
    }
    if (mergedSettings.logoUrl === '/assets/aistudio/Web-logo1_ea38591a.png') {
      mergedSettings.logoUrl = seed.settings.logoUrl;
      migrated = true;
    }
    if (!mergedSettings.mapEmbedUrl) {
      mergedSettings.mapEmbedUrl = seed.settings.mapEmbedUrl;
      migrated = true;
    }
    if (!mergedSettings.mapLat || !mergedSettings.mapLng) {
      mergedSettings.mapLat = seed.settings.mapLat;
      mergedSettings.mapLng = seed.settings.mapLng;
      migrated = true;
    }
    if (mergedSettings.phone === '+25100000000' || mergedSettings.phone === '0933777771') {
      mergedSettings.phone = '+251-933-77-77-71';
      migrated = true;
    }
    if (mergedSettings.whatsapp === '+2510101010101') {
      mergedSettings.whatsapp = '+251-933-77-77-71';
      migrated = true;
    }
    if (mergedSettings.seo.siteTitle === 'Seven Sunday Ethiopia — The Home of Quality Product') {
      mergedSettings.seo.siteTitle = seed.settings.seo.siteTitle;
      migrated = true;
    }
    if (
      mergedSettings.seo.metaDescription ===
      'Seven Sunday Manufacturing & Trading PLC — Carpets, prayer mats, aluminum sheets, mattresses, soundproof panels, and studio materials.'
    ) {
      mergedSettings.seo.metaDescription = seed.settings.seo.metaDescription;
      migrated = true;
    }
    if (!mergedSettings.seo.canonicalBase) {
      mergedSettings.seo.canonicalBase = seed.settings.seo.canonicalBase;
      migrated = true;
    }

    const rawCategories = parsed.categories?.length ? parsed.categories : seed.categories;
    const rawProducts = parsed.products?.length ? parsed.products : seed.products;
    const rawBlogs = parsed.blogPosts?.length ? parsed.blogPosts : seed.blogPosts;

    const cleanShifon = (s: string) => s.replace(/ሽፎን\s*/g, '').trim();
    const migratedCategories = rawCategories.map((c) => {
      const next = { ...c };
      if (next.name.includes('ሽፎን') || next.amharicName.includes('ሽፎን')) {
        next.name = cleanShifon(next.name);
        next.amharicName = cleanShifon(next.amharicName);
        next.englishName = 'Woven & Residential Carpets';
        migrated = true;
      }
      if (next.id === 'cat-7' && next.image === '/assets/placeholders/tirase-sample.svg') {
        next.image = '/assets/aistudio/trase_1_aebb5dc9.png';
        migrated = true;
      }
      if (next.id === 'cat-8' && next.image === '/assets/placeholders/comforter-sample.svg') {
        next.image = '/assets/aistudio/confort_2_bc01e740.png';
        migrated = true;
      }
      return next;
    });

    const tiraseImgs = ['/assets/aistudio/trase_1_aebb5dc9.png', '/assets/aistudio/trase_8ca26266.png'];
    const comforterImgs = [
      '/assets/aistudio/confort_2_bc01e740.png',
      '/assets/aistudio/confort_1_6ffbf3de.png',
      '/assets/aistudio/cmfort_dd21a67e.png',
    ];
    let c7Idx = 0;
    let c8Idx = 0;
    const migratedProducts = rawProducts.map((p) => {
      const next = { ...p };
      if (next.name.includes('ሽፎን') || next.amharicName.includes('ሽፎን') || next.shortDescription.includes('ሽፎን')) {
        next.name = cleanShifon(next.name);
        next.amharicName = cleanShifon(next.amharicName);
        next.shortDescription = cleanShifon(next.shortDescription);
        next.fullDescription = cleanShifon(next.fullDescription);
        migrated = true;
      }
      if (next.categoryId === 'cat-7' && next.image === '/assets/placeholders/tirase-sample.svg') {
        next.image = tiraseImgs[c7Idx % tiraseImgs.length];
        c7Idx += 1;
        migrated = true;
      } else if (next.categoryId === 'cat-8' && next.image === '/assets/placeholders/comforter-sample.svg') {
        next.image = comforterImgs[c8Idx % comforterImgs.length];
        c8Idx += 1;
        migrated = true;
      }
      if (next.priceEtb === 29000) {
        next.priceEtb = 0;
        migrated = true;
      }
      return next;
    });

    const migratedBlogs = rawBlogs.map((b) => {
      let next = { ...b };
      if (!next.status) {
        next.status = next.published ? 'published' : 'draft';
        migrated = true;
      }
      if (!next.category) {
        next.category = 'Company Insights';
        migrated = true;
      }
      if (b.title.includes('ሽፎን') || b.content.includes('ሽፎን') || b.seoDescription.includes('ሽፎን')) {
        migrated = true;
        next = {
          ...next,
          title: cleanShifon(b.title),
          summary: cleanShifon(b.summary),
          content: cleanShifon(b.content),
          seoTitle: cleanShifon(b.seoTitle),
          seoDescription: cleanShifon(b.seoDescription),
        };
      }
      return next;
    });

    const rawUsers = parsed.users?.length ? parsed.users : seed.users;
    const migratedUsers = rawUsers.map((u) => {
      const next = { ...u };
      if (next.id === 'usr_admin_ss') {
        if (next.email === 'admin@sevensunday.et' || next.email === 'kamilshure07@gmai.com') {
          next.email = 'kamilshure07@gmail.com';
          next.passwordHash = hashPassword('754747@kam');
          next.failedLoginAttempts = 0;
          next.lockedUntil = null;
          migrated = true;
        }
        if (next.phone === '+25100000000' || next.phone === '0933777771') {
          next.phone = '+251-933-77-77-71';
          migrated = true;
        }
        if (next.role === 'admin') {
          next.role = 'super_admin';
          migrated = true;
        }
      }
      return next;
    });

    const rawFaqs = parsed.faqs?.length ? parsed.faqs : seed.faqs;
    const migratedFaqs = rawFaqs.map((f) => {
      if (
        f.answer.includes('+25100000000') ||
        f.answer.includes('0933777771') ||
        f.answer.includes('+2510101010101')
      ) {
        migrated = true;
        const nextAnswer = f.id === 'faq-4'
          ? seed.faqs.find((sf) => sf.id === 'faq-4')!.answer
          : f.answer
              .replace(/\+25100000000/g, '+251-933-77-77-71')
              .replace(/0933777771/g, '+251-933-77-77-71')
              .replace(/\+2510101010101/g, '+251-933-77-77-71');
        return { ...f, answer: nextAnswer };
      }
      return f;
    });

    const rawVideos = parsed.videos?.length ? parsed.videos : seed.videos;
    const oldVideoUrl =
      '/assets/aistudio/AQO-chL9UC3_A85co4GKCnPifRtI1IHChQaPVxJDSThNMvGPdPPmd1qpAB4y3k1obGrxNmJM2MBvEKxHlSLcQ_Hrt3eISftE8UI__1__7103f1b4.mp4';
    const migratedVideos = rawVideos.map((v) => {
      if (v.id === 'vid-1') {
        let updated = v;
        if (
          v.posterImage === '/assets/aistudio/branding_of_seven_sunday_website_banner_0f7f444b.png' ||
          !v.posterImage
        ) {
          migrated = true;
          updated = { ...updated, posterImage: '/assets/aistudio/branding_of_seven_sunday_barannd_6d23adff.png' };
        }
        if (v.videoUrl === oldVideoUrl || !v.videoUrl) {
          migrated = true;
          updated = { ...updated, videoUrl: '/assets/aistudio/1130_95a2670f.mp4' };
        }
        return updated;
      }
      return v;
    });

    const existingMedia = Array.isArray(parsed.mediaLibrary) ? parsed.mediaLibrary : [];
    const scannedMedia = scanExistingAssetsIntoMediaLibrary(existingMedia, now);
    if (scannedMedia.length !== existingMedia.length) migrated = true;

    const existingRoles = Array.isArray(parsed.adminRoles) && parsed.adminRoles.length ? parsed.adminRoles : seed.adminRoles;
    const existingPerms = Array.isArray(parsed.adminPermissions) && parsed.adminPermissions.length ? parsed.adminPermissions : seed.adminPermissions;
    if (!parsed.services?.length || !parsed.websitePages?.length || !parsed.websiteSections?.length || !parsed.mediaFolders?.length || !parsed.adminRoles?.length) {
      migrated = true;
    }

    dbCache = {
      categories: migratedCategories,
      products: migratedProducts,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      users: migratedUsers,
      passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
      blogPosts: migratedBlogs,
      staff: parsed.staff?.length ? parsed.staff : seed.staff,
      faqs: migratedFaqs,
      videos: migratedVideos,
      services: parsed.services?.length ? parsed.services : seed.services,
      mediaLibrary: scannedMedia,
      mediaFolders: parsed.mediaFolders?.length ? parsed.mediaFolders : seed.mediaFolders,
      mediaGalleries: Array.isArray(parsed.mediaGalleries) ? parsed.mediaGalleries : seed.mediaGalleries,
      websitePages: parsed.websitePages?.length ? parsed.websitePages : seed.websitePages,
      websiteSections: parsed.websiteSections?.length ? parsed.websiteSections : seed.websiteSections,
      adminRoles: existingRoles,
      adminPermissions: existingPerms,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : seed.notifications,
      loginActivity: Array.isArray(parsed.loginActivity) ? parsed.loginActivity : [],
      backups: Array.isArray(parsed.backups) ? parsed.backups : [],
      visitorStats: parsed.visitorStats && typeof parsed.visitorStats.totalVisits === 'number'
        ? parsed.visitorStats
        : seed.visitorStats,
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      emailLogs: Array.isArray(parsed.emailLogs) ? parsed.emailLogs : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      settings: mergedSettings,
    };
    if (migrated) {
      saveDb(dbCache);
    }
  } catch {
    dbCache = createInitialDb();
    saveDb(dbCache);
  }
  return dbCache;
}

export function saveDb(db: DatabaseSchema): void {
  ensureDirs();
  dbCache = db;
  const tmpFile = `${DB_PATH}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_PATH);
}

export function appendAuditLog(
  db: DatabaseSchema,
  actorEmail: string,
  action: string,
  entityType: string,
  entityId: string,
  summary: string
): void {
  db.auditLogs.unshift({
    id: `aud_${crypto.randomUUID().slice(0, 10)}`,
    actorEmail,
    action,
    entityType,
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs = db.auditLogs.slice(0, 500);
  }
}

export function appendNotification(
  db: DatabaseSchema,
  type: AdminNotificationRecord['type'],
  title: string,
  message: string,
  targetTab: string
): void {
  db.notifications.unshift({
    id: `not_${crypto.randomUUID().slice(0, 10)}`,
    type,
    title,
    message,
    targetTab,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 100) {
    db.notifications = db.notifications.slice(0, 100);
  }
}
