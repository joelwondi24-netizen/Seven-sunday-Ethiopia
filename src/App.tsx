import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel.tsx';
import { ProductDetailsPage, ProductsPage, QuoteBagDrawer } from './components/CatalogAndProductViews.tsx';
import {
  AboutPage,
  AuthAccountPage,
  BlogDetailsPage,
  BlogPage,
  ChatbotWidget,
  ContactAndRepairPage,
  CookieConsentBar,
  FaqPage,
  HelpCenterPage,
  LegalPolicyPage,
} from './components/ContentPages.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './components/HomePage.tsx';
import { Navbar } from './components/Navbar.tsx';
import { OrderPage } from './components/OrderPage.tsx';
import { useTranslation } from './i18n/useTranslation.ts';
import {
  AuthUser,
  BasketItem,
  BlogPostRecord,
  CategoryRecord,
  CompanySettingsRecord,
  FaqEntryRecord,
  PageRoute,
  ProductRecord,
  StaffMemberRecord,
  VideoDisplayRecord,
} from './types.ts';

const FALLBACK_SETTINGS: CompanySettingsRecord = {
  companyName: 'Seven Sunday Manufacturing & Trading PLC',
  brandName: 'Seven Sunday Ethiopia',
  tagline: 'The Home of Quality Product',
  headline: 'Build an Business with seven Sunday',
  heroSubtitle:
    'Ethiopia’s trusted manufacturing and trading partner for carpets, prayer mats, aluminum sheets, mattresses, acoustic soundproofing, studio materials, pillows, and comforters.',
  heroBannerImage: '/assets/aistudio/Asset-3_3845e79a.jpg',
  logoUrl: '/assets/aistudio/Seven_Sunday_Logo_2_desktop_addf2fa7.png',
  phone: '+251-933-77-77-71',
  whatsapp: '+251-933-77-77-71',
  email: 'sevensunday@gmail.com',
  orderNotificationEmail: 'sevensunday@gmail.com',
  addressText: 'Addis Ababa, Ethiopia — Official Showroom & Warehouse Address Pending Admin Update',
  mapLat: '9.035406',
  mapLng: '38.643268',
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m21!1m12!1m3!1d3940.310534619984!2d38.64069307406709!3d9.035411288890602!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!4m6!3e6!4m0!4m3!3m2!1d9.035406!2d38.643268!5e0!3m2!1sen!2set!4v1793796105285!5m2!1sen!2set',
  mapEmbedNote: 'Addis Ababa, Ethiopia — Official Seven Sunday Ethiopia Map Pin',
  supportStatement: 'Our customer service and order coordination team is ready to assist you 24/7 by phone, WhatsApp, or email.',
  allowGuestCheckout: true,
  repairBannerTitle: 'Repair service',
  repairBannerPromo: '70% off for you',
  repairDiscountEnabled: true,
  repairDiscountPercent: 70,
  repairValidFrom: '',
  repairValidUntil: '',
  socialLinks: { facebook: '', instagram: '', tiktok: '', youtube: '', twitter: '' },
  appDownload: {
    androidApkUrl: '',
    playStoreUrl: '',
    iosAppStoreUrl: '',
    desktopInstallerUrl: '',
    statusMessage: 'Install the Seven Sunday Ethiopia web application directly from your mobile or desktop browser.',
  },
  policies: {
    terms: 'Draft Terms & Conditions.',
    privacy: 'Draft Privacy Policy.',
    cookies: 'Draft Cookie Policy.',
  },
  seo: {
    siteTitle: '7Sunday Meet | Seven Sunday Ethiopia Official Website',
    metaDescription:
      'Welcome to Seven Sunday Ethiopia. Discover our manufacturing and trading business, products, customer services, online ordering and 7Sunday Meet communication platform.',
    canonicalBase: 'https://sevensundayethiopia.onrender.com',
  },
  emailTemplates: {
    orderConfirmationNote: 'Thank you for your order with Seven Sunday Ethiopia.',
    registrationNote: 'Welcome to Seven Sunday Ethiopia.',
    newsletterFooterNote: 'Seven Sunday Manufacturing & Trading PLC — The Home of Quality Product',
  },
};

export default function App() {
  const { lang, setLanguage, t, languages } = useTranslation();

  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('ss_theme') === 'dark');
  const [currentPage, setCurrentPage] = useState<PageRoute>(() => {
    const pathname = window.location.pathname.toLowerCase();
    if (pathname.startsWith('/admin')) return 'admin';
    if (pathname.startsWith('/customer/dashboard') || pathname.startsWith('/employee')) return 'auth';
    const p = new URLSearchParams(window.location.search).get('page') as PageRoute | null;
    return p || 'home';
  });
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [selectedBlogSlug, setSelectedBlogSlug] = useState<string>('');
  const [initialSearch, setInitialSearch] = useState<string>('');
  const [orderPrefillProduct, setOrderPrefillProduct] = useState<ProductRecord | null>(null);

  const [settings, setSettings] = useState<CompanySettingsRecord>(FALLBACK_SETTINGS);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPostRecord[]>([]);
  const [faqs, setFaqs] = useState<FaqEntryRecord[]>([]);
  const [staff, setStaff] = useState<StaffMemberRecord[]>([]);
  const [videos, setVideos] = useState<VideoDisplayRecord[]>([]);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [basketOpen, setBasketOpen] = useState(false);
  const [basket, setBasket] = useState<BasketItem[]>(() => {
    try {
      const saved = localStorage.getItem('ss_basket');
      return saved ? (JSON.parse(saved) as BasketItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('ss_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('ss_basket', JSON.stringify(basket));
  }, [basket]);

  const loadPublicData = useCallback(async () => {
    try {
      const [sRes, cRes, pRes, bRes, fRes, stRes, vRes, mRes] = await Promise.all([
        fetch('/api/settings/public'),
        fetch('/api/categories'),
        fetch('/api/products'),
        fetch('/api/blog'),
        fetch('/api/faq'),
        fetch('/api/staff'),
        fetch('/api/videos'),
        fetch('/api/auth/me'),
      ]);
      if (sRes.ok) {
        const sd = await sRes.json();
        if (sd.settings) setSettings(sd.settings);
      }
      if (cRes.ok) setCategories((await cRes.json()).categories || []);
      if (pRes.ok) setProducts((await pRes.json()).products || []);
      if (bRes.ok) setBlogPosts((await bRes.json()).posts || []);
      if (fRes.ok) setFaqs((await fRes.json()).faqs || []);
      if (stRes.ok) setStaff((await stRes.json()).staff || []);
      if (vRes.ok) setVideos((await vRes.json()).videos || []);
      if (mRes.ok) setUser((await mRes.json()).user || null);
    } catch {
      // Keep fallback state if server temporarily unreachable
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const onPopState = () => {
      const pathname = window.location.pathname.toLowerCase();
      if (pathname.startsWith('/admin')) {
        setCurrentPage('admin');
        return;
      }
      if (pathname.startsWith('/customer/dashboard') || pathname.startsWith('/employee')) {
        setCurrentPage('auth');
        return;
      }
      const p = (new URLSearchParams(window.location.search).get('page') as PageRoute | null) || 'home';
      setCurrentPage(p);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const activeProduct = products.find((p) => p.id === selectedProductId) || null;
  const activeBlogPost = blogPosts.find((b) => b.slug === selectedBlogSlug) || null;

  useEffect(() => {
    const pathname = window.location.pathname.toLowerCase();
    const isPrivatePage =
      currentPage === 'admin' ||
      currentPage === 'auth' ||
      pathname.startsWith('/admin') ||
      pathname.startsWith('/employee') ||
      pathname.startsWith('/customer/dashboard');

    const base = (settings.seo?.canonicalBase || 'https://sevensundayethiopia.onrender.com').replace(/\/+$/, '');
    const pageTitleMap: Record<PageRoute, string> = {
      home: settings.seo?.siteTitle || '7Sunday Meet | Seven Sunday Ethiopia Official Website',
      products: 'Products Catalog | Seven Sunday Ethiopia',
      'product-details': `${activeProduct?.name || 'Product Details'} | Seven Sunday Ethiopia`,
      order: 'Online Ordering | Seven Sunday Ethiopia',
      blog: 'Latest Insights & Stories | Seven Sunday Ethiopia',
      'blog-details': `${activeBlogPost?.seoTitle || activeBlogPost?.title || 'Article'} | Seven Sunday Ethiopia`,
      about: 'About Us | Seven Sunday Manufacturing & Trading PLC',
      contact: 'Contact & Service Support | Seven Sunday Ethiopia',
      faq: 'Frequently Asked Questions | Seven Sunday Ethiopia',
      'help-center': 'Help Center | Seven Sunday Ethiopia',
      terms: 'Terms & Conditions | Seven Sunday Ethiopia',
      privacy: 'Privacy Policy | Seven Sunday Ethiopia',
      cookies: 'Cookie Policy | Seven Sunday Ethiopia',
      auth: 'Account Portal | Seven Sunday Ethiopia',
      admin: 'Administration Console | Seven Sunday Ethiopia',
    };

    document.title = pageTitleMap[currentPage] || '7Sunday Meet | Seven Sunday Ethiopia Official Website';

    const robotsMeta = document.querySelector('meta[name="robots"]') || (() => {
      const m = document.createElement('meta');
      m.setAttribute('name', 'robots');
      document.head.appendChild(m);
      return m;
    })();
    robotsMeta.setAttribute('content', isPrivatePage ? 'noindex, nofollow, noarchive' : 'index, follow');

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute(
        'content',
        isPrivatePage
          ? 'Private account and administration portal for Seven Sunday Manufacturing & Trading PLC.'
          : settings.seo?.metaDescription ||
              'Welcome to Seven Sunday Ethiopia. Discover our manufacturing and trading business, products, customer services, online ordering and 7Sunday Meet communication platform.'
      );
    }

    const canonicalLink = document.querySelector('link[rel="canonical"]');
    if (canonicalLink && !isPrivatePage) {
      canonicalLink.setAttribute('href', currentPage === 'home' ? `${base}/` : `${base}/?page=${currentPage}`);
    }
  }, [currentPage, activeProduct, activeBlogPost, settings.seo]);

  const navigate = useCallback(
    (
      page: PageRoute,
      opts?: {
        categoryId?: string;
        productId?: string;
        blogSlug?: string;
        search?: string;
        orderProduct?: ProductRecord;
      }
    ) => {
      if (opts?.categoryId !== undefined) setSelectedCategoryId(opts.categoryId);
      if (opts?.productId !== undefined) setSelectedProductId(opts.productId);
      if (opts?.blogSlug !== undefined) setSelectedBlogSlug(opts.blogSlug);
      setInitialSearch(opts?.search || '');
      setOrderPrefillProduct(opts?.orderProduct || null);
      setCurrentPage(page);

      const url = new URL(window.location.href);
      if (page === 'home') {
        url.searchParams.delete('page');
      } else {
        url.searchParams.set('page', page);
      }
      window.history.pushState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleAddToBasket = (product: ProductRecord, size: string, quantity: number) => {
    const cat = categories.find((c) => c.id === product.categoryId);
    setBasket((prev) => {
      const idx = prev.findIndex((item) => item.product.id === product.id && item.size === size);
      if (idx >= 0) {
        return prev.map((item, i) => (i === idx ? { ...item, quantity: item.quantity + quantity } : item));
      }
      return [...prev, { product, categoryName: cat?.name || '', size, quantity }];
    });
  };

  const activeProductCat = activeProduct ? categories.find((c) => c.id === activeProduct.categoryId) || null : null;
  const relatedProducts = activeProduct
    ? products.filter((p) => p.categoryId === activeProduct.categoryId && p.id !== activeProduct.id).slice(0, 4)
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#0F172A] text-[#293858] dark:text-slate-100">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigate}
        settings={settings}
        categories={categories}
        products={products}
        blogPosts={blogPosts}
        basketCount={basket.reduce((s, i) => s + i.quantity, 0)}
        onOpenBasket={() => setBasketOpen(true)}
        user={user}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        lang={lang}
        languages={languages}
        onChangeLanguage={setLanguage}
        t={t}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            settings={settings}
            categories={categories}
            products={products}
            blogPosts={blogPosts}
            staff={staff}
            videos={videos}
            t={t}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'products' && (
          <ProductsPage
            categories={categories}
            products={products}
            initialCategoryId={selectedCategoryId}
            initialSearch={initialSearch}
            t={t}
            onSelectCategory={setSelectedCategoryId}
            onNavigate={navigate}
            onAddToBasket={handleAddToBasket}
          />
        )}

        {currentPage === 'product-details' && (
          <ProductDetailsPage
            product={activeProduct}
            category={activeProductCat}
            relatedProducts={relatedProducts}
            t={t}
            onNavigate={navigate}
            onAddToBasket={handleAddToBasket}
          />
        )}

        {currentPage === 'order' && (
          <OrderPage
            categories={categories}
            products={products}
            preselectedProduct={orderPrefillProduct}
            basketItems={basket}
            user={user}
            settings={settings}
            onClearBasket={() => setBasket([])}
          />
        )}

        {currentPage === 'blog' && (
          <BlogPage
            posts={blogPosts}
            onOpenPost={(slug) => navigate('blog-details', { blogSlug: slug })}
          />
        )}

        {currentPage === 'blog-details' && (
          <BlogDetailsPage post={activeBlogPost} onBack={() => navigate('blog')} />
        )}

        {currentPage === 'about' && (
          <AboutPage settings={settings} staff={staff} onNavigate={navigate} />
        )}

        {currentPage === 'contact' && <ContactAndRepairPage settings={settings} />}

        {currentPage === 'faq' && <FaqPage faqs={faqs} />}

        {currentPage === 'help-center' && (
          <HelpCenterPage settings={settings} faqs={faqs} onNavigate={navigate} />
        )}

        {(currentPage === 'terms' || currentPage === 'privacy' || currentPage === 'cookies') && (
          <LegalPolicyPage kind={currentPage} settings={settings} />
        )}

        {currentPage === 'auth' && (
          <AuthAccountPage
            user={user}
            onAuthChange={(nextUser) => {
              setUser(nextUser);
              if (nextUser?.role === 'admin') {
                navigate('admin');
              }
            }}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'admin' &&
          (user?.role === 'admin' ? (
            <AdminPanel onRefreshPublicData={loadPublicData} />
          ) : (
            <AuthAccountPage
              user={user}
              onAuthChange={(nextUser) => {
                setUser(nextUser);
              }}
              onNavigate={navigate}
            />
          ))}
      </main>

      <Footer settings={settings} onNavigate={(page) => navigate(page)} />

      <QuoteBagDrawer
        open={basketOpen}
        items={basket}
        onClose={() => setBasketOpen(false)}
        onUpdateQty={(idx, qty) =>
          setBasket((prev) => prev.map((it, i) => (i === idx ? { ...it, quantity: qty } : it)))
        }
        onRemoveItem={(idx) => setBasket((prev) => prev.filter((_, i) => i !== idx))}
        onProceedToOrder={() => navigate('order')}
      />

      <ChatbotWidget brandName={settings.brandName} />
      <CookieConsentBar onViewPolicy={() => navigate('cookies')} />
    </div>
  );
}
