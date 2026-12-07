import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BadgeDollarSign,
  CheckCircle2,
  Download,
  Headphones,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Monitor,
  Phone,
  PlayCircle,
  Repeat,
  RotateCcw,
  ShoppingCart,
  Smile,
  Smartphone,
  Sparkles,
  Truck,
  Wrench,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { TranslationDictionary } from '../i18n/useTranslation.ts';
import { formatBirr } from '../utils/formatPrice.ts';
import {
  BlogPostRecord,
  CategoryRecord,
  CompanySettingsRecord,
  PageRoute,
  ProductRecord,
  ServiceRecord,
  StaffMemberRecord,
  VideoDisplayRecord,
  WebsiteSectionRecord,
} from '../types.ts';

interface HomePageProps {
  settings: CompanySettingsRecord;
  categories: CategoryRecord[];
  products: ProductRecord[];
  blogPosts: BlogPostRecord[];
  staff: StaffMemberRecord[];
  videos: VideoDisplayRecord[];
  services?: ServiceRecord[];
  websiteSections?: WebsiteSectionRecord[];
  t: TranslationDictionary;
  onNavigate: (
    page: PageRoute,
    opts?: { categoryId?: string; productId?: string; blogSlug?: string; orderProduct?: ProductRecord }
  ) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  settings,
  categories,
  products,
  blogPosts,
  videos,
  services = [],
  websiteSections = [],
  t,
  onNavigate,
}) => {
  const { canNativeInstall, isInstalled, platform, triggerInstall } = usePWAInstall();
  const [installNotice, setInstallNotice] = useState<string | null>(null);

  const [subName, setSubName] = useState('');
  const [subEmail, setSubEmail] = useState('');
  const [subConsent, setSubConsent] = useState(false);
  const [subFeedback, setSubFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [subLoading, setSubLoading] = useState(false);

  const featuredProducts = products.filter((p) => p.featured).slice(0, 8);

  const serviceCards = [
    {
      title: 'Online Order',
      desc: 'Order directly from our full manufacturing and trading catalog online in minutes.',
      icon: ShoppingCart,
    },
    {
      title: '24/7 Support',
      desc: settings.supportStatement,
      icon: Headphones,
    },
    {
      title: 'Save Money',
      desc: 'Direct factory and wholesale sourcing designed to stretch household and business budgets.',
      icon: BadgeDollarSign,
    },
    {
      title: 'Happy Sell',
      desc: 'Honest sizing, clear ETB or direct-quote pricing, and dependable resale margins for traders.',
      icon: Smile,
    },
    {
      title: 'Fast Delivery',
      desc: 'Coordinated dispatch across Addis Ababa and regional distribution routes.',
      icon: Truck,
    },
    {
      title: 'Quality Products',
      desc: 'Inspected carpets, mats, insulation sheets, mattresses, acoustic panels, and studio gear.',
      icon: Award,
    },
    {
      title: 'Secure Order Processing',
      desc: 'Server-verified order references, customer confirmation notices, and status tracking.',
      icon: Lock,
    },
    {
      title: 'Customer Satisfaction',
      desc: 'Dedicated after-sales assistance, care advice, and repair coordination.',
      icon: Sparkles,
    },
  ];

  const promoBanners =
    settings.homepage?.promoBanners && settings.homepage.promoBanners.length > 0
      ? settings.homepage.promoBanners
      : [
          {
            id: 'pb-1',
            title: 'Buy quality for life get more',
            subtitle: 'ምንጣፍ & መስገጃ Collections — Built for Homes, Hotels & Mosques',
            image: '/assets/aistudio/carpat_5_baa57872.jpeg',
            categoryId: 'cat-1',
          },
          {
            id: 'pb-2',
            title: 'Buy quality for life get more',
            subtitle: 'ፍራሽ — Mattresses & Bedroom Comfort Engineered for Rest',
            image: '/assets/aistudio/fom_1_f0dce360.webp',
            categoryId: 'cat-4',
          },
          {
            id: 'pb-3',
            title: 'Buy quality for life get more',
            subtitle: 'ሳውንድ ፕሩፍ & የስቲዲዮ ማትሪልያ — Professional Studio Acoustic Solutions',
            image: '/assets/aistudio/studio_1_6b523252.webp',
            categoryId: 'cat-5',
          },
        ];

  const handlePwaClick = async () => {
    setInstallNotice(null);
    if (isInstalled) {
      setInstallNotice('Seven Sunday Ethiopia app is already installed on this device.');
      return;
    }
    if (canNativeInstall) {
      const outcome = await triggerInstall();
      if (outcome === 'installed') {
        setInstallNotice('Installed successfully! You can now launch Seven Sunday Ethiopia from your home screen.');
      } else if (outcome === 'dismissed') {
        setInstallNotice('Install prompt was dismissed. You can tap Install again anytime.');
      }
      return;
    }
    if (platform === 'ios') {
      setInstallNotice('On iPhone or iPad Safari, tap Share -> "Add to Home Screen" to install our web app.');
    } else {
      setInstallNotice(
        'Open your browser menu (Install App / Add to Home Screen) to install the Seven Sunday Ethiopia Web App.'
      );
    }
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubFeedback(null);
    setSubLoading(true);
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: subName,
          email: subEmail,
          consentGiven: subConsent,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSubFeedback({ type: 'ok', text: data.message || 'Subscribed successfully!' });
        setSubName('');
        setSubEmail('');
        setSubConsent(false);
      } else {
        setSubFeedback({ type: 'err', text: data.error || 'Could not complete subscription.' });
      }
    } catch {
      setSubFeedback({ type: 'err', text: 'Network error. Please try again.' });
    } finally {
      setSubLoading(false);
    }
  };

  const DEFAULT_SECTION_KEYS = [
    'hero',
    'categories',
    'featured',
    'videos',
    'benefits',
    'repair',
    'promos',
    'blog',
    'app',
    'newsletter',
    'map',
  ];

  const orderedSections: WebsiteSectionRecord[] =
    websiteSections.length > 0
      ? [...websiteSections].sort((a, b) => a.order - b.order)
      : DEFAULT_SECTION_KEYS.map((key, idx) => ({
          id: `default_${key}`,
          key,
          title: key,
          subtitle: '',
          type: 'builtin' as const,
          visible: true,
          order: idx + 1,
        }));

  const isSectionVisible = (key: string) => {
    const match = orderedSections.find((s) => s.key === key);
    return match ? match.visible !== false : true;
  };

  const builtinSections: Record<string, React.ReactNode> = {
    hero: isSectionVisible('hero') ? (
      <section className="relative overflow-hidden bg-gradient-to-br from-[#293858] via-[#243250] to-[#1A2640] text-white">
        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 py-10 sm:py-12 lg:py-20 grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 min-w-0 space-y-5">
            <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold tracking-wide text-[#8CD3FF]">
              <span>{t.hero.tagline}</span>
              <span aria-hidden="true">&middot;</span>
              <span>{settings.brandName}</span>
            </div>

            <h1 className="text-2xl min-[380px]:text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white">
              {settings.headline || t.hero.headline}
            </h1>

            <p className="text-sm sm:text-base lg:text-lg text-slate-200 leading-relaxed max-w-2xl">
              {settings.heroSubtitle || t.hero.subtitle}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[46px] rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white font-semibold text-sm shadow-sm transition-colors"
              >
                {t.hero.exploreProducts}
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('order')}
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[46px] rounded-lg bg-white text-[#293858] hover:bg-slate-100 font-semibold text-sm shadow-sm transition-colors"
              >
                {t.hero.orderNow}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[46px] rounded-lg border border-white/30 text-white hover:bg-white/10 font-semibold text-sm transition-colors"
              >
                {t.hero.learnAboutUs}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 min-w-0">
            <div className="rounded-2xl overflow-hidden border border-white/15 bg-white/5 shadow-2xl">
              <img
                src={settings.heroBannerImage}
                alt={settings.companyName}
                className="w-full h-52 min-[420px]:h-64 sm:h-80 lg:h-[340px] object-cover"
              />
              <div className="p-3.5 sm:p-4 bg-[#1F2C47]/95 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                <span className="font-semibold truncate">{settings.companyName}</span>
                <span className="font-mono-tabular text-[#8CD3FF] shrink-0">8 Product Categories</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    ) : null,

    categories: isSectionVisible('categories') ? (
      <section className="py-12 sm:py-14 bg-white dark:bg-[#0F172A]">
        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="min-w-0">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#293858] dark:text-white">
                {t.sections.categoriesTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1">
                {t.sections.categoriesSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="inline-flex items-center gap-1.5 min-h-[38px] text-sm font-semibold text-[#1178B9] hover:text-[#0D6096] self-start sm:self-auto"
            >
              View All 64 Listings
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="group min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-[#16223B] overflow-hidden flex flex-col justify-between hover:border-[#1178B9] transition-all"
              >
                <div>
                  <div className="aspect-[4/3] bg-white dark:bg-slate-900 overflow-hidden">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h3 className="font-bold text-base text-[#293858] dark:text-white leading-snug">{cat.name}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{cat.description}</p>
                  </div>
                </div>
                <div className="px-4 pb-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('products', { categoryId: cat.id })}
                    className="w-full min-h-[40px] py-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold transition-colors"
                  >
                    {t.actions.viewProducts}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    ) : null,

    featured: isSectionVisible('featured') ? (
      <section className="py-12 sm:py-14 bg-[#F3F5F8] dark:bg-[#16223B]">
        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="min-w-0">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#293858] dark:text-white">
                {t.sections.featuredTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1">
                {t.sections.featuredSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('products', { categoryId: 'cat-7' })}
              className="inline-flex items-center gap-1.5 min-h-[38px] text-sm font-semibold text-[#1178B9] hover:text-[#0D6096] self-start sm:self-auto"
            >
              Browse Bedding & Comfort
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {featuredProducts.map((product) => {
              const cat = categories.find((c) => c.id === product.categoryId);
              return (
                <article
                  key={product.id}
                  className="min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate('product-details', { productId: product.id })}
                      className="w-full aspect-[4/3] bg-[#F3F5F8] dark:bg-slate-800 overflow-hidden block"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#1178B9] truncate">
                          {cat?.amharicName || cat?.name}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
                          {product.size}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm sm:text-base text-[#293858] dark:text-white leading-snug">
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {product.shortDescription}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 space-y-2.5">
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 gap-2">
                      <span className="font-bold text-sm text-[#293858] dark:text-white font-mono-tabular">
                        {product.priceEtb !== null ? formatBirr(product.priceEtb) : t.actions.contactForPrice}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-[#F3F5F8] dark:bg-slate-800 text-[#293858] dark:text-slate-200 font-medium shrink-0">
                        {product.stockStatus}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('product-details', { productId: product.id })}
                        className="min-h-[40px] py-2 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[#293858] dark:text-slate-100 hover:bg-[#F3F5F8] dark:hover:bg-slate-800 text-xs font-semibold"
                      >
                        {t.actions.viewDetails}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('order', { orderProduct: product })}
                        className="min-h-[40px] py-2 px-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold"
                      >
                        {t.actions.orderNow}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    ) : null,

    videos:
      isSectionVisible('videos') && videos.length > 0 ? (
        <section className="py-12 sm:py-16 bg-white dark:bg-[#0F172A]">
          <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1178B9]/10 text-[#1178B9] text-xs font-bold uppercase tracking-wider">
                <PlayCircle className="w-4 h-4" />
                {settings.brandName} Showcase
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#293858] dark:text-white">
                {t.sections.videosTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Watch Seven Sunday Ethiopia manufacturing introductions, product demonstrations, and installation highlights.
              </p>
            </div>

            <div
              className={
                videos.length === 1
                  ? 'max-w-4xl mx-auto'
                  : 'grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-6xl mx-auto'
              }
            >
              {videos.map((vid) => (
                <ShowcaseVideoCard key={vid.id} vid={vid} />
              ))}
            </div>
          </div>
        </section>
      ) : null,

    benefits: isSectionVisible('benefits') ? (
      <section className="py-14 bg-[#F3F5F8] dark:bg-[#16223B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#293858] dark:text-white">
              {t.sections.benefitsTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1">
              Reliable manufacturing standards, transparent ordering, and responsive customer support.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {serviceCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="p-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] space-y-2.5"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#1178B9]/15 text-[#1178B9] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-[#293858] dark:text-white">{card.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{card.desc}</p>
                </div>
              );
            })}
          </div>

          {services.filter((s) => s.published).length > 0 && (
            <div className="mt-8 pt-8 border-t border-slate-200 dark:border-slate-700/70">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {services
                  .filter((s) => s.published)
                  .sort((a, b) => a.displayOrder - b.displayOrder)
                  .map((srv) => (
                    <div
                      key={srv.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] overflow-hidden flex flex-col justify-between shadow-xs"
                    >
                      <div>
                        {srv.image && (
                          <img src={srv.image} alt={srv.title} loading="lazy" className="w-full h-40 object-cover" />
                        )}
                        <div className="p-5 space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#1178B9]">
                            {srv.category}
                          </span>
                          <h3 className="font-bold text-base text-[#293858] dark:text-white">{srv.title}</h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {srv.shortDescription}
                          </p>
                        </div>
                      </div>
                      <div className="px-5 pb-5">
                        <button
                          type="button"
                          onClick={() => onNavigate(srv.ctaPage || 'contact')}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1178B9] hover:text-[#0D6096]"
                        >
                          {srv.ctaLabel || 'Request Service'}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </section>
    ) : null,

    repair:
      isSectionVisible('repair') && settings.repairDiscountEnabled ? (
        <section className="py-10 bg-[#293858] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-[#1178B9] text-white shrink-0">
                <Wrench className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-widest text-[#7CC4F2]">
                  {settings.repairBannerTitle}
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                  {settings.repairBannerPromo}
                </h2>
                <p className="text-sm text-slate-300">
                  Carpet re-edging, mattress reconditioning, and insulation maintenance service available through Seven Sunday Ethiopia.
                  {(settings.repairValidFrom || settings.repairValidUntil) && (
                    <span className="ml-1 text-slate-200">
                      (Schedule: {settings.repairValidFrom || 'Open'} – {settings.repairValidUntil || 'Ongoing'})
                    </span>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-6 py-3 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white font-semibold text-sm shrink-0 transition-colors"
            >
              {t.actions.exploreMore}
            </button>
          </div>
        </section>
      ) : null,

    promos: isSectionVisible('promos') ? (
      <section className="py-12 bg-white dark:bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-5">
          {promoBanners.map((banner, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onNavigate('products', { categoryId: banner.categoryId })}
              className="group relative rounded-xl overflow-hidden text-left border border-slate-200 dark:border-slate-800 h-56 flex items-end p-5"
            >
              <img
                src={banner.image}
                alt={banner.title}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#293858]/95 via-[#293858]/55 to-transparent" />
              <div className="relative z-10 space-y-1">
                <h3 className="font-bold text-lg text-white leading-tight">{banner.title}</h3>
                <p className="text-xs text-slate-200">{banner.subtitle}</p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7CC4F2] pt-1">
                  Shop Collection <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    ) : null,

    blog: isSectionVisible('blog') ? (
      <section className="py-14 bg-[#F3F5F8] dark:bg-[#16223B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#293858] dark:text-white">
                {t.sections.blogTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1">
                {t.sections.blogSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('blog')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1178B9] hover:text-[#0D6096]"
            >
              Read All Case Studies
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {blogPosts.slice(0, 3).map((post) => (
              <article
                key={post.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <img
                    src={post.bannerImage}
                    alt={post.title}
                    loading="lazy"
                    className="w-full h-44 object-cover"
                  />
                  <div className="p-5 space-y-2">
                    <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                      {post.publishedAt}
                    </span>
                    <h3 className="font-bold text-base text-[#293858] dark:text-white leading-snug">{post.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-3">{post.summary}</p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onNavigate('blog-details', { blogSlug: post.slug })}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1178B9] hover:text-[#0D6096]"
                  >
                    {t.actions.readMore}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    ) : null,

    app: isSectionVisible('app') ? (
      <section className="py-12 sm:py-14 bg-[#293858] text-white">
        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 min-w-0 space-y-4">
            <div className="flex items-center gap-3.5">
              <img
                src="/assets/aistudio/Seven_Sunday_app_icon_e967a609.png"
                alt="Seven Sunday Ethiopia App Icon"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white p-1 shadow-lg object-contain shrink-0"
              />
              <div className="min-w-0">
                <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#7CC4F2]">
                  Mobile & Desktop Access
                </span>
                <h2 className="text-xl sm:text-3xl font-extrabold text-white leading-tight">{t.sections.appTitle}</h2>
              </div>
            </div>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              {settings.appDownload.statusMessage}
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={handlePwaClick}
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[46px] rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white font-semibold text-sm transition-colors"
              >
                <Download className="w-4 h-4 shrink-0" />
                {isInstalled
                  ? 'Installed on Device'
                  : canNativeInstall
                    ? 'Install Web App Now'
                    : 'Click here to download our app'}
              </button>

              {settings.appDownload.androidApkUrl && (
                <a
                  href={settings.appDownload.androidApkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 min-h-[46px] rounded-lg bg-white text-[#293858] font-semibold text-sm"
                >
                  <Smartphone className="w-4 h-4" /> Android APK
                </a>
              )}

              {settings.appDownload.playStoreUrl && (
                <a
                  href={settings.appDownload.playStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 min-h-[46px] rounded-lg border border-white/25 text-white font-semibold text-sm"
                >
                  Google Play
                </a>
              )}

              {settings.appDownload.iosAppStoreUrl && (
                <a
                  href={settings.appDownload.iosAppStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 min-h-[46px] rounded-lg border border-white/25 text-white font-semibold text-sm"
                >
                  iOS App Store
                </a>
              )}
            </div>

            {installNotice && (
              <p className="text-xs sm:text-sm text-[#8CD3FF] bg-white/10 border border-white/15 rounded-lg p-3">
                {installNotice}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 min-w-0 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
            <div className="p-4 rounded-xl bg-white/10 border border-white/15 flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-[#7CC4F2] shrink-0" />
              <div className="text-xs min-w-0">
                <p className="font-bold text-white">Android Devices</p>
                <p className="text-slate-300">Install PWA from Chrome or connect Android APK in Admin Settings.</p>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white/10 border border-white/15 flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-[#7CC4F2] shrink-0" />
              <div className="text-xs min-w-0">
                <p className="font-bold text-white">iPhone / iPad</p>
                <p className="text-slate-300">Open in Safari, tap Share, and select Add to Home Screen.</p>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white/10 border border-white/15 flex items-center gap-3">
              <Monitor className="w-5 h-5 text-[#7CC4F2] shrink-0" />
              <div className="text-xs min-w-0">
                <p className="font-bold text-white">Desktop App</p>
                <p className="text-slate-300">Installable desktop shortcut via Edge or Chrome address bar.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    ) : null,

    newsletter: isSectionVisible('newsletter') ? (
      <section className="py-14 bg-white dark:bg-[#0F172A]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-[#16223B] p-6 sm:p-8 space-y-5">
            <div className="text-center space-y-1.5">
              <h2 className="text-2xl font-bold text-[#293858] dark:text-white">{t.sections.newsletterTitle}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Receive Seven Sunday Ethiopia product arrivals, trade alerts, and seasonal repair updates.
              </p>
            </div>

            <form onSubmit={handleNewsletterSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="Full Name"
                  className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm text-[#293858] dark:text-white"
                />
                <input
                  type="email"
                  required
                  value={subEmail}
                  onChange={(e) => setSubEmail(e.target.value)}
                  placeholder="Email Address"
                  className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm text-[#293858] dark:text-white"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={subConsent}
                  onChange={(e) => setSubConsent(e.target.checked)}
                  required
                  className="mt-0.5 rounded border-slate-300 text-[#1178B9]"
                />
                <span>
                  I consent to receive updates and promotional notices from Seven Sunday Ethiopia. I understand I can
                  unsubscribe anytime.
                </span>
              </label>

              <button
                type="submit"
                disabled={subLoading}
                className="w-full py-3 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
              >
                {subLoading ? 'Subscribing...' : t.actions.subscribe}
              </button>

              {subFeedback && (
                <div
                  className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 ${
                    subFeedback.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{subFeedback.text}</span>
                </div>
              )}
            </form>
          </div>
        </div>
      </section>
    ) : null,

    map:
      isSectionVisible('map') &&
      settings.mapEmbedUrl &&
      settings.mapEmbedUrl.startsWith('https://www.google.com/maps/embed') ? (
        <section className="py-12 sm:py-14 bg-[#F3F5F8] dark:bg-[#16223B]">
          <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 min-w-0 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1178B9]/10 text-[#1178B9] text-xs font-bold uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5" />
                Visit {settings.brandName}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#293858] dark:text-white">
                Company Location & Directions
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                {settings.addressText}
              </p>

              <div className="space-y-2.5 pt-2 text-sm text-[#293858] dark:text-slate-200">
                <p className="flex items-center gap-2 font-mono-tabular">
                  <Phone className="w-4 h-4 text-[#1178B9] shrink-0" />
                  <a href={`tel:${settings.phone.replace(/[^+0-9]/g, '')}`} className="hover:text-[#1178B9] break-all">
                    {settings.phone}
                  </a>
                </p>
                <p className="flex items-center gap-2 font-mono-tabular">
                  <MessageCircle className="w-4 h-4 text-[#1178B9] shrink-0" />
                  <a
                    href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#1178B9] break-all"
                  >
                    WhatsApp: {settings.whatsapp}
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#1178B9] shrink-0" />
                  <a href={`mailto:${settings.email}`} className="hover:text-[#1178B9] break-all">
                    {settings.email}
                  </a>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-2">
                {settings.mapLat && settings.mapLng && (
                  <a
                    href={`https://www.google.com/maps?q=${encodeURIComponent(settings.mapLat)},${encodeURIComponent(settings.mapLng)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold transition-colors"
                  >
                    Open in Google Maps
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="px-4 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#293858] dark:text-white hover:bg-white dark:hover:bg-slate-800"
                >
                  Send Inquiry or Repair Request
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 min-w-0">
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] shadow-md">
                <iframe
                  src={settings.mapEmbedUrl}
                  title="Seven Sunday Ethiopia Location Map"
                  className="w-full h-64 sm:h-80 lg:h-96 border-0"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
            </div>
          </div>
        </section>
      ) : null,
  };

  return (
    <div>
      {orderedSections.map((sec) => {
        if (!sec.visible) return null;
        if (sec.type === 'builtin') {
          return <React.Fragment key={sec.id}>{builtinSections[sec.key] || null}</React.Fragment>;
        }
        const toneCls =
          sec.bgTone === 'navy'
            ? 'bg-[#293858] text-white'
            : sec.bgTone === 'alt'
              ? 'bg-[#F3F5F8] dark:bg-[#16223B]'
              : 'bg-white dark:bg-[#0F172A]';
        return (
          <section key={sec.id} className={`py-12 sm:py-14 ${toneCls}`}>
            <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-8 items-center">
              <div className={`${sec.image || sec.videoUrl ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-3`}>
                {sec.subtitle && (
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1178B9]">{sec.subtitle}</p>
                )}
                <h2 className="text-2xl sm:text-3xl font-extrabold">{sec.title}</h2>
                {sec.body && <p className="text-sm sm:text-base opacity-85 leading-relaxed">{sec.body}</p>}
                {sec.ctaLabel && (
                  <button
                    type="button"
                    onClick={() => onNavigate(sec.ctaTarget || 'products')}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold"
                  >
                    {sec.ctaLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {(sec.image || sec.videoUrl) && (
                <div className="lg:col-span-5">
                  {sec.videoUrl ? (
                    <video controls playsInline className="w-full rounded-2xl border border-white/15 bg-black">
                      <source src={sec.videoUrl} type="video/mp4" />
                    </video>
                  ) : sec.image ? (
                    <img src={sec.image} alt={sec.title} className="w-full h-64 object-cover rounded-2xl shadow-lg" />
                  ) : null}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};

const ShowcaseVideoCard: React.FC<{ vid: VideoDisplayRecord }> = ({ vid }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [continuousReplay, setContinuousReplay] = useState(true);

  const handleReplayNow = () => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    void el.play().catch(() => {});
  };

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F3F5F8] dark:bg-[#16223B] overflow-hidden shadow-md">
      <div className="aspect-video bg-black">
        {vid.isEmbed ? (
          <iframe
            src={vid.videoUrl}
            title={vid.title}
            className="w-full h-full border-0"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            ref={videoRef}
            controls
            loop={continuousReplay}
            playsInline
            preload="metadata"
            poster={vid.posterImage || '/assets/aistudio/branding_of_seven_sunday_barannd_6d23adff.png'}
            onEnded={() => {
              if (continuousReplay && videoRef.current) {
                videoRef.current.currentTime = 0;
                void videoRef.current.play().catch(() => {});
              }
            }}
            className="w-full h-full object-cover bg-black"
          >
            <source src={vid.videoUrl} type="video/mp4" />
            Your browser does not support video playback.
          </video>
        )}
      </div>
      <div className="p-4 sm:p-5 text-center space-y-2.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1178B9]">
          {vid.category}
        </span>
        <h3 className="font-bold text-base sm:text-lg text-[#293858] dark:text-white">{vid.title}</h3>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
          {vid.caption}
        </p>
        {!vid.isEmbed && (
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleReplayNow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay Video
            </button>
            <button
              type="button"
              onClick={() => setContinuousReplay((prev) => !prev)}
              aria-pressed={continuousReplay}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border text-xs font-semibold transition-colors ${
                continuousReplay
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'bg-white dark:bg-[#0F172A] border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              Continuous Replay: {continuousReplay ? 'On' : 'Off'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
