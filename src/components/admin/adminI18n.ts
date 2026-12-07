import { AuthUser } from '../../types.ts';

export type AdminUiLang = 'en' | 'am';

export type AdminSectionTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'categories'
  | 'services'
  | 'media'
  | 'pages'
  | 'blog'
  | 'videos_faq'
  | 'appearance'
  | 'seo'
  | 'marketing'
  | 'users'
  | 'settings'
  | 'backups'
  | 'security'
  | 'profile';

export function isAnyAdminRole(role?: string | null): boolean {
  return Boolean(
    role &&
      ['admin', 'super_admin', 'administrator', 'content_manager', 'media_manager', 'editor'].includes(role)
  );
}

export function hasAdminPermission(user: AuthUser | null | undefined, permKey: string): boolean {
  if (!user || !isAnyAdminRole(user.role)) return false;
  if (user.role === 'admin' || user.role === 'super_admin' || user.normalizedRole === 'super_admin') {
    return true;
  }
  return Array.isArray(user.permissions) && user.permissions.includes(permKey);
}

export const ADMIN_DICT: Record<
  AdminUiLang,
  {
    brandTitle: string;
    brandSub: string;
    signInTitle: string;
    signInSubtitle: string;
    email: string;
    password: string;
    twoFactorCode: string;
    signInBtn: string;
    verify2faBtn: string;
    backToSite: string;
    viewStorefront: string;
    searchPlaceholder: string;
    notifications: string;
    markAllRead: string;
    noNotifications: string;
    signOut: string;
    refreshData: string;
    saveChanges: string;
    savedSuccess: string;
    tabs: Record<AdminSectionTab, string>;
    kpis: {
      visitors: string;
      orders: string;
      products: string;
      subscribers: string;
      articles: string;
      mediaFiles: string;
      admins: string;
      pendingOrders: string;
    };
  }
> = {
  en: {
    brandTitle: 'Seven Sunday Admin',
    brandSub: 'Private Management Console',
    signInTitle: 'Administrator Sign In',
    signInSubtitle: 'Authorized personnel only. All access attempts are logged and monitored.',
    email: 'Administrator Email',
    password: 'Password',
    twoFactorCode: 'Authenticator or Backup Code',
    signInBtn: 'Sign In to Admin Console',
    verify2faBtn: 'Verify Two-Factor Code',
    backToSite: 'Return to Public Website',
    viewStorefront: 'View Live Website',
    searchPlaceholder: 'Search orders, products, media, articles, users...',
    notifications: 'Notifications',
    markAllRead: 'Mark all read',
    noNotifications: 'All notifications are caught up.',
    signOut: 'Sign Out',
    refreshData: 'Refresh',
    saveChanges: 'Save Changes',
    savedSuccess: 'Changes saved successfully.',
    tabs: {
      overview: 'Overview',
      orders: 'Orders & Inquiries',
      products: 'Products',
      categories: 'Categories',
      services: 'Services',
      media: 'Media Center',
      pages: 'Website Pages',
      blog: 'Blog & News',
      videos_faq: 'Videos & FAQ',
      appearance: 'Live Appearance',
      seo: 'SEO & Sitemap',
      marketing: 'Newsletter & Email',
      users: 'Admins & Roles',
      settings: 'Website Settings',
      backups: 'Backup & Restore',
      security: 'Security & Logs',
      profile: 'My Profile & 2FA',
    },
    kpis: {
      visitors: 'Total Website Visits',
      orders: 'Customer Orders',
      products: 'Catalog Products',
      subscribers: 'Active Subscribers',
      articles: 'Published Articles',
      mediaFiles: 'Media Library Files',
      admins: 'Admin Accounts',
      pendingOrders: 'Pending Orders',
    },
  },
  am: {
    brandTitle: 'ሰቨን ሰንዴይ አስተዳደር',
    brandSub: 'የድርጅት የግል መቆጣጠሪያ',
    signInTitle: 'የአስተዳዳሪ መግቢያ',
    signInSubtitle: 'ለተፈቀደላቸው አስተዳዳሪዎች ብቻ። ሁሉም መግቢያዎች ይመዘገባሉ።',
    email: 'የአስተዳዳሪ ኢሜይል',
    password: 'የይለፍ ቃል',
    twoFactorCode: 'የ2FA ማረጋገጫ ኮድ',
    signInBtn: 'ወደ አስተዳደር ግባ',
    verify2faBtn: 'ኮዱን አረጋግጥ',
    backToSite: 'ወደ ዋናው ድረ-ገጽ ተመለስ',
    viewStorefront: 'ቀጥታ ድረ-ገጽን ይመልከቱ',
    searchPlaceholder: 'ትዕዛዞችን፣ ምርቶችን፣ ሚዲያን፣ ጽሑፎችን ይፈልጉ...',
    notifications: 'ማሳወቂያዎች',
    markAllRead: 'ሁሉንም አንብቤያለሁ',
    noNotifications: 'አዲስ ማሳወቂያ የለም።',
    signOut: 'ውጣ',
    refreshData: 'አድስ',
    saveChanges: 'ለውጦችን አስቀምጥ',
    savedSuccess: 'በተሳካ ሁኔታ ተቀምጧል።',
    tabs: {
      overview: 'አጠቃላይ እይታ',
      orders: 'ትዕዛዞች እና መልዕክቶች',
      products: 'ምርቶች',
      categories: 'ምድቦች',
      services: 'አገልግሎቶች',
      media: 'የሚዲያ ማዕከል',
      pages: 'የድረ-ገጽ ገጾች',
      blog: 'ብሎግ እና ዜና',
      videos_faq: 'ቪዲዮ እና ጥያቄዎች',
      appearance: 'የገጽታ ማስተካከያ',
      seo: 'SEO እና ሳይትማፕ',
      marketing: 'ጋዜጣ እና ኢሜይል',
      users: 'አስተዳዳሪዎች እና ሚናዎች',
      settings: 'የድረ-ገጽ ቅንብሮች',
      backups: 'ባክአፕ እና መመለሻ',
      security: 'ደህንነት እና መዝገቦች',
      profile: 'የግል መረጃ እና 2FA',
    },
    kpis: {
      visitors: 'ጠቅላላ ጎብኚዎች',
      orders: 'የደንበኛ ትዕዛዞች',
      products: 'ጠቅላላ ምርቶች',
      subscribers: 'ተመዝጋቢዎች',
      articles: 'የታተሙ ጽሑፎች',
      mediaFiles: 'የሚዲያ ፋይሎች',
      admins: 'አስተዳዳሪዎች',
      pendingOrders: 'በመጠባበቅ ላይ ያሉ ትዕዛዞች',
    },
  },
};
