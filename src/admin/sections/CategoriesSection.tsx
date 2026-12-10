import { useEffect, useRef, useState } from 'react';
import { CheckSquare, GripVertical, Loader2, Pencil, Plus, Square, Tag, Trash2, X } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useAdminData } from '@/admin/useAdminData';
import { adminFetch } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import ImageUpload from '@/admin/components/ImageUpload';
import type { Category } from '@/context/CartContext';

interface Props {
  token: string;
}

const empty = {
  slug: '',
  name_ar: '',
  name_en: '',
  description_ar: '',
  description_en: '',
  image_url: '',
  is_active: true,
  sort_order: 0,
};

export default function CategoriesSection({ token }: Props) {
  const { lang, t } = useLang();
  const { data: categories, loading, reload } = useAdminData<Category[]>('/categories', token);
  const { data: allProducts } = useAdminData<{ category_id: string }[]>('/products', token);
  const { showToast } = useToast();
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const dragFrom = useRef<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const isNew = !editing.id;
      const body = isNew
        ? { ...editing, slug: editing.slug || `cat-${Date.now()}` }
        : editing;
      await adminFetch(isNew ? '/categories' : `/categories?id=${editing.id}`, {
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

  const remove = async (cat: Category) => {
    try {
      await adminFetch(`/categories?id=${cat.id}`, { method: 'DELETE', token });
      showToast(t('saved'), 'success');
      setDeleting(null);
      reload();
    } catch (err) {
      const msg = (err as Error).message;
      showToast(msg === 'category_not_empty' ? t('deleteCategoryWarning') : msg, 'error');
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

  const allSelected = (categories || []).length > 0 && (categories || []).every((c) => selectedIds.has(c.id));
  const selectedCount = selectedIds.size;

  const bulkPatch = async (patch: Record<string, unknown>) => {
    setBulkBusy(true);
    try {
      for (const id of selectedIds) {
        await adminFetch(`/categories?id=${id}`, { method: 'PUT', token, body: patch });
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
        await adminFetch(`/categories?id=${id}`, { method: 'DELETE', token });
      }
      showToast(t('saved'), 'success');
      setSelectedIds(new Set());
      setBulkDeleteOpen(false);
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setBulkBusy(false);
    }
  };

  const reorder = async (target: number) => {
    if (!categories || dragFrom.current === null || dragFrom.current === target) {
      dragFrom.current = null;
      setDragIdx(null);
      return;
    }
    const list = [...categories];
    const [moved] = list.splice(dragFrom.current, 1);
    list.splice(target, 0, moved);
    dragFrom.current = null;
    setDragIdx(null);
    await adminFetch('/reorder', {
      method: 'POST',
      token,
      body: { table: 'categories', items: list.map((c, i) => ({ id: c.id, sort_order: i })) },
    });
    reload();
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
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-coal-900">{t('categories')}</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedIds(allSelected ? new Set() : new Set((categories || []).map((c) => c.id)))}
            className="btn-secondary px-4 py-2.5 text-xs"
          >
            <CheckSquare className="h-4 w-4" /> {t('selectAll')}
          </button>
          <button onClick={() => setEditing({ ...empty })} className="btn-primary px-4 py-2.5 text-xs">
            <Plus className="h-4 w-4" /> {t('addCategory')}
          </button>
        </div>
      </div>
      <p className="text-xs font-semibold text-coal-400">{t('dragToReorder')}</p>

      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-brand-200 bg-brand-50 p-3">
          <span className="text-xs font-extrabold text-brand-700">{selectedCount} {t('selected')}</span>
          <button disabled={bulkBusy} onClick={() => bulkPatch({ is_active: true })} className="rounded-lg bg-white px-3 py-1.5 text-[11px] font-extrabold text-coal-700 shadow-sm hover:bg-coal-50">{t('makeActive')}</button>
          <button disabled={bulkBusy} onClick={() => bulkPatch({ is_active: false })} className="rounded-lg bg-white px-3 py-1.5 text-[11px] font-extrabold text-coal-700 shadow-sm hover:bg-coal-50">{t('makeInactive')}</button>
          <button disabled={bulkBusy} onClick={() => setBulkDeleteOpen(true)} className="rounded-lg bg-red-500 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-red-600">{t('bulkDelete')}</button>
          <button onClick={() => setSelectedIds(new Set())} className="ms-auto rounded-lg px-2 py-1.5 text-[11px] font-extrabold text-coal-400 hover:text-coal-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="space-y-2">
        {(categories || []).map((cat, idx) => (
          <div
            key={cat.id}
            draggable
            onDragStart={() => (dragFrom.current = idx)}
            onDragOver={(e) => {
              e.preventDefault();
              setDragIdx(idx);
            }}
            onDragLeave={() => setDragIdx((v) => (v === idx ? null : v))}
            onDrop={() => reorder(idx)}
            className={`card flex items-center gap-3 p-3.5 transition-opacity ${dragIdx === idx ? 'opacity-40' : ''}`}
          >
            <GripVertical className="h-5 w-5 shrink-0 cursor-grab text-coal-300" />
            <button onClick={() => toggleSelect(cat.id)} className="shrink-0 text-coal-300 hover:text-brand-600" aria-label={t('selectAll')}>
              {selectedIds.has(cat.id) ? <CheckSquare className="h-5 w-5 text-brand-600" /> : <Square className="h-5 w-5" />}
            </button>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-coal-100">
              {cat.image_url ? (
                <img src={cat.image_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <Tag className="h-4 w-4 text-coal-400" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-coal-900">
                {lang === 'ar' ? cat.name_ar : cat.name_en}
              </p>
              <p className="truncate text-xs text-coal-400">{lang === 'ar' ? cat.name_en : cat.name_ar} · {(allProducts || []).filter((p) => p.category_id === cat.id).length} {t('items')}</p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                cat.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-coal-100 text-coal-400'
              }`}
            >
              {cat.is_active ? t('active') : t('inactive')}
            </span>
            <button onClick={() => setEditing(cat)} className="rounded-lg p-2 text-coal-400 hover:bg-coal-50 hover:text-brand-600" aria-label={t('edit')}>
              <Pencil className="h-4 w-4" />
            </button>
            <button onClick={() => setDeleting(cat)} className="rounded-lg p-2 text-coal-400 hover:bg-red-50 hover:text-red-500" aria-label={t('delete')}>
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* editor modal */}
      {editing && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4" onClick={() => setEditing(null)}>
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl thin-scroll" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-coal-900">{editing.id ? t('editCategory') : t('addCategory')}</h2>
              <button onClick={() => setEditing(null)} className="rounded-lg p-2 hover:bg-coal-50" aria-label={t('close')}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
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
              <div>
                <label className="label-text">{t('image')}</label>
                <ImageUpload url={editing.image_url || ''} onChange={(url) => setEditing({ ...editing, image_url: url })} token={token} maxSide={800} hint="800×800 px" />
              </div>
              <label className="flex items-center gap-2 text-sm font-bold text-coal-700">
                <input type="checkbox" checked={editing.is_active ?? true} onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })} className="h-4 w-4 accent-brand-600" />
                {t('active')}
              </label>
              <div className="flex gap-2 pt-2">
                <button onClick={() => setEditing(null)} className="btn-secondary flex-1">{t('cancel')}</button>
                <button onClick={save} disabled={saving || !editing.name_ar || !editing.name_en} className="btn-primary flex-1">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {t('save')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* bulk delete confirm */}
      {bulkDeleteOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <Trash2 className="mx-auto mb-3 h-10 w-10 text-red-500" />
            <p className="mb-1 font-bold text-coal-900">{t('confirmDelete')}</p>
            <p className="mb-5 text-sm text-coal-400">{selectedCount} {t('selected')}</p>
            <div className="flex gap-2">
              <button onClick={() => setBulkDeleteOpen(false)} className="btn-secondary flex-1">{t('cancel')}</button>
              <button onClick={bulkDelete} disabled={bulkBusy} className="btn-primary flex-1 bg-red-600 hover:bg-red-700">{t('bulkDelete')}</button>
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
