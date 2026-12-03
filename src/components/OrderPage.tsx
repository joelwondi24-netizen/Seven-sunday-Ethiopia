import React, { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, PackageSearch, Printer, Trash2 } from 'lucide-react';
import { AuthUser, BasketItem, CategoryRecord, CompanySettingsRecord, OrderRecord, ProductRecord } from '../types.ts';
import { formatBirr } from '../utils/formatPrice.ts';

interface OrderPageProps {
  categories: CategoryRecord[];
  products: ProductRecord[];
  preselectedProduct: ProductRecord | null;
  basketItems: BasketItem[];
  user: AuthUser | null;
  settings: CompanySettingsRecord;
  onClearBasket: () => void;
}

interface DraftLine {
  productId: string;
  size: string;
  quantity: number;
}

export const OrderPage: React.FC<OrderPageProps> = ({
  categories,
  products,
  preselectedProduct,
  basketItems,
  user,
  settings,
  onClearBasket,
}) => {
  const [lines, setLines] = useState<DraftLine[]>(() => {
    if (preselectedProduct) {
      return [{ productId: preselectedProduct.id, size: preselectedProduct.size, quantity: 1 }];
    }
    if (basketItems.length > 0) {
      return basketItems.map((b) => ({
        productId: b.product.id,
        size: b.size,
        quantity: b.quantity,
      }));
    }
    const first = products[0];
    return first ? [{ productId: first.id, size: first.size, quantity: 1 }] : [];
  });

  useEffect(() => {
    if (preselectedProduct) {
      setLines([{ productId: preselectedProduct.id, size: preselectedProduct.size, quantity: 1 }]);
    } else if (basketItems.length > 0) {
      setLines(
        basketItems.map((b) => ({
          productId: b.product.id,
          size: b.size,
          quantity: b.quantity,
        }))
      );
    }
  }, [preselectedProduct, basketItems]);

  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryPreference, setDeliveryPreference] = useState('Standard Delivery');
  const [additionalNotes, setAdditionalNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  // Order Status Lookup
  const [lookupRef, setLookupRef] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupResult, setLookupResult] = useState<OrderRecord | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const addLine = () => {
    const first = products[0];
    if (!first) return;
    setLines((prev) => [...prev, { productId: first.id, size: first.size, quantity: 1 }]);
  };

  const updateLine = (idx: number, patch: Partial<DraftLine>) => {
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const next = { ...line, ...patch };
        if (patch.productId) {
          const matched = products.find((p) => p.id === patch.productId);
          if (matched && !patch.size) {
            next.size = matched.size;
          }
        }
        return next;
      })
    );
  };

  const removeLine = (idx: number) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          email,
          phone,
          deliveryAddress,
          deliveryPreference,
          additionalNotes,
          items: lines,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not submit order. Please verify your details.');
      } else {
        setConfirmedOrder(data.order);
        if (basketItems.length > 0 && !preselectedProduct) {
          onClearBasket();
        }
      }
    } catch {
      setErrorMsg('Network error submitting order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(lookupRef.trim())}?email=${encodeURIComponent(lookupEmail.trim())}`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLookupError(data.error || 'Order not found.');
      } else {
        setLookupResult(data.order);
      }
    } catch {
      setLookupError('Lookup failed. Please try again.');
    }
  };

  // Compute transparent UI summary (authoritative subtotal always validated on server)
  const hasContactPricing = lines.some((l) => {
    const p = products.find((x) => x.id === l.productId);
    return p?.priceEtb === null;
  });
  const estimatedSubtotal = lines.reduce((sum, l) => {
    const p = products.find((x) => x.id === l.productId);
    return sum + (p && p.priceEtb !== null ? p.priceEtb * l.quantity : 0);
  }, 0);

  return (
    <section className="py-8 sm:py-10 bg-[#F3F5F8] dark:bg-[#0F172A] min-h-[75vh]">
      <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 space-y-8 sm:space-y-10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#293858] dark:text-white flex items-center gap-2.5">
            <ClipboardList className="w-6 h-6 sm:w-7 sm:h-7 text-[#1178B9] shrink-0" />
            <span>Submit an Official Order</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Order directly from {settings.companyName}. Every order generates a trackable Order Reference.
          </p>
        </div>

        {confirmedOrder ? (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-[#16223B] p-4 sm:p-8 space-y-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold text-[#293858] dark:text-white break-words">
                    Order Recorded: <span className="font-mono-tabular text-[#1178B9]">{confirmedOrder.orderReference}</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Status: {confirmedOrder.status} &middot; Created {new Date(confirmedOrder.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-semibold text-[#293858] dark:text-white"
              >
                <Printer className="w-4 h-4" /> Print Summary
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-bold uppercase text-slate-400">Customer</p>
                <p className="font-semibold text-[#293858] dark:text-white">{confirmedOrder.customerName}</p>
                <p className="text-slate-600 dark:text-slate-300 break-words">
                  {confirmedOrder.email} &middot; {confirmedOrder.phone}
                </p>
              </div>
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-bold uppercase text-slate-400">Delivery</p>
                <p className="font-semibold text-[#293858] dark:text-white break-words">{confirmedOrder.deliveryAddress}</p>
                <p className="text-slate-600 dark:text-slate-300">{confirmedOrder.deliveryPreference}</p>
              </div>
            </div>

            {/* Mobile Confirmation Item Cards */}
            <div className="sm:hidden space-y-2.5">
              {confirmedOrder.items.map((item, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-[#F3F5F8] dark:bg-[#0F172A] text-xs space-y-1">
                  <p className="font-bold text-[#293858] dark:text-white">{item.name}</p>
                  <div className="flex flex-wrap justify-between gap-2 text-slate-600 dark:text-slate-300 font-mono-tabular">
                    <span>Size: {item.size} &middot; Qty: {item.quantity}</span>
                      <span className="font-bold text-[#1178B9]">
                        {item.lineTotalEtb !== null ? formatBirr(item.lineTotalEtb) : 'Contact for Price'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-xs uppercase text-slate-500">
                      <th className="py-2 pr-4">Product</th>
                      <th className="py-2 pr-4">Size</th>
                      <th className="py-2 pr-4">Qty</th>
                      <th className="py-2 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {confirmedOrder.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 pr-4 font-semibold text-[#293858] dark:text-white">{item.name}</td>
                        <td className="py-2.5 pr-4 font-mono-tabular text-xs">{item.size}</td>
                        <td className="py-2.5 pr-4 font-mono-tabular">{item.quantity}</td>
                        <td className="py-2.5 text-right font-mono-tabular">
                          {item.lineTotalEtb !== null ? formatBirr(item.lineTotalEtb) : 'Contact for Price'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-4 rounded-xl bg-[#F3F5F8] dark:bg-[#0F172A] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <span>
                  Email Status:{' '}
                  <strong>
                    {confirmedOrder.emailStatus === 'sent'
                      ? 'Confirmation email dispatched'
                      : 'Order recorded safely in system (configure SMTP in environment to send live email)'}
                  </strong>
                </span>
                <span className="font-bold text-base text-[#1178B9] font-mono-tabular">
                  {confirmedOrder.subtotalEtb !== null
                    ? `Subtotal: ${formatBirr(confirmedOrder.subtotalEtb)}`
                    : 'Subtotal: Quote Pending (Contact for Price items)'}
                </span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmedOrder(null)}
              className="px-5 py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-sm font-semibold"
            >
              Place Another Order
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid lg:grid-cols-12 gap-6 sm:gap-8 items-start"
          >
            {/* Left: Customer & Items */}
            <div className="lg:col-span-8 min-w-0 space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-lg text-[#293858] dark:text-white">1. Selected Products</h2>
                  <button
                    type="button"
                    onClick={addLine}
                    className="px-3 min-h-[38px] rounded-lg bg-[#F3F5F8] dark:bg-slate-800 hover:bg-[#1178B9] hover:text-white text-xs font-semibold text-[#293858] dark:text-white transition-colors"
                  >
                    + Add Another Product
                  </button>
                </div>

                <div className="space-y-3">
                  {lines.map((line, idx) => {
                    const selectedProd = products.find((p) => p.id === line.productId);
                    return (
                      <div
                        key={idx}
                        className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F3F5F8] dark:bg-[#0F172A] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                      >
                        <div className="sm:col-span-6">
                          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                            Product (All 64 Listings)
                          </label>
                          <select
                            value={line.productId}
                            onChange={(e) => updateLine(idx, { productId: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs sm:text-sm text-[#293858] dark:text-white"
                          >
                            {categories.map((cat) => (
                              <optgroup key={cat.id} label={cat.name}>
                                {products
                                  .filter((p) => p.categoryId === cat.id)
                                  .map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.name} — {p.priceEtb !== null ? formatBirr(p.priceEtb) : 'Contact for Price'}
                                    </option>
                                  ))}
                              </optgroup>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Order Size</label>
                          <input
                            type="text"
                            required
                            value={line.size}
                            onChange={(e) => updateLine(idx, { size: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs sm:text-sm font-mono-tabular"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Qty</label>
                          <input
                            type="number"
                            min={1}
                            max={500}
                            required
                            value={line.quantity}
                            onChange={(e) => updateLine(idx, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs sm:text-sm font-mono-tabular"
                          />
                        </div>

                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            disabled={lines.length <= 1}
                            onClick={() => removeLine(idx)}
                            title="Remove product row"
                            className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {selectedProd && (
                          <div className="sm:col-span-12 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-1">
                            <span>SKU: {selectedProd.sku} &middot; {selectedProd.stockStatus}</span>
                            <span className="font-mono-tabular font-semibold text-[#1178B9]">
                              {selectedProd.priceEtb !== null
                                ? formatBirr(selectedProd.priceEtb * line.quantity)
                                : 'Contact for Price'}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-6 space-y-4">
                <h2 className="font-bold text-lg text-[#293858] dark:text-white">2. Customer & Delivery Details</h2>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Customer Full Name *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+251 ..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Delivery / Pickup Preference</label>
                    <select
                      value={deliveryPreference}
                      onChange={(e) => setDeliveryPreference(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
                    >
                      <option value="Standard Delivery">Standard Delivery</option>
                      <option value="Express Addis Dispatch">Express Addis Dispatch</option>
                      <option value="Showroom / Warehouse Pickup">Showroom / Warehouse Pickup</option>
                      <option value="Wholesale Cargo Freight">Wholesale Cargo Freight</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Delivery Address / Location *</label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Sub-city, Woreda, Landmark or Regional City"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Additional Notes</label>
                  <textarea
                    rows={3}
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    placeholder="Custom cut measurements, bulk inquiry details, preferred contact hours..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Right: Summary & Submit */}
            <div className="lg:col-span-4 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 sm:p-6 space-y-5 static lg:sticky lg:top-24">
              <h2 className="font-bold text-lg text-[#293858] dark:text-white">Order Summary</h2>
              <div className="space-y-2 text-sm border-b border-slate-200 dark:border-slate-700 pb-4">
                <div className="flex justify-between">
                  <span className="text-slate-500">Product Lines</span>
                  <span className="font-semibold font-mono-tabular">{lines.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Units</span>
                  <span className="font-semibold font-mono-tabular">
                    {lines.reduce((s, l) => s + l.quantity, 0)}
                  </span>
                </div>
                <div className="flex justify-between text-base pt-2">
                  <span className="font-bold text-[#293858] dark:text-white">Priced Subtotal</span>
                  <span className="font-bold text-[#1178B9] font-mono-tabular">
                    {formatBirr(estimatedSubtotal)}
                  </span>
                </div>
                {hasContactPricing && (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    Includes Contact for Price items. Our sales office will confirm exact final pricing after submission.
                  </p>
                )}
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || lines.length === 0}
                className="w-full min-h-[46px] py-3.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
              >
                {submitting ? 'Submitting Order...' : 'Submit Official Order'}
              </button>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Need immediate help with bulk sizing? Call {settings.phone} or WhatsApp {settings.whatsapp}.
              </p>
            </div>
          </form>
        )}

        {/* Order Status Lookup */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <PackageSearch className="w-5 h-5 text-[#1178B9]" />
            <h2 className="font-bold text-lg text-[#293858] dark:text-white">Track Order by Reference</h2>
          </div>
          <form onSubmit={handleLookup} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={lookupRef}
              onChange={(e) => setLookupRef(e.target.value)}
              placeholder="Order Reference (e.g. SS-2026-12345)"
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#F3F5F8] dark:bg-[#0F172A] text-sm font-mono-tabular"
            />
            <input
              type="email"
              required
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="Email used on the order"
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#F3F5F8] dark:bg-[#0F172A] text-sm"
            />
            <button
              type="submit"
              className="py-2.5 px-5 rounded-lg bg-[#293858] hover:bg-[#1E2A44] text-white font-semibold text-sm"
            >
              Check Order Status
            </button>
          </form>
          {lookupError && <p className="text-xs text-rose-600 dark:text-rose-400">{lookupError}</p>}
          {lookupResult && (
            <div className="p-4 rounded-xl bg-[#F3F5F8] dark:bg-[#0F172A] flex flex-wrap items-center justify-between gap-4 text-sm">
              <div>
                <p className="font-bold text-[#293858] dark:text-white font-mono-tabular">
                  {lookupResult.orderReference} &middot; {lookupResult.status}
                </p>
                <p className="text-xs text-slate-500">
                  {lookupResult.items.length} item line(s) &middot; Updated {new Date(lookupResult.updatedAt).toLocaleString()}
                </p>
              </div>
              <span className="font-bold text-[#1178B9] font-mono-tabular">
                {lookupResult.subtotalEtb !== null
                  ? formatBirr(lookupResult.subtotalEtb)
                  : 'Contact for Price'}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
