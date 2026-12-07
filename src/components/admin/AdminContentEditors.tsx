import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  Check,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Film,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatBirr } from '../../utils/formatPrice.ts';
import {
  BlogPostRecord,
  CategoryRecord,
  CompanySettingsRecord,
  FaqEntryRecord,
  MediaItemRecord,
  PageRoute,
  ProductRecord,
  ProductSpecification,
  ServiceRecord,
  StaffMemberRecord,
  VideoDisplayRecord,
} from '../../types.ts';
import { MediaPickerModal } from './AdminMediaCenter.tsx';

/* ---------------- 1. PRODUCTS CRUD ---------------- */
export const AdminProductsManager: React.FC<{
  products: ProductRecord[];
  categories: CategoryRecord[];
  mediaLibrary: MediaItemRecord[];
  canWrite: boolean;
  canDelete: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ products, categories, mediaLibrary, canWrite, canDelete, onRefresh, onNotify }) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [editing, setEditing] = useState<Partial<ProductRecord> | null>(null);
  const [pickerTarget, setPickerTarget] = useState<'main' | 'gallery' | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.amharicName.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.size.toLowerCase().includes(q)
      );
    });
  }, [products, catFilter, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isNew = !editing.id;
    const url = isNew ? '/api/admin/products' : `/api/admin/products/${editing.id}`;
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editing),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setEditing(null);
      onNotify(isNew ? 'Product created and published to catalog.' : 'Product changes saved.');
      onRefresh();
    } else {
      onNotify(d.error || 'Could not save product.', true);
    }
  };

  const handleDelete = async (p: ProductRecord) => {
    if (!window.confirm(`Delete product "${p.name}"?`)) return;
    const res = await fetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
    if (res.ok) {
      onNotify('Product deleted.');
      onRefresh();
    } else {
      const d = await res.json().catch(() => ({}));
      onNotify(d.error || 'Delete failed.', true);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#293858] dark:text-white">Products Catalog ({products.length})</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage specifications, image galleries, ETB pricing, stock levels, and storefront visibility.
          </p>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={() =>
              setEditing({
                name: '',
                amharicName: '',
                sku: `SS-${Math.floor(100 + Math.random() * 899)}`,
                categoryId: categories[0]?.id || 'cat-1',
                size: '120 x 180',
                priceEtb: null,
                shortDescription: '',
                fullDescription: '',
                image: '/assets/aistudio/trase_1_aebb5dc9.png',
                gallery: [],
                specifications: [],
                stockStatus: 'In Stock',
                stockQty: 10,
                featured: false,
                enabled: true,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, Amharic, or size..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs font-semibold"
        >
          <option value="all">All Categories ({products.length})</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F3F5F8] dark:bg-[#0F172A] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-3 px-4 font-bold">Product</th>
              <th className="py-3 px-4 font-bold">Category</th>
              <th className="py-3 px-4 font-bold">Size</th>
              <th className="py-3 px-4 font-bold">Price (ETB)</th>
              <th className="py-3 px-4 font-bold">Stock</th>
              <th className="py-3 px-4 font-bold">Visibility</th>
              <th className="py-3 px-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((p) => {
              const cat = categories.find((c) => c.id === p.categoryId);
              return (
                <tr key={p.id} className="hover:bg-[#F3F5F8]/60 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-3">
                      <img src={p.image} alt={p.name} className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-[#293858] dark:text-white truncate max-w-[220px]">{p.name}</p>
                        <p className="text-[11px] font-mono-tabular text-slate-500">{p.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">{cat?.amharicName || cat?.name}</td>
                  <td className="py-2.5 px-4 font-mono-tabular">{p.size}</td>
                  <td className="py-2.5 px-4 font-mono-tabular font-semibold">
                    {p.priceEtb !== null ? formatBirr(p.priceEtb) : 'Contact for Price'}
                  </td>
                  <td className="py-2.5 px-4 font-mono-tabular">
                    {p.stockStatus} ({p.stockQty})
                  </td>
                  <td className="py-2.5 px-4">
                    <span className={`font-semibold ${p.enabled ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {p.enabled ? (p.featured ? 'Featured' : 'Published') : 'Unpublished'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => setEditing({ ...p, gallery: p.gallery || [], specifications: p.specifications || [] })}
                        className="px-2.5 py-1.5 rounded-lg bg-[#1178B9]/10 text-[#1178B9] font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Product Edit Modal */}
      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <form
            onSubmit={handleSave}
            className="w-full max-w-3xl max-h-[90dvh] bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-[#F3F5F8] dark:bg-[#16223B]">
              <h3 className="font-bold text-sm text-[#293858] dark:text-white">
                {editing.id ? `Edit Product — ${editing.name}` : 'Add New Catalog Product'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={editing.name || ''}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Amharic Name</label>
                  <input
                    type="text"
                    value={editing.amharicName || ''}
                    onChange={(e) => setEditing({ ...editing, amharicName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Category</label>
                  <select
                    value={editing.categoryId || 'cat-1'}
                    onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">SKU</label>
                  <input
                    type="text"
                    value={editing.sku || ''}
                    onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Size / Dimensions</label>
                  <input
                    type="text"
                    value={editing.size || ''}
                    onChange={(e) => setEditing({ ...editing, size: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Price in ETB (blank = Contact for Price, 0 = 00,000 birr)</label>
                  <input
                    type="number"
                    min={0}
                    value={editing.priceEtb === null || editing.priceEtb === undefined ? '' : editing.priceEtb}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        priceEtb: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    placeholder="Leave empty for Contact for Price"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Stock Status</label>
                  <select
                    value={editing.stockStatus || 'In Stock'}
                    onChange={(e) => setEditing({ ...editing, stockStatus: e.target.value as ProductRecord['stockStatus'] })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                  >
                    <option value="In Stock">In Stock</option>
                    <option value="Made to Order">Made to Order</option>
                    <option value="Low Stock">Low Stock</option>
                    <option value="Out of Stock">Out of Stock</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    min={0}
                    value={editing.stockQty ?? 0}
                    onChange={(e) => setEditing({ ...editing, stockQty: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] font-mono-tabular"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Primary Product Image</label>
                <div className="flex items-center gap-3">
                  {editing.image && <img src={editing.image} alt="" className="w-14 h-14 rounded-lg object-cover border" />}
                  <input
                    type="text"
                    value={editing.image || ''}
                    onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] font-mono-tabular"
                  />
                  <button
                    type="button"
                    onClick={() => setPickerTarget('main')}
                    className="px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold shrink-0"
                  >
                    Choose Media
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">Additional Image Gallery ({editing.gallery?.length || 0})</label>
                  <button
                    type="button"
                    onClick={() => setPickerTarget('gallery')}
                    className="text-[#1178B9] font-semibold"
                  >
                    + Add Gallery Image
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(editing.gallery || []).map((g, i) => (
                    <div key={`${g}-${i}`} className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                      <img src={g} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({ ...editing, gallery: (editing.gallery || []).filter((_, idx) => idx !== i) })
                        }
                        className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/70 text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">Product Specifications</label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        specifications: [...(editing.specifications || []), { label: '', value: '' }],
                      })
                    }
                    className="text-[#1178B9] font-semibold"
                  >
                    + Add Specification Row
                  </button>
                </div>
                <div className="space-y-2">
                  {(editing.specifications || []).map((spec: ProductSpecification, idx: number) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Label (e.g. Material)"
                        value={spec.label}
                        onChange={(e) => {
                          const next = [...(editing.specifications || [])];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setEditing({ ...editing, specifications: next });
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                      />
                      <input
                        type="text"
                        placeholder="Value (e.g. High-Density Foam)"
                        value={spec.value}
                        onChange={(e) => {
                          const next = [...(editing.specifications || [])];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setEditing({ ...editing, specifications: next });
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            specifications: (editing.specifications || []).filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1.5 text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={editing.shortDescription || ''}
                  onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Full Description</label>
                <textarea
                  rows={3}
                  value={editing.fullDescription || ''}
                  onChange={(e) => setEditing({ ...editing, fullDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                />
              </div>

              <div className="flex flex-wrap gap-5 pt-1">
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featured)}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  />
                  Show on Homepage Featured Section
                </label>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.enabled !== false}
                    onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
                  />
                  Published on Storefront
                </label>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2 bg-[#F3F5F8] dark:bg-[#16223B]">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold">
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}

      <MediaPickerModal
        open={pickerTarget !== null}
        mediaLibrary={mediaLibrary}
        acceptType="image"
        onClose={() => setPickerTarget(null)}
        onUploaded={onRefresh}
        onSelect={(url) => {
          if (!editing) return;
          if (pickerTarget === 'main') {
            setEditing({ ...editing, image: url });
          } else if (pickerTarget === 'gallery') {
            setEditing({ ...editing, gallery: Array.from(new Set([...(editing.gallery || []), url])) });
          }
        }}
      />
    </div>
  );
};

/* ---------------- 2. CATEGORIES MANAGER ---------------- */
export const AdminCategoriesManager: React.FC<{
  categories: CategoryRecord[];
  mediaLibrary: MediaItemRecord[];
  canWrite: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ categories, mediaLibrary, canWrite, onRefresh, onNotify }) => {
  const [editing, setEditing] = useState<Partial<CategoryRecord> | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isNew = !editing.id;
    const res = await fetch(isNew ? '/api/admin/categories' : `/api/admin/categories/${editing.id}`, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editing),
    });
    if (res.ok) {
      setEditing(null);
      onNotify(isNew ? 'Category added.' : 'Category updated.');
      onRefresh();
    } else {
      const d = await res.json().catch(() => ({}));
      onNotify(d.error || 'Could not save category.', true);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#293858] dark:text-white">Product Categories ({categories.length})</h2>
          <p className="text-xs text-slate-500">Edit category titles, cover images, display order, and storefront status.</p>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={() =>
              setEditing({
                name: '',
                amharicName: '',
                englishName: '',
                description: '',
                image: '/assets/aistudio/carpat_5_baa57872.jpeg',
                displayOrder: categories.length + 1,
                enabled: true,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1178B9] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        )}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {categories.map((cat) => (
          <div key={cat.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] overflow-hidden flex flex-col justify-between">
            <div>
              <img src={cat.image} alt={cat.name} className="w-full h-36 object-cover bg-slate-100" />
              <div className="p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono-tabular text-slate-500">Order #{cat.displayOrder}</span>
                  <span className={`text-[11px] font-semibold ${cat.enabled ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {cat.enabled ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-[#293858] dark:text-white">{cat.name}</h3>
                <p className="text-xs text-slate-500 line-clamp-2">{cat.description}</p>
              </div>
            </div>
            {canWrite && (
              <div className="px-3.5 pb-3.5">
                <button
                  type="button"
                  onClick={() => setEditing({ ...cat })}
                  className="w-full py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#1178B9] hover:text-white text-xs font-semibold transition-colors"
                >
                  Edit Category
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <form onSubmit={handleSave} className="w-full max-w-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#293858] dark:text-white">{editing.id ? 'Edit Category' : 'Add Category'}</h3>
              <button type="button" onClick={() => setEditing(null)}><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-semibold mb-1">Display Name *</label>
              <input required type="text" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Amharic Label</label>
                <input type="text" value={editing.amharicName || ''} onChange={(e) => setEditing({ ...editing, amharicName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">English Subtitle</label>
                <input type="text" value={editing.englishName || ''} onChange={(e) => setEditing({ ...editing, englishName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Category Cover Image</label>
              <div className="flex gap-2">
                <input type="text" value={editing.image || ''} onChange={(e) => setEditing({ ...editing, image: e.target.value })} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] font-mono-tabular" />
                <button type="button" onClick={() => setPickerOpen(true)} className="px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold">Pick</button>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Description</label>
              <textarea rows={2} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
            </div>
            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 font-semibold">
                <input type="checkbox" checked={editing.enabled !== false} onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })} />
                Enabled on Storefront
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditing(null)} className="px-3 py-2 rounded-lg border font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#1178B9] text-white font-semibold">Save</button>
              </div>
            </div>
          </form>
        </div>
      )}

      <MediaPickerModal open={pickerOpen} mediaLibrary={mediaLibrary} acceptType="image" onClose={() => setPickerOpen(false)} onUploaded={onRefresh} onSelect={(url) => editing && setEditing({ ...editing, image: url })} />
    </div>
  );
};

/* ---------------- 3. SERVICES MANAGER ---------------- */
export const AdminServicesManager: React.FC<{
  services: ServiceRecord[];
  mediaLibrary: MediaItemRecord[];
  canWrite: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ services, mediaLibrary, canWrite, onRefresh, onNotify }) => {
  const [editing, setEditing] = useState<Partial<ServiceRecord> | null>(null);
  const [pickerKind, setPickerKind] = useState<'image' | 'video' | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isNew = !editing.id;
    const res = await fetch(isNew ? '/api/admin/services' : `/api/admin/services/${editing.id}`, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editing),
    });
    if (res.ok) {
      setEditing(null);
      onNotify(isNew ? 'Service created.' : 'Service updated.');
      onRefresh();
    } else {
      const d = await res.json().catch(() => ({}));
      onNotify(d.error || 'Could not save service.', true);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this service offering?')) return;
    const res = await fetch(`/api/admin/services/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onNotify('Service removed.');
      onRefresh();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#293858] dark:text-white">Services Management ({services.length})</h2>
          <p className="text-xs text-slate-500">Add, edit, attach media, publish, or remove Seven Sunday Ethiopia service offerings.</p>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={() =>
              setEditing({
                title: '',
                amharicTitle: '',
                category: 'Manufacturing',
                shortDescription: '',
                fullDescription: '',
                image: '/assets/aistudio/Asset-3_3845e79a.jpg',
                videoUrl: '',
                ctaLabel: 'Request Service',
                ctaPage: 'contact',
                displayOrder: services.length + 1,
                published: true,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1178B9] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Service
          </button>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {services.map((srv) => (
          <div key={srv.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 flex gap-4">
            <img src={srv.image} alt={srv.title} className="w-24 h-24 rounded-xl object-cover bg-slate-100 shrink-0" />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#1178B9] uppercase">{srv.category}</span>
                <span className={`text-[11px] font-semibold ${srv.published ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {srv.published ? 'Published' : 'Hidden'}
                </span>
              </div>
              <h3 className="font-bold text-sm text-[#293858] dark:text-white">{srv.title}</h3>
              <p className="text-xs text-slate-500 line-clamp-2">{srv.shortDescription}</p>
              {canWrite && (
                <div className="pt-1 flex gap-2">
                  <button type="button" onClick={() => setEditing({ ...srv })} className="px-2.5 py-1 rounded bg-[#1178B9]/10 text-[#1178B9] text-xs font-semibold">Edit</button>
                  <button type="button" onClick={() => handleDelete(srv.id)} className="px-2.5 py-1 rounded text-rose-600 text-xs font-semibold">Delete</button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <form onSubmit={handleSave} className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#293858] dark:text-white flex items-center gap-2"><Briefcase className="w-4 h-4 text-[#1178B9]" /> {editing.id ? 'Edit Service' : 'New Service'}</h3>
              <button type="button" onClick={() => setEditing(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Service Title *</label>
                <input required type="text" value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Amharic Title</label>
                <input type="text" value={editing.amharicTitle || ''} onChange={(e) => setEditing({ ...editing, amharicTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Category</label>
                <input type="text" value={editing.category || ''} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Action Button Target</label>
                <select value={editing.ctaPage || 'contact'} onChange={(e) => setEditing({ ...editing, ctaPage: e.target.value as PageRoute })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]">
                  <option value="contact">Contact & Repair Page</option>
                  <option value="order">Order Page</option>
                  <option value="products">Products Catalog</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Image</label>
              <div className="flex gap-2">
                <input type="text" value={editing.image || ''} onChange={(e) => setEditing({ ...editing, image: e.target.value })} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] font-mono-tabular" />
                <button type="button" onClick={() => setPickerKind('image')} className="px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold">Pick Image</button>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Optional Video URL</label>
              <div className="flex gap-2">
                <input type="text" value={editing.videoUrl || ''} onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] font-mono-tabular" />
                <button type="button" onClick={() => setPickerKind('video')} className="px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold">Pick Video</button>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Short Description</label>
              <textarea rows={2} value={editing.shortDescription || ''} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Full Description</label>
              <textarea rows={3} value={editing.fullDescription || ''} onChange={(e) => setEditing({ ...editing, fullDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
            </div>
            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 font-semibold">
                <input type="checkbox" checked={editing.published !== false} onChange={(e) => setEditing({ ...editing, published: e.target.checked })} />
                Published on Website
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditing(null)} className="px-3 py-2 rounded-lg border font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#1178B9] text-white font-semibold">Save Service</button>
              </div>
            </div>
          </form>
        </div>
      )}

      <MediaPickerModal open={pickerKind !== null} mediaLibrary={mediaLibrary} acceptType={pickerKind === 'video' ? 'video' : 'image'} onClose={() => setPickerKind(null)} onUploaded={onRefresh} onSelect={(url) => { if (!editing) return; if (pickerKind === 'image') setEditing({ ...editing, image: url }); else setEditing({ ...editing, videoUrl: url }); }} />
    </div>
  );
};

/* ---------------- 4. WEBSITE PAGES CMS (HOME, ABOUT, CONTACT, FOOTER) ---------------- */
export const AdminPagesEditor: React.FC<{
  settings: CompanySettingsRecord;
  staff: StaffMemberRecord[];
  mediaLibrary: MediaItemRecord[];
  canWrite: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ settings, staff, mediaLibrary, canWrite, onRefresh, onNotify }) => {
  const [subTab, setSubTab] = useState<'homepage' | 'about' | 'contact' | 'footer'>('homepage');
  const [draft, setDraft] = useState<CompanySettingsRecord>(settings);
  const [newCoreValue, setNewCoreValue] = useState('');
  const [pickerCb, setPickerCb] = useState<((url: string) => void) | null>(null);

  React.useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const saveHomepage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/content/homepage', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tagline: draft.tagline,
        headline: draft.headline,
        heroSubtitle: draft.heroSubtitle,
        heroBannerImage: draft.heroBannerImage,
        repairBannerTitle: draft.repairBannerTitle,
        repairBannerPromo: draft.repairBannerPromo,
        repairDiscountEnabled: draft.repairDiscountEnabled,
        homepage: draft.homepage,
      }),
    });
    if (res.ok) {
      onNotify('Homepage content saved and published.');
      onRefresh();
    } else {
      onNotify('Failed to save homepage.', true);
    }
  };

  const saveAbout = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/content/about', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft.about),
    });
    if (res.ok) {
      onNotify('About Us page updated.');
      onRefresh();
    } else {
      onNotify('Failed to update About page.', true);
    }
  };

  const saveContactOrFooter = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(subTab === 'footer' ? '/api/admin/content/footer' : '/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        subTab === 'footer'
          ? draft.footer
          : {
              phone: draft.phone,
              whatsapp: draft.whatsapp,
              email: draft.email,
              orderNotificationEmail: draft.orderNotificationEmail,
              addressText: draft.addressText,
              mapLat: draft.mapLat,
              mapLng: draft.mapLng,
              mapEmbedUrl: draft.mapEmbedUrl,
              supportStatement: draft.supportStatement,
            }
      ),
    });
    if (res.ok) {
      onNotify(subTab === 'footer' ? 'Footer content updated.' : 'Contact & map details saved.');
      onRefresh();
    } else {
      onNotify('Save failed.', true);
    }
  };

  const saveStaffMember = async (member: StaffMemberRecord) => {
    const res = await fetch(`/api/admin/staff/${member.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(member),
    });
    if (res.ok) {
      onNotify(`Saved ${member.name}`);
      onRefresh();
    }
  };

  const aboutData = draft.about || {
    profile: '',
    history: '',
    mission: '',
    vision: '',
    coreValues: [],
    images: [],
    showLeadership: false,
  };
  const homepageData = draft.homepage || {
    heroCtaPrimaryLabel: 'Explore Products',
    heroCtaSecondaryLabel: 'Order Now',
    heroCtaTertiaryLabel: 'Learn About Us',
    featuredTitle: 'Featured Products',
    featuredSubtitle: '',
    promoBanners: [],
  };
  const footerData = draft.footer || {
    description: '',
    logoUrl: draft.logoUrl,
    copyrightText: '',
    newsletterTitle: 'Newsletter Preferences',
    newsletterDescription: '',
    quickLinks: [],
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#293858] dark:text-white">Website Content Editor</h2>
          <p className="text-xs text-slate-500">Edit Homepage sections, About Us company story, Contact & Map, and Footer without code.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['homepage', 'about', 'contact', 'footer'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSubTab(t)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold capitalize ${
                subTab === t ? 'bg-[#293858] text-white' : 'bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-700'
              }`}
            >
              {t === 'about' ? 'About Us' : t === 'homepage' ? 'Homepage' : t === 'contact' ? 'Contact & Map' : 'Footer'}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'homepage' && (
        <form onSubmit={saveHomepage} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4 text-xs">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">Company Tagline</label>
              <input type="text" value={draft.tagline} onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Hero Main Headline</label>
              <input type="text" value={draft.headline} onChange={(e) => setDraft({ ...draft, headline: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Hero Subtitle / Value Proposition</label>
            <textarea rows={2} value={draft.heroSubtitle} onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Hero Showcase Banner Image</label>
            <div className="flex items-center gap-3">
              <img src={draft.heroBannerImage} alt="" className="w-16 h-12 rounded-lg object-cover border" />
              <input type="text" value={draft.heroBannerImage} onChange={(e) => setDraft({ ...draft, heroBannerImage: e.target.value })} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
              <button type="button" onClick={() => setPickerCb(() => (url: string) => setDraft((d) => ({ ...d, heroBannerImage: url })))} className="px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold">Pick From Media</button>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block font-semibold mb-1">Primary CTA Label</label>
              <input type="text" value={homepageData.heroCtaPrimaryLabel} onChange={(e) => setDraft({ ...draft, homepage: { ...homepageData, heroCtaPrimaryLabel: e.target.value } })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Secondary CTA Label</label>
              <input type="text" value={homepageData.heroCtaSecondaryLabel} onChange={(e) => setDraft({ ...draft, homepage: { ...homepageData, heroCtaSecondaryLabel: e.target.value } })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Tertiary CTA Label</label>
              <input type="text" value={homepageData.heroCtaTertiaryLabel} onChange={(e) => setDraft({ ...draft, homepage: { ...homepageData, heroCtaTertiaryLabel: e.target.value } })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block font-semibold mb-1">Repair Banner Title</label>
              <input type="text" value={draft.repairBannerTitle} onChange={(e) => setDraft({ ...draft, repairBannerTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Repair Banner Promo Copy</label>
              <input type="text" value={draft.repairBannerPromo} onChange={(e) => setDraft({ ...draft, repairBannerPromo: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 font-semibold">
            <input type="checkbox" checked={draft.repairDiscountEnabled} onChange={(e) => setDraft({ ...draft, repairDiscountEnabled: e.target.checked })} />
            Show Repair Service Promotional Banner on Homepage
          </label>

          {canWrite && (
            <div className="pt-2">
              <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white font-semibold">Save Homepage Content</button>
            </div>
          )}
        </form>
      )}

      {subTab === 'about' && (
        <div className="space-y-5">
          <form onSubmit={saveAbout} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4 text-xs">
            <div>
              <label className="block font-semibold mb-1">Company Profile</label>
              <textarea rows={3} value={aboutData.profile} onChange={(e) => setDraft({ ...draft, about: { ...aboutData, profile: e.target.value } })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Company History</label>
              <textarea rows={3} value={aboutData.history} onChange={(e) => setDraft({ ...draft, about: { ...aboutData, history: e.target.value } })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1">Mission Statement</label>
                <textarea rows={3} value={aboutData.mission} onChange={(e) => setDraft({ ...draft, about: { ...aboutData, mission: e.target.value } })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Vision Statement</label>
                <textarea rows={3} value={aboutData.vision} onChange={(e) => setDraft({ ...draft, about: { ...aboutData, vision: e.target.value } })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1.5">Core Values</label>
              <div className="space-y-2 mb-2">
                {aboutData.coreValues.map((val, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => {
                        const next = [...aboutData.coreValues];
                        next[idx] = e.target.value;
                        setDraft({ ...draft, about: { ...aboutData, coreValues: next } });
                      }}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
                    />
                    <button type="button" onClick={() => setDraft({ ...draft, about: { ...aboutData, coreValues: aboutData.coreValues.filter((_, i) => i !== idx) } })} className="p-1.5 text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input type="text" value={newCoreValue} onChange={(e) => setNewCoreValue(e.target.value)} placeholder="Add core value..." className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
                <button
                  type="button"
                  onClick={() => {
                    if (!newCoreValue.trim()) return;
                    setDraft({ ...draft, about: { ...aboutData, coreValues: [...aboutData.coreValues, newCoreValue.trim()] } });
                    setNewCoreValue('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#293858] text-white font-semibold"
                >
                  Add
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold">About Us Showcase Images</label>
                <button type="button" onClick={() => setPickerCb(() => (url: string) => setDraft((d) => ({ ...d, about: { ...(d.about || aboutData), images: [...(d.about?.images || []), url] } })))} className="text-[#1178B9] font-semibold">
                  + Add Image
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {aboutData.images.map((img, i) => (
                  <div key={`${img}-${i}`} className="relative w-20 h-16 rounded-lg overflow-hidden border">
                    <img src={img} alt="" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => setDraft({ ...draft, about: { ...aboutData, images: aboutData.images.filter((_, idx) => idx !== i) } })} className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/70 text-white">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 font-semibold">
              <input type="checkbox" checked={Boolean(aboutData.showLeadership)} onChange={(e) => setDraft({ ...draft, about: { ...aboutData, showLeadership: e.target.checked } })} />
              Display Leadership Team Section on Public About Page (Currently {aboutData.showLeadership ? 'Visible' : 'Hidden'})
            </label>

            {canWrite && (
              <div>
                <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#1178B9] text-white font-semibold">Save About Us Page</button>
              </div>
            )}
          </form>

          {aboutData.showLeadership && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-3 text-xs">
              <h3 className="font-bold text-sm text-[#293858] dark:text-white">Leadership Profiles</h3>
              {staff.map((m) => (
                <div key={m.id} className="grid sm:grid-cols-4 gap-2 items-center p-2.5 rounded-lg bg-[#F3F5F8] dark:bg-[#0F172A]">
                  <input type="text" defaultValue={m.name} onBlur={(e) => saveStaffMember({ ...m, name: e.target.value })} className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
                  <input type="text" defaultValue={m.title} onBlur={(e) => saveStaffMember({ ...m, title: e.target.value })} className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
                  <input type="text" defaultValue={m.email} onBlur={(e) => saveStaffMember({ ...m, email: e.target.value })} className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
                  <label className="inline-flex items-center gap-1.5 font-semibold">
                    <input type="checkbox" checked={m.published} onChange={(e) => saveStaffMember({ ...m, published: e.target.checked })} />
                    Published
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'contact' && (
        <form onSubmit={saveContactOrFooter} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4 text-xs">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">Primary Phone</label>
              <input type="text" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
            </div>
            <div>
              <label className="block font-semibold mb-1">WhatsApp Number</label>
              <input type="text" value={draft.whatsapp} onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Public Email</label>
              <input type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Order Alert Recipient Email</label>
              <input type="email" value={draft.orderNotificationEmail} onChange={(e) => setDraft({ ...draft, orderNotificationEmail: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Showroom / Physical Address</label>
            <input type="text" value={draft.addressText} onChange={(e) => setDraft({ ...draft, addressText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Customer Support Statement</label>
            <textarea rows={2} value={draft.supportStatement} onChange={(e) => setDraft({ ...draft, supportStatement: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">Map Latitude</label>
              <input type="text" value={draft.mapLat} onChange={(e) => setDraft({ ...draft, mapLat: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Map Longitude</label>
              <input type="text" value={draft.mapLng} onChange={(e) => setDraft({ ...draft, mapLng: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Google Maps Embed URL</label>
            <input type="text" value={draft.mapEmbedUrl} onChange={(e) => setDraft({ ...draft, mapEmbedUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
          </div>
          {canWrite && (
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#1178B9] text-white font-semibold">Save Contact & Map Info</button>
          )}
        </form>
      )}

      {subTab === 'footer' && (
        <form onSubmit={saveContactOrFooter} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Footer Brand Summary</label>
            <textarea rows={2} value={footerData.description} onChange={(e) => setDraft({ ...draft, footer: { ...footerData, description: e.target.value } })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Footer Copyright Text</label>
            <input type="text" value={footerData.copyrightText} onChange={(e) => setDraft({ ...draft, footer: { ...footerData, copyrightText: e.target.value } })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Footer Logo</label>
            <div className="flex gap-2">
              <input type="text" value={footerData.logoUrl} onChange={(e) => setDraft({ ...draft, footer: { ...footerData, logoUrl: e.target.value } })} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
              <button type="button" onClick={() => setPickerCb(() => (url: string) => setDraft((d) => ({ ...d, footer: { ...(d.footer || footerData), logoUrl: url } })))} className="px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold">Pick Logo</button>
            </div>
          </div>
          {canWrite && (
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#1178B9] text-white font-semibold">Save Footer Content</button>
          )}
        </form>
      )}

      <MediaPickerModal open={pickerCb !== null} mediaLibrary={mediaLibrary} acceptType="image" onClose={() => setPickerCb(null)} onUploaded={onRefresh} onSelect={(url) => pickerCb?.(url)} />
    </div>
  );
};

/* ---------------- 5. BLOG & NEWS MANAGER ---------------- */
export const AdminBlogManager: React.FC<{
  blogPosts: BlogPostRecord[];
  mediaLibrary: MediaItemRecord[];
  canWrite: boolean;
  canPublish: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ blogPosts, mediaLibrary, canWrite, canPublish, onRefresh, onNotify }) => {
  const [filter, setFilter] = useState<'all' | 'published' | 'draft' | 'scheduled'>('all');
  const [editing, setEditing] = useState<Partial<BlogPostRecord> | null>(null);
  const [pickerType, setPickerType] = useState<'image' | 'video' | null>(null);

  const filtered = useMemo(() => {
    return blogPosts.filter((b) => {
      const st = b.status || (b.published ? 'published' : 'draft');
      return filter === 'all' || st === filter;
    });
  }, [blogPosts, filter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isNew = !editing.id;
    const res = await fetch(isNew ? '/api/admin/blog' : `/api/admin/blog/${editing.id}`, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editing),
    });
    if (res.ok) {
      setEditing(null);
      onNotify(isNew ? 'Article created.' : 'Article updated.');
      onRefresh();
    } else {
      const d = await res.json().catch(() => ({}));
      onNotify(d.error || 'Could not save article.', true);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this article permanently?')) return;
    const res = await fetch(`/api/admin/blog/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onNotify('Article deleted.');
      onRefresh();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#293858] dark:text-white">Blog & News Manager ({blogPosts.length})</h2>
          <p className="text-xs text-slate-500">Create articles, attach images or videos, save drafts, or schedule publication.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={filter} onChange={(e) => setFilter(e.target.value as 'all' | 'published' | 'draft' | 'scheduled')} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs font-semibold">
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
            <option value="scheduled">Scheduled</option>
          </select>
          {canWrite && (
            <button
              type="button"
              onClick={() =>
                setEditing({
                  title: '',
                  category: 'Company Insights',
                  status: canPublish ? 'published' : 'draft',
                  published: canPublish,
                  bannerImage: '/assets/aistudio/Asset-3_3845e79a.jpg',
                  videoUrl: '',
                  summary: '',
                  content: '',
                  seoTitle: '',
                  seoDescription: '',
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1178B9] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Write Article
            </button>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {filtered.map((post) => {
          const st = post.status || (post.published ? 'published' : 'draft');
          return (
            <div key={post.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] overflow-hidden flex flex-col justify-between">
              <div>
                <img src={post.bannerImage} alt={post.title} className="w-full h-36 object-cover" />
                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-[#1178B9]">{post.category || 'Company Insights'}</span>
                    <span className="font-mono-tabular uppercase font-semibold text-slate-500">{st}</span>
                  </div>
                  <h3 className="font-bold text-sm text-[#293858] dark:text-white line-clamp-2">{post.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{post.summary}</p>
                </div>
              </div>
              <div className="px-4 pb-4 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono-tabular text-[11px] text-slate-400">{post.publishedAt}</span>
                <div className="flex gap-2">
                  {canWrite && (
                    <button type="button" onClick={() => setEditing({ ...post })} className="px-2.5 py-1 rounded bg-[#1178B9]/10 text-[#1178B9] font-semibold">Edit</button>
                  )}
                  {canPublish && (
                    <button type="button" onClick={() => handleDelete(post.id)} className="px-2 py-1 rounded text-rose-600 font-semibold">Delete</button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3">
          <form onSubmit={handleSave} className="w-full max-w-3xl max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#293858] dark:text-white flex items-center gap-2"><FileText className="w-4 h-4 text-[#1178B9]" /> {editing.id ? 'Edit Article' : 'New Article'}</h3>
              <button type="button" onClick={() => setEditing(null)}><X className="w-4 h-4" /></button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Article Title *</label>
                <input required type="text" value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Category</label>
                <input type="text" value={editing.category || ''} onChange={(e) => setEditing({ ...editing, category: e.target.value })} placeholder="Company Insights, Care & Maintenance..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Publication Status</label>
                <select
                  disabled={!canPublish}
                  value={editing.status || (editing.published ? 'published' : 'draft')}
                  onChange={(e) => {
                    const st = e.target.value as 'published' | 'draft' | 'scheduled';
                    setEditing({ ...editing, status: st, published: st !== 'draft' });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                >
                  <option value="draft">Draft (Hidden)</option>
                  {canPublish && <option value="published">Published Live</option>}
                  {canPublish && <option value="scheduled">Scheduled Publish</option>}
                </select>
              </div>
              {editing.status === 'scheduled' && (
                <div>
                  <label className="block font-semibold mb-1 flex items-center gap-1"><CalendarClock className="w-3.5 h-3.5" /> Schedule Publish Date/Time</label>
                  <input type="datetime-local" value={editing.scheduledAt || ''} onChange={(e) => setEditing({ ...editing, scheduledAt: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
                </div>
              )}
            </div>

            <div>
              <label className="block font-semibold mb-1">Featured Banner Image</label>
              <div className="flex gap-2">
                <input type="text" value={editing.bannerImage || ''} onChange={(e) => setEditing({ ...editing, bannerImage: e.target.value })} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] font-mono-tabular" />
                <button type="button" onClick={() => setPickerType('image')} className="px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold">Pick Image</button>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Optional Article Video</label>
              <div className="flex gap-2">
                <input type="text" value={editing.videoUrl || ''} onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] font-mono-tabular" />
                <button type="button" onClick={() => setPickerType('video')} className="px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold">Pick Video</button>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Summary</label>
              <textarea rows={2} value={editing.summary || ''} onChange={(e) => setEditing({ ...editing, summary: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
            </div>

            <div>
              <label className="block font-semibold mb-1">Full Article Content</label>
              <textarea rows={6} value={editing.content || ''} onChange={(e) => setEditing({ ...editing, content: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">SEO Title</label>
                <input type="text" value={editing.seoTitle || ''} onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">SEO Meta Description</label>
                <input type="text" value={editing.seoDescription || ''} onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border font-semibold">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-[#1178B9] text-white font-semibold">Save Article</button>
            </div>
          </form>
        </div>
      )}

      <MediaPickerModal open={pickerType !== null} mediaLibrary={mediaLibrary} acceptType={pickerType === 'video' ? 'video' : 'image'} onClose={() => setPickerType(null)} onUploaded={onRefresh} onSelect={(url) => { if (!editing) return; if (pickerType === 'image') setEditing({ ...editing, bannerImage: url }); else setEditing({ ...editing, videoUrl: url }); }} />
    </div>
  );
};

/* ---------------- 6. VIDEOS & FAQ MANAGER ---------------- */
export const AdminVideosAndFaqManager: React.FC<{
  videos: VideoDisplayRecord[];
  faqs: FaqEntryRecord[];
  mediaLibrary: MediaItemRecord[];
  canMediaWrite: boolean;
  canMediaDelete: boolean;
  canContentWrite: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ videos, faqs, mediaLibrary, canMediaWrite, canMediaDelete, canContentWrite, onRefresh, onNotify }) => {
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [posterImage, setPosterImage] = useState('/assets/aistudio/branding_of_seven_sunday_barannd_6d23adff.png');
  const [isEmbed, setIsEmbed] = useState(false);
  const [pickerFor, setPickerFor] = useState<'video' | 'poster' | null>(null);

  const [newQ, setNewQ] = useState('');
  const [newA, setNewA] = useState('');

  const addVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/videos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, caption, videoUrl, posterImage, isEmbed }),
    });
    if (res.ok) {
      setTitle('');
      setCaption('');
      setVideoUrl('');
      onNotify('Video added to homepage showcase.');
      onRefresh();
    } else {
      const d = await res.json().catch(() => ({}));
      onNotify(d.error || 'Failed to add video.', true);
    }
  };

  const deleteVideo = async (id: string) => {
    const res = await fetch(`/api/admin/videos/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onNotify('Video removed.');
      onRefresh();
    }
  };

  const addFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/faq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: newQ, answer: newA }),
    });
    if (res.ok) {
      setNewQ('');
      setNewA('');
      onNotify('FAQ added.');
      onRefresh();
    }
  };

  const saveFaq = async (faq: FaqEntryRecord) => {
    const res = await fetch(`/api/admin/faq/${faq.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(faq),
    });
    if (res.ok) {
      onNotify('FAQ updated.');
      onRefresh();
    }
  };

  const deleteFaq = async (id: string) => {
    const res = await fetch(`/api/admin/faq/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onNotify('FAQ deleted.');
      onRefresh();
    }
  };

  return (
    <div className="space-y-8">
      {/* Videos Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-[#293858] dark:text-white flex items-center gap-2">
          <Film className="w-5 h-5 text-[#1178B9]" /> Showcase Videos ({videos.length})
        </h2>
        {canMediaWrite && (
          <form onSubmit={addVideo} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 space-y-3 text-xs">
            <div className="grid sm:grid-cols-2 gap-3">
              <input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Video Title" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
              <input type="text" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
              <div className="flex gap-2">
                <input required type="text" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Video URL (/assets/... or embed)" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
                <button type="button" onClick={() => setPickerFor('video')} className="px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold">Pick</button>
              </div>
              <div className="flex gap-2">
                <input type="text" value={posterImage} onChange={(e) => setPosterImage(e.target.value)} placeholder="Cover Poster Image" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
                <button type="button" onClick={() => setPickerFor('poster')} className="px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold">Poster</button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 font-semibold">
                <input type="checkbox" checked={isEmbed} onChange={(e) => setIsEmbed(e.target.checked)} />
                External Embed URL (YouTube / Vimeo)
              </label>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#1178B9] text-white font-semibold">Add Showcase Video</button>
            </div>
          </form>
        )}
        <div className="grid md:grid-cols-2 gap-4">
          {videos.map((v) => (
            <div key={v.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <img src={v.posterImage} alt="" className="w-16 h-12 rounded-lg object-cover shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-[#293858] dark:text-white truncate">{v.title}</p>
                  <p className="text-slate-500 font-mono-tabular truncate">{v.videoUrl}</p>
                </div>
              </div>
              {canMediaDelete && (
                <button type="button" onClick={() => deleteVideo(v.id)} className="p-2 text-rose-600"><Trash2 className="w-4 h-4" /></button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* FAQs Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-[#293858] dark:text-white flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#1178B9]" /> Frequently Asked Questions ({faqs.length})
        </h2>
        {canContentWrite && (
          <form onSubmit={addFaq} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 space-y-2 text-xs">
            <input required type="text" value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder="New FAQ Question..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            <textarea required rows={2} value={newA} onChange={(e) => setNewA(e.target.value)} placeholder="Answer..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#1178B9] text-white font-semibold">Add FAQ Entry</button>
          </form>
        )}
        <div className="space-y-2.5 text-xs">
          {faqs.map((faq) => (
            <div key={faq.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 space-y-2">
              <input
                type="text"
                disabled={!canContentWrite}
                defaultValue={faq.question}
                onBlur={(e) => { if (e.target.value !== faq.question) saveFaq({ ...faq, question: e.target.value }); }}
                className="w-full font-bold text-[#293858] dark:text-white bg-transparent border-b border-transparent focus:border-[#1178B9] py-1"
              />
              <textarea
                rows={2}
                disabled={!canContentWrite}
                defaultValue={faq.answer}
                onBlur={(e) => { if (e.target.value !== faq.answer) saveFaq({ ...faq, answer: e.target.value }); }}
                className="w-full text-slate-600 dark:text-slate-300 bg-[#F3F5F8] dark:bg-[#0F172A] rounded-lg p-2.5"
              />
              {canContentWrite && (
                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-1.5 font-semibold">
                    <input type="checkbox" checked={faq.published} onChange={(e) => saveFaq({ ...faq, published: e.target.checked })} />
                    Published
                  </label>
                  <button type="button" onClick={() => deleteFaq(faq.id)} className="text-rose-600 font-semibold">Delete</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <MediaPickerModal open={pickerFor !== null} mediaLibrary={mediaLibrary} acceptType={pickerFor === 'video' ? 'video' : 'image'} onClose={() => setPickerFor(null)} onUploaded={onRefresh} onSelect={(url) => { if (pickerFor === 'video') setVideoUrl(url); else setPosterImage(url); }} />
    </div>
  );
};
