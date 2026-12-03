import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type UserRole = 'customer' | 'admin';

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
    canonicalBase: string;
  };
  emailTemplates: {
    orderConfirmationNote: string;
    registrationNote: string;
    newsletterFooterNote: string;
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
  subscribers: NewsletterSubscriberRecord[];
  contacts: ContactSubmissionRecord[];
  emailLogs: EmailLogRecord[];
  auditLogs: AuditLogRecord[];
  settings: CompanySettingsRecord;
}

export const STORAGE_ROOT = path.resolve(process.cwd(), 'storage');
export const UPLOAD_IMAGE_DIR = path.resolve(process.cwd(), 'public/uploads');
const DB_PATH = path.join(STORAGE_ROOT, 'sevensunday.db.json');
const SECRET_PATH = path.join(STORAGE_ROOT, '.session-secret');

export function ensureDirs(): void {
  for (const dir of [STORAGE_ROOT, UPLOAD_IMAGE_DIR]) {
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

function createInitialDb(): DatabaseSchema {
  const now = new Date().toISOString();
  return {
    categories: buildInitialCategories(),
    products: buildInitialProducts(),
    orders: [],
    users: [
      {
        id: 'usr_admin_ss',
        fullName: 'koda gdalya (Admin)',
        email: 'admin@sevensunday.et',
        phone: '+251-933-77-77-71',
        role: 'admin',
        passwordHash: hashPassword('Admin@SevenSunday2026'),
        emailVerified: true,
        verificationToken: null,
        termsAcceptedAt: now,
        createdAt: now,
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
    subscribers: [],
    contacts: [],
    emailLogs: [],
    auditLogs: [],
    settings: {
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
        canonicalBase: 'https://sevensundayethiopia.onrender.com',
      },
      emailTemplates: {
        orderConfirmationNote: 'Thank you for ordering with Seven Sunday Ethiopia. Keep your Order Reference for tracking.',
        registrationNote: 'Welcome to Seven Sunday Manufacturing & Trading PLC.',
        newsletterFooterNote: 'You received this email because you subscribed with explicit consent at Seven Sunday Ethiopia.',
      },
    },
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
    const mergedSettings = { ...seed.settings, ...(parsed.settings ?? {}) };
    let migrated = false;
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
    const mergedSeo = { ...seed.settings.seo, ...(parsed.settings?.seo ?? {}) };
    if (mergedSeo.siteTitle === 'Seven Sunday Ethiopia — The Home of Quality Product') {
      mergedSeo.siteTitle = seed.settings.seo.siteTitle;
      migrated = true;
    }
    if (
      mergedSeo.metaDescription ===
      'Seven Sunday Manufacturing & Trading PLC — Carpets, prayer mats, aluminum sheets, mattresses, soundproof panels, and studio materials.'
    ) {
      mergedSeo.metaDescription = seed.settings.seo.metaDescription;
      migrated = true;
    }
    if (!mergedSeo.canonicalBase) {
      mergedSeo.canonicalBase = seed.settings.seo.canonicalBase;
      migrated = true;
    }
    mergedSettings.seo = mergedSeo;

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
      if (b.title.includes('ሽፎን') || b.content.includes('ሽፎን') || b.seoDescription.includes('ሽፎን')) {
        migrated = true;
        return {
          ...b,
          title: cleanShifon(b.title),
          summary: cleanShifon(b.summary),
          content: cleanShifon(b.content),
          seoTitle: cleanShifon(b.seoTitle),
          seoDescription: cleanShifon(b.seoDescription),
        };
      }
      return b;
    });

    const rawUsers = parsed.users?.length ? parsed.users : seed.users;
    const migratedUsers = rawUsers.map((u) => {
      if (u.id === 'usr_admin_ss' && (u.phone === '+25100000000' || u.phone === '0933777771')) {
        migrated = true;
        return { ...u, phone: '+251-933-77-77-71' };
      }
      return u;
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
