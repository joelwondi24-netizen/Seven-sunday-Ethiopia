export type UserRole = 'customer' | 'admin';

export type PageRoute =
  | 'home'
  | 'products'
  | 'product-details'
  | 'order'
  | 'blog'
  | 'blog-details'
  | 'about'
  | 'contact'
  | 'faq'
  | 'help-center'
  | 'terms'
  | 'privacy'
  | 'cookies'
  | 'auth'
  | 'admin';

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
  priceEtb: number | null;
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

export interface BasketItem {
  product: ProductRecord;
  categoryName: string;
  size: string;
  quantity: number;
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

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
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

export interface AdminOverviewPayload {
  stats: {
    totalOrders: number;
    pendingOrders: number;
    confirmedOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalProducts: number;
    lowStockProducts: number;
    registeredCustomers: number;
    newsletterSubscribers: number;
  };
  orders: OrderRecord[];
  products: ProductRecord[];
  categories: CategoryRecord[];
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
