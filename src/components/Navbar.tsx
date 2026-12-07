import React, { useMemo, useState } from 'react';
import {
  Globe,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { ActiveLanguageCode, LanguageLocaleOption, TranslationDictionary } from '../i18n/useTranslation.ts';
import { formatBirr } from '../utils/formatPrice.ts';
import { isAnyAdminRole } from './admin/adminI18n.ts';
import {
  AuthUser,
  BlogPostRecord,
  CategoryRecord,
  CompanySettingsRecord,
  PageRoute,
  ProductRecord,
} from '../types.ts';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute, opts?: { categoryId?: string; productId?: string; blogSlug?: string; search?: string }) => void;
  settings: CompanySettingsRecord;
  categories: CategoryRecord[];
  products: ProductRecord[];
  blogPosts: BlogPostRecord[];
  basketCount: number;
  onOpenBasket: () => void;
  user: AuthUser | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  lang: ActiveLanguageCode;
  languages: LanguageLocaleOption[];
  onChangeLanguage: (lang: ActiveLanguageCode) => void;
  t: TranslationDictionary;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  settings,
  categories,
  products,
  blogPosts,
  basketCount,
  onOpenBasket,
  user,
  darkMode,
  onToggleDarkMode,
  lang,
  languages,
  onChangeLanguage,
  t,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setSearchFocused(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const matchedCats = categories.filter(
      (c) => c.name.toLowerCase().includes(q) || c.englishName.toLowerCase().includes(q)
    );
    const matchedProds = products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.amharicName.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.size.toLowerCase().includes(q)
      )
      .slice(0, 6);
    const matchedPosts = blogPosts
      .filter((b) => b.title.toLowerCase().includes(q) || b.summary.toLowerCase().includes(q))
      .slice(0, 3);
    return { matchedCats, matchedProds, matchedPosts };
  }, [query, categories, products, blogPosts]);

  const translatedNavLabels: Partial<Record<PageRoute, string>> = {
    home: t.nav.home,
    products: t.nav.products,
    order: t.nav.order,
    blog: t.nav.blog,
    about: t.nav.about,
    contact: t.nav.contact,
    faq: t.nav.faq,
    'help-center': t.nav.helpCenter,
  };

  const defaultNavLinks: Array<{ page: PageRoute; label: string }> = [
    { page: 'home', label: t.nav.home },
    { page: 'products', label: t.nav.products },
    { page: 'order', label: t.nav.order },
    { page: 'blog', label: t.nav.blog },
    { page: 'about', label: t.nav.about },
    { page: 'contact', label: t.nav.contact },
    { page: 'faq', label: t.nav.faq },
    { page: 'help-center', label: t.nav.helpCenter },
  ];

  const navLinks: Array<{ page: PageRoute; label: string }> =
    settings.appearance?.navLinks && settings.appearance.navLinks.length > 0
      ? [...settings.appearance.navLinks]
          .filter((item) => item.visible !== false)
          .sort((a, b) => a.order - b.order)
          .map((item) => ({
            page: item.page,
            label: lang === 'en' ? item.label : translatedNavLabels[item.page] || item.label,
          }))
      : defaultNavLinks;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchFocused(false);
    setMobileOpen(false);
    onNavigate('products', { search: query.trim() });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md">
      {/* Subtle Top Contact Bar */}
      <div className="bg-[#293858] text-white text-[11px] sm:text-xs py-1.5 px-3 sm:px-4">
        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto flex items-center justify-between gap-2 min-w-0">
          <p className="font-medium tracking-wide truncate min-w-0">
            {settings.companyName} — <span className="text-[#7CC4F2]">{settings.tagline}</span>
          </p>
          <div className="hidden sm:flex items-center gap-4 text-slate-200 font-mono-tabular shrink-0">
            <a href={`tel:${settings.phone.replace(/[^+0-9]/g, '')}`} className="hover:text-white transition-colors">
              Tel: {settings.phone}
            </a>
            <a
              href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              WhatsApp: {settings.whatsapp}
            </a>
            <span className="hidden lg:inline">{settings.email}</span>
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3 min-w-0">
        {/* Brand Mark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 text-left min-w-0 shrink focus-visible:outline-none group"
        >
          <img
            src={settings.logoUrl}
            alt={settings.brandName}
            className="h-8 min-[380px]:h-9 sm:h-10 w-auto max-w-[116px] min-[380px]:max-w-[148px] sm:max-w-[165px] rounded-lg object-contain bg-white border border-slate-200 px-1.5 sm:px-2 py-1 shadow-xs shrink-0"
          />
          <div className="hidden 2xl:block leading-tight shrink-0">
            <span className="block font-bold text-sm text-[#293858] dark:text-white tracking-tight group-hover:text-[#1178B9] transition-colors whitespace-nowrap">
              {settings.brandName}
            </span>
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {settings.tagline}
            </span>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-1">
          {navLinks.map((item) => {
            const active = currentPage === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigate(item.page)}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1178B9]/10 text-[#1178B9] dark:bg-[#1178B9]/25 dark:text-[#6EC1F6]'
                    : 'text-[#293858] dark:text-slate-200 hover:bg-[#F3F5F8] dark:hover:bg-slate-800 hover:text-[#1178B9]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Desktop Live Search */}
        <div className="hidden md:block relative flex-1 max-w-xs lg:max-w-sm">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              aria-label={t.nav.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F3F5F8] dark:bg-slate-800/80 text-[#293858] dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1178B9]"
            />
          </form>

          {searchFocused && searchResults && (
            <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16223B] shadow-xl p-3 z-50 max-h-96 overflow-y-auto">
              {searchResults.matchedCats.length === 0 &&
              searchResults.matchedProds.length === 0 &&
              searchResults.matchedPosts.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-3 text-center">
                  No matches found for &ldquo;{query}&rdquo;. Try Amharic or English keywords.
                </p>
              ) : (
                <div className="space-y-3 text-sm">
                  {searchResults.matchedCats.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Categories</p>
                      {searchResults.matchedCats.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onMouseDown={() => {
                            setQuery('');
                            onNavigate('products', { categoryId: cat.id });
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[#F3F5F8] dark:hover:bg-slate-800 font-medium text-[#293858] dark:text-slate-100"
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.matchedProds.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Products</p>
                      {searchResults.matchedProds.map((prod) => (
                        <button
                          key={prod.id}
                          type="button"
                          onMouseDown={() => {
                            setQuery('');
                            onNavigate('product-details', { productId: prod.id });
                          }}
                          className="w-full flex items-center justify-between gap-2 text-left px-2.5 py-1.5 rounded-lg hover:bg-[#F3F5F8] dark:hover:bg-slate-800"
                        >
                          <span className="truncate font-medium text-[#293858] dark:text-slate-100">{prod.name}</span>
                          <span className="text-xs font-mono-tabular text-[#1178B9] shrink-0">
                            {prod.priceEtb !== null ? formatBirr(prod.priceEtb) : t.actions.contactForPrice}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.matchedPosts.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Case Studies & Blog</p>
                      {searchResults.matchedPosts.map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          onMouseDown={() => {
                            setQuery('');
                            onNavigate('blog-details', { blogSlug: post.slug });
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[#F3F5F8] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 truncate"
                        >
                          {post.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Utility Actions */}
        <div className="flex items-center gap-1 min-[380px]:gap-1.5 sm:gap-2 shrink-0">
          {/* Language Switcher */}
          <div className="relative flex items-center">
            <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute left-2 pointer-events-none" />
            <select
              aria-label="Language Selector"
              value={lang}
              onChange={(e) => onChangeLanguage(e.target.value as ActiveLanguageCode)}
              className="pl-6 min-[380px]:pl-7 pr-1.5 sm:pr-2 min-h-[38px] sm:min-h-[36px] max-w-[82px] min-[380px]:max-w-[116px] sm:max-w-none truncate text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#293858] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1178B9]"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName}
                </option>
              ))}
            </select>
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="min-w-[38px] min-h-[38px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-[#293858] dark:text-slate-200 hover:bg-[#F3F5F8] dark:hover:bg-slate-800 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Order Basket Button */}
          <button
            type="button"
            onClick={onOpenBasket}
            aria-label={`Open Order Basket (${basketCount} items)`}
            className="relative min-w-[38px] min-h-[38px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-[#293858] dark:text-slate-200 hover:bg-[#F3F5F8] dark:hover:bg-slate-800 transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            {basketCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1178B9] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {basketCount}
              </span>
            )}
          </button>

          {/* Account / Admin */}
          {isAnyAdminRole(user?.role) && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                currentPage === 'admin'
                  ? 'bg-[#293858] text-white'
                  : 'bg-[#F3F5F8] dark:bg-slate-800 text-[#293858] dark:text-slate-100 hover:bg-[#1178B9] hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {t.nav.admin}
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg text-xs font-semibold bg-[#1178B9] hover:bg-[#0D6096] text-white transition-colors whitespace-nowrap"
          >
            <User className="w-3.5 h-3.5" />
            {user ? t.nav.account : t.nav.signIn}
          </button>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            className="xl:hidden min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-[#293858] dark:text-slate-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="xl:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] px-3 sm:px-4 py-4 space-y-3 max-h-[calc(100dvh-5.75rem)] overflow-y-auto shadow-lg"
        >
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              aria-label={t.nav.searchPlaceholder}
              className="w-full pl-9 pr-3 min-h-[42px] text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F3F5F8] dark:bg-slate-800 text-[#293858] dark:text-slate-100"
            />
          </form>

          <nav aria-label="Mobile navigation" className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-1.5">
            {navLinks.map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate(item.page);
                }}
                className={`text-left px-3 min-h-[42px] rounded-lg text-sm font-semibold ${
                  currentPage === item.page
                    ? 'bg-[#1178B9] text-white'
                    : 'bg-[#F3F5F8] dark:bg-slate-800 text-[#293858] dark:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate('auth');
              }}
              className="flex-1 min-w-[140px] min-h-[42px] px-3 rounded-lg bg-[#1178B9] text-white text-sm font-semibold"
            >
              {user ? `${t.nav.account} (${user.fullName})` : t.nav.signIn}
            </button>
            {isAnyAdminRole(user?.role) && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate('admin');
                }}
                className="flex-1 min-w-[120px] min-h-[42px] px-3 rounded-lg bg-[#293858] text-white text-sm font-semibold"
              >
                {t.nav.admin}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300 font-mono-tabular">
            <a
              href={`tel:${settings.phone.replace(/[^+0-9]/g, '')}`}
              className="underline underline-offset-2 text-[#1178B9] dark:text-[#7CC4F2]"
            >
              Tel: {settings.phone}
            </a>
            <a
              href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 text-[#1178B9] dark:text-[#7CC4F2]"
            >
              WhatsApp: {settings.whatsapp}
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
