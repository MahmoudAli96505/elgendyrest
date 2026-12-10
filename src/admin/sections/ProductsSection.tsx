import { useEffect, useRef, useState } from 'react';
import { CheckSquare, Copy, GripVertical, Loader2, Pencil, Plus, Square, Trash2, X, UtensilsCrossed } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useAdminData } from '@/admin/useAdminData';
import { adminFetch } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import ImageUpload from '@/admin/components/ImageUpload';
import { formatPrice, placeholderDataUri } from '@/lib/data';
import type { Category, CustomOption, Product } from '@/context/CartContext';

interface Props {
  token: string;
}

interface SizeOptionRow {
  label_ar: string;
  label_en: string;
  price: number;
}

export default function ProductsSection({ token }: Props) {
  const { lang, t } = useLang();
  const { data: categories } = useAdminData<Category[]>('/categories', token);
  const { data: products, loading, reload } = useAdminData<Product[]>('/products', token);
  const { showToast } = useToast();

  const [filterCat, setFilterCat] = useState('all');
  const [query, setQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<'all' | 'featured' | 'noImage' | 'unavailable'>('all');
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [sizes, setSizes] = useState<SizeOptionRow[]>([]);
  const [customs, setCustoms] = useState<CustomOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [bulkAddText, setBulkAddText] = useState('');
  const dragFrom = useRef<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const catMap = new Map((categories || []).map((c) => [c.id, c]));
  const filtered = (products || []).filter((p) => {
    if (filterCat !== 'all' && p.category_id !== filterCat) return false;
    if (quickFilter === 'featured' && !p.is_featured) return false;
    if (quickFilter === 'noImage' && p.image_url) return false;
    if (quickFilter === 'unavailable' && p.is_available) return false;
    const q = query.trim().toLowerCase();
    if (q && !p.name_ar.toLowerCase().includes(q) && !p.name_en.toLowerCase().includes(q)) return false;
    return true;
  });

  const openEditor = (p?: Product) => {
    if (p) {
      setEditing(p);
      setSizes(p.size_options || []);
      setCustoms(p.customization_options || []);
    } else {
      setEditing({
        category_id: filterCat !== 'all' ? filterCat : categories?.[0]?.id || '',
        name_ar: '', name_en: '', description_ar: '', description_en: '',
        base_price: null, image_url: '', images: [],
        is_available: true, is_featured: false, is_note: false,
        size_options: [], customization_options: [],
      });
      setSizes([]);
      setCustoms([]);
    }
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const body = {
        ...editing,
        base_price: editing.is_note ? null : sizes.length ? Number(sizes[0].price) : Number(editing.base_price ?? 0),
        size_options: sizes,
        customization_options: customs,
      };
      const isNew = !editing.id;
      await adminFetch(isNew ? '/products' : `/products?id=${editing.id}`, {
        method: isNew ? 'POST' : 'PUT',
        token,
        body,
      });
      showToast(t('saved'), 'success');
      setEditing(null);
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const duplicate = async (p: Product) => {
    try {
      const { id: _omit, ...rest } = p;
      void _omit;
      await adminFetch('/products', { method: 'POST', token, body: { ...rest, name_ar: p.name_ar + ' (2)' } });
      showToast(t('saved'), 'success');
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const remove = async (p: Product) => {
    try {
      await adminFetch(`/products?id=${p.id}`, { method: 'DELETE', token });
      showToast(t('saved'), 'success');
      setDeleting(null);
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allSelected = filtered.length > 0 && filtered.every((p) => selectedIds.has(p.id));
  const selectedCount = selectedIds.size;

  const bulkPatch = async (patch: Record<string, unknown>) => {
    setBulkBusy(true);
    try {
      for (const id of selectedIds) {
        await adminFetch(`/products?id=${id}`, { method: 'PUT', token, body: patch });
      }
      showToast(t('saved'), 'success');
      setSelectedIds(new Set());
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setBulkBusy(false);
    }
  };

  const bulkDelete = async () => {
    setBulkBusy(true);
    try {
      for (const id of selectedIds) {
        await adminFetch(`/products?id=${id}`, { method: 'DELETE', token });
      }
      showToast(t('saved'), 'success');
      setSelectedIds(new Set());
      setDeleting(null);
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setBulkBusy(false);
    }
  };

  const bulkAdd = async () => {
    const targetCat = filterCat !== 'all' ? filterCat : categories?.[0]?.id || '';
    if (!targetCat) {
      showToast(t('category') + ' *', 'error');
      return;
    }
    const rows = bulkAddText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (!rows.length) return;
    setBulkBusy(true);
    try {
      for (const row of rows) {
        const parts = row.split('|').map((s) => s.trim());
        const nameAr = parts[0] || '';
        const nameEn = parts[1] || nameAr;
        const priceRaw = parts[2] || '';
        const sizeOptions = priceRaw.includes('/')
          ? priceRaw.split('/').map((v) => ({ label_ar: 'كبير', label_en: 'Large', price: Number(v.trim()) }))
          : [];
        await adminFetch('/products', {
          method: 'POST',
          token,
          body: {
            category_id: targetCat,
            name_ar: nameAr,
            name_en: nameEn,
            description_ar: '',
            description_en: '',
            base_price: sizeOptions.length ? Number(sizeOptions[0].price) : Number(priceRaw || 0),
            image_url: '',
            images: [],
            is_available: true,
            is_featured: false,
            is_note: false,
            size_options: sizeOptions,
            customization_options: [],
          },
        });
      }
      showToast(t('saved'), 'success');
      setShowBulkAdd(false);
      setBulkAddText('');
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setBulkBusy(false);
    }
  };

  const reorder = async (target: number) => {
    if (!filtered.length || dragFrom.current === null || dragFrom.current === target) {
      dragFrom.current = null;
      setDragIdx(null);
      return;
    }
    const list = [...filtered];
    const [moved] = list.splice(dragFrom.current, 1);
    list.splice(target, 0, moved);
    dragFrom.current = null;
    setDragIdx(null);
    try {
      await adminFetch('/reorder', {
        method: 'POST',
        token,
        body: { table: 'products', items: list.map((p, i) => ({ id: p.id, sort_order: i })) },
      });
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-coal-900">{t('products')}</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedIds(allSelected ? new Set() : new Set(filtered.map((p) => p.id)))}
            className="btn-secondary px-4 py-2.5 text-xs"
          >
            <CheckSquare className="h-4 w-4" /> {t('selectAll')}
          </button>
          <button onClick={() => openEditor()} className="btn-primary px-4 py-2.5 text-xs">
            <Plus className="h-4 w-4" /> {t('addProduct')}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select value={filterCat} onChange={(e) => { setFilterCat(e.target.value); setSelectedIds(new Set()); }} className="input-field max-w-xs">
          <option value="all">{t('allCategories')}</option>
          {(categories || []).map((c) => (
            <option key={c.id} value={c.id}>{lang === 'ar' ? c.name_ar : c.name_en}</option>
          ))}
        </select>
        <button onClick={() => setShowBulkAdd(true)} className="btn-secondary px-4 py-2.5 text-xs">
          <Plus className="h-4 w-4" /> {t('bulkAdd')}
        </button>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('searchDishes')} className="input-field max-w-xs" dir="auto" type="search" />
        <div className="flex flex-wrap gap-1.5">
          {([['all', t('filterAll')], ['featured', t('filterFeatured')], ['noImage', t('filterNoImage')], ['unavailable', t('filterUnavailable')]] as const).map(([key, label]) => (
            <button key={key} onClick={() => setQuickFilter(key)}
              className="rounded-full px-3.5 py-2 text-xs font-extrabold transition-all"
              style={quickFilter === key ? { background: 'linear-gradient(135deg,var(--brand),var(--brand-2))', color: '#fff' } : { background: 'var(--surface-2)', color: 'var(--ink-2)' }}>
              {label}
            </button>
          ))}
        </div>
        <span className="text-xs font-extrabold" style={{ color: 'var(--ink-3)' }}>{filtered.length} {t('items')}</span>
      </div>

      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-brand-200 bg-brand-50 p-3">
          <span className="text-xs font-extrabold text-brand-700">{selectedCount} {t('selected')}</span>
          <button disabled={bulkBusy} onClick={() => bulkPatch({ is_available: true })} className="rounded-lg bg-white px-3 py-1.5 text-[11px] font-extrabold text-coal-700 shadow-sm hover:bg-coal-50">{t('makeAvailable')}</button>
          <button disabled={bulkBusy} onClick={() => bulkPatch({ is_available: false })} className="rounded-lg bg-white px-3 py-1.5 text-[11px] font-extrabold text-coal-700 shadow-sm hover:bg-coal-50">{t('makeUnavailable')}</button>
          <button disabled={bulkBusy} onClick={() => bulkPatch({ is_featured: true })} className="rounded-lg bg-white px-3 py-1.5 text-[11px] font-extrabold text-coal-700 shadow-sm hover:bg-coal-50">{t('makeFeatured')}</button>
          <button disabled={bulkBusy} onClick={() => bulkPatch({ is_featured: false })} className="rounded-lg bg-white px-3 py-1.5 text-[11px] font-extrabold text-coal-700 shadow-sm hover:bg-coal-50">{t('makeUnfeatured')}</button>
          <select
            disabled={bulkBusy}
            value=""
            onChange={(e) => { if (e.target.value) bulkPatch({ category_id: e.target.value }); }}
            className="rounded-lg bg-white px-2 py-1.5 text-[11px] font-extrabold text-coal-700 shadow-sm"
          >
            <option value="">{t('moveTo')}</option>
            {(categories || []).map((c) => (
              <option key={c.id} value={c.id}>{lang === 'ar' ? c.name_ar : c.name_en}</option>
            ))}
          </select>
          <button disabled={bulkBusy} onClick={() => bulkDelete()} className="rounded-lg bg-red-500 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-red-600">{t('bulkDelete')}</button>
          <button onClick={() => setSelectedIds(new Set())} className="ms-auto rounded-lg px-2 py-1.5 text-[11px] font-extrabold text-coal-400 hover:text-coal-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="space-y-2">
        {filtered.map((p, idx) => (
          <div
            key={p.id}
            draggable
            onDragStart={() => (dragFrom.current = idx)}
            onDragOver={(e) => {
              e.preventDefault();
              setDragIdx(idx);
            }}
            onDragLeave={() => setDragIdx((v) => (v === idx ? null : v))}
            onDrop={() => reorder(idx)}
            className={`card flex items-center gap-3 p-3 ${dragIdx === idx ? 'opacity-40' : ''}`}
          >
            <GripVertical className="h-5 w-5 shrink-0 cursor-grab text-coal-300" />
            <button onClick={() => toggleSelect(p.id)} className="shrink-0 text-coal-300 hover:text-brand-600" aria-label={t('selectAll')}>
              {selectedIds.has(p.id) ? <CheckSquare className="h-5 w-5 text-brand-600" /> : <Square className="h-5 w-5" />}
            </button>
            <span className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-coal-100">
              <img src={p.image_url || placeholderDataUri(p.name_en)} alt="" className="h-full w-full object-cover" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-coal-900">{lang === 'ar' ? p.name_ar : p.name_en}</p>
              <p className="truncate text-xs text-coal-400">
                {catMap.get(p.category_id) ? (lang === 'ar' ? catMap.get(p.category_id)!.name_ar : catMap.get(p.category_id)!.name_en) : '—'}
                {' · '}
                {p.is_note ? t('menuNote') : p.size_options?.length ? p.size_options.map((s) => s.price).join(' / ') : formatPrice(Number(p.base_price ?? 0), lang)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {p.is_featured && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-700">{t('featuredFlag')}</span>}
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${p.is_available ? 'bg-emerald-50 text-emerald-700' : 'bg-coal-100 text-coal-400'}`}>
                {p.is_available ? t('available') : t('inactive')}
              </span>
              <button onClick={() => openEditor(p)} className="rounded-lg p-2 text-coal-400 hover:bg-coal-50 hover:text-brand-600" aria-label={t('edit')}>
                <Pencil className="h-4 w-4" />
              </button>
              <button onClick={() => duplicate(p)} className="rounded-lg p-2 text-coal-400 hover:bg-coal-50" aria-label={t('duplicate')}>
                <Copy className="h-4 w-4" />
              </button>
              <button onClick={() => setDeleting(p)} className="rounded-lg p-2 text-coal-400 hover:bg-red-50 hover:text-red-500" aria-label={t('delete')}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* editor modal */}
      {editing && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4" onClick={() => setEditing(null)}>
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl thin-scroll" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-coal-900">{editing.id ? t('editProduct') : t('addProduct')}</h2>
              <button onClick={() => setEditing(null)} className="rounded-lg p-2 hover:bg-coal-50" aria-label={t('close')}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="label-text">{t('category')} *</label>
                <select
                  value={editing.category_id || ''}
                  onChange={(e) => setEditing({ ...editing, category_id: e.target.value })}
                  className="input-field"
                >
                  {(categories || []).map((c) => (
                    <option key={c.id} value={c.id}>{lang === 'ar' ? c.name_ar : c.name_en}</option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">{t('nameAr')} *</label>
                  <input value={editing.name_ar || ''} onChange={(e) => setEditing({ ...editing, name_ar: e.target.value })} className="input-field" dir="rtl" />
                </div>
                <div>
                  <label className="label-text">{t('nameEn')} *</label>
                  <input value={editing.name_en || ''} onChange={(e) => setEditing({ ...editing, name_en: e.target.value })} className="input-field" dir="ltr" />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">{t('descAr')}</label>
                  <textarea value={editing.description_ar || ''} onChange={(e) => setEditing({ ...editing, description_ar: e.target.value })} className="input-field min-h-16" dir="rtl" />
                </div>
                <div>
                  <label className="label-text">{t('descEn')}</label>
                  <textarea value={editing.description_en || ''} onChange={(e) => setEditing({ ...editing, description_en: e.target.value })} className="input-field min-h-16" dir="ltr" />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-bold text-coal-700">
                <input
                  type="checkbox"
                  checked={editing.is_note ?? false}
                  onChange={(e) => setEditing({ ...editing, is_note: e.target.checked })}
                  className="h-4 w-4 accent-brand-600"
                />
                {t('isNoteItem')}
              </label>

              {!editing.is_note && (
                <>
                  {/* single price (only when no size options) */}
                  {sizes.length === 0 && (
                    <div className="max-w-xs">
                      <label className="label-text">{t('price')} *</label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={editing.base_price ?? ''}
                        onChange={(e) => setEditing({ ...editing, base_price: e.target.value === '' ? null : Number(e.target.value) })}
                        className="input-field"
                        dir="ltr"
                      />
                    </div>
                  )}

                  {/* size options */}
                  <div className="rounded-2xl border border-coal-100 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-extrabold text-coal-700">{t('sizeOptions')}</p>
                      <button
                        type="button"
                        onClick={() => setSizes([...sizes, { label_ar: '', label_en: '', price: 0 }])}
                        className="flex items-center gap-1 rounded-lg bg-coal-900 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <Plus className="h-3 w-3" /> {t('addSizeOption')}
                      </button>
                    </div>
                    {sizes.length === 0 && (
                      <p className="text-xs text-coal-400">{t('price')} {t('optional')} — {t('addSizeOption')}</p>
                    )}
                    <div className="space-y-2">
                      {sizes.map((s, i) => (
                        <div key={i} className="grid grid-cols-[1fr_1fr_90px_36px] gap-2">
                          <input
                            value={s.label_ar}
                            onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, label_ar: e.target.value } : x)))}
                            placeholder={t('nameAr')}
                            className="input-field py-2 text-xs"
                            dir="rtl"
                          />
                          <input
                            value={s.label_en}
                            onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, label_en: e.target.value } : x)))}
                            placeholder={t('nameEn')}
                            className="input-field py-2 text-xs"
                            dir="ltr"
                          />
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={s.price}
                            onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) } : x)))}
                            className="input-field py-2 text-xs"
                            dir="ltr"
                          />
                          <button
                            type="button"
                            onClick={() => setSizes(sizes.filter((_, j) => j !== i))}
                            className="rounded-lg text-coal-300 hover:bg-red-50 hover:text-red-500"
                          >
                            <Trash2 className="mx-auto h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* customization options */}
                  <div className="rounded-2xl border border-coal-100 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-extrabold text-coal-700">{t('customization')}</p>
                      <button
                        type="button"
                        onClick={() =>
                          setCustoms([
                            ...customs,
                            { id: `opt-${Date.now()}`, label_ar: '', label_en: '', is_default: customs.length === 0 },
                          ])
                        }
                        className="flex items-center gap-1 rounded-lg bg-coal-900 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <Plus className="h-3 w-3" /> {t('addSizeOption')}
                      </button>
                    </div>
                    {customs.length === 0 && <p className="text-xs text-coal-400">{t('optional')}</p>}
                    <div className="space-y-2">
                      {customs.map((c, i) => (
                        <div key={i} className="grid grid-cols-[1fr_1fr_auto_36px] items-center gap-2">
                          <input
                            value={c.label_ar}
                            onChange={(e) => setCustoms(customs.map((x, j) => (j === i ? { ...x, label_ar: e.target.value } : x)))}
                            placeholder={t('nameAr')}
                            className="input-field py-2 text-xs"
                            dir="rtl"
                          />
                          <input
                            value={c.label_en}
                            onChange={(e) => setCustoms(customs.map((x, j) => (j === i ? { ...x, label_en: e.target.value } : x)))}
                            placeholder={t('nameEn')}
                            className="input-field py-2 text-xs"
                            dir="ltr"
                          />
                          <label className="flex items-center gap-1 text-[10px] font-bold text-coal-500">
                            <input
                              type="radio"
                              name="custom-default"
                              checked={!!c.is_default}
                              onChange={() => setCustoms(customs.map((x, j) => ({ ...x, is_default: j === i })))}
                              className="h-3.5 w-3.5 accent-emerald-600"
                            />
                            {lang === 'ar' ? 'افتراضي' : 'Default'}
                          </label>
                          <button
                            type="button"
                            onClick={() => setCustoms(customs.filter((_, j) => j !== i))}
                            className="rounded-lg text-coal-300 hover:bg-red-50 hover:text-red-500"
                          >
                            <Trash2 className="mx-auto h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="label-text">{t('image')}</label>
                <ImageUpload url={editing.image_url || ''} onChange={(url) => setEditing({ ...editing, image_url: url })} token={token} maxSide={800} hint="800×800 px" />
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="flex items-center gap-2 text-sm font-bold text-coal-700">
                  <input type="checkbox" checked={editing.is_available ?? true} onChange={(e) => setEditing({ ...editing, is_available: e.target.checked })} className="h-4 w-4 accent-brand-600" />
                  {t('available')}
                </label>
                <label className="flex items-center gap-2 text-sm font-bold text-coal-700">
                  <input type="checkbox" checked={editing.is_featured ?? false} onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })} className="h-4 w-4 accent-brand-600" />
                  <UtensilsCrossed className="h-4 w-4 text-brand-600" /> {t('featuredFlag')}
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button onClick={() => setEditing(null)} className="btn-secondary flex-1">{t('cancel')}</button>
                <button
                  onClick={save}
                  disabled={saving || !editing.name_ar || !editing.name_en || (!editing.is_note && !editing.category_id)}
                  className="btn-primary flex-1"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {t('save')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* bulk add modal */}
      {showBulkAdd && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4" onClick={() => setShowBulkAdd(false)}>
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-coal-900">{t('bulkAdd')}</h2>
              <button onClick={() => setShowBulkAdd(false)} className="rounded-lg p-2 hover:bg-coal-50" aria-label={t('close')}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-2 text-xs font-bold text-coal-400">
              {t('bulkAddHint')} — {filterCat !== 'all' ? (lang === 'ar' ? catMap.get(filterCat)?.name_ar : catMap.get(filterCat)?.name_en) : t('allCategories')}
            </p>
            <textarea
              value={bulkAddText}
              onChange={(e) => setBulkAddText(e.target.value)}
              placeholder={t('bulkAddPlaceholder')}
              className="input-field min-h-48 font-mono text-xs"
              dir="ltr"
            />
            <div className="mt-4 flex gap-2">
              <button onClick={() => setShowBulkAdd(false)} className="btn-secondary flex-1">{t('cancel')}</button>
              <button onClick={bulkAdd} disabled={bulkBusy || !bulkAddText.trim()} className="btn-primary flex-1">
                {bulkBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {t('save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* delete confirm */}
      {deleting && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <Trash2 className="mx-auto mb-3 h-10 w-10 text-red-500" />
            <p className="mb-1 font-bold text-coal-900">{t('confirmDelete')}</p>
            <p className="mb-5 text-sm text-coal-400">{lang === 'ar' ? deleting.name_ar : deleting.name_en}</p>
            <div className="flex gap-2">
              <button onClick={() => setDeleting(null)} className="btn-secondary flex-1">{t('cancel')}</button>
              <button onClick={() => remove(deleting)} className="btn-primary flex-1 bg-red-600 hover:bg-red-700">{t('delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
