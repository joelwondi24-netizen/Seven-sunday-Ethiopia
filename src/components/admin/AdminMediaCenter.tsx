import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crop,
  Film,
  FolderPlus,
  Image as ImageIcon,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MediaFolderRecord, MediaGalleryRecord, MediaItemRecord } from '../../types.ts';

interface MediaPickerModalProps {
  open: boolean;
  mediaLibrary: MediaItemRecord[];
  acceptType?: 'all' | 'image' | 'video';
  title?: string;
  onSelect: (url: string, item?: MediaItemRecord) => void;
  onClose: () => void;
  onUploaded?: () => void;
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  open,
  mediaLibrary,
  acceptType = 'image',
  title = 'Select Media From Library',
  onSelect,
  onClose,
  onUploaded,
}) => {
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const folders = useMemo(() => {
    const set = new Set<string>(mediaLibrary.map((m) => m.folder || 'general'));
    return ['all', ...Array.from(set)];
  }, [mediaLibrary]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mediaLibrary.filter((item) => {
      if (acceptType !== 'all' && item.type !== acceptType) return false;
      if (folderFilter !== 'all' && item.folder !== folderFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.fileName.toLowerCase().includes(q) ||
        item.altText.toLowerCase().includes(q)
      );
    });
  }, [mediaLibrary, acceptType, folderFilter, search]);

  if (!open) return null;

  const handleQuickUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setUploadErr(null);
    const fd = new FormData();
    Array.from(fileList).forEach((f) => fd.append('files', f));
    fd.append('folder', folderFilter === 'all' ? 'general' : folderFilter);
    try {
      const res = await fetch('/api/admin/media/upload', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadErr(data.error || 'Upload failed.');
      } else {
        onUploaded?.();
        if (Array.isArray(data.items) && data.items[0]) {
          const picked = data.items[0] as MediaItemRecord;
          if (acceptType === 'all' || picked.type === acceptType) {
            onSelect(picked.url, picked);
            onClose();
          }
        }
      }
    } catch {
      setUploadErr('Network error uploading file.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
    >
      <div className="w-full max-w-5xl max-h-[88dvh] bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-[#F3F5F8] dark:bg-[#16223B]">
          <div>
            <h3 className="font-bold text-base text-[#293858] dark:text-white">{title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose an existing asset or upload a new file directly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Media Picker"
            className="p-2 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search filenames, titles, alt text..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs"
            />
          </div>
          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs font-semibold"
          >
            {folders.map((f) => (
              <option key={f} value={f}>
                {f === 'all' ? 'All Folders' : f}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Uploading...' : 'Upload New'}
            <input
              type="file"
              multiple
              accept={acceptType === 'video' ? 'video/mp4,video/webm' : acceptType === 'image' ? 'image/*' : 'image/*,video/mp4,video/webm'}
              className="hidden"
              onChange={(e) => handleQuickUpload(e.target.files)}
            />
          </label>
        </div>

        {uploadErr && <div className="px-4 py-2 bg-rose-50 text-rose-700 text-xs">{uploadErr}</div>}

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.url, item);
                onClose();
              }}
              className="group text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F3F5F8] dark:bg-[#16223B] overflow-hidden hover:border-[#1178B9] hover:ring-2 hover:ring-[#1178B9]/40 transition-all flex flex-col"
            >
              <div className="aspect-square bg-white dark:bg-slate-900 overflow-hidden relative">
                {item.type === 'video' ? (
                  <video src={item.url} className="w-full h-full object-cover" muted />
                ) : (
                  <img src={item.url} alt={item.altText || item.title} loading="lazy" className="w-full h-full object-cover" />
                )}
              </div>
              <div className="p-2 space-y-0.5">
                <p className="text-[11px] font-bold text-[#293858] dark:text-white truncate">{item.title}</p>
                <p className="text-[10px] text-slate-500 font-mono-tabular truncate">{item.folder}</p>
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full py-12 text-center text-xs text-slate-500">
              No matching media files found. Upload a new file above.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface AdminMediaCenterProps {
  mediaLibrary: MediaItemRecord[];
  mediaFolders: MediaFolderRecord[];
  mediaGalleries: MediaGalleryRecord[];
  canWrite: boolean;
  canDelete: boolean;
  onRefresh: () => void;
  onNotify: (msg: string, isErr?: boolean) => void;
}

export const AdminMediaCenter: React.FC<AdminMediaCenterProps> = ({
  mediaLibrary,
  mediaFolders,
  mediaGalleries,
  canWrite,
  canDelete,
  onRefresh,
  onNotify,
}) => {
  const [subView, setSubView] = useState<'library' | 'galleries'>('library');
  const [activeFolder, setActiveFolder] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video'>('all');
  const [search, setSearch] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Selected item inspector modal
  const [selected, setSelected] = useState<MediaItemRecord | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editAlt, setEditAlt] = useState('');
  const [editFolder, setEditFolder] = useState('general');

  // Canvas Image Editor modal state
  const [editorItem, setEditorItem] = useState<MediaItemRecord | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const [naturalSize, setNaturalSize] = useState({ w: 800, h: 600 });
  const [rotationDeg, setRotationDeg] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [cropPreset, setCropPreset] = useState<'full' | '1:1' | '4:3' | '16:9'>('full');
  const [cropScale, setCropScale] = useState(100);
  const [targetWidth, setTargetWidth] = useState(800);
  const [quality, setQuality] = useState(0.85);
  const [exportFormat, setExportFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');
  const [savingEdit, setSavingEdit] = useState(false);

  // Gallery builder state
  const [newGalleryName, setNewGalleryName] = useState('');
  const [newGalleryDesc, setNewGalleryDesc] = useState('');
  const [editingGallery, setEditingGallery] = useState<MediaGalleryRecord | null>(null);
  const [galleryPickerOpen, setGalleryPickerOpen] = useState(false);

  useEffect(() => {
    if (selected) {
      setEditTitle(selected.title);
      setEditDesc(selected.description);
      setEditAlt(selected.altText);
      setEditFolder(selected.folder || 'general');
    }
  }, [selected]);

  // Load image into canvas when opening Image Editor
  useEffect(() => {
    if (!editorItem || editorItem.type !== 'image') return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadedImgRef.current = img;
      setNaturalSize({ w: img.naturalWidth || 800, h: img.naturalHeight || 600 });
      setTargetWidth(Math.min(1200, img.naturalWidth || 800));
      setRotationDeg(0);
      setFlipH(false);
      setCropPreset('full');
      setCropScale(100);
    };
    img.src = editorItem.url;
  }, [editorItem]);

  useEffect(() => {
    const img = loadedImgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas || !editorItem) return;

    const rad = (rotationDeg * Math.PI) / 180;
    const swapped = Math.abs(rotationDeg % 180) === 90;
    const baseW = swapped ? img.naturalHeight : img.naturalWidth;
    const baseH = swapped ? img.naturalWidth : img.naturalHeight;

    let cropW = Math.round((baseW * cropScale) / 100);
    let cropH = Math.round((baseH * cropScale) / 100);
    if (cropPreset === '1:1') {
      const s = Math.min(cropW, cropH);
      cropW = s;
      cropH = s;
    } else if (cropPreset === '4:3') {
      if (cropW / cropH > 4 / 3) cropW = Math.round((cropH * 4) / 3);
      else cropH = Math.round((cropW * 3) / 4);
    } else if (cropPreset === '16:9') {
      if (cropW / cropH > 16 / 9) cropW = Math.round((cropH * 16) / 9);
      else cropH = Math.round((cropW * 9) / 16);
    }

    const outW = Math.max(120, targetWidth);
    const outH = Math.max(80, Math.round((outW * cropH) / Math.max(1, cropW)));
    canvas.width = outW;
    canvas.height = outH;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, outW, outH);

    // Render rotated full image on offscreen canvas first so crop math stays crisp
    const off = document.createElement('canvas');
    off.width = baseW;
    off.height = baseH;
    const octx = off.getContext('2d');
    if (!octx) return;
    octx.translate(baseW / 2, baseH / 2);
    octx.rotate(rad);
    octx.scale(flipH ? -1 : 1, 1);
    octx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

    const sx = Math.max(0, Math.round((baseW - cropW) / 2));
    const sy = Math.max(0, Math.round((baseH - cropH) / 2));
    ctx.drawImage(off, sx, sy, cropW, cropH, 0, 0, outW, outH);
  }, [editorItem, rotationDeg, flipH, cropPreset, cropScale, targetWidth]);

  const filteredMedia = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mediaLibrary.filter((item) => {
      if (activeFolder !== 'all' && item.folder !== activeFolder) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.fileName.toLowerCase().includes(q) ||
        item.altText.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [mediaLibrary, activeFolder, typeFilter, search]);

  const uploadFilesWithProgress = (files: FileList | File[]) => {
    const arr = Array.from(files);
    if (arr.length === 0) return;
    const fd = new FormData();
    arr.forEach((f) => fd.append('files', f));
    fd.append('folder', activeFolder === 'all' ? 'general' : activeFolder);

    setUploadProgress(5);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/media/upload');
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        setUploadProgress(Math.max(10, Math.round((ev.loaded / ev.total) * 100)));
      }
    };
    xhr.onload = () => {
      setUploadProgress(null);
      try {
        const resp = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          onNotify(`Uploaded ${resp.items?.length || 1} media file(s).`);
          onRefresh();
        } else {
          onNotify(resp.error || 'Upload failed.', true);
        }
      } catch {
        onNotify('Upload failed.', true);
      }
    };
    xhr.onerror = () => {
      setUploadProgress(null);
      onNotify('Network error during upload.', true);
    };
    xhr.send(fd);
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch(`/api/admin/media/${selected.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: editTitle,
        description: editDesc,
        altText: editAlt,
        folder: editFolder,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setSelected(d.mediaItem);
      onNotify('Media metadata saved.');
      onRefresh();
    } else {
      const d = await res.json().catch(() => ({}));
      onNotify(d.error || 'Update failed.', true);
    }
  };

  const handleReplaceAsset = async (mediaId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`/api/admin/media/${mediaId}/replace`, { method: 'POST', body: fd });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setSelected(d.mediaItem);
      onNotify('Asset replaced and all website references updated.');
      onRefresh();
    } else {
      onNotify(d.error || 'Replacement failed.', true);
    }
  };

  const handleDeleteMedia = async (item: MediaItemRecord) => {
    if (!window.confirm(`Delete "${item.title}" from the Media Library?`)) return;
    const res = await fetch(`/api/admin/media/${item.id}`, { method: 'DELETE' });
    if (res.ok) {
      if (selected?.id === item.id) setSelected(null);
      onNotify('Media file deleted.');
      onRefresh();
    } else {
      const d = await res.json().catch(() => ({}));
      onNotify(d.error || 'Delete failed.', true);
    }
  };

  const handleExportCanvas = async (mode: 'replace' | 'new') => {
    const canvas = canvasRef.current;
    if (!canvas || !editorItem) return;
    setSavingEdit(true);
    const ext = exportFormat === 'image/png' ? 'png' : exportFormat === 'image/jpeg' ? 'jpg' : 'webp';
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          setSavingEdit(false);
          onNotify('Failed to render edited image.', true);
          return;
        }
        const file = new File([blob], `${editorItem.title.replace(/\s+/g, '-').toLowerCase()}-edited.${ext}`, {
          type: exportFormat,
        });
        const fd = new FormData();
        if (mode === 'replace') {
          fd.append('file', file);
          const res = await fetch(`/api/admin/media/${editorItem.id}/replace`, { method: 'POST', body: fd });
          if (res.ok) {
            onNotify('Edited image replaced across site.');
            setEditorItem(null);
            onRefresh();
          } else {
            const d = await res.json().catch(() => ({}));
            onNotify(d.error || 'Failed to save edit.', true);
          }
        } else {
          fd.append('files', file);
          fd.append('folder', editorItem.folder || 'general');
          const res = await fetch('/api/admin/media/upload', { method: 'POST', body: fd });
          if (res.ok) {
            onNotify('Saved edited copy to Media Library.');
            setEditorItem(null);
            onRefresh();
          } else {
            const d = await res.json().catch(() => ({}));
            onNotify(d.error || 'Failed to upload copy.', true);
          }
        }
        setSavingEdit(false);
      },
      exportFormat,
      quality
    );
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const res = await fetch('/api/admin/media/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newFolderName.trim() }),
    });
    if (res.ok) {
      setNewFolderName('');
      onNotify('Folder created.');
      onRefresh();
    } else {
      const d = await res.json().catch(() => ({}));
      onNotify(d.error || 'Could not create folder.', true);
    }
  };

  const handleCreateGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGalleryName.trim()) return;
    const res = await fetch('/api/admin/media/galleries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newGalleryName.trim(), description: newGalleryDesc.trim(), mediaIds: [] }),
    });
    if (res.ok) {
      setNewGalleryName('');
      setNewGalleryDesc('');
      onNotify('Gallery created.');
      onRefresh();
    }
  };

  const saveGalleryItems = async (gallery: MediaGalleryRecord, mediaIds: string[]) => {
    const res = await fetch(`/api/admin/media/galleries/${gallery.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: gallery.name, description: gallery.description, mediaIds }),
    });
    if (res.ok) {
      onNotify('Gallery updated.');
      onRefresh();
    }
  };

  const copyUrl = async (item: MediaItemRecord) => {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      onNotify(item.url);
    }
  };

  const formatBytes = (b: number) => {
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#293858] dark:text-white">Media Management Center</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Upload images & videos, organize folders, crop/resize/compress images, and curate image galleries.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubView('library')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${
              subView === 'library'
                ? 'bg-[#293858] text-white'
                : 'bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-700 text-[#293858] dark:text-slate-200'
            }`}
          >
            Media Library ({mediaLibrary.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('galleries')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold ${
              subView === 'galleries'
                ? 'bg-[#293858] text-white'
                : 'bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-700 text-[#293858] dark:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Galleries ({mediaGalleries.length})
          </button>
        </div>
      </div>

      {subView === 'library' && (
        <>
          {canWrite && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                if (e.dataTransfer.files?.length) uploadFilesWithProgress(e.dataTransfer.files);
              }}
              className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                dragging
                  ? 'border-[#1178B9] bg-[#1178B9]/10'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]'
              }`}
            >
              <Upload className="w-8 h-8 text-[#1178B9] mx-auto mb-2" />
              <p className="text-sm font-bold text-[#293858] dark:text-white">
                Drag and drop images or videos here, or select multiple files
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Supported: JPG, JPEG, PNG, WEBP, GIF, SVG, MP4, WEBM (Max 50MB per file, up to 12 simultaneous files)
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold cursor-pointer">
                  <Plus className="w-4 h-4" />
                  Select Files to Upload
                  <input
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.mp4,.webm,image/*,video/mp4,video/webm"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.length) uploadFilesWithProgress(e.target.files);
                    }}
                  />
                </label>
              </div>
              {uploadProgress !== null && (
                <div className="mt-4 max-w-md mx-auto space-y-1">
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-[#1178B9] transition-all" style={{ width: `${uploadProgress}%` }} />
                  </div>
                  <p className="text-[11px] font-mono-tabular text-[#1178B9]">Uploading: {uploadProgress}%</p>
                </div>
              )}
            </div>
          )}

          <div className="grid lg:grid-cols-12 gap-5">
            {/* Folder Sidebar */}
            <div className="lg:col-span-3 space-y-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Folders</h3>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setActiveFolder('all')}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex justify-between ${
                      activeFolder === 'all'
                        ? 'bg-[#1178B9] text-white'
                        : 'hover:bg-[#F3F5F8] dark:hover:bg-slate-800 text-[#293858] dark:text-slate-200'
                    }`}
                  >
                    <span>All Media</span>
                    <span className="font-mono-tabular">{mediaLibrary.length}</span>
                  </button>
                  {mediaFolders.map((folder) => {
                    const count = mediaLibrary.filter((m) => m.folder === folder.slug).length;
                    return (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => setActiveFolder(folder.slug)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex justify-between ${
                          activeFolder === folder.slug
                            ? 'bg-[#1178B9] text-white'
                            : 'hover:bg-[#F3F5F8] dark:hover:bg-slate-800 text-[#293858] dark:text-slate-200'
                        }`}
                      >
                        <span className="truncate">{folder.name}</span>
                        <span className="font-mono-tabular">{count}</span>
                      </button>
                    );
                  })}
                </div>

                {canWrite && (
                  <form onSubmit={handleCreateFolder} className="pt-2 border-t border-slate-200 dark:border-slate-800 flex gap-1.5">
                    <input
                      type="text"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="New folder..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
                    />
                    <button
                      type="submit"
                      aria-label="Create media folder"
                      className="px-2.5 py-1.5 rounded-lg bg-[#293858] text-white text-xs font-semibold"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Grid & Toolbar */}
            <div className="lg:col-span-9 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter by title, alt text, filename..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs"
                  />
                </div>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as 'all' | 'image' | 'video')}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs font-semibold"
                >
                  <option value="all">All Types</option>
                  <option value="image">Images Only</option>
                  <option value="video">Videos Only</option>
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                {filteredMedia.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] overflow-hidden flex flex-col justify-between group"
                  >
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="aspect-square bg-[#F3F5F8] dark:bg-slate-900 overflow-hidden relative block"
                    >
                      {item.type === 'video' ? (
                        <div className="w-full h-full flex items-center justify-center bg-slate-950 relative">
                          <video src={item.url} className="w-full h-full object-cover opacity-80" muted />
                          <Film className="w-7 h-7 text-white absolute" />
                        </div>
                      ) : (
                        <img
                          src={item.url}
                          alt={item.altText || item.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      )}
                    </button>

                    <div className="p-2.5 space-y-2">
                      <div>
                        <p className="text-xs font-bold text-[#293858] dark:text-white truncate">{item.title}</p>
                        <p className="text-[10px] text-slate-500 font-mono-tabular truncate">
                          {item.folder} &middot; {formatBytes(item.sizeBytes)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => copyUrl(item)}
                          title="Copy URL"
                          className="flex-1 py-1.5 rounded bg-[#F3F5F8] dark:bg-slate-800 hover:bg-[#1178B9]/15 text-[11px] font-semibold inline-flex items-center justify-center gap-1"
                        >
                          {copiedId === item.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                          {copiedId === item.id ? 'Copied' : 'URL'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelected(item)}
                          title="Inspect & Edit"
                          className="p-1.5 rounded bg-[#F3F5F8] dark:bg-slate-800 hover:bg-[#1178B9]/15"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {canWrite && item.type === 'image' && (
                          <button
                            type="button"
                            onClick={() => setEditorItem(item)}
                            title="Crop / Resize / Compress"
                            className="p-1.5 rounded bg-[#1178B9]/10 text-[#1178B9] hover:bg-[#1178B9]/20"
                          >
                            <Crop className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {subView === 'galleries' && (
        <div className="space-y-5">
          {canWrite && (
            <form
              onSubmit={handleCreateGallery}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 grid sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold mb-1">Gallery Name</label>
                <input
                  type="text"
                  required
                  value={newGalleryName}
                  onChange={(e) => setNewGalleryName(e.target.value)}
                  placeholder="e.g. Majlis Showcase 2026"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
                />
              </div>
              <div className="sm:col-span-5">
                <label className="block text-xs font-semibold mb-1">Description</label>
                <input
                  type="text"
                  value={newGalleryDesc}
                  onChange={(e) => setNewGalleryDesc(e.target.value)}
                  placeholder="Collection description..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <button type="submit" className="w-full py-2 rounded-lg bg-[#1178B9] text-white text-xs font-semibold">
                  Create Gallery
                </button>
              </div>
            </form>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            {mediaGalleries.map((gal) => {
              const items = gal.mediaIds
                .map((id) => mediaLibrary.find((m) => m.id === id))
                .filter(Boolean) as MediaItemRecord[];
              return (
                <div
                  key={gal.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-[#293858] dark:text-white">{gal.name}</h3>
                      <p className="text-xs text-slate-500">{gal.description || 'Curated media collection'}</p>
                    </div>
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGallery(gal);
                          setGalleryPickerOpen(true);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#1178B9]/10 text-[#1178B9] text-xs font-semibold shrink-0"
                      >
                        + Add Image
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {items.map((img) => (
                      <div key={img.id} className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                        <img src={img.url} alt={img.altText} className="w-full h-full object-cover" />
                        {canWrite && (
                          <button
                            type="button"
                            onClick={() =>
                              saveGalleryItems(
                                gal,
                                gal.mediaIds.filter((id) => id !== img.id)
                              )
                            }
                            aria-label="Remove from gallery"
                            className="absolute top-1 right-1 p-1 rounded bg-black/70 text-white"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                    {items.length === 0 && (
                      <div className="col-span-4 py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                        No images in gallery yet.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MEDIA INSPECTOR MODAL */}
      {selected && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-4xl max-h-[90dvh] bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-[#F3F5F8] dark:bg-[#16223B]">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#1178B9]" />
                <h3 className="font-bold text-sm text-[#293858] dark:text-white truncate">{selected.title}</h3>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 grid md:grid-cols-12 gap-5">
              <div className="md:col-span-6 space-y-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 overflow-hidden aspect-video flex items-center justify-center">
                  {selected.type === 'video' ? (
                    <video src={selected.url} controls className="w-full h-full object-contain bg-black" />
                  ) : (
                    <img src={selected.url} alt={selected.altText} className="max-h-full object-contain" />
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyUrl(selected)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy URL
                  </button>
                  {canWrite && selected.type === 'image' && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = selected;
                        setSelected(null);
                        setEditorItem(target);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#1178B9] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Crop className="w-3.5 h-3.5" /> Crop / Rotate / Resize
                    </button>
                  )}
                  {canWrite && (
                    <label className="px-3 py-1.5 rounded-lg bg-[#293858] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                      <RefreshCw className="w-3.5 h-3.5" /> Replace File
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.mp4,.webm"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleReplaceAsset(selected.id, f);
                        }}
                      />
                    </label>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDeleteMedia(selected)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  )}
                </div>
                <p className="text-[11px] font-mono-tabular text-slate-500 break-all">{selected.url}</p>
              </div>

              <form onSubmit={handleSaveMetadata} className="md:col-span-6 space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Title</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    disabled={!canWrite}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">SEO Alt Text</label>
                  <input
                    type="text"
                    value={editAlt}
                    onChange={(e) => setEditAlt(e.target.value)}
                    disabled={!canWrite}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Folder</label>
                  <select
                    value={editFolder}
                    onChange={(e) => setEditFolder(e.target.value)}
                    disabled={!canWrite}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs"
                  >
                    {mediaFolders.map((f) => (
                      <option key={f.id} value={f.slug}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    disabled={!canWrite}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B] text-xs"
                  />
                </div>
                {canWrite && (
                  <button type="submit" className="w-full py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold">
                    Save Metadata Changes
                  </button>
                )}
              </form>
            </div>
          </div>
        </div>
      )}

      {/* CANVAS IMAGE EDITOR MODAL */}
      {editorItem && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-5xl max-h-[92dvh] bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-[#F3F5F8] dark:bg-[#16223B]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#1178B9]" />
                <h3 className="font-bold text-sm text-[#293858] dark:text-white">
                  Image Studio — Crop, Resize, Rotate & Compress ({editorItem.title})
                </h3>
              </div>
              <button type="button" onClick={() => setEditorItem(null)} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 grid lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 bg-slate-900 rounded-xl p-3 flex items-center justify-center min-h-[280px] max-h-[460px] overflow-hidden">
                <canvas ref={canvasRef} className="max-w-full max-h-[420px] rounded shadow" />
              </div>

              <div className="lg:col-span-5 space-y-4 text-xs">
                <div>
                  <p className="font-bold text-[#293858] dark:text-white mb-2">Rotate & Flip</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setRotationDeg((d) => (d - 90 + 360) % 360)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center gap-1 font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> -90°
                    </button>
                    <button
                      type="button"
                      onClick={() => setRotationDeg((d) => (d + 90) % 360)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center gap-1 font-semibold"
                    >
                      <RotateCw className="w-3.5 h-3.5" /> +90°
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlipH((v) => !v)}
                      className={`px-3 py-1.5 rounded-lg border font-semibold ${
                        flipH ? 'bg-[#1178B9] text-white border-[#1178B9]' : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      Flip Horizontal
                    </button>
                  </div>
                </div>

                <div>
                  <p className="font-bold text-[#293858] dark:text-white mb-2">Crop Aspect Ratio</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['full', '1:1', '4:3', '16:9'] as const).map((ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => setCropPreset(ratio)}
                        className={`py-1.5 rounded-lg font-semibold border ${
                          cropPreset === ratio
                            ? 'bg-[#293858] text-white border-[#293858]'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {ratio === 'full' ? 'Original' : ratio}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Crop Zoom Frame</span>
                    <span className="font-mono-tabular">{cropScale}%</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={100}
                    value={cropScale}
                    onChange={(e) => setCropScale(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Resize Width (Original: {naturalSize.w}px)</span>
                    <span className="font-mono-tabular">{targetWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min={200}
                    max={Math.max(800, naturalSize.w)}
                    step={20}
                    value={targetWidth}
                    onChange={(e) => setTargetWidth(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Format</label>
                    <select
                      value={exportFormat}
                      onChange={(e) => setExportFormat(e.target.value as 'image/webp' | 'image/jpeg' | 'image/png')}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16223B]"
                    >
                      <option value="image/webp">WEBP (Compressed)</option>
                      <option value="image/jpeg">JPEG</option>
                      <option value="image/png">PNG Lossless</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <span>Quality</span>
                      <span className="font-mono-tabular">{Math.round(quality * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={0.96}
                      step={0.04}
                      value={quality}
                      onChange={(e) => setQuality(Number(e.target.value))}
                      className="w-full mt-2"
                    />
                  </div>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={() => handleExportCanvas('replace')}
                    className="w-full py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] disabled:opacity-60 text-white font-semibold"
                  >
                    {savingEdit ? 'Saving...' : 'Replace Original Asset & Propagate'}
                  </button>
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={() => handleExportCanvas('new')}
                    className="w-full py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                  >
                    Save as New Media Copy
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={galleryPickerOpen && Boolean(editingGallery)}
        mediaLibrary={mediaLibrary}
        acceptType="image"
        title={`Add Image to "${editingGallery?.name || 'Gallery'}"`}
        onClose={() => setGalleryPickerOpen(false)}
        onUploaded={onRefresh}
        onSelect={(_url, item) => {
          if (editingGallery && item) {
            const next = Array.from(new Set([...editingGallery.mediaIds, item.id]));
            void saveGalleryItems(editingGallery, next);
          }
        }}
      />
    </div>
  );
};
