export type UserRole =
  | 'customer'
  | 'admin'
  | 'super_admin'
  | 'administrator'
  | 'content_manager'
  | 'media_manager'
  | 'editor';

export type AdminRoleId =
  | 'super_admin'
  | 'administrator'
  | 'content_manager'
  | 'media_manager'
  | 'editor';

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
  priceEtb: number | null;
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
  normalizedRole?: AdminRoleId | 'customer';
  permissions?: string[];
  twoFactorEnabled?: boolean;
  suspended?: boolean;
}

export interface AdminUserSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  normalizedRole: AdminRoleId;
  permissionsOverride: string[];
  suspended: boolean;
  twoFactorEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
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
  ctaPage: PageRoute;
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
  ctaTarget?: PageRoute;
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

export interface NavLinkConfig {
  id: string;
  page: PageRoute;
  label: string;
  visible: boolean;
  order: number;
}

export interface PromoBannerConfig {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  categoryId: string;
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
    promoBanners: PromoBannerConfig[];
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
    quickLinks: Array<{ label: string; page: PageRoute }>;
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
    navLinks: NavLinkConfig[];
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

export interface AdminOverviewPayload {
  currentUser: AuthUser;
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
    totalVisitors: number;
    totalPublishedArticles: number;
    pendingDrafts: number;
    totalImages: number;
    totalVideos: number;
    totalAdmins: number;
    unreadNotifications: number;
  };
  visitorStats: VisitorStatsRecord;
  orders: OrderRecord[];
  products: ProductRecord[];
  categories: CategoryRecord[];
  services: ServiceRecord[];
  blogPosts: BlogPostRecord[];
  staff: StaffMemberRecord[];
  faqs: FaqEntryRecord[];
  videos: VideoDisplayRecord[];
  mediaLibrary: MediaItemRecord[];
  mediaFolders: MediaFolderRecord[];
  mediaGalleries: MediaGalleryRecord[];
  websitePages: WebsitePageRecord[];
  websiteSections: WebsiteSectionRecord[];
  admins: AdminUserSummary[];
  adminRoles: AdminRoleRecord[];
  adminPermissions: AdminPermissionRecord[];
  notifications: AdminNotificationRecord[];
  loginActivity: LoginActivityRecord[];
  backups: BackupRecord[];
  subscribers: NewsletterSubscriberRecord[];
  contacts: ContactSubmissionRecord[];
  emailLogs: EmailLogRecord[];
  auditLogs: AuditLogRecord[];
  settings: CompanySettingsRecord;
}
