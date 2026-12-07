import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CompanySettingsRecord,
  MediaItemRecord,
  PageRoute,
  ProductRecord,
  WebsiteSectionRecord,
} from '../../types.ts';
import { MediaPickerModal } from './AdminMediaCenter.tsx';

/* ---------------- LIVE WEBSITE APPEARANCE & SECTION BUILDER ---------------- */
export const AdminAppearanceEditor: React.FC<{
  settings: CompanySettingsRecord;
  websiteSections: WebsiteSectionRecord[];
  mediaLibrary: MediaItemRecord[];
  canWrite: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ settings, websiteSections, mediaLibrary, canWrite, onRefresh, onNotify }) => {
  const [draftSettings, setDraftSettings] = useState<CompanySettingsRecord>(settings);
  const [sections, setSections] = useState<WebsiteSectionRecord[]>(websiteSections);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [pickerCb, setPickerCb] = useState<((url: string) => void) | null>(null);

  // Add Custom Section state
  const [newSecTitle, setNewSecTitle] = useState('');
  const [newSecSubtitle, setNewSecSubtitle] = useState('');
  const [newSecBody, setNewSecBody] = useState('');
  const [newSecImage, setNewSecImage] = useState('');
  const [newSecTone, setNewSecTone] = useState<'white' | 'alt' | 'navy'>('alt');
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  useEffect(() => {
    setSections([...websiteSections].sort((a, b) => a.order - b.order));
  }, [websiteSections]);

  // Broadcast live preview changes to embedded storefront iframe immediately
  const pushLivePreview = (nextSettings: CompanySettingsRecord, nextSections: WebsiteSectionRecord[]) => {
    iframeRef.current?.contentWindow?.postMessage(
      {
        type: 'SS_ADMIN_LIVE_PREVIEW',
        settings: nextSettings,
        websiteSections: nextSections,
      },
      window.location.origin
    );
  };

  useEffect(() => {
    pushLivePreview(draftSettings, sections);
  }, [draftSettings, sections]);

  const appearance = draftSettings.appearance || {
    primaryColor: '#293858',
    secondaryColor: '#1178B9',
    hoverColor: '#0D6096',
    backgroundColor: '#FFFFFF',
    altSurfaceColor: '#F3F5F8',
    fontDisplay: 'Plus Jakarta Sans',
    fontBody: 'Public Sans',
    buttonStyle: 'rounded' as const,
    faviconUrl: '/assets/aistudio/Seven_Sunday_app_icon_e967a609.png',
    navLinks: [],
  };

  const updateAppearance = (patch: Partial<NonNullable<CompanySettingsRecord['appearance']>>) => {
    setDraftSettings((prev) => ({
      ...prev,
      appearance: { ...appearance, ...patch },
    }));
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    const reordered = copy.map((s, idx) => ({ ...s, order: idx + 1 }));
    setSections(reordered);
  };

  const handleDropSection = (dropIndex: number) => {
    if (dragIdx === null || dragIdx === dropIndex) return;
    const copy = [...sections];
    const [moved] = copy.splice(dragIdx, 1);
    copy.splice(dropIndex, 0, moved);
    setSections(copy.map((s, idx) => ({ ...s, order: idx + 1 })));
    setDragIdx(null);
  };

  const handlePublishAll = async () => {
    const [appRes, secRes] = await Promise.all([
      fetch('/api/admin/appearance', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          logoUrl: draftSettings.logoUrl,
          heroBannerImage: draftSettings.heroBannerImage,
          appearance,
        }),
      }),
      fetch('/api/admin/sections/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sections }),
      }),
    ]);

    if (appRes.ok && secRes.ok) {
      onNotify('Live website appearance and section order published!');
      onRefresh();
    } else {
      onNotify('Failed to publish appearance changes.', true);
    }
  };

  const handleAddCustomSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSecTitle.trim()) return;
    const res = await fetch('/api/admin/sections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newSecTitle.trim(),
        subtitle: newSecSubtitle.trim(),
        body: newSecBody.trim(),
        image: newSecImage.trim(),
        bgTone: newSecTone,
      }),
    });
    if (res.ok) {
      setNewSecTitle('');
      setNewSecSubtitle('');
      setNewSecBody('');
      setNewSecImage('');
      onNotify('Custom homepage section added.');
      onRefresh();
    }
  };

  const handleDeleteCustomSection = async (sec: WebsiteSectionRecord) => {
    const res = await fetch(`/api/admin/sections/${sec.id}`, { method: 'DELETE' });
    if (res.ok) {
      onNotify(sec.type === 'builtin' ? 'Built-in section hidden.' : 'Custom section removed.');
      onRefresh();
    }
  };

  const resetBrandDefaults = () => {
    updateAppearance({
      primaryColor: '#293858',
      secondaryColor: '#1178B9',
      hoverColor: '#0D6096',
      backgroundColor: '#FFFFFF',
      altSurfaceColor: '#F3F5F8',
      fontDisplay: 'Plus Jakarta Sans',
      fontBody: 'Public Sans',
      buttonStyle: 'rounded',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#293858] dark:text-white">Live Website Customization & Section Builder</h2>
          <p className="text-xs text-slate-500">
            Change brand logo, favicon, colors, fonts, buttons, navigation, and drag-and-drop homepage sections with live preview before publishing.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowLivePreview((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
          >
            <Monitor className="w-4 h-4" />
            {showLivePreview ? 'Hide Preview' : 'Show Live Preview'}
          </button>
          <button
            type="button"
            onClick={resetBrandDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Brand Palette
          </button>
          {canWrite && (
            <button
              type="button"
              onClick={handlePublishAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold shadow-xs"
            >
              <Save className="w-4 h-4" /> Publish Live Appearance
            </button>
          )}
        </div>
      </div>

      <div className={`grid gap-5 items-start ${showLivePreview ? 'xl:grid-cols-12' : 'grid-cols-1'}`}>
        {/* Controls Column */}
        <div className={`${showLivePreview ? 'xl:col-span-5' : ''} space-y-5 text-xs`}>
          {/* Branding & Assets */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 space-y-3">
            <h3 className="font-bold text-sm text-[#293858] dark:text-white flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#1178B9]" /> Branding, Colors & Fonts
            </h3>

            <div className="space-y-2">
              <label className="block font-semibold">Website Logo</label>
              <div className="flex items-center gap-2">
                <img src={draftSettings.logoUrl} alt="" className="h-9 rounded border bg-white p-1" />
                <input type="text" value={draftSettings.logoUrl} onChange={(e) => setDraftSettings({ ...draftSettings, logoUrl: e.target.value })} className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
                <button type="button" onClick={() => setPickerCb(() => (url: string) => setDraftSettings((d) => ({ ...d, logoUrl: url })))} className="px-2.5 py-1.5 rounded-lg bg-[#293858] text-white font-semibold shrink-0">Pick</button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block font-semibold">Favicon & App Icon</label>
              <div className="flex items-center gap-2">
                <img src={appearance.faviconUrl} alt="" className="h-9 w-9 rounded border bg-white p-1" />
                <input type="text" value={appearance.faviconUrl} onChange={(e) => updateAppearance({ faviconUrl: e.target.value })} className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
                <button type="button" onClick={() => setPickerCb(() => (url: string) => updateAppearance({ faviconUrl: url }))} className="px-2.5 py-1.5 rounded-lg bg-[#293858] text-white font-semibold shrink-0">Pick</button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
              {[
                { key: 'primaryColor' as const, label: 'Primary Navy' },
                { key: 'secondaryColor' as const, label: 'Royal Blue Accent' },
                { key: 'hoverColor' as const, label: 'Hover Accent' },
                { key: 'backgroundColor' as const, label: 'Page Background' },
                { key: 'altSurfaceColor' as const, label: 'Light Surface' },
              ].map((c) => (
                <div key={c.key}>
                  <label className="block font-semibold mb-1">{c.label}</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={appearance[c.key]}
                      onChange={(e) => updateAppearance({ [c.key]: e.target.value })}
                      className="w-8 h-8 rounded border cursor-pointer"
                    />
                    <span className="font-mono-tabular text-[11px]">{appearance[c.key]}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block font-semibold mb-1">Display Font</label>
                <select value={appearance.fontDisplay} onChange={(e) => updateAppearance({ fontDisplay: e.target.value })} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]">
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Public Sans">Public Sans</option>
                  <option value="Noto Sans Ethiopic">Noto Sans Ethiopic</option>
                  <option value="system-ui">System Sans</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Body Font</label>
                <select value={appearance.fontBody} onChange={(e) => updateAppearance({ fontBody: e.target.value })} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]">
                  <option value="Public Sans">Public Sans</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Noto Sans Ethiopic">Noto Sans Ethiopic</option>
                  <option value="system-ui">System Sans</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Button Style</label>
                <select value={appearance.buttonStyle} onChange={(e) => updateAppearance({ buttonStyle: e.target.value as 'rounded' | 'square' | 'pill' })} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]">
                  <option value="rounded">Rounded (8px)</option>
                  <option value="square">Sharp Square (2px)</option>
                  <option value="pill">Pill Radius (999px)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Navigation Menu Links */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 space-y-2.5">
            <h3 className="font-bold text-sm text-[#293858] dark:text-white">Navigation Menu Items</h3>
            {appearance.navLinks.map((nav, idx) => (
              <div key={nav.id} className="flex items-center gap-2 p-2 rounded-lg bg-[#F3F5F8] dark:bg-[#0F172A]">
                <input
                  type="text"
                  value={nav.label}
                  onChange={(e) => {
                    const next = appearance.navLinks.map((n, i) => (i === idx ? { ...n, label: e.target.value } : n));
                    updateAppearance({ navLinks: next });
                  }}
                  className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                />
                <label className="inline-flex items-center gap-1 font-semibold">
                  <input
                    type="checkbox"
                    checked={nav.visible}
                    onChange={(e) => {
                      const next = appearance.navLinks.map((n, i) => (i === idx ? { ...n, visible: e.target.checked } : n));
                      updateAppearance({ navLinks: next });
                    }}
                  />
                  Show
                </label>
              </div>
            ))}
          </div>

          {/* Drag & Drop Homepage Section Builder */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 space-y-3">
            <h3 className="font-bold text-sm text-[#293858] dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#1178B9]" /> Drag & Drop Homepage Sections
            </h3>
            <div className="space-y-1.5">
              {sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  draggable={canWrite}
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropSection(idx)}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F3F5F8] dark:bg-[#0F172A] cursor-move"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <GripVertical className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold text-[#293858] dark:text-white truncate">{sec.title}</p>
                      <p className="text-[10px] text-slate-500">{sec.type === 'custom' ? 'Custom Section' : 'Built-in Block'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => moveSection(idx, -1)} aria-label="Move up" className="p-1 rounded hover:bg-white dark:hover:bg-slate-800"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => moveSection(idx, 1)} aria-label="Move down" className="p-1 rounded hover:bg-white dark:hover:bg-slate-800"><ArrowDown className="w-3.5 h-3.5" /></button>
                    <button
                      type="button"
                      onClick={() => setSections((prev) => prev.map((s) => (s.id === sec.id ? { ...s, visible: !s.visible } : s)))}
                      aria-label="Toggle visibility"
                      className={`p-1 rounded ${sec.visible ? 'text-emerald-600' : 'text-slate-400'}`}
                    >
                      {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    {sec.type === 'custom' && (
                      <button type="button" onClick={() => handleDeleteCustomSection(sec)} className="p-1 text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {canWrite && (
              <form onSubmit={handleAddCustomSection} className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <p className="font-bold text-[#293858] dark:text-white flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-[#1178B9]" /> Add Custom Homepage Section</p>
                <input required type="text" value={newSecTitle} onChange={(e) => setNewSecTitle(e.target.value)} placeholder="Section Title" className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
                <input type="text" value={newSecSubtitle} onChange={(e) => setNewSecSubtitle(e.target.value)} placeholder="Subtitle" className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
                <textarea rows={2} value={newSecBody} onChange={(e) => setNewSecBody(e.target.value)} placeholder="Paragraph content..." className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
                <div className="flex gap-2">
                  <input type="text" value={newSecImage} onChange={(e) => setNewSecImage(e.target.value)} placeholder="Optional Image URL" className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
                  <button type="button" onClick={() => setPickerCb(() => (url: string) => setNewSecImage(url))} className="px-2.5 py-1.5 rounded-lg bg-[#293858] text-white font-semibold">Pick</button>
                  <select value={newSecTone} onChange={(e) => setNewSecTone(e.target.value as 'white' | 'alt' | 'navy')} className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]">
                    <option value="white">White</option>
                    <option value="alt">Light Grey</option>
                    <option value="navy">Navy Brand</option>
                  </select>
                </div>
                <button type="submit" className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold"><Plus className="w-3.5 h-3.5" /> Add Section</button>
              </form>
            )}
          </div>
        </div>

        {/* Live Interactive Website Preview Pane */}
        {showLivePreview && (
          <div className="xl:col-span-7 sticky top-20 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16223B] overflow-hidden shadow-lg">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-[#0F172A] flex items-center justify-between text-xs">
              <span className="font-bold text-[#293858] dark:text-white flex items-center gap-2">
                <Monitor className="w-4 h-4 text-[#1178B9]" />
                Live Storefront Preview (Pre-Publish Draft)
              </span>
              <button
                type="button"
                onClick={() => pushLivePreview(draftSettings, sections)}
                className="text-[#1178B9] font-semibold"
              >
                Sync Preview
              </button>
            </div>
            <iframe
              ref={iframeRef}
              src="/?preview=admin"
              title="Live Website Customization Preview"
              onLoad={() => pushLivePreview(draftSettings, sections)}
              className="w-full h-[680px] border-0 bg-white"
            />
          </div>
        )}
      </div>

      <MediaPickerModal open={pickerCb !== null} mediaLibrary={mediaLibrary} acceptType="image" onClose={() => setPickerCb(null)} onUploaded={onRefresh} onSelect={(url) => pickerCb?.(url)} />
    </div>
  );
};

/* ---------------- SEO MANAGEMENT & ALT TEXT AUDIT ---------------- */
export const AdminSeoManager: React.FC<{
  settings: CompanySettingsRecord;
  mediaLibrary: MediaItemRecord[];
  products: ProductRecord[];
  canWrite: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}> = ({ settings, mediaLibrary, products, canWrite, onRefresh, onNotify }) => {
  const [seo, setSeo] = useState(settings.seo);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    setSeo(settings.seo);
  }, [settings]);

  const pageMeta = seo.pageMeta || {};
  const editablePages: Array<{ key: PageRoute; label: string }> = [
    { key: 'home', label: 'Homepage (/)' },
    { key: 'products', label: 'Products Catalog' },
    { key: 'order', label: 'Online Ordering' },
    { key: 'blog', label: 'Blog & Insights' },
    { key: 'about', label: 'About Us' },
    { key: 'contact', label: 'Contact & Repair' },
  ];

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/seo', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(seo),
    });
    if (res.ok) {
      onNotify('SEO settings, Open Graph, robots.txt & sitemap saved.');
      onRefresh();
    } else {
      onNotify('Could not save SEO configuration.', true);
    }
  };

  const updateMediaAlt = async (item: MediaItemRecord, altText: string) => {
    const res = await fetch(`/api/admin/media/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ altText }),
    });
    if (res.ok) {
      onNotify(`Updated alt text for ${item.title}`);
      onRefresh();
    }
  };

  const imageAssets = useMemo(() => mediaLibrary.filter((m) => m.type === 'image').slice(0, 20), [mediaLibrary]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#293858] dark:text-white flex items-center gap-2">
          <Globe className="w-5 h-5 text-[#1178B9]" /> SEO, Open Graph & Search Crawler Manager
        </h2>
        <p className="text-xs text-slate-500">
          Manage homepage and per-page meta titles, descriptions, keywords, Open Graph social previews, Google Analytics/Search Console IDs, robots.txt, and XML sitemap.
        </p>
      </div>

      <form onSubmit={handleSaveSeo} className="space-y-5 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-4">
          <h3 className="font-bold text-sm text-[#293858] dark:text-white">Global & Social Open Graph Settings</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">Default Homepage Title</label>
              <input type="text" value={seo.siteTitle} onChange={(e) => setSeo({ ...seo, siteTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Canonical Base URL</label>
              <input type="text" value={seo.canonicalBase} onChange={(e) => setSeo({ ...seo, canonicalBase: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Global Meta Description</label>
            <textarea rows={2} value={seo.metaDescription} onChange={(e) => setSeo({ ...seo, metaDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">SEO Keywords</label>
            <input type="text" value={seo.keywords || ''} onChange={(e) => setSeo({ ...seo, keywords: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">Google Search Console Verification Code</label>
              <input type="text" value={seo.googleSiteVerification || ''} onChange={(e) => setSeo({ ...seo, googleSiteVerification: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Google Analytics Measurement ID (G-XXXXXXXXXX)</label>
              <input type="text" value={seo.googleAnalyticsId || ''} onChange={(e) => setSeo({ ...seo, googleAnalyticsId: e.target.value })} placeholder="G-..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Open Graph Social Share Image</label>
            <div className="flex items-center gap-3">
              {seo.ogImage && <img src={seo.ogImage} alt="" className="w-14 h-10 rounded object-cover border" />}
              <input type="text" value={seo.ogImage || ''} onChange={(e) => setSeo({ ...seo, ogImage: e.target.value })} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
              <button type="button" onClick={() => setPickerOpen(true)} className="px-3 py-2 rounded-lg bg-[#293858] text-white font-semibold">Pick Media</button>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Social Sharing Description (OG / Twitter)</label>
            <textarea rows={2} value={seo.socialDescription || ''} onChange={(e) => setSeo({ ...seo, socialDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]" />
          </div>
        </div>

        {/* Per-Page SEO */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-3">
          <h3 className="font-bold text-sm text-[#293858] dark:text-white">Per-Page Meta Titles & Descriptions</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {editablePages.map((pg) => {
              const cur = pageMeta[pg.key] || { title: '', description: '' };
              return (
                <div key={pg.key} className="p-3 rounded-lg bg-[#F3F5F8] dark:bg-[#0F172A] space-y-2">
                  <p className="font-bold text-[#293858] dark:text-white">{pg.label}</p>
                  <input
                    type="text"
                    placeholder="Page SEO Title"
                    value={cur.title}
                    onChange={(e) =>
                      setSeo({
                        ...seo,
                        pageMeta: { ...pageMeta, [pg.key]: { ...cur, title: e.target.value } },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                  />
                  <textarea
                    rows={2}
                    placeholder="Page Meta Description"
                    value={cur.description}
                    onChange={(e) =>
                      setSeo({
                        ...seo,
                        pageMeta: { ...pageMeta, [pg.key]: { ...cur, description: e.target.value } },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Robots.txt & Sitemap */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-[#293858] dark:text-white">Crawler Rules (robots.txt) & Dynamic XML Sitemap</h3>
            <div className="flex items-center gap-3">
              <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="text-[#1178B9] font-semibold underline">Open /robots.txt</a>
              <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="text-[#1178B9] font-semibold underline">Open /sitemap.xml</a>
            </div>
          </div>
          <textarea rows={5} value={seo.robotsTxt || ''} onChange={(e) => setSeo({ ...seo, robotsTxt: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono-tabular" />
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 font-semibold">
              <input type="checkbox" checked={seo.sitemapEnabled !== false} onChange={(e) => setSeo({ ...seo, sitemapEnabled: e.target.checked })} />
              Enable Dynamic /sitemap.xml Generation (includes published pages & blog articles)
            </label>
            {canWrite && (
              <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#1178B9] text-white font-semibold">Save All SEO Settings</button>
            )}
          </div>
        </div>
      </form>

      {/* Image Alt Text Quick Audit */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-[#293858] dark:text-white flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#1178B9]" /> Image Alt Text Audit ({products.length} Products · {imageAssets.length} Shown Media Assets)
          </h3>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {imageAssets.map((item) => (
            <div key={item.id} className="flex items-center gap-2.5 p-2 rounded-lg bg-[#F3F5F8] dark:bg-[#0F172A]">
              <img src={item.url} alt={item.altText} className="w-10 h-10 rounded object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{item.fileName}</p>
                <input
                  type="text"
                  disabled={!canWrite}
                  defaultValue={item.altText}
                  onBlur={(e) => { if (e.target.value !== item.altText) updateMediaAlt(item, e.target.value); }}
                  placeholder="Enter descriptive SEO alt text..."
                  className="w-full mt-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <MediaPickerModal open={pickerOpen} mediaLibrary={mediaLibrary} acceptType="image" onClose={() => setPickerOpen(false)} onUploaded={onRefresh} onSelect={(url) => setSeo((s) => ({ ...s, ogImage: url }))} />
    </div>
  );
};
