import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react';
import { TranslationDictionary } from '../i18n/useTranslation.ts';
import { BasketItem, CategoryRecord, PageRoute, ProductRecord } from '../types.ts';
import { formatBirr } from '../utils/formatPrice.ts';

interface ProductsPageProps {
  categories: CategoryRecord[];
  products: ProductRecord[];
  initialCategoryId?: string;
  initialSearch?: string;
  t: TranslationDictionary;
  onSelectCategory: (catId: string) => void;
  onNavigate: (
    page: PageRoute,
    opts?: { productId?: string; orderProduct?: ProductRecord }
  ) => void;
  onAddToBasket: (product: ProductRecord, size: string, quantity: number) => void;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({
  categories,
  products,
  initialCategoryId = 'all',
  initialSearch = '',
  t,
  onSelectCategory,
  onNavigate,
  onAddToBasket,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>(initialCategoryId || 'all');
  const [search, setSearch] = useState<string>(initialSearch);
  const [priceFilter, setPriceFilter] = useState<'all' | 'priced' | 'contact'>('all');

  useEffect(() => {
    setSelectedCat(initialCategoryId || 'all');
  }, [initialCategoryId]);

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCat !== 'all' && p.categoryId !== selectedCat) return false;
      if (priceFilter === 'priced' && p.priceEtb === null) return false;
      if (priceFilter === 'contact' && p.priceEtb !== null) return false;
      if (!q) return true;
      const cat = categories.find((c) => c.id === p.categoryId);
      return (
        p.name.toLowerCase().includes(q) ||
        p.amharicName.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.size.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        Boolean(cat && (cat.name.toLowerCase().includes(q) || cat.englishName.toLowerCase().includes(q)))
      );
    });
  }, [products, categories, selectedCat, search, priceFilter]);

  const activeCategoryObj = categories.find((c) => c.id === selectedCat);

  return (
    <section className="py-8 sm:py-10 bg-[#F3F5F8] dark:bg-[#0F172A] min-h-[75vh]">
      <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#293858] dark:text-white">
              {activeCategoryObj ? activeCategoryObj.name : 'Complete Product Catalog'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {activeCategoryObj
                ? activeCategoryObj.description
                : 'Showing all 8 categories and 64 Seven Sunday Ethiopia product listings.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 sm:flex-initial sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by Amharic, English, SKU, size..."
                aria-label="Filter catalog products"
                className="w-full pl-9 pr-3 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-sm text-[#293858] dark:text-white"
              />
            </div>

            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value as 'all' | 'priced' | 'contact')}
              aria-label="Filter by pricing type"
              className="px-3 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-sm text-[#293858] dark:text-white"
            >
              <option value="all">All Pricing</option>
              <option value="priced">Fixed ETB Price</option>
              <option value="contact">Contact for Price</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs (swipeable strip on narrow mobile, wrapped bar on sm+) */}
        <div className="flex gap-2 overflow-x-auto pb-1.5 sm:pb-0 sm:flex-wrap sm:overflow-visible -mx-4 px-4 sm:mx-0 sm:px-0">
          <button
            type="button"
            onClick={() => {
              setSelectedCat('all');
              onSelectCategory('all');
            }}
            className={`px-3.5 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedCat === 'all'
                ? 'bg-[#293858] text-white'
                : 'bg-white dark:bg-[#16223B] text-[#293858] dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-[#1178B9]'
            }`}
          >
            All Categories ({products.length})
          </button>

          {categories.map((cat) => {
            const count = products.filter((p) => p.categoryId === cat.id).length;
            const active = selectedCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCat(cat.id);
                  onSelectCategory(cat.id);
                }}
                className={`px-3.5 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1178B9] text-white'
                    : 'bg-white dark:bg-[#16223B] text-[#293858] dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-[#1178B9]'
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-8 sm:p-12 text-center space-y-3">
            <p className="text-base font-semibold text-[#293858] dark:text-white">
              No products matched your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCat('all');
                setSearch('');
                setPriceFilter('all');
              }}
              className="px-4 min-h-[42px] rounded-lg bg-[#1178B9] text-white text-xs font-semibold"
            >
              Reset Catalog Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {filtered.map((product) => {
              const cat = categories.find((c) => c.id === product.categoryId);
              return (
                <article
                  key={product.id}
                  className="min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate('product-details', { productId: product.id })}
                      className="w-full aspect-[4/3] bg-[#F3F5F8] dark:bg-slate-900 overflow-hidden block"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                    <div className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#1178B9] truncate">
                          {cat?.name}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                          {product.sku}
                        </span>
                      </div>
                      <h2 className="font-bold text-sm sm:text-base text-[#293858] dark:text-white">
                        {product.name}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Size: <strong className="font-mono-tabular">{product.size}</strong>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {product.shortDescription}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 space-y-2.5">
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <span className="font-bold text-sm text-[#293858] dark:text-white font-mono-tabular">
                        {product.priceEtb !== null ? formatBirr(product.priceEtb) : t.actions.contactForPrice}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-[#F3F5F8] dark:bg-slate-800 text-[#293858] dark:text-slate-200 font-medium">
                        {product.stockStatus}
                      </span>
                    </div>

                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onNavigate('product-details', { productId: product.id })}
                        className="flex-1 min-h-[40px] py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#293858] dark:text-slate-100 hover:bg-[#F3F5F8] dark:hover:bg-slate-800"
                      >
                        {t.actions.viewDetails}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToBasket(product, product.size, 1)}
                        aria-label={`Add ${product.name} to basket`}
                        title={t.actions.addToCart}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-[#1178B9] hover:bg-[#1178B9]/10"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('order', { orderProduct: product })}
                        className="flex-1 min-h-[40px] py-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold"
                      >
                        {t.actions.orderNow}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

interface ProductDetailsPageProps {
  product: ProductRecord | null;
  category: CategoryRecord | null;
  relatedProducts: ProductRecord[];
  t: TranslationDictionary;
  onNavigate: (
    page: PageRoute,
    opts?: { categoryId?: string; productId?: string; orderProduct?: ProductRecord }
  ) => void;
  onAddToBasket: (product: ProductRecord, size: string, quantity: number) => void;
}

export const ProductDetailsPage: React.FC<ProductDetailsPageProps> = ({
  product,
  category,
  relatedProducts,
  t,
  onNavigate,
  onAddToBasket,
}) => {
  const [size, setSize] = useState(product?.size || '');
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [selectedImage, setSelectedImage] = useState(product?.image || '');

  useEffect(() => {
    if (product) {
      setSize(product.size);
      setQty(1);
      setSelectedImage(product.image);
    }
  }, [product]);

  // Dynamic Schema.org Product JSON-LD injection
  useEffect(() => {
    if (!product) return;
    const scriptId = 'product-schema-jsonld';
    let el = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!el) {
      el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id = scriptId;
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      sku: product.sku,
      description: product.fullDescription,
      category: category?.name || 'Seven Sunday Ethiopia',
      brand: { '@type': 'Brand', name: 'Seven Sunday Ethiopia' },
      offers:
        product.priceEtb !== null
          ? {
              '@type': 'Offer',
              priceCurrency: 'ETB',
              price: product.priceEtb,
              availability: 'https://schema.org/InStock',
            }
          : undefined,
    });
    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, [product, category]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#293858] dark:text-white">Product not found</h1>
        <button
          type="button"
          onClick={() => onNavigate('products')}
          className="px-5 py-2.5 rounded-lg bg-[#1178B9] text-white text-sm font-semibold"
        >
          Back to Catalog
        </button>
      </div>
    );
  }

  const galleryImages = Array.from(new Set([product.image, ...(product.gallery || [])].filter(Boolean)));
  const activeHeroImage = selectedImage || product.image;

  return (
    <section className="py-8 sm:py-10 bg-white dark:bg-[#0F172A]">
      <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 space-y-12">
        <button
          type="button"
          onClick={() => onNavigate('products', { categoryId: product.categoryId })}
          className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-semibold text-[#1178B9] hover:text-[#0D6096]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {category?.name || 'Catalog'}
        </button>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 min-w-0 space-y-3">
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-slate-900">
              <img src={activeHeroImage} alt={product.name} className="w-full max-h-[480px] object-cover" />
            </div>
            {galleryImages.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={imgUrl + idx}
                    type="button"
                    onClick={() => setSelectedImage(imgUrl)}
                    className={`aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                      activeHeroImage === imgUrl
                        ? 'border-[#1178B9] ring-2 ring-[#1178B9]/30'
                        : 'border-slate-200 dark:border-slate-800 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img src={imgUrl} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 min-w-0 space-y-5 lg:sticky lg:top-24">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded bg-[#1178B9]/10 text-[#1178B9] font-semibold">
                  {category?.name}
                </span>
                <span className="px-2.5 py-1 rounded bg-[#F3F5F8] dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono-tabular">
                  SKU: {product.sku}
                </span>
                <span className="px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold">
                  {product.stockStatus}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#293858] dark:text-white">
                {product.name}
              </h1>
              <p className="text-2xl font-bold text-[#1178B9] font-mono-tabular">
                {product.priceEtb !== null ? formatBirr(product.priceEtb) : t.actions.contactForPrice}
              </p>
            </div>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {product.fullDescription}
            </p>

            {product.specifications && product.specifications.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden text-xs">
                <div className="px-3.5 py-2 bg-[#F3F5F8] dark:bg-slate-800 font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Specifications
                </div>
                <dl className="divide-y divide-slate-100 dark:divide-slate-800">
                  {product.specifications.map((spec, idx) => (
                    <div key={idx} className="px-3.5 py-2 flex items-center justify-between gap-4">
                      <dt className="font-semibold text-slate-500 dark:text-slate-400">{spec.label}</dt>
                      <dd className="font-semibold text-[#293858] dark:text-white text-right">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Size / Specification
                </label>
                <input
                  type="text"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full px-3.5 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Quantity
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3.5 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-sm font-mono-tabular"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('order', { orderProduct: { ...product, size } })}
                className="flex-1 min-h-[46px] px-5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white font-semibold text-sm transition-colors"
              >
                {t.actions.orderNow}
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddToBasket(product, size, qty);
                  setAddedFeedback(true);
                  setTimeout(() => setAddedFeedback(false), 2000);
                }}
                className="flex-1 min-h-[46px] px-5 rounded-lg border border-[#293858] dark:border-slate-600 text-[#293858] dark:text-white hover:bg-[#F3F5F8] dark:hover:bg-slate-800 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                {addedFeedback ? <Check className="w-4 h-4 text-emerald-500" /> : <ShoppingBag className="w-4 h-4" />}
                {addedFeedback ? 'Added to Basket' : t.actions.addToCart}
              </button>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-5">
            <h2 className="text-xl font-bold text-[#293858] dark:text-white">Related Products in {category?.name}</h2>
            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {relatedProducts.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onNavigate('product-details', { productId: rel.id })}
                  className="text-left min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-[#16223B] overflow-hidden hover:border-[#1178B9] transition-colors"
                >
                  <img src={rel.image} alt={rel.name} className="w-full h-36 object-cover" />
                  <div className="p-3.5 space-y-1">
                    <h3 className="font-bold text-sm text-[#293858] dark:text-white truncate">{rel.name}</h3>
                    <p className="text-xs font-mono-tabular text-[#1178B9]">
                      {rel.priceEtb !== null ? formatBirr(rel.priceEtb) : t.actions.contactForPrice}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

interface QuoteBagDrawerProps {
  open: boolean;
  items: BasketItem[];
  onClose: () => void;
  onUpdateQty: (index: number, qty: number) => void;
  onRemoveItem: (index: number) => void;
  onProceedToOrder: () => void;
}

export const QuoteBagDrawer: React.FC<QuoteBagDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedToOrder,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const hasContactItems = items.some((i) => i.product.priceEtb === null);
  const pricedTotal = items.reduce(
    (sum, item) => sum + (item.product.priceEtb !== null ? item.product.priceEtb * item.quantity : 0),
    0
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order Basket Drawer"
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#0F172A] h-full max-h-[100dvh] flex flex-col justify-between shadow-2xl border-l border-slate-200 dark:border-slate-800">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#1178B9]" />
            <h2 className="font-bold text-lg text-[#293858] dark:text-white">Order Basket ({items.length})</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Order Basket"
            className="p-1.5 rounded-lg hover:bg-[#F3F5F8] dark:hover:bg-slate-800 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-2 text-slate-500 dark:text-slate-400">
              <p className="font-semibold text-sm">Your Seven Sunday order basket is empty.</p>
              <p className="text-xs">Add items from the catalog or use Order Now on any product.</p>
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={`${item.product.id}-${item.size}`}
                className="flex gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-[#16223B]"
              >
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  className="w-16 h-16 rounded-lg object-cover bg-white shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <h3 className="font-bold text-sm text-[#293858] dark:text-white truncate">{item.product.name}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                    Size: {item.size} &middot;{' '}
                    {item.product.priceEtb !== null ? formatBirr(item.product.priceEtb) : 'Contact for Price'}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={item.quantity}
                      onChange={(e) => onUpdateQty(idx, Math.max(1, Number(e.target.value) || 1))}
                      className="w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-mono-tabular"
                    />
                    <button
                      type="button"
                      onClick={() => onRemoveItem(idx)}
                      className="text-xs text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-[#16223B] space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Estimated Priced Items</span>
            <span className="font-bold text-[#293858] dark:text-white font-mono-tabular">
              {formatBirr(pricedTotal)}
            </span>
          </div>
          {hasContactItems && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Includes Contact for Price item(s) — exact quote will be confirmed by our team.
            </p>
          )}
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => {
              onClose();
              onProceedToOrder();
            }}
            className="w-full py-3 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] disabled:opacity-50 text-white font-semibold text-sm transition-colors"
          >
            Proceed to Order Form
          </button>
        </div>
      </div>
    </div>
  );
};
