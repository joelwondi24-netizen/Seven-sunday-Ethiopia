import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  CheckCircle2,
  DatabaseBackup,
  ExternalLink,
  FileText,
  Film,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  Moon,
  Newspaper,
  Package,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { formatBirr } from '../../utils/formatPrice.ts';
import { AdminOverviewPayload, AuthUser, PageRoute } from '../../types.ts';
import { AdminAppearanceEditor, AdminSeoManager } from './AdminAppearanceAndSeo.tsx';
import {
  AdminBlogManager,
  AdminCategoriesManager,
  AdminPagesEditor,
  AdminProductsManager,
  AdminServicesManager,
  AdminVideosAndFaqManager,
} from './AdminContentEditors.tsx';
import { AdminMediaCenter } from './AdminMediaCenter.tsx';
import {
  AdminBackupsManager,
  AdminMarketingManager,
  AdminOrdersManager,
  AdminRbacManager,
  AdminSecurityLogsManager,
  AdminSettingsManager,
} from './AdminSecurityAndOps.tsx';
import {
  ADMIN_DICT,
  AdminSectionTab,
  AdminUiLang,
  hasAdminPermission,
  isAnyAdminRole,
} from './adminI18n.ts';

interface AdminDashboardProps {
  user: AuthUser | null;
  onAuthChange: (user: AuthUser | null) => void;
  onNavigate: (page: PageRoute) => void;
  onRefreshPublicData: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onAuthChange,
  onNavigate,
  onRefreshPublicData,
  darkMode,
  onToggleDarkMode,
}) => {
  const [uiLang, setUiLang] = useState<AdminUiLang>(() =>
    localStorage.getItem('ss_admin_lang') === 'am' ? 'am' : 'en'
  );
  const dict = ADMIN_DICT[uiLang];

  // Login / 2FA Gate state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Dashboard shell state
  const [activeTab, setActiveTab] = useState<AdminSectionTab>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  // Data state
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ text: string; isErr: boolean } | null>(null);

  // Profile & 2FA state
  const [profName, setProfName] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [verifyEnableCode, setVerifyEnableCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [disablePwd, setDisablePwd] = useState('');

  useEffect(() => {
    localStorage.setItem('ss_admin_lang', uiLang);
  }, [uiLang]);

  const notify = useCallback((text: string, isErr = false) => {
    setBanner({ text, isErr });
    setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const loadOverview = useCallback(async () => {
    if (!user || !isAnyAdminRole(user.role)) return;
    setLoading(true);
    setLoadErr(null);
    try {
      const res = await fetch('/api/admin/overview');
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          onAuthChange(null);
        }
        setLoadErr(json.error || 'Failed to load administration console.');
      } else {
        setData(json);
        if (json.currentUser) {
          setProfName(json.currentUser.fullName);
          setProfPhone(json.currentUser.phone);
          onAuthChange(json.currentUser);
        }
      }
    } catch {
      setLoadErr('Network error connecting to administration server.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (user && isAnyAdminRole(user.role)) {
      loadOverview();
    }
  }, [user?.id, user?.role, loadOverview]);

  const refreshAll = useCallback(() => {
    loadOverview();
    onRefreshPublicData();
  }, [loadOverview, onRefreshPublicData]);

  // --- AUTH GATE HANDLERS ---
  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(json.error || 'Invalid credentials.');
      } else if (json.requires2fa && json.pendingToken) {
        setPendingToken(json.pendingToken);
        setTotpCode('');
      } else if (json.user) {
        if (!isAnyAdminRole(json.user.role)) {
          await fetch('/api/auth/logout', { method: 'POST' });
          setAuthError('Access denied: authorized administrator privileges required.');
          onAuthChange(null);
        } else {
          onAuthChange(json.user);
          setLoginPassword('');
        }
      }
    } catch {
      setAuthError('Network error signing in.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerify2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingToken) return;
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingToken, code: totpCode }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(json.error || 'Invalid 2FA verification code.');
      } else if (json.user) {
        if (!isAnyAdminRole(json.user.role)) {
          await fetch('/api/auth/logout', { method: 'POST' });
          setAuthError('Authorized administrator privileges required.');
          setPendingToken(null);
          onAuthChange(null);
        } else {
          setPendingToken(null);
          setTotpCode('');
          onAuthChange(json.user);
        }
      }
    } catch {
      setAuthError('Network error verifying 2FA.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setData(null);
    onAuthChange(null);
  };

  // --- GLOBAL SEARCH ACROSS ADMIN MODULES ---
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q || !data) return [];
    const results: Array<{ label: string; sub: string; tab: AdminSectionTab }> = [];
    data.orders
      .filter((o) => o.orderReference.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((o) =>
        results.push({ label: `Order ${o.orderReference}`, sub: `${o.customerName} · ${o.status}`, tab: 'orders' })
      );
    data.products
      .filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) =>
        results.push({ label: p.name, sub: `SKU ${p.sku} · ${p.stockStatus}`, tab: 'products' })
      );
    data.mediaLibrary
      .filter((m) => m.title.toLowerCase().includes(q) || m.fileName.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((m) =>
        results.push({ label: m.title, sub: `Media (${m.type}) · ${m.folder}`, tab: 'media' })
      );
    data.blogPosts
      .filter((b) => b.title.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((b) =>
        results.push({ label: b.title, sub: `Article · ${b.status || (b.published ? 'published' : 'draft')}`, tab: 'blog' })
      );
    data.services
      .filter((s) => s.title.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((s) => results.push({ label: s.title, sub: `Service · ${s.category}`, tab: 'services' }));
    return results;
  }, [globalSearch, data]);

  // --- 14-DAY ANALYTICS SERIES ---
  const analyticsDays = useMemo(() => {
    const out: Array<{ date: string; label: string; visits: number; orders: number }> = [];
    const dailyMap = data?.visitorStats?.daily || {};
    const orderByDate: Record<string, number> = {};
    (data?.orders || []).forEach((o) => {
      const d = o.createdAt.slice(0, 10);
      orderByDate[d] = (orderByDate[d] || 0) + 1;
    });
    for (let i = 13; i >= 0; i -= 1) {
      const dt = new Date(Date.now() - i * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      out.push({
        date: iso,
        label: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        visits: dailyMap[iso] || 0,
        orders: orderByDate[iso] || 0,
      });
    }
    return out;
  }, [data]);

  const maxVisits = useMemo(() => Math.max(5, ...analyticsDays.map((d) => d.visits)), [analyticsDays]);

  // --- NAVIGATION CONFIG WITH RBAC GATING ---
  const effectiveUser = data?.currentUser || user;
  const navItems: Array<{
    id: AdminSectionTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }> = [
    { id: 'overview', label: dict.tabs.overview, icon: LayoutDashboard, visible: hasAdminPermission(effectiveUser, 'overview.view') },
    { id: 'orders', label: dict.tabs.orders, icon: ShoppingBag, visible: hasAdminPermission(effectiveUser, 'orders.manage') },
    { id: 'products', label: dict.tabs.products, icon: Package, visible: hasAdminPermission(effectiveUser, 'products.write') },
    { id: 'categories', label: dict.tabs.categories, icon: Layers, visible: hasAdminPermission(effectiveUser, 'categories.write') },
    { id: 'services', label: dict.tabs.services, icon: Briefcase, visible: hasAdminPermission(effectiveUser, 'services.write') },
    { id: 'media', label: dict.tabs.media, icon: ImageIcon, visible: hasAdminPermission(effectiveUser, 'media.read') },
    { id: 'pages', label: dict.tabs.pages, icon: FileText, visible: hasAdminPermission(effectiveUser, 'content.write') },
    { id: 'blog', label: dict.tabs.blog, icon: Newspaper, visible: hasAdminPermission(effectiveUser, 'blog.write') },
    {
      id: 'videos_faq',
      label: dict.tabs.videos_faq,
      icon: Film,
      visible: hasAdminPermission(effectiveUser, 'media.read') || hasAdminPermission(effectiveUser, 'content.write'),
    },
    { id: 'appearance', label: dict.tabs.appearance, icon: Palette, visible: hasAdminPermission(effectiveUser, 'appearance.write') },
    { id: 'seo', label: dict.tabs.seo, icon: Globe, visible: hasAdminPermission(effectiveUser, 'seo.write') },
    { id: 'marketing', label: dict.tabs.marketing, icon: Mail, visible: hasAdminPermission(effectiveUser, 'marketing.manage') },
    { id: 'users', label: dict.tabs.users, icon: Users, visible: hasAdminPermission(effectiveUser, 'admins.manage') },
    { id: 'settings', label: dict.tabs.settings, icon: Settings, visible: hasAdminPermission(effectiveUser, 'settings.write') },
    { id: 'backups', label: dict.tabs.backups, icon: DatabaseBackup, visible: hasAdminPermission(effectiveUser, 'backups.manage') },
    { id: 'security', label: dict.tabs.security, icon: Activity, visible: hasAdminPermission(effectiveUser, 'security.view') },
    { id: 'profile', label: dict.tabs.profile, icon: UserCheck, visible: true },
  ];

  // --- PRIVATE ADMIN GATE SCREEN ---
  if (!user || !isAnyAdminRole(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#293858] via-[#1F2C47] to-[#121C30] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
          <div className="p-6 bg-[#293858] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/Seven_Sunday_app_icon_e967a609.png"
                alt="Seven Sunday Ethiopia"
                className="w-10 h-10 rounded-xl bg-white p-1 object-contain"
              />
              <div>
                <h1 className="font-bold text-base leading-tight">{dict.brandTitle}</h1>
                <p className="text-[11px] text-[#8CD3FF]">{dict.brandSub}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setUiLang(uiLang === 'en' ? 'am' : 'en')}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-semibold"
              >
                {uiLang === 'en' ? 'አማ' : 'EN'}
              </button>
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label="Toggle theme"
                className="p-1.5 rounded bg-white/10 hover:bg-white/20"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="flex items-start gap-2.5">
              <Lock className="w-5 h-5 text-[#1178B9] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-base text-[#293858] dark:text-white">{dict.signInTitle}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{dict.signInSubtitle}</p>
              </div>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
                {authError}
              </div>
            )}

            {!pendingToken ? (
              <form onSubmit={handleAdminSignIn} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">{dict.email}</label>
                  <input
                    type="email"
                    required
                    autoComplete="username"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@sevensundayethiopia.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{dict.password}</label>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {authLoading ? '...' : dict.signInBtn}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerify2fa} className="space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Enter the 6-digit code from your authenticator app or an unused single-use backup code.
                </p>
                <div>
                  <label className="block text-xs font-semibold mb-1">{dict.twoFactorCode}</label>
                  <input
                    type="text"
                    required
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm font-mono-tabular tracking-widest"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingToken(null);
                      setAuthError(null);
                    }}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="flex-1 py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-sm font-semibold"
                  >
                    {authLoading ? '...' : dict.verify2faBtn}
                  </button>
                </div>
              </form>
            )}

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="text-[#1178B9] hover:underline font-semibold"
              >
                &larr; {dict.backToSite}
              </button>
              <span className="text-slate-400">Seven Sunday Manufacturing &amp; Trading PLC</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- NOTIFICATION ACTIONS ---
  const handleMarkNotificationRead = async (id: string, targetTab: string) => {
    await fetch(`/api/admin/notifications/${id}/read`, { method: 'PATCH' });
    setNotifOpen(false);
    if (navItems.some((n) => n.id === targetTab && n.visible)) {
      setActiveTab(targetTab as AdminSectionTab);
    }
    loadOverview();
  };

  const handleMarkAllRead = async () => {
    await fetch('/api/admin/notifications/read-all', { method: 'POST' });
    loadOverview();
  };

  // --- OWN PROFILE & 2FA HANDLERS ---
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: profName, phone: profPhone }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) notify(json.error || 'Profile update failed.', true);
    else {
      notify('Administrator profile updated.');
      loadOverview();
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/profile/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: curPwd, newPassword: newPwd }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) notify(json.error || 'Could not update password.', true);
    else {
      notify('Password updated cleanly.');
      setCurPwd('');
      setNewPwd('');
    }
  };

  const handleStart2faSetup = async () => {
    const res = await fetch('/api/admin/profile/2fa/setup', { method: 'POST' });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setTotpSetup(json);
      setBackupCodes(null);
    } else {
      notify(json.error || 'Could not initiate 2FA setup.', true);
    }
  };

  const handleEnable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/profile/2fa/enable', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: verifyEnableCode }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      notify(json.error || 'Invalid authenticator verification code.', true);
    } else {
      setBackupCodes(json.backupCodes || []);
      setTotpSetup(null);
      setVerifyEnableCode('');
      notify('Two-Factor Authentication is now enabled on your account.');
      loadOverview();
    }
  };

  const handleDisable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/profile/2fa/disable', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: disablePwd }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) notify(json.error || 'Password verification failed.', true);
    else {
      setDisablePwd('');
      notify('Two-Factor Authentication disabled.');
      loadOverview();
    }
  };

  const sidebarListContent = (isMobileDrawer = false) => (
    <div className="flex flex-col h-full bg-[#293858] text-slate-100 select-none">
      <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        {(!sidebarCollapsed || isMobileDrawer) && (
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={data?.settings.logoUrl || '/assets/aistudio/Seven_Sunday_app_icon_e967a609.png'}
              alt="Seven Sunday"
              className="w-8 h-8 rounded-lg bg-white p-0.5 object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="font-bold text-xs text-white truncate">{dict.brandTitle}</p>
              <p className="text-[10px] text-[#8CD3FF] truncate">
                {effectiveUser?.normalizedRole?.replace('_', ' ') || 'admin'}
              </p>
            </div>
          </div>
        )}
        {isMobileDrawer ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-lg hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
            aria-label="Collapse sidebar"
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
        {navItems
          .filter((n) => n.visible)
          .map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                title={item.label}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#1178B9] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                } ${sidebarCollapsed && !isMobileDrawer ? 'justify-center px-2' : ''}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {(!sidebarCollapsed || isMobileDrawer) && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold ${
            sidebarCollapsed && !isMobileDrawer ? 'justify-center px-2' : ''
          }`}
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          {(!sidebarCollapsed || isMobileDrawer) && <span className="truncate">{dict.viewStorefront}</span>}
        </button>
        <button
          type="button"
          onClick={handleSignOut}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-200 hover:bg-rose-500/20 text-xs font-semibold ${
            sidebarCollapsed && !isMobileDrawer ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!sidebarCollapsed || isMobileDrawer) && <span>{dict.signOut}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F3F5F8] dark:bg-[#0F172A] text-[#293858] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen transition-all duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {sidebarListContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">{sidebarListContent(true)}</div>
          <div className="flex-1 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#16223B]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-bold text-sm sm:text-base text-[#293858] dark:text-white truncate">
                {dict.tabs[activeTab]}
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-500 truncate">
                {data?.settings.companyName || 'Seven Sunday Manufacturing & Trading PLC'}
              </p>
            </div>
          </div>

          {/* Global Admin Search */}
          <div className="hidden md:block relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder={dict.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F3F5F8] dark:bg-[#0F172A] text-xs"
            />
            {globalSearch.trim() && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-700 shadow-xl p-2 z-50 max-h-80 overflow-y-auto space-y-1">
                {searchResults.length > 0 ? (
                  searchResults.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setActiveTab(r.tab);
                        setGlobalSearch('');
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F3F5F8] dark:hover:bg-slate-800 text-xs"
                    >
                      <p className="font-bold text-[#293858] dark:text-white truncate">{r.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">{r.sub}</p>
                    </button>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 p-3 text-center">No matching admin items found.</p>
                )}
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={loadOverview}
              title={dict.refreshData}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F3F5F8] dark:hover:bg-slate-800"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#1178B9]' : ''}`} />
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={dict.notifications}
                className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F3F5F8] dark:hover:bg-slate-800"
              >
                <Bell className="w-4 h-4" />
                {(data?.stats.unreadNotifications || 0) > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {data?.stats.unreadNotifications}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-700 shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="font-bold text-xs">{dict.notifications}</span>
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-[11px] font-semibold text-[#1178B9] hover:underline"
                    >
                      {dict.markAllRead}
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {(data?.notifications || []).slice(0, 15).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleMarkNotificationRead(n.id, n.targetTab)}
                        className={`w-full text-left px-4 py-3 hover:bg-[#F3F5F8] dark:hover:bg-slate-800/60 space-y-0.5 ${
                          !n.read ? 'bg-[#1178B9]/5 dark:bg-[#1178B9]/10' : ''
                        }`}
                      >
                        <p className="text-xs font-bold text-[#293858] dark:text-white flex items-center justify-between gap-2">
                          <span className="truncate">{n.title}</span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-[#1178B9] shrink-0" />}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300">{n.message}</p>
                        <p className="text-[10px] text-slate-400 font-mono-tabular">
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </button>
                    ))}
                    {(!data?.notifications || data.notifications.length === 0) && (
                      <p className="p-6 text-center text-xs text-slate-500">{dict.noNotifications}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setUiLang(uiLang === 'en' ? 'am' : 'en')}
              className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-[#F3F5F8] dark:hover:bg-slate-800"
            >
              {uiLang === 'en' ? 'አማ' : 'EN'}
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label="Toggle dark mode"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F3F5F8] dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F3F5F8] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#1178B9]" />
              <span className="max-w-[110px] truncate">{effectiveUser?.fullName}</span>
            </button>
          </div>
        </header>

        {/* Feedback Toast / Error Banner */}
        {banner && (
          <div className="px-4 sm:px-6 pt-4">
            <div
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
                banner.isErr
                  ? 'bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200'
                  : 'bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
              }`}
            >
              <span>{banner.text}</span>
              <button type="button" onClick={() => setBanner(null)}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {loadErr && (
          <div className="p-4 sm:p-6">
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
              {loadErr}
            </div>
          </div>
        )}

        {/* Active Section Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1500px] w-full mx-auto">
          {!data && loading ? (
            <div className="py-20 text-center text-sm text-slate-500">Loading private workspace...</div>
          ) : data ? (
            <>
              {/* OVERVIEW DASHBOARD */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* 8 Compact KPI Metric Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                    {[
                      { label: dict.kpis.visitors, val: data.stats.totalVisitors, icon: BarChart3, color: 'text-[#1178B9]' },
                      { label: dict.kpis.orders, val: data.stats.totalOrders, icon: ShoppingBag, color: 'text-emerald-600' },
                      { label: dict.kpis.pendingOrders, val: data.stats.pendingOrders, icon: Sparkles, color: 'text-amber-600' },
                      { label: dict.kpis.products, val: data.stats.totalProducts, icon: Package, color: 'text-[#293858] dark:text-white' },
                      { label: dict.kpis.articles, val: data.stats.totalPublishedArticles, icon: Newspaper, color: 'text-[#1178B9]' },
                      {
                        label: dict.kpis.mediaFiles,
                        val: data.stats.totalImages + data.stats.totalVideos,
                        icon: ImageIcon,
                        color: 'text-indigo-600',
                      },
                      { label: dict.kpis.subscribers, val: data.stats.newsletterSubscribers, icon: Mail, color: 'text-sky-600' },
                      { label: dict.kpis.admins, val: data.stats.totalAdmins, icon: Shield, color: 'text-emerald-600' },
                    ].map((kpi) => {
                      const KIcon = kpi.icon;
                      return (
                        <div
                          key={kpi.label}
                          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-slate-500 truncate">{kpi.label}</p>
                            <p className={`text-2xl font-extrabold font-mono-tabular mt-1 ${kpi.color}`}>
                              {kpi.val.toLocaleString()}
                            </p>
                          </div>
                          <div className="p-2 rounded-xl bg-[#F3F5F8] dark:bg-slate-800 shrink-0">
                            <KIcon className="w-4 h-4 text-[#1178B9]" />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Quick Action Shortcuts + 14-Day Activity Chart */}
                  <div className="grid lg:grid-cols-12 gap-6 items-start">
                    {/* 14-Day Website Visits & Orders Chart */}
                    <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-bold text-sm text-[#293858] dark:text-white">
                            14-Day Storefront Visits &amp; Order Activity
                          </h2>
                          <p className="text-xs text-slate-500">Live tracked public website traffic and daily order volume</p>
                        </div>
                        <div className="flex items-center gap-4 text-[11px] font-semibold">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-xs bg-[#1178B9]" />
                            Visits
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-xs bg-[#293858] dark:bg-emerald-400" />
                            Orders
                          </span>
                        </div>
                      </div>

                      <div className="h-48 flex items-end gap-1.5 sm:gap-2.5 pt-4 border-b border-slate-200 dark:border-slate-800 pb-2">
                        {analyticsDays.map((day) => {
                          const vPct = Math.max(4, Math.round((day.visits / maxVisits) * 100));
                          return (
                            <div key={day.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group">
                              <div className="w-full flex items-end justify-center gap-0.5 h-36">
                                <div
                                  title={`${day.label}: ${day.visits} visits`}
                                  style={{ height: `${vPct}%` }}
                                  className="w-full max-w-[18px] rounded-t bg-[#1178B9]/85 group-hover:bg-[#1178B9] transition-all"
                                />
                                {day.orders > 0 && (
                                  <div
                                    title={`${day.label}: ${day.orders} orders`}
                                    style={{ height: `${Math.min(100, Math.max(12, day.orders * 22))}%` }}
                                    className="w-2 rounded-t bg-[#293858] dark:bg-emerald-400"
                                  />
                                )}
                              </div>
                              <span className="text-[9px] font-mono-tabular text-slate-400 truncate max-w-full">
                                {day.label.split(' ')[1] || day.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Launch Panel */}
                    <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-3">
                      <h2 className="font-bold text-sm text-[#293858] dark:text-white">Quick Management Actions</h2>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { label: 'Upload Media', tab: 'media' as AdminSectionTab, icon: ImageIcon, perm: 'media.write' },
                          { label: 'Add Product', tab: 'products' as AdminSectionTab, icon: Package, perm: 'products.write' },
                          { label: 'Write News', tab: 'blog' as AdminSectionTab, icon: Newspaper, perm: 'blog.write' },
                          { label: 'Customize Site', tab: 'appearance' as AdminSectionTab, icon: Palette, perm: 'appearance.write' },
                          { label: 'Manage Services', tab: 'services' as AdminSectionTab, icon: Briefcase, perm: 'services.write' },
                          { label: 'Run Backup', tab: 'backups' as AdminSectionTab, icon: DatabaseBackup, perm: 'backups.manage' },
                        ]
                          .filter((a) => hasAdminPermission(effectiveUser, a.perm))
                          .map((act) => {
                            const AIcon = act.icon;
                            return (
                              <button
                                key={act.label}
                                type="button"
                                onClick={() => setActiveTab(act.tab)}
                                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F3F5F8] dark:bg-[#0F172A] hover:border-[#1178B9] text-left space-y-1 transition-colors"
                              >
                                <AIcon className="w-4 h-4 text-[#1178B9]" />
                                <p className="text-xs font-bold text-[#293858] dark:text-white">{act.label}</p>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  </div>

                  {/* Operational Feeds: Media, Recent Orders, Recent Security Logins */}
                  <div className="grid lg:grid-cols-3 gap-6">
                    {/* Recent Media Uploads */}
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                          Recent Media Library
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('media')}
                          className="text-[11px] font-semibold text-[#1178B9]"
                        >
                          Open Library
                        </button>
                      </div>
                      <div className="space-y-2.5">
                        {data.mediaLibrary.slice(0, 5).map((m) => (
                          <div key={m.id} className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                              {m.type === 'video' ? (
                                <video src={m.url} className="w-full h-full object-cover" muted />
                              ) : (
                                <img src={m.url} alt={m.title} className="w-full h-full object-cover" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-[#293858] dark:text-white truncate">{m.title}</p>
                              <p className="text-[10px] text-slate-500 font-mono-tabular">
                                {m.type.toUpperCase()} · {m.folder}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Recent Orders */}
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">Recent Orders</h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('orders')}
                          className="text-[11px] font-semibold text-[#1178B9]"
                        >
                          View All
                        </button>
                      </div>
                      <div className="space-y-2.5">
                        {data.orders.slice(0, 5).map((o) => (
                          <div key={o.id} className="flex items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <p className="font-bold text-[#293858] dark:text-white truncate">
                                {o.orderReference} · {o.customerName}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {o.items.length} item(s) ·{' '}
                                {o.subtotalEtb !== null ? formatBirr(o.subtotalEtb) : 'Contact Quote'}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-[#F3F5F8] dark:bg-slate-800 text-[10px] font-bold shrink-0">
                              {o.status}
                            </span>
                          </div>
                        ))}
                        {data.orders.length === 0 && (
                          <p className="text-xs text-slate-500 py-4 text-center">No customer orders logged yet.</p>
                        )}
                      </div>
                    </div>

                    {/* Recent Login Security Activity */}
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                          Recent Login Activity
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('security')}
                          className="text-[11px] font-semibold text-[#1178B9]"
                        >
                          Audit Logs
                        </button>
                      </div>
                      <div className="space-y-2.5">
                        {data.loginActivity.slice(0, 5).map((l) => (
                          <div key={l.id} className="flex items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <p className="font-semibold truncate">{l.email}</p>
                              <p className="text-[10px] text-slate-500 font-mono-tabular">
                                {l.ip} · {new Date(l.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                                l.success ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {l.success ? 'OK' : 'Denied'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ORDERS & INQUIRIES */}
              {activeTab === 'orders' && (
                <AdminOrdersManager
                  orders={data.orders}
                  contacts={data.contacts}
                  canManage={hasAdminPermission(effectiveUser, 'orders.manage')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* PRODUCTS */}
              {activeTab === 'products' && (
                <AdminProductsManager
                  products={data.products}
                  categories={data.categories}
                  mediaLibrary={data.mediaLibrary}
                  canWrite={hasAdminPermission(effectiveUser, 'products.write')}
                  canDelete={hasAdminPermission(effectiveUser, 'products.delete')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* CATEGORIES */}
              {activeTab === 'categories' && (
                <AdminCategoriesManager
                  categories={data.categories}
                  mediaLibrary={data.mediaLibrary}
                  canWrite={hasAdminPermission(effectiveUser, 'categories.write')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* SERVICES */}
              {activeTab === 'services' && (
                <AdminServicesManager
                  services={data.services}
                  mediaLibrary={data.mediaLibrary}
                  canWrite={hasAdminPermission(effectiveUser, 'services.write')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* MEDIA MANAGEMENT CENTER */}
              {activeTab === 'media' && (
                <AdminMediaCenter
                  mediaLibrary={data.mediaLibrary}
                  mediaFolders={data.mediaFolders}
                  mediaGalleries={data.mediaGalleries}
                  canWrite={hasAdminPermission(effectiveUser, 'media.write')}
                  canDelete={hasAdminPermission(effectiveUser, 'media.delete')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* WEBSITE PAGES CMS */}
              {activeTab === 'pages' && (
                <AdminPagesEditor
                  settings={data.settings}
                  staff={data.staff}
                  mediaLibrary={data.mediaLibrary}
                  canWrite={hasAdminPermission(effectiveUser, 'content.write')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* BLOG & NEWS */}
              {activeTab === 'blog' && (
                <AdminBlogManager
                  blogPosts={data.blogPosts}
                  mediaLibrary={data.mediaLibrary}
                  canWrite={hasAdminPermission(effectiveUser, 'blog.write')}
                  canPublish={hasAdminPermission(effectiveUser, 'blog.publish')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* VIDEOS & FAQ */}
              {activeTab === 'videos_faq' && (
                <AdminVideosAndFaqManager
                  videos={data.videos}
                  faqs={data.faqs}
                  mediaLibrary={data.mediaLibrary}
                  canMediaWrite={hasAdminPermission(effectiveUser, 'media.write')}
                  canMediaDelete={hasAdminPermission(effectiveUser, 'media.delete')}
                  canContentWrite={hasAdminPermission(effectiveUser, 'content.write')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* LIVE APPEARANCE & SECTION BUILDER */}
              {activeTab === 'appearance' && (
                <AdminAppearanceEditor
                  settings={data.settings}
                  websiteSections={data.websiteSections}
                  mediaLibrary={data.mediaLibrary}
                  canWrite={hasAdminPermission(effectiveUser, 'appearance.write')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* SEO & SITEMAP */}
              {activeTab === 'seo' && (
                <AdminSeoManager
                  settings={data.settings}
                  mediaLibrary={data.mediaLibrary}
                  products={data.products}
                  canWrite={hasAdminPermission(effectiveUser, 'seo.write')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* NEWSLETTER & EMAILS */}
              {activeTab === 'marketing' && (
                <AdminMarketingManager
                  subscribers={data.subscribers}
                  emailLogs={data.emailLogs}
                  canManage={hasAdminPermission(effectiveUser, 'marketing.manage')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* ADMINS & RBAC */}
              {activeTab === 'users' && (
                <AdminRbacManager
                  admins={data.admins}
                  adminRoles={data.adminRoles}
                  adminPermissions={data.adminPermissions}
                  currentUserId={data.currentUser.id}
                  canManage={hasAdminPermission(effectiveUser, 'admins.manage')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* GLOBAL SETTINGS */}
              {activeTab === 'settings' && (
                <AdminSettingsManager
                  settings={data.settings}
                  canWrite={hasAdminPermission(effectiveUser, 'settings.write')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* BACKUP & RESTORE */}
              {activeTab === 'backups' && (
                <AdminBackupsManager
                  backups={data.backups}
                  settings={data.settings}
                  canManage={hasAdminPermission(effectiveUser, 'backups.manage')}
                  canRestore={hasAdminPermission(effectiveUser, 'backups.restore')}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {/* SECURITY & AUDIT LOGS */}
              {activeTab === 'security' && (
                <AdminSecurityLogsManager
                  loginActivity={data.loginActivity}
                  auditLogs={data.auditLogs}
                />
              )}

              {/* MY PROFILE & TWO-FACTOR AUTH */}
              {activeTab === 'profile' && (
                <div className="grid lg:grid-cols-2 gap-6 items-start">
                  <form
                    onSubmit={handleSaveProfile}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4"
                  >
                    <h3 className="font-bold text-sm text-[#293858] dark:text-white flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-[#1178B9]" />
                      Administrator Profile
                    </h3>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={profName}
                        onChange={(e) => setProfName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Email (Account Identifier)</label>
                      <input
                        type="text"
                        disabled
                        value={data.currentUser.email}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-xs text-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Direct Phone</label>
                      <input
                        type="text"
                        value={profPhone}
                        onChange={(e) => setProfPhone(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-mono-tabular"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold"
                    >
                      Update Profile
                    </button>
                  </form>

                  <div className="space-y-6">
                    {/* Change Password */}
                    <form
                      onSubmit={handleChangeOwnPassword}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-3"
                    >
                      <h3 className="font-bold text-sm text-[#293858] dark:text-white flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-[#1178B9]" />
                        Change Password
                      </h3>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Current Password</label>
                        <input
                          type="password"
                          required
                          value={curPwd}
                          onChange={(e) => setCurPwd(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          New Strong Password (8+ chars, upper, lower, number)
                        </label>
                        <input
                          type="password"
                          required
                          value={newPwd}
                          onChange={(e) => setNewPwd(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#293858] hover:bg-[#1E2B45] text-white text-xs font-semibold"
                      >
                        Update Password
                      </button>
                    </form>

                    {/* Two-Factor Authentication */}
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-sm text-[#293858] dark:text-white flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#1178B9]" />
                          Two-Factor Authentication (TOTP)
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            data.currentUser.twoFactorEnabled
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {data.currentUser.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>

                      {!data.currentUser.twoFactorEnabled ? (
                        !totpSetup ? (
                          <button
                            type="button"
                            onClick={handleStart2faSetup}
                            className="px-4 py-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold"
                          >
                            Enable Two-Factor Authentication
                          </button>
                        ) : (
                          <form onSubmit={handleEnable2fa} className="space-y-3">
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              Add this secret key manually in Google Authenticator / Authy, then enter the generated 6-digit code below:
                            </p>
                            <div className="p-3 rounded-lg bg-[#F3F5F8] dark:bg-[#0F172A] font-mono-tabular text-xs break-all select-all">
                              Secret Key: <strong>{totpSetup.secret}</strong>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold mb-1">Verification Code</label>
                              <input
                                type="text"
                                required
                                value={verifyEnableCode}
                                onChange={(e) => setVerifyEnableCode(e.target.value)}
                                placeholder="6-digit code"
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-mono-tabular"
                              />
                            </div>
                            <button
                              type="submit"
                              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                              Verify &amp; Activate 2FA
                            </button>
                          </form>
                        )
                      ) : (
                        <form onSubmit={handleDisable2fa} className="space-y-3">
                          <p className="text-xs text-slate-500">
                            Enter your current password to disable Two-Factor Authentication.
                          </p>
                          <div className="flex gap-2">
                            <input
                              type="password"
                              required
                              value={disablePwd}
                              onChange={(e) => setDisablePwd(e.target.value)}
                              placeholder="Confirm password"
                              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
                            />
                            <button
                              type="submit"
                              className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                            >
                              Disable 2FA
                            </button>
                          </div>
                        </form>
                      )}

                      {backupCodes && (
                        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
                          <p className="text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" />
                            Save Your Single-Use Backup Codes Securely:
                          </p>
                          <div className="grid grid-cols-3 gap-2 font-mono-tabular text-xs">
                            {backupCodes.map((c) => (
                              <span key={c} className="px-2 py-1 rounded bg-white dark:bg-[#0F172A] text-center">
                                {c}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
};
