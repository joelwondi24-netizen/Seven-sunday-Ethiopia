import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  DatabaseBackup,
  Download,
  KeyRound,
  Mail,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings as SettingsIcon,
  Shield,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Wrench,
  X,
} from 'lucide-react';
import { formatBirr } from '../../utils/formatPrice.ts';
import {
  AdminPermissionRecord,
  AdminRoleId,
  AdminRoleRecord,
  AdminUserSummary,
  AuditLogRecord,
  BackupRecord,
  CompanySettingsRecord,
  ContactSubmissionRecord,
  EmailLogRecord,
  LoginActivityRecord,
  NewsletterSubscriberRecord,
  OrderRecord,
} from '../../types.ts';

function getPasswordStrengthInfo(password: string): { score: number; label: string; valid: boolean } {
  const hasLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNum = /[0-9]/.test(password);
  const hasSym = /[^A-Za-z0-9]/.test(password);
  const score = [hasLen, hasUpper, hasLower, hasNum, hasSym].filter(Boolean).length;
  const valid = hasLen && hasUpper && hasLower && hasNum;
  const label = !password
    ? 'Enter password'
    : score <= 2
      ? 'Weak (needs 8+ chars, upper, lower, number)'
      : score <= 4
        ? 'Strong'
        : 'Enterprise Strong';
  return { score, label, valid };
}

/* ---------------- 1. ORDERS & CUSTOMER INQUIRIES ---------------- */
export const AdminOrdersManager: React.FC<{
  orders: OrderRecord[];
  contacts: ContactSubmissionRecord[];
  canManage: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ orders, contacts, canManage, onRefresh, onNotify }) => {
  const [subTab, setSubTab] = useState<'orders' | 'inquiries'>('orders');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderReference.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const handleStatusChange = async (orderId: string, status: OrderRecord['status']) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(json.error || 'Failed to update order status.', true);
      } else {
        onNotify(`Order status updated to ${status}.`);
        onRefresh();
      }
    } catch {
      onNotify('Network error updating order.', true);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16223B] p-1">
          <button
            type="button"
            onClick={() => setSubTab('orders')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              subTab === 'orders' ? 'bg-[#1178B9] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Customer Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('inquiries')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              subTab === 'inquiries' ? 'bg-[#1178B9] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Contact & Repair Inquiries ({contacts.length})
          </button>
        </div>

        {subTab === 'orders' && canManage && (
          <a
            href="/api/admin/orders/export"
            download="sevensunday-orders.csv"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#293858] hover:bg-[#1E2B45] text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Export Orders CSV
          </a>
        )}
      </div>

      {subTab === 'orders' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order reference, customer, phone, email..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs font-semibold"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-slate-900/50 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Ref</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Items & Address</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 align-top">
                    <td className="py-3 px-4 font-mono-tabular font-bold text-[#1178B9] whitespace-nowrap">
                      {order.orderReference}
                    </td>
                    <td className="py-3 px-4 min-w-[160px]">
                      <p className="font-bold text-[#293858] dark:text-white">{order.customerName}</p>
                      <p className="text-[11px] text-slate-500">{order.email}</p>
                      <p className="text-[11px] font-mono-tabular text-slate-600 dark:text-slate-300">{order.phone}</p>
                    </td>
                    <td className="py-3 px-4 min-w-[220px] space-y-1">
                      <ul className="space-y-0.5 text-[11px]">
                        {order.items.map((it, idx) => (
                          <li key={idx}>
                            <span className="font-semibold">{it.quantity}x</span> {it.name} ({it.size})
                          </li>
                        ))}
                      </ul>
                      <p className="text-[11px] text-slate-500">
                        {order.deliveryPreference}: {order.deliveryAddress}
                      </p>
                      {order.additionalNotes && (
                        <p className="text-[11px] italic text-slate-400">Note: {order.additionalNotes}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular font-semibold whitespace-nowrap">
                      {order.subtotalEtb !== null ? formatBirr(order.subtotalEtb) : 'Contact Quote'}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        disabled={!canManage || updatingId === order.id}
                        value={order.status}
                        onChange={(e) => handleStatusChange(order.id, e.target.value as OrderRecord['status'])}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                          order.status === 'Completed'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                            : order.status === 'Confirmed'
                              ? 'bg-sky-50 border-sky-200 text-sky-700 dark:bg-sky-950/40 dark:border-sky-800 dark:text-sky-300'
                              : order.status === 'Cancelled'
                                ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300'
                                : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300'
                        }`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No matching orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-3">
          {contacts.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      c.type === 'repair'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                        : 'bg-[#1178B9]/10 text-[#1178B9]'
                    }`}
                  >
                    {c.type === 'repair' ? 'Repair Service' : 'Contact Inquiry'}
                  </span>
                  <h4 className="font-bold text-sm text-[#293858] dark:text-white">{c.subject}</h4>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{c.message}</p>
                <p className="text-[11px] text-slate-500">
                  From <strong className="text-[#293858] dark:text-slate-200">{c.name}</strong> &middot; {c.email}
                  {c.phone ? ` · ${c.phone}` : ''}
                </p>
              </div>
              <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                {new Date(c.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
          {contacts.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-10 text-center text-xs text-slate-500">
              No contact or repair inquiries received yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------- 2. NEWSLETTER CAMPAIGNS & EMAIL LOGS ---------------- */
export const AdminMarketingManager: React.FC<{
  subscribers: NewsletterSubscriberRecord[];
  emailLogs: EmailLogRecord[];
  canManage: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ subscribers, emailLogs, canManage, onRefresh, onNotify }) => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const activeSubscribers = subscribers.filter((s) => s.subscribed && s.consentGiven);

  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/admin/newsletter/campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, message }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(json.error || 'Failed to dispatch campaign.', true);
      } else {
        onNotify(`Campaign processed for ${json.recipientsProcessed ?? 0} consented subscribers.`);
        setSubject('');
        setMessage('');
        onRefresh();
      }
    } catch {
      onNotify('Network error sending newsletter campaign.', true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Campaign Composer */}
        <form
          onSubmit={handleSendCampaign}
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4 text-[#1178B9]" />
            <h3 className="font-bold text-sm text-[#293858] dark:text-white">
              Send Newsletter Campaign ({activeSubscribers.length} active)
            </h3>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email Subject *</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="New Seven Sunday Carpets & Acoustic Arrivals"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Campaign Message *</label>
            <textarea
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your announcement or product highlight..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={!canManage || sending || activeSubscribers.length === 0}
            className="w-full py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Mail className="w-3.5 h-3.5" />
            {sending ? 'Sending...' : 'Dispatch Campaign to Consented Subscribers'}
          </button>
        </form>

        {/* Subscribers List */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-3">
          <h3 className="font-bold text-sm text-[#293858] dark:text-white">
            Subscribers Registry ({subscribers.length})
          </h3>
          <div className="max-h-72 overflow-y-auto overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase text-slate-500">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Consent Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {subscribers.map((sub) => (
                  <tr key={sub.id}>
                    <td className="py-2 pr-3 font-medium">{sub.name}</td>
                    <td className="py-2 pr-3 text-slate-500">{sub.email}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          sub.subscribed
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {sub.subscribed ? 'Subscribed' : 'Unsubscribed'}
                      </span>
                    </td>
                    <td className="py-2 font-mono-tabular text-[11px] text-slate-500">
                      {new Date(sub.consentTimestamp).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {subscribers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-500">
                      No newsletter subscribers yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Email Logs */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-3">
        <h3 className="font-bold text-sm text-[#293858] dark:text-white">
          Transactional & Campaign Email Log ({emailLogs.length})
        </h3>
        <div className="max-h-80 overflow-y-auto overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase text-slate-500">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">Recipient</th>
                <th className="py-2 pr-3">Subject</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2">Delivery</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {emailLogs.slice(0, 60).map((log) => (
                <tr key={log.id}>
                  <td className="py-2 pr-3 font-mono-tabular text-[11px] text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2 pr-3 font-medium">{log.recipient}</td>
                  <td className="py-2 pr-3">{log.subject}</td>
                  <td className="py-2 pr-3 text-[11px] text-slate-500">{log.templateType}</td>
                  <td className="py-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.status === 'sent'
                          ? 'bg-emerald-100 text-emerald-700'
                          : log.status === 'failed'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
              {emailLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    No outgoing email records yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 3. USER & ADMIN RBAC MANAGER ---------------- */
export const AdminRbacManager: React.FC<{
  admins: AdminUserSummary[];
  adminRoles: AdminRoleRecord[];
  adminPermissions: AdminPermissionRecord[];
  currentUserId: string;
  canManage: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ admins, adminRoles, adminPermissions, currentUserId, canManage, onRefresh, onNotify }) => {
  const [showCreate, setShowCreate] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+251-933-77-77-71');
  const [role, setRole] = useState<AdminRoleId>('administrator');
  const [password, setPassword] = useState('');

  const [resetTarget, setResetTarget] = useState<AdminUserSummary | null>(null);
  const [resetPwd, setResetPwd] = useState('');

  const [selectedRoleId, setSelectedRoleId] = useState<AdminRoleId>('administrator');
  const [rolePermsDraft, setRolePermsDraft] = useState<string[]>([]);

  useEffect(() => {
    const r = adminRoles.find((x) => x.id === selectedRoleId);
    if (r) setRolePermsDraft(r.permissions);
  }, [selectedRoleId, adminRoles]);

  const strength = getPasswordStrengthInfo(password);
  const resetStrength = getPasswordStrengthInfo(resetPwd);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/admins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, email, phone, role, password }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      onNotify(json.error || 'Could not create administrator.', true);
    } else {
      onNotify(`Administrator account created for ${email}.`);
      setShowCreate(false);
      setFullName('');
      setEmail('');
      setPassword('');
      onRefresh();
    }
  };

  const handleUpdateAdmin = async (adminId: string, patch: { role?: AdminRoleId; suspended?: boolean }) => {
    const res = await fetch(`/api/admin/admins/${adminId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      onNotify(json.error || 'Update rejected.', true);
    } else {
      onNotify('Administrator privileges updated.');
      onRefresh();
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    const res = await fetch(`/api/admin/admins/${resetTarget.id}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newPassword: resetPwd }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      onNotify(json.error || 'Password reset failed.', true);
    } else {
      onNotify(`Password updated for ${resetTarget.email}.`);
      setResetTarget(null);
      setResetPwd('');
      onRefresh();
    }
  };

  const handleReset2fa = async (admin: AdminUserSummary) => {
    const res = await fetch(`/api/admin/admins/${admin.id}/reset-2fa`, { method: 'POST' });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      onNotify(json.error || 'Could not reset 2FA.', true);
    } else {
      onNotify(`2FA reset completed for ${admin.email}.`);
      onRefresh();
    }
  };

  const handleSaveRoleMatrix = async () => {
    const res = await fetch(`/api/admin/roles/${selectedRoleId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions: rolePermsDraft }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      onNotify(json.error || 'Failed to update role matrix.', true);
    } else {
      onNotify(`Updated permissions for ${selectedRoleId}.`);
      onRefresh();
    }
  };

  const togglePerm = (key: string) => {
    setRolePermsDraft((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-base text-[#293858] dark:text-white">
            Administrators & Staff Accounts ({admins.length})
          </h3>
          <p className="text-xs text-slate-500">
            Control role assignments, account status, password resets, and 2FA protection.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Administrator
          </button>
        )}
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateAdmin}
          className="rounded-2xl border border-[#1178B9]/40 bg-white dark:bg-[#16223B] p-5 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-[#293858] dark:text-white">Create New Administrator Account</h4>
            <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Role *</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRoleId)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-semibold"
              >
                {adminRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-semibold mb-1">Strong Initial Password *</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
              />
              <p className={`text-[11px] mt-1 ${strength.valid ? 'text-emerald-600' : 'text-amber-600'}`}>
                {strength.label}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={!strength.valid}
                className="px-4 py-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] disabled:opacity-50 text-white text-xs font-semibold"
              >
                Create Admin Account
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Admins Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B]">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-slate-900/50 text-[10px] uppercase text-slate-500">
              <th className="py-3 px-4">Administrator</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">2FA</th>
              <th className="py-3 px-4">Last Sign-In</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {admins.map((adm) => (
              <tr key={adm.id}>
                <td className="py-3 px-4">
                  <p className="font-bold text-[#293858] dark:text-white">
                    {adm.fullName}
                    {adm.id === currentUserId && (
                      <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-[#1178B9]/10 text-[#1178B9]">
                        You
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500">{adm.email}</p>
                </td>
                <td className="py-3 px-4">
                  <select
                    disabled={!canManage}
                    value={adm.normalizedRole}
                    onChange={(e) => handleUpdateAdmin(adm.id, { role: e.target.value as AdminRoleId })}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-semibold"
                  >
                    {adminRoles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      adm.twoFactorEnabled
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {adm.twoFactorEnabled ? '2FA Enabled' : '2FA Off'}
                  </span>
                </td>
                <td className="py-3 px-4 font-mono-tabular text-[11px] text-slate-500">
                  {adm.lastLoginAt ? new Date(adm.lastLoginAt).toLocaleString() : 'Never'}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      adm.suspended
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    }`}
                  >
                    {adm.suspended ? 'Suspended' : 'Active'}
                  </span>
                </td>
                <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                  {canManage && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setResetTarget(adm);
                          setResetPwd('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <KeyRound className="w-3 h-3" />
                        Reset Password
                      </button>
                      {adm.twoFactorEnabled && (
                        <button
                          type="button"
                          onClick={() => handleReset2fa(adm)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-300 text-amber-700 dark:text-amber-300 text-[11px] font-semibold hover:bg-amber-50 dark:hover:bg-amber-950/30"
                        >
                          Reset 2FA
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleUpdateAdmin(adm.id, { suspended: !adm.suspended })}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold ${
                          adm.suspended
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300'
                        }`}
                      >
                        {adm.suspended ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                        {adm.suspended ? 'Reactivate' : 'Suspend'}
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Inline Password Reset Dialog */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-700 p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#293858] dark:text-white">
                Reset Password: {resetTarget.email}
              </h4>
              <button type="button" onClick={() => setResetTarget(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">New Password</label>
              <input
                type="password"
                required
                value={resetPwd}
                onChange={(e) => setResetPwd(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
              />
              <p className={`text-[11px] mt-1 ${resetStrength.valid ? 'text-emerald-600' : 'text-amber-600'}`}>
                {resetStrength.label}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!resetStrength.valid}
                className="px-4 py-2 rounded-lg bg-[#1178B9] disabled:opacity-50 text-white text-xs font-semibold"
              >
                Save New Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Role Permission Matrix */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-bold text-sm text-[#293858] dark:text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#1178B9]" />
              Role Permission Matrix
            </h4>
            <p className="text-xs text-slate-500">
              Configure granular capabilities for each staff role. Super Administrator always holds full access.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value as AdminRoleId)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-semibold"
            >
              {adminRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            {canManage && selectedRoleId !== 'super_admin' && (
              <button
                type="button"
                onClick={handleSaveRoleMatrix}
                className="px-4 py-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold"
              >
                Save Role Permissions
              </button>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {adminPermissions.map((perm) => {
            const active = selectedRoleId === 'super_admin' || rolePermsDraft.includes(perm.key);
            const locked = selectedRoleId === 'super_admin' || !canManage;
            return (
              <label
                key={perm.key}
                className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs ${
                  active
                    ? 'border-[#1178B9]/40 bg-[#1178B9]/5 dark:bg-[#1178B9]/10'
                    : 'border-slate-200 dark:border-slate-800 bg-[#F3F5F8]/60 dark:bg-slate-900/40'
                } ${locked ? 'opacity-80' : 'cursor-pointer'}`}
              >
                <input
                  type="checkbox"
                  checked={active}
                  disabled={locked}
                  onChange={() => togglePerm(perm.key)}
                  className="mt-0.5 accent-[#1178B9]"
                />
                <div className="min-w-0">
                  <p className="font-bold text-[#293858] dark:text-white">{perm.label}</p>
                  <p className="text-[11px] text-slate-500 leading-snug">{perm.description}</p>
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 4. WEBSITE SETTINGS, MAINTENANCE MODE & POLICIES ---------------- */
export const AdminSettingsManager: React.FC<{
  settings: CompanySettingsRecord;
  canWrite: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ settings, canWrite, onRefresh, onNotify }) => {
  const [draft, setDraft] = useState<CompanySettingsRecord>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(json.error || 'Failed to update settings.', true);
      } else {
        onNotify('Global website settings saved successfully.');
        onRefresh();
      }
    } catch {
      onNotify('Network error saving website settings.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Maintenance Mode Banner */}
      <div
        className={`rounded-2xl border p-5 space-y-3 ${
          draft.operations?.maintenanceMode
            ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700'
            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Wrench className="w-5 h-5 text-amber-600" />
            <div>
              <h3 className="font-bold text-sm text-[#293858] dark:text-white">Maintenance Mode</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Temporarily display a scheduled maintenance notice to public visitors while signed-in administrators continue working.
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold">
            <input
              type="checkbox"
              checked={Boolean(draft.operations?.maintenanceMode)}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  operations: {
                    defaultLanguage: draft.operations?.defaultLanguage || 'en',
                    enabledLanguages: draft.operations?.enabledLanguages || ['en', 'am', 'om', 'so', 'sw', 'zh'],
                    currencyCode: draft.operations?.currencyCode || 'ETB',
                    currencyLabel: draft.operations?.currencyLabel || 'Birr',
                    timezone: draft.operations?.timezone || 'Africa/Addis_Ababa',
                    maintenanceMode: e.target.checked,
                    maintenanceMessage:
                      draft.operations?.maintenanceMessage ||
                      'We are currently performing scheduled maintenance. Please call +251-933-77-77-71 for urgent orders.',
                    backupSchedule: draft.operations?.backupSchedule || 'weekly',
                    lastScheduledBackupAt: draft.operations?.lastScheduledBackupAt || null,
                  },
                })
              }
              className="w-4 h-4 accent-amber-600"
            />
            {draft.operations?.maintenanceMode ? 'Maintenance Active' : 'Website Live'}
          </label>
        </div>

        <input
          type="text"
          value={draft.operations?.maintenanceMessage || ''}
          onChange={(e) =>
            setDraft({
              ...draft,
              operations: { ...draft.operations!, maintenanceMessage: e.target.value },
            })
          }
          placeholder="Public maintenance notice message..."
          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
        />
      </div>

      {/* Regional & Operational Settings */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4">
        <h3 className="font-bold text-sm text-[#293858] dark:text-white flex items-center gap-2">
          <SettingsIcon className="w-4 h-4 text-[#1178B9]" />
          Identity, Language, Currency & Checkout Operations
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Company Legal Name</label>
            <input
              type="text"
              value={draft.companyName}
              onChange={(e) => setDraft({ ...draft, companyName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Brand Name</label>
            <input
              type="text"
              value={draft.brandName}
              onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Default Website Language</label>
            <select
              value={draft.operations?.defaultLanguage || 'en'}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  operations: { ...draft.operations!, defaultLanguage: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-semibold"
            >
              <option value="en">English</option>
              <option value="am">አማርኛ (Amharic)</option>
              <option value="om">Afaan Oromo</option>
              <option value="so">Af-Soomaali</option>
              <option value="sw">Kiswahili</option>
              <option value="zh">中文</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Currency Code & Label</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={draft.operations?.currencyCode || 'ETB'}
                onChange={(e) =>
                  setDraft({ ...draft, operations: { ...draft.operations!, currencyCode: e.target.value } })
                }
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-mono-tabular"
              />
              <input
                type="text"
                value={draft.operations?.currencyLabel || 'Birr'}
                onChange={(e) =>
                  setDraft({ ...draft, operations: { ...draft.operations!, currencyLabel: e.target.value } })
                }
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Timezone</label>
            <input
              type="text"
              value={draft.operations?.timezone || 'Africa/Addis_Ababa'}
              onChange={(e) =>
                setDraft({ ...draft, operations: { ...draft.operations!, timezone: e.target.value } })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-mono-tabular"
            />
          </div>
          <div className="flex items-end pb-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={draft.allowGuestCheckout}
                onChange={(e) => setDraft({ ...draft, allowGuestCheckout: e.target.checked })}
                className="w-4 h-4 accent-[#1178B9]"
              />
              Allow Guest Order Checkout
            </label>
          </div>
        </div>
      </div>

      {/* Social Links & App Downloads */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4">
        <h3 className="font-bold text-sm text-[#293858] dark:text-white">
          Social Media Handles & Mobile/Desktop App Links
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              ['facebook', 'Facebook URL'],
              ['instagram', 'Instagram URL'],
              ['tiktok', 'TikTok URL'],
              ['youtube', 'YouTube URL'],
              ['twitter', 'X / Twitter URL'],
              ['telegram', 'Telegram Channel / Bot'],
              ['linkedin', 'LinkedIn Page URL'],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label className="block text-[11px] font-semibold mb-1">{label}</label>
              <input
                type="text"
                value={draft.socialLinks[key] || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    socialLinks: { ...draft.socialLinks, [key]: e.target.value },
                  })
                }
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
              />
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div>
            <label className="block text-[11px] font-semibold mb-1">Android APK URL</label>
            <input
              type="text"
              value={draft.appDownload.androidApkUrl}
              onChange={(e) =>
                setDraft({ ...draft, appDownload: { ...draft.appDownload, androidApkUrl: e.target.value } })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">Google Play Store URL</label>
            <input
              type="text"
              value={draft.appDownload.playStoreUrl}
              onChange={(e) =>
                setDraft({ ...draft, appDownload: { ...draft.appDownload, playStoreUrl: e.target.value } })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">iOS App Store URL</label>
            <input
              type="text"
              value={draft.appDownload.iosAppStoreUrl}
              onChange={(e) =>
                setDraft({ ...draft, appDownload: { ...draft.appDownload, iosAppStoreUrl: e.target.value } })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">Desktop Installer URL</label>
            <input
              type="text"
              value={draft.appDownload.desktopInstallerUrl}
              onChange={(e) =>
                setDraft({ ...draft, appDownload: { ...draft.appDownload, desktopInstallerUrl: e.target.value } })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
          </div>
        </div>
      </div>

      {/* Policies */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4">
        <h3 className="font-bold text-sm text-[#293858] dark:text-white">Legal Policies & Email Footer Notes</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Terms & Conditions</label>
            <textarea
              rows={4}
              value={draft.policies.terms}
              onChange={(e) => setDraft({ ...draft, policies: { ...draft.policies, terms: e.target.value } })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Privacy Policy</label>
            <textarea
              rows={4}
              value={draft.policies.privacy}
              onChange={(e) => setDraft({ ...draft, policies: { ...draft.policies, privacy: e.target.value } })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Cookie Policy</label>
            <textarea
              rows={4}
              value={draft.policies.cookies}
              onChange={(e) => setDraft({ ...draft, policies: { ...draft.policies, cookies: e.target.value } })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
          </div>
        </div>
      </div>

      {canWrite && (
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] disabled:opacity-60 text-white text-xs font-semibold"
          >
            {saving ? 'Saving...' : 'Save Global Settings'}
          </button>
        </div>
      )}
    </form>
  );
};

/* ---------------- 5. BACKUP & RESTORE CENTER ---------------- */
export const AdminBackupsManager: React.FC<{
  backups: BackupRecord[];
  settings: CompanySettingsRecord;
  canManage: boolean;
  canRestore: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ backups, settings, canManage, canRestore, onRefresh, onNotify }) => {
  const [creating, setCreating] = useState(false);
  const [schedule, setSchedule] = useState<'off' | 'daily' | 'weekly'>(settings.operations?.backupSchedule || 'weekly');
  const [restoreConfirm, setRestoreConfirm] = useState<BackupRecord | null>(null);
  const [restoring, setRestoring] = useState(false);

  const handleCreateBackup = async () => {
    setCreating(true);
    try {
      const res = await fetch('/api/admin/backups', { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(json.error || 'Backup creation failed.', true);
      } else {
        onNotify(`Snapshot ${json.backup?.fileName} created cleanly.`);
        onRefresh();
      }
    } catch {
      onNotify('Network error creating backup.', true);
    } finally {
      setCreating(false);
    }
  };

  const handleScheduleChange = async (next: 'off' | 'daily' | 'weekly') => {
    setSchedule(next);
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        operations: { ...settings.operations, backupSchedule: next },
      }),
    });
    if (res.ok) {
      onNotify(`Automatic backup schedule set to "${next}".`);
      onRefresh();
    } else {
      onNotify('Failed to update backup schedule.', true);
    }
  };

  const handleConfirmRestore = async () => {
    if (!restoreConfirm) return;
    setRestoring(true);
    try {
      const res = await fetch(`/api/admin/backups/${restoreConfirm.id}/restore`, { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(json.error || 'Restore failed.', true);
      } else {
        onNotify(`Database & settings restored from ${restoreConfirm.fileName}. Pre-restore snapshot archived.`);
        setRestoreConfirm(null);
        onRefresh();
      }
    } catch {
      onNotify('Network error restoring backup.', true);
    } finally {
      setRestoring(false);
    }
  };

  const handleDeleteBackup = async (id: string) => {
    const res = await fetch(`/api/admin/backups/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onNotify('Backup archive removed.');
      onRefresh();
    } else {
      const json = await res.json().catch(() => ({}));
      onNotify(json.error || 'Could not remove backup.', true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-bold text-base text-[#293858] dark:text-white flex items-center gap-2">
            <DatabaseBackup className="w-5 h-5 text-[#1178B9]" />
            Website & Database Backup Center
          </h3>
          <p className="text-xs text-slate-500">
            Archives are stored securely outside public web directories. Downloaded archives omit all credential hashes and 2FA secrets.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Auto Schedule:</span>
            <select
              disabled={!canManage}
              value={schedule}
              onChange={(e) => handleScheduleChange(e.target.value as 'off' | 'daily' | 'weekly')}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-semibold"
            >
              <option value="off">Manual Only</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
          {canManage && (
            <button
              type="button"
              disabled={creating}
              onClick={handleCreateBackup}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] disabled:opacity-60 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              {creating ? 'Creating Snapshot...' : 'Create Manual Backup'}
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B]">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-slate-900/50 text-[10px] uppercase text-slate-500">
              <th className="py-3 px-4">Snapshot Archive</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Size</th>
              <th className="py-3 px-4">SHA-256 Checksum</th>
              <th className="py-3 px-4">Created</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {backups.map((b) => (
              <tr key={b.id}>
                <td className="py-3 px-4 font-mono-tabular font-semibold text-[#293858] dark:text-white">
                  {b.fileName}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      b.type === 'pre_restore'
                        ? 'bg-amber-100 text-amber-800'
                        : b.type === 'scheduled'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {b.type}
                  </span>
                </td>
                <td className="py-3 px-4 font-mono-tabular">{(b.sizeBytes / 1024).toFixed(1)} KB</td>
                <td className="py-3 px-4 font-mono-tabular text-slate-500">{b.checksum}</td>
                <td className="py-3 px-4 font-mono-tabular text-[11px] text-slate-500">
                  {new Date(b.createdAt).toLocaleString()}
                </td>
                <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                  {canManage && (
                    <a
                      href={`/api/admin/backups/${b.id}/download`}
                      download={b.fileName}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Download className="w-3 h-3" />
                      Download
                    </a>
                  )}
                  {canRestore && (
                    <>
                      <button
                        type="button"
                        onClick={() => setRestoreConfirm(b)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBackup(b.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        aria-label={`Delete backup ${b.fileName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {backups.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-500">
                  No backups created yet. Click &ldquo;Create Manual Backup&rdquo; above to snapshot the live database.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Restore Confirmation Modal */}
      {restoreConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#16223B] border border-amber-400 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0" />
              <div>
                <h4 className="font-bold text-sm text-[#293858] dark:text-white">Confirm System Restore</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  Restoring <strong>{restoreConfirm.fileName}</strong> will replace current products, pages, settings, and orders with the archived snapshot. An automatic pre-restore safety backup will be created first.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRestoreConfirm(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={restoring}
                onClick={handleConfirmRestore}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-semibold"
              >
                {restoring ? 'Restoring...' : 'Confirm & Restore'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 6. SECURITY, LOGIN ACTIVITY & AUDIT LOGS ---------------- */
export const AdminSecurityLogsManager: React.FC<{
  loginActivity: LoginActivityRecord[];
  auditLogs: AuditLogRecord[];
}> = ({ loginActivity, auditLogs }) => {
  const [view, setView] = useState<'logins' | 'audit'>('logins');
  const [search, setSearch] = useState('');

  const filteredLogins = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return loginActivity;
    return loginActivity.filter(
      (l) =>
        l.email.toLowerCase().includes(q) ||
        l.ip.toLowerCase().includes(q) ||
        l.reason.toLowerCase().includes(q)
    );
  }, [loginActivity, search]);

  const filteredAudit = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (a) =>
        a.actorEmail.toLowerCase().includes(q) ||
        a.action.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q)
    );
  }, [auditLogs, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16223B] p-1">
          <button
            type="button"
            onClick={() => setView('logins')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              view === 'logins' ? 'bg-[#1178B9] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Login Activity ({loginActivity.length})
          </button>
          <button
            type="button"
            onClick={() => setView('audit')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              view === 'audit' ? 'bg-[#1178B9] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Admin Action Audit ({auditLogs.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter logs by user, IP, or action..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs"
          />
        </div>
      </div>

      {view === 'logins' ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-slate-900/50 text-[10px] uppercase text-slate-500">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Account Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Result</th>
                <th className="py-3 px-4">IP Address</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLogins.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 px-4 font-mono-tabular text-[11px] text-slate-500 whitespace-nowrap">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 font-medium">{l.email}</td>
                  <td className="py-2.5 px-4 text-[11px] text-slate-500">{l.role}</td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        l.success
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                      }`}
                    >
                      {l.success ? 'Success' : 'Blocked / Failed'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono-tabular text-[11px] text-slate-500">{l.ip}</td>
                  <td className="py-2.5 px-4 text-[11px] text-slate-600 dark:text-slate-300">{l.reason}</td>
                </tr>
              ))}
              {filteredLogins.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No matching login activity entries.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-slate-900/50 text-[10px] uppercase text-slate-500">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredAudit.map((a) => (
                <tr key={a.id}>
                  <td className="py-2.5 px-4 font-mono-tabular text-[11px] text-slate-500 whitespace-nowrap">
                    {new Date(a.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 font-medium">{a.actorEmail}</td>
                  <td className="py-2.5 px-4 font-mono-tabular text-[11px] font-bold text-[#1178B9]">
                    {a.action}
                  </td>
                  <td className="py-2.5 px-4 text-[11px] text-slate-500">{a.entityType}</td>
                  <td className="py-2.5 px-4 text-slate-700 dark:text-slate-200">{a.summary}</td>
                </tr>
              ))}
              {filteredAudit.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No audit trail entries found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
