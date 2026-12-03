import React, { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  FolderOpen,
  HelpCircle,
  ImagePlus,
  LayoutDashboard,
  Mail,
  Menu,
  Newspaper,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { formatBirr } from '../utils/formatPrice.ts';
import {
  AdminOverviewPayload,
  BlogPostRecord,
  CategoryRecord,
  CompanySettingsRecord,
  FaqEntryRecord,
  OrderRecord,
  ProductRecord,
  StaffMemberRecord,
} from '../types.ts';

interface AdminPanelProps {
  onRefreshPublicData: () => void;
}

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'categories'
  | 'blog'
  | 'staff'
  | 'faq'
  | 'videos'
  | 'newsletter'
  | 'emails'
  | 'settings';

export const AdminPanel: React.FC<AdminPanelProps> = ({ onRefreshPublicData }) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Product editor state
  const [editingProd, setEditingProd] = useState<Partial<ProductRecord> | null>(null);
  // Blog editor state
  const [editingBlog, setEditingBlog] = useState<Partial<BlogPostRecord> | null>(null);
  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<CompanySettingsRecord | null>(null);
  // Newsletter campaign state
  const [campaignSubject, setCampaignSubject] = useState('');
  const [campaignMessage, setCampaignMessage] = useState('');
  // New video showcase state
  const [newVideoTitle, setNewVideoTitle] = useState('');
  const [newVideoCaption, setNewVideoCaption] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newVideoIsEmbed, setNewVideoIsEmbed] = useState(false);

  // Responsive collapsible sidebar state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const loadOverview = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/overview');
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Failed to load admin overview.');
      } else {
        setData(json);
        setSettingsDraft(json.settings);
      }
    } catch {
      setErrorMsg('Network error loading admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleImageUpload = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch('/api/admin/upload-image', { method: 'POST', body: formData });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(json.error || 'Image upload failed.');
      return null;
    }
    return json.url;
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProd) return;
    const isNew = !editingProd.id;
    const endpoint = isNew ? '/api/admin/products' : `/api/admin/products/${editingProd.id}`;
    const res = await fetch(endpoint, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingProd),
    });
    if (res.ok) {
      setEditingProd(null);
      await loadOverview();
      onRefreshPublicData();
      flashNotice(isNew ? 'Product created.' : 'Product updated.');
    } else {
      const d = await res.json().catch(() => ({}));
      setErrorMsg(d.error || 'Failed to save product.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadOverview();
      onRefreshPublicData();
      flashNotice('Product deleted.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderRecord['status']) => {
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadOverview();
      flashNotice(`Order status updated to ${status}.`);
    }
  };

  const handleUpdateCategory = async (cat: CategoryRecord) => {
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cat),
    });
    if (res.ok) {
      await loadOverview();
      onRefreshPublicData();
      flashNotice(`Category "${cat.name}" saved.`);
    }
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlog) return;
    const isNew = !editingBlog.id;
    const res = await fetch(isNew ? '/api/admin/blog' : `/api/admin/blog/${editingBlog.id}`, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingBlog),
    });
    if (res.ok) {
      setEditingBlog(null);
      await loadOverview();
      onRefreshPublicData();
      flashNotice('Blog article saved.');
    }
  };

  const handleDeleteBlog = async (id: string) => {
    const res = await fetch(`/api/admin/blog/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadOverview();
      onRefreshPublicData();
      flashNotice('Blog article deleted.');
    }
  };

  const handleSaveStaff = async (member: StaffMemberRecord) => {
    const res = await fetch(`/api/admin/staff/${member.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(member),
    });
    if (res.ok) {
      await loadOverview();
      onRefreshPublicData();
      flashNotice(`Staff slot ${member.slotNumber} (${member.name}) updated.`);
    }
  };

  const handleSaveFaq = async (faq: FaqEntryRecord) => {
    const res = await fetch(`/api/admin/faq/${faq.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(faq),
    });
    if (res.ok) {
      await loadOverview();
      onRefreshPublicData();
      flashNotice('FAQ entry saved.');
    }
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/videos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newVideoTitle,
        caption: newVideoCaption,
        videoUrl: newVideoUrl,
        isEmbed: newVideoIsEmbed,
        category: 'Product Demo',
      }),
    });
    if (res.ok) {
      setNewVideoTitle('');
      setNewVideoCaption('');
      setNewVideoUrl('');
      await loadOverview();
      onRefreshPublicData();
      flashNotice('Showcase video added.');
    }
  };

  const handleDeleteVideo = async (id: string) => {
    const res = await fetch(`/api/admin/videos/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadOverview();
      onRefreshPublicData();
      flashNotice('Showcase video removed.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settingsDraft),
    });
    if (res.ok) {
      await loadOverview();
      onRefreshPublicData();
      flashNotice('Site settings updated.');
    }
  };

  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/newsletter/campaign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject: campaignSubject, message: campaignMessage }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setCampaignSubject('');
      setCampaignMessage('');
      await loadOverview();
      flashNotice(`Campaign processed for ${d.recipientsProcessed || 0} consented subscriber(s).`);
    } else {
      setErrorMsg(d.error || 'Campaign failed.');
    }
  };

  if (loading && !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        Loading Seven Sunday Admin Console...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-3">
        <p className="text-rose-600 font-semibold">{errorMsg || 'Admin access required.'}</p>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: `Orders (${data.orders.length})`, icon: ShoppingBag },
    { id: 'products', label: `Products (${data.products.length})`, icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderOpen },
    { id: 'blog', label: 'Blog CMS', icon: FileText },
    { id: 'staff', label: 'Staff (5 Slots)', icon: Users },
    { id: 'faq', label: 'FAQ (10)', icon: HelpCircle },
    { id: 'videos', label: 'Video Display', icon: Video },
    { id: 'newsletter', label: 'Newsletter', icon: Newspaper },
    { id: 'emails', label: 'Email Logs', icon: Mail },
    { id: 'settings', label: 'Site Settings', icon: Settings },
  ];

  const activeTabItem = tabs.find((t) => t.id === tab) || tabs[0];

  return (
    <section className="py-6 sm:py-8 bg-[#F3F5F8] dark:bg-[#0F172A] min-h-screen">
      <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#293858] dark:text-white leading-tight">
              Seven Sunday Ethiopia — Admin CMS & Operations
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Manage all 8 categories, 64 products, customer orders, staff slots, showcase videos, and company settings.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen((v) => !v)}
              aria-expanded={mobileSidebarOpen}
              aria-controls="admin-sidebar-nav"
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] rounded-lg bg-[#1178B9] text-white text-xs font-semibold"
            >
              {mobileSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span>Sections: {activeTabItem.label}</span>
            </button>
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg bg-white dark:bg-[#16223B] border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:border-[#1178B9] transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
        </div>

        {notice && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {notice}
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-5 items-start">
          {/* Collapsible Sidebar Navigation */}
          <aside
            id="admin-sidebar-nav"
            aria-label="Admin sections"
            className={`${mobileSidebarOpen ? 'block' : 'hidden'} lg:block w-full ${
              sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-64'
            } shrink-0 lg:sticky lg:top-24 rounded-2xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 p-2.5 sm:p-3 transition-all`}
          >
            <div className="hidden lg:flex items-center justify-between px-1.5 pb-2.5 mb-2 border-b border-slate-100 dark:border-slate-800">
              {!sidebarCollapsed && (
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Admin Menu
                </span>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg hover:bg-[#F3F5F8] dark:hover:bg-[#0F172A] text-slate-500 ml-auto"
              >
                {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
            </div>

            <nav className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-1 gap-1.5">
              {tabs.map((item) => {
                const Icon = item.icon;
                const isActive = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={item.label}
                    onClick={() => {
                      setTab(item.id);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full inline-flex items-center ${
                      sidebarCollapsed ? 'lg:justify-center lg:px-2' : 'justify-start px-3'
                    } gap-2.5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold transition-colors text-left ${
                      isActive
                        ? 'bg-[#1178B9] text-white shadow-xs'
                        : 'bg-[#F3F5F8]/70 lg:bg-transparent dark:bg-[#0F172A]/60 lg:dark:bg-transparent text-[#293858] dark:text-slate-200 hover:bg-[#F3F5F8] dark:hover:bg-[#0F172A]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden truncate' : 'truncate'}>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Admin Workspace */}
          <div className="flex-1 min-w-0 w-full space-y-6">

        {/* TAB 1: OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
              {[
                { label: 'Total Orders', val: data.stats.totalOrders },
                { label: 'Pending Orders', val: data.stats.pendingOrders },
                { label: 'Confirmed Orders', val: data.stats.confirmedOrders },
                { label: 'Completed Orders', val: data.stats.completedOrders },
                { label: 'Cancelled Orders', val: data.stats.cancelledOrders },
                { label: 'Total Products', val: data.stats.totalProducts },
                { label: 'Low Stock Alerts', val: data.stats.lowStockProducts },
                { label: 'Customers', val: data.stats.registeredCustomers },
                { label: 'Subscribers', val: data.stats.newsletterSubscribers },
                { label: 'Inquiries / Repairs', val: data.contacts.length },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-4 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 min-w-0"
                >
                  <p className="text-[11px] font-bold uppercase text-slate-400 truncate">{kpi.label}</p>
                  <p className="text-2xl font-extrabold text-[#293858] dark:text-white font-mono-tabular tabular-nums mt-1">
                    {kpi.val}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="p-5 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-3">
                <h2 className="font-bold text-base text-[#293858] dark:text-white">Recent Inquiries & Repair Requests</h2>
                {data.contacts.length === 0 ? (
                  <p className="text-xs text-slate-500">No inquiries yet.</p>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {data.contacts.slice(0, 10).map((c) => (
                      <div key={c.id} className="p-3 rounded-lg bg-[#F3F5F8] dark:bg-[#0F172A] text-xs space-y-1">
                        <div className="flex justify-between font-bold">
                          <span>
                            [{c.type.toUpperCase()}] {c.name}
                          </span>
                          <span className="text-slate-400">{c.createdAt.slice(0, 10)}</span>
                        </div>
                        <p className="text-[#1178B9]">{c.subject} &middot; {c.email}</p>
                        <p className="text-slate-600 dark:text-slate-300">{c.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-5 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-3">
                <h2 className="font-bold text-base text-[#293858] dark:text-white">Admin Audit Trail</h2>
                {data.auditLogs.length === 0 ? (
                  <p className="text-xs text-slate-500">No admin changes recorded yet.</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {data.auditLogs.slice(0, 15).map((log) => (
                      <div key={log.id} className="p-2.5 rounded-lg bg-[#F3F5F8] dark:bg-[#0F172A] text-xs flex justify-between gap-2">
                        <div>
                          <span className="font-bold text-[#1178B9]">{log.action}</span> &middot; {log.summary}
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono-tabular shrink-0">
                          {log.createdAt.slice(0, 10)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS */}
        {tab === 'orders' && (
          <div className="rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-lg text-[#293858] dark:text-white">Customer Orders</h2>
              <a
                href="/api/admin/orders/export"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg bg-[#293858] text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Export Orders CSV
              </a>
            </div>
            {data.orders.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No customer orders recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {data.orders.map((ord) => (
                  <div key={ord.id} className="p-4 rounded-xl bg-[#F3F5F8] dark:bg-[#0F172A] space-y-2 text-xs sm:text-sm min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 break-words">
                        <span className="font-bold font-mono-tabular text-[#1178B9]">{ord.orderReference}</span>{' '}
                        &middot; <strong>{ord.customerName}</strong> ({ord.phone} / {ord.email})
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Order status for ${ord.orderReference}`}
                          value={ord.status}
                          onChange={(e) => handleUpdateOrderStatus(ord.id, e.target.value as OrderRecord['status'])}
                          className="px-2.5 py-1.5 min-h-[38px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs font-semibold"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 break-words">
                      Delivery: {ord.deliveryAddress} ({ord.deliveryPreference}) &middot;{' '}
                      {ord.items.map((i) => `${i.name} [${i.size}] ×${i.quantity}`).join('; ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PRODUCTS CRUD */}
        {tab === 'products' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h2 className="font-bold text-lg text-[#293858] dark:text-white">
                Products ({data.products.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setEditingProd({
                    categoryId: 'cat-1',
                    name: '',
                    amharicName: '',
                    size: '120 x 180',
                    priceEtb: 0,
                    stockStatus: 'In Stock',
                    stockQty: 10,
                    image: '/assets/aistudio/carpat_5_baa57872.jpeg',
                    shortDescription: '',
                    fullDescription: '',
                    featured: false,
                    enabled: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg bg-[#1178B9] text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Product
              </button>
            </div>

            {editingProd && (
              <form
                onSubmit={handleSaveProduct}
                className="p-5 rounded-xl bg-white dark:bg-[#16223B] border border-[#1178B9] space-y-4"
              >
                <h3 className="font-bold text-base text-[#293858] dark:text-white">
                  {editingProd.id ? `Edit ${editingProd.name}` : 'Create New Product'}
                </h3>
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1">Category</label>
                    <select
                      value={editingProd.categoryId || 'cat-1'}
                      onChange={(e) => setEditingProd({ ...editingProd, categoryId: e.target.value })}
                      className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                    >
                      {data.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Display Name</label>
                    <input
                      type="text"
                      required
                      value={editingProd.name || ''}
                      onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })}
                      className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">SKU</label>
                    <input
                      type="text"
                      value={editingProd.sku || ''}
                      onChange={(e) => setEditingProd({ ...editingProd, sku: e.target.value })}
                      className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Size</label>
                    <input
                      type="text"
                      required
                      value={editingProd.size || ''}
                      onChange={(e) => setEditingProd({ ...editingProd, size: e.target.value })}
                      className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Price ETB (leave blank for Contact for Price)</label>
                    <input
                      type="number"
                      value={editingProd.priceEtb ?? ''}
                      onChange={(e) =>
                        setEditingProd({
                          ...editingProd,
                          priceEtb: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Stock Status</label>
                    <select
                      value={editingProd.stockStatus || 'In Stock'}
                      onChange={(e) =>
                        setEditingProd({
                          ...editingProd,
                          stockStatus: e.target.value as ProductRecord['stockStatus'],
                        })
                      }
                      className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                    >
                      <option value="In Stock">In Stock</option>
                      <option value="Made to Order">Made to Order</option>
                      <option value="Low Stock">Low Stock</option>
                      <option value="Out of Stock">Out of Stock</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1">Image URL or Upload</label>
                    <div className="flex flex-wrap sm:flex-nowrap gap-2">
                      <input
                        type="text"
                        value={editingProd.image || ''}
                        onChange={(e) => setEditingProd({ ...editingProd, image: e.target.value })}
                        className="flex-1 min-w-0 px-3 py-2 min-h-[42px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                      />
                      <label className="inline-flex items-center gap-1 px-3 py-2 min-h-[42px] rounded bg-[#F3F5F8] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 cursor-pointer shrink-0">
                        <ImagePlus className="w-4 h-4" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const url = await handleImageUpload(file);
                            if (url) setEditingProd({ ...editingProd, image: url });
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 pt-2 sm:pt-5">
                    <label className="flex items-center gap-1.5 min-h-[38px]">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProd.featured)}
                        onChange={(e) => setEditingProd({ ...editingProd, featured: e.target.checked })}
                      />
                      Featured on Home
                    </label>
                    <label className="flex items-center gap-1.5 min-h-[38px]">
                      <input
                        type="checkbox"
                        checked={editingProd.enabled !== false}
                        onChange={(e) => setEditingProd({ ...editingProd, enabled: e.target.checked })}
                      />
                      Enabled in Storefront
                    </label>
                  </div>
                </div>

                <textarea
                  rows={2}
                  placeholder="Short description..."
                  value={editingProd.shortDescription || ''}
                  onChange={(e) => setEditingProd({ ...editingProd, shortDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
                />

                <div className="flex flex-wrap gap-2">
                  <button type="submit" className="px-4 py-2 min-h-[42px] rounded-lg bg-[#1178B9] text-white text-xs font-semibold">
                    Save Product
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProd(null)}
                    className="px-4 py-2 min-h-[42px] rounded-lg border border-slate-300 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Mobile Product Cards (< md) */}
            <div className="md:hidden space-y-3">
              {data.products.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[#293858] dark:text-white break-words">{p.name}</p>
                      <p className="text-[11px] font-mono-tabular text-slate-400">
                        {p.sku} &middot; {p.size}
                      </p>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded bg-[#F3F5F8] dark:bg-[#0F172A] text-[11px] font-semibold">
                      {p.stockStatus}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 gap-2">
                    <span className="font-mono-tabular font-bold text-[#1178B9]">
                      {p.priceEtb !== null ? formatBirr(p.priceEtb) : 'Contact for Price'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingProd(p)}
                        className="px-3 py-1.5 min-h-[38px] rounded-lg bg-[#1178B9]/10 text-[#1178B9] font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="px-3 py-1.5 min-h-[38px] rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop/Tablet Product Table (md+) */}
            <div className="hidden md:block rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F3F5F8] dark:bg-[#0F172A] uppercase text-slate-500">
                  <tr>
                    <th className="p-3">SKU</th>
                    <th className="p-3">Product</th>
                    <th className="p-3">Size</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.products.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3 font-mono-tabular whitespace-nowrap">{p.sku}</td>
                      <td className="p-3 font-semibold">{p.name}</td>
                      <td className="p-3 font-mono-tabular whitespace-nowrap">{p.size}</td>
                      <td className="p-3 font-mono-tabular whitespace-nowrap">
                        {p.priceEtb !== null ? formatBirr(p.priceEtb) : 'Contact for Price'}
                      </td>
                      <td className="p-3 whitespace-nowrap">{p.stockStatus}</td>
                      <td className="p-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingProd(p)}
                          className="text-[#1178B9] font-semibold hover:underline px-1.5 py-1"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="text-rose-600 font-semibold hover:underline px-1.5 py-1"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: CATEGORIES */}
        {tab === 'categories' && (
          <div className="grid md:grid-cols-2 gap-4">
            {data.categories.map((cat) => (
              <CategoryRowEditor key={cat.id} category={cat} onSave={handleUpdateCategory} />
            ))}
          </div>
        )}

        {/* TAB 5: BLOG CMS */}
        {tab === 'blog' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h2 className="font-bold text-lg text-[#293858] dark:text-white">Blog & Case Studies</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingBlog({
                    title: '',
                    summary: '',
                    content: '',
                    bannerImage: '/assets/aistudio/branding_of_seven_sunday_website_banner_0f7f444b.png',
                    published: true,
                  })
                }
                className="px-4 py-2 min-h-[42px] rounded-lg bg-[#1178B9] text-white text-xs font-semibold"
              >
                + New Article
              </button>
            </div>
            {editingBlog && (
              <form
                onSubmit={handleSaveBlog}
                className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#16223B] border border-[#1178B9] space-y-3 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Article Title"
                  value={editingBlog.title || ''}
                  onChange={(e) => setEditingBlog({ ...editingBlog, title: e.target.value })}
                  className="w-full px-3 py-2 min-h-[42px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
                <input
                  type="text"
                  required
                  placeholder="Short Summary"
                  value={editingBlog.summary || ''}
                  onChange={(e) => setEditingBlog({ ...editingBlog, summary: e.target.value })}
                  className="w-full px-3 py-2 min-h-[42px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
                <textarea
                  rows={5}
                  required
                  placeholder="Full Article Content"
                  value={editingBlog.content || ''}
                  onChange={(e) => setEditingBlog({ ...editingBlog, content: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
                <div className="flex flex-wrap gap-2">
                  <button type="submit" className="px-4 py-2 min-h-[42px] rounded-lg bg-[#1178B9] text-white font-semibold">
                    Save Article
                  </button>
                  <button type="button" onClick={() => setEditingBlog(null)} className="px-4 py-2 min-h-[42px] rounded-lg border">
                    Cancel
                  </button>
                </div>
              </form>
            )}
            <div className="space-y-3">
              {data.blogPosts.map((post) => (
                <div
                  key={post.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-sm break-words">{post.title}</p>
                    <p className="text-slate-500 break-words">{post.summary}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button type="button" onClick={() => setEditingBlog(post)} className="px-3 py-1.5 min-h-[38px] rounded-lg bg-[#1178B9]/10 text-[#1178B9] font-semibold">
                      Edit
                    </button>
                    <button type="button" onClick={() => handleDeleteBlog(post.id)} className="px-3 py-1.5 min-h-[38px] rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 font-semibold">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: STAFF (5 SLOTS) */}
        {tab === 'staff' && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.staff.map((m) => (
              <StaffSlotEditor key={m.id} member={m} onSave={handleSaveStaff} onUpload={handleImageUpload} />
            ))}
          </div>
        )}

        {/* TAB 7: FAQ (10) */}
        {tab === 'faq' && (
          <div className="space-y-3">
            {data.faqs.map((faq) => (
              <FaqRowEditor key={faq.id} faq={faq} onSave={handleSaveFaq} />
            ))}
          </div>
        )}

        {/* TAB 8: VIDEO SHOWCASE */}
        {tab === 'videos' && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddVideo}
              className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
            >
              <h2 className="font-bold text-base text-[#293858] dark:text-white">Add Showcase Video</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Video Title"
                  value={newVideoTitle}
                  onChange={(e) => setNewVideoTitle(e.target.value)}
                  className="px-3 py-2 min-h-[42px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
                <input
                  type="text"
                  required
                  placeholder="MP4 Path (/assets/...) or YouTube Embed URL"
                  value={newVideoUrl}
                  onChange={(e) => setNewVideoUrl(e.target.value)}
                  className="px-3 py-2 min-h-[42px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
              </div>
              <input
                type="text"
                placeholder="Caption / Description"
                value={newVideoCaption}
                onChange={(e) => setNewVideoCaption(e.target.value)}
                className="w-full px-3 py-2 min-h-[42px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
              />
              <label className="flex items-center gap-2 min-h-[38px]">
                <input
                  type="checkbox"
                  checked={newVideoIsEmbed}
                  onChange={(e) => setNewVideoIsEmbed(e.target.checked)}
                />
                <span>Use iframe embed player (for YouTube/Vimeo embed URLs)</span>
              </label>
              <button type="submit" className="px-4 py-2 min-h-[42px] rounded-lg bg-[#1178B9] text-white font-semibold">
                Add Showcase Video
              </button>
            </form>

            <div className="space-y-2.5">
              {data.videos.map((v) => (
                <div
                  key={v.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-sm break-words">{v.title}</p>
                    <p className="text-slate-500 break-all">{v.videoUrl}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteVideo(v.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 font-semibold shrink-0 self-start sm:self-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 9: NEWSLETTER */}
        {tab === 'newsletter' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSendCampaign}
              className="lg:col-span-5 p-4 sm:p-5 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-3 text-xs min-w-0"
            >
              <h2 className="font-bold text-base">Send Campaign to Consented Subscribers</h2>
              <input
                type="text"
                required
                placeholder="Email Subject"
                value={campaignSubject}
                onChange={(e) => setCampaignSubject(e.target.value)}
                className="w-full px-3 py-2 min-h-[42px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
              />
              <textarea
                rows={4}
                required
                placeholder="Campaign message..."
                value={campaignMessage}
                onChange={(e) => setCampaignMessage(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
              />
              <button type="submit" className="px-4 py-2 min-h-[42px] rounded-lg bg-[#1178B9] text-white font-semibold">
                Dispatch Campaign
              </button>
            </form>

            <div className="lg:col-span-7 p-4 sm:p-5 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-3 text-xs min-w-0">
              <h2 className="font-bold text-base">Subscribers ({data.subscribers.length})</h2>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {data.subscribers.map((s) => (
                  <div key={s.id} className="p-2.5 rounded-lg bg-[#F3F5F8] dark:bg-[#0F172A] flex flex-wrap justify-between gap-2">
                    <span className="min-w-0 break-all">
                      <strong>{s.name}</strong> ({s.email})
                    </span>
                    <span className={`shrink-0 ${s.subscribed ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                      {s.subscribed ? 'Subscribed' : 'Unsubscribed'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 10: EMAIL LOGS */}
        {tab === 'emails' && (
          <div className="rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 text-xs">
            <h2 className="font-bold text-base">Transactional & Campaign Email Logs</h2>
            {data.emailLogs.length === 0 ? (
              <p className="text-slate-500">No email notifications recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {data.emailLogs.map((log) => (
                  <div key={log.id} className="p-3 rounded-lg bg-[#F3F5F8] dark:bg-[#0F172A] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0 break-words">
                      <p className="font-bold">{log.subject}</p>
                      <p className="text-slate-500 break-all">
                        To: {log.recipient} &middot; {log.detail}
                      </p>
                    </div>
                    <span className="font-mono-tabular font-bold uppercase text-[#1178B9] shrink-0">{log.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 11: SITE SETTINGS */}
        {tab === 'settings' && settingsDraft && (
          <form
            onSubmit={handleSaveSettings}
            className="rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 p-6 space-y-6 text-xs"
          >
            <h2 className="font-bold text-lg text-[#293858] dark:text-white">Global Company & Storefront Settings</h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold mb-1">Company Legal Name</label>
                <input
                  type="text"
                  value={settingsDraft.companyName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, companyName: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Brand Name</label>
                <input
                  type="text"
                  value={settingsDraft.brandName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, brandName: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Tagline</label>
                <input
                  type="text"
                  value={settingsDraft.tagline}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Hero Headline</label>
                <input
                  type="text"
                  value={settingsDraft.headline}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, headline: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Phone</label>
                <input
                  type="text"
                  value={settingsDraft.phone}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">WhatsApp</label>
                <input
                  type="text"
                  value={settingsDraft.whatsapp}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsapp: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Company Email</label>
                <input
                  type="email"
                  value={settingsDraft.email}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Physical Address</label>
                <input
                  type="text"
                  value={settingsDraft.addressText}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, addressText: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Map Lat</label>
                  <input
                    type="text"
                    value={settingsDraft.mapLat}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, mapLat: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Map Lng</label>
                  <input
                    type="text"
                    value={settingsDraft.mapLng}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, mapLng: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block font-semibold mb-1">Google Maps Embed URL</label>
                <input
                  type="url"
                  value={settingsDraft.mapEmbedUrl || ''}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, mapEmbedUrl: e.target.value })}
                  placeholder="https://www.google.com/maps/embed?pb=..."
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F3F5F8] dark:bg-[#0F172A] space-y-3">
              <p className="font-bold text-sm">Repair Service Promotional Banner</p>
              <div className="grid sm:grid-cols-3 gap-3">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={settingsDraft.repairDiscountEnabled}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, repairDiscountEnabled: e.target.checked })
                    }
                  />
                  Show Repair Service Banner
                </label>
                <input
                  type="text"
                  value={settingsDraft.repairBannerTitle}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, repairBannerTitle: e.target.value })}
                  placeholder="Banner Title"
                  className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                />
                <input
                  type="text"
                  value={settingsDraft.repairBannerPromo}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, repairBannerPromo: e.target.value })}
                  placeholder="Promo Text (e.g. 70% off for you)"
                  className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1">24/7 Support Statement</label>
                <input
                  type="text"
                  value={settingsDraft.supportStatement}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, supportStatement: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Android APK / Store Download URL</label>
                <input
                  type="text"
                  value={settingsDraft.appDownload.androidApkUrl}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      appDownload: { ...settingsDraft.appDownload, androidApkUrl: e.target.value },
                    })
                  }
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                />
              </div>
            </div>

            <button type="submit" className="w-full sm:w-auto px-6 py-2.5 min-h-[46px] rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white font-semibold">
              Save Global Settings
            </button>
          </form>
        )}
          </div>
        </div>
      </div>
    </section>
  );
};

/* --- Helper Row Editors --- */
const CategoryRowEditor: React.FC<{
  category: CategoryRecord;
  onSave: (cat: CategoryRecord) => void;
}> = ({ category, onSave }) => {
  const [draft, setDraft] = useState(category);
  return (
    <div className="p-4 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
      <div className="font-bold text-sm text-[#293858] dark:text-white">{category.id}</div>
      <input
        type="text"
        value={draft.name}
        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
      />
      <textarea
        rows={2}
        value={draft.description}
        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
      />
      <button
        type="button"
        onClick={() => onSave(draft)}
        className="px-4 py-2 min-h-[40px] rounded-lg bg-[#1178B9] text-white font-semibold"
      >
        Save Category
      </button>
    </div>
  );
};

const StaffSlotEditor: React.FC<{
  member: StaffMemberRecord;
  onSave: (m: StaffMemberRecord) => void;
  onUpload: (f: File) => Promise<string | null>;
}> = ({ member, onSave, onUpload }) => {
  const [draft, setDraft] = useState(member);
  return (
    <div className="p-4 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-bold text-[#1178B9]">Staff Slot #{member.slotNumber}</span>
        <img src={draft.photo} alt={draft.name} className="w-9 h-9 rounded-full object-cover" />
      </div>
      <input
        type="text"
        value={draft.name}
        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        placeholder="Full Name"
        className="w-full px-2.5 py-2 min-h-[40px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
      />
      <input
        type="text"
        value={draft.title}
        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
        placeholder="Role Title"
        className="w-full px-2.5 py-2 min-h-[40px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
      />
      <input
        type="text"
        value={draft.phone}
        onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
        placeholder="Phone"
        className="w-full px-2.5 py-2 min-h-[40px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
      />
      <input
        type="email"
        value={draft.email}
        onChange={(e) => setDraft({ ...draft, email: e.target.value })}
        placeholder="Email"
        className="w-full px-2.5 py-2 min-h-[40px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <label className="px-3 py-2 min-h-[40px] inline-flex items-center rounded border cursor-pointer">
          Upload Photo
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const url = await onUpload(f);
              if (url) setDraft({ ...draft, photo: url });
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => onSave(draft)}
          className="px-4 py-2 min-h-[40px] rounded-lg bg-[#1178B9] text-white font-semibold"
        >
          Save Slot
        </button>
      </div>
    </div>
  );
};

const FaqRowEditor: React.FC<{
  faq: FaqEntryRecord;
  onSave: (f: FaqEntryRecord) => void;
}> = ({ faq, onSave }) => {
  const [draft, setDraft] = useState(faq);
  return (
    <div className="p-4 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
      <input
        type="text"
        value={draft.question}
        onChange={(e) => setDraft({ ...draft, question: e.target.value })}
        className="w-full px-3 py-2 min-h-[40px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-bold"
      />
      <textarea
        rows={2}
        value={draft.answer}
        onChange={(e) => setDraft({ ...draft, answer: e.target.value })}
        className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
      />
      <button
        type="button"
        onClick={() => onSave(draft)}
        className="px-4 py-2 min-h-[40px] rounded-lg bg-[#1178B9] text-white font-semibold"
      >
        Save FAQ
      </button>
    </div>
  );
};
