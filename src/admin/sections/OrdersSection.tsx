import { useMemo, useRef, useState } from 'react';
import { ExternalLink, Loader2, Printer, Search, Trash2 } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useAdminData } from '@/admin/useAdminData';
import { adminFetch } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { formatPrice } from '@/lib/data';
import type { Order } from '@/context/CartContext';

const STATUS_FLOW = ['new', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled'] as const;
const CASH_PRINT_KEY = 'eg-cash-printed:';

interface Props {
  token: string;
}

export default function OrdersSection({ token }: Props) {
  const { lang, t } = useLang();
  const { showToast } = useToast();
  const { data: orders, loading, reload } = useAdminData<Order[]>('/orders', token);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);
  const [updating, setUpdating] = useState(false);

  const filtered = useMemo(() => {
    let list = orders || [];
    if (statusFilter !== 'all') list = list.filter((o) => o.status === statusFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.order_number.toLowerCase().includes(q) ||
          o.customer_name.toLowerCase().includes(q) ||
          o.customer_phone.includes(q)
      );
    }
    return list;
  }, [orders, statusFilter, search]);

  const updateStatus = async (o: Order, status: string) => {
    setUpdating(true);
    try {
      await adminFetch(`/orders?id=${o.id}`, { method: 'PUT', token, body: { status } });
      showToast(t('saved'), 'success');
      setSelected({ ...o, status });
      reload();
      if (status === 'accepted' && o.status !== 'accepted') {
        const printKey = `${CASH_PRINT_KEY}${o.id}`;
        if (!localStorage.getItem(printKey)) {
          localStorage.setItem(printKey, new Date().toISOString());
          triggerPrint();
        }
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  // Prints the already-rendered .print-area receipt in this same page/window -
  // no popup window, so there's nothing for the browser to block. A frame delay
  // lets React finish re-rendering the (possibly just-updated) order first.
  const printingRef = useRef(false);
  const triggerPrint = () => {
    if (printingRef.current) return; // one print job per click/accept
    printingRef.current = true;
    requestAnimationFrame(() => {
      window.print();
      setTimeout(() => { printingRef.current = false; }, 1500);
    });
  };

  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState('completed');
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const toggleChecked = (id: string) => setChecked((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allVisibleChecked = filtered.length > 0 && filtered.every((o) => checked.has(o.id));
  const selectAllVisible = () => setChecked(allVisibleChecked ? new Set() : new Set(filtered.map((o) => o.id)));
  const selectByStatus = (st: string) => { if (st) setChecked(new Set((orders || []).filter((o) => o.status === st).map((o) => o.id))); };
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null);
  const runBulk = async (fn: (id: string) => Promise<unknown>, verbAr: string, verbEn: string) => {
    const ids = [...checked];
    if (!ids.length) return;
    setUpdating(true); setBulkProgress({ done: 0, total: ids.length });
    const failed: string[] = [];
    let done = 0;
    for (const id of ids) {
      try { await fn(id); } catch { failed.push(id); }
      done += 1; setBulkProgress({ done, total: ids.length });
    }
    setUpdating(false); setBulkProgress(null);
    setChecked(new Set(failed)); // keep only failures selected for retry
    reload();
    const ok = ids.length - failed.length;
    showToast(
      lang === 'ar' ? `${verbAr} ${ok} من ${ids.length}${failed.length ? ` — فشل ${failed.length} ولسه محددين` : ''}` : `${verbEn} ${ok}/${ids.length}${failed.length ? ` — ${failed.length} failed, still selected` : ''}`,
      failed.length ? 'error' : 'success'
    );
  };
  const bulkUpdateStatus = () => runBulk((id) => adminFetch(`/orders?id=${id}`, { method: 'PUT', token, body: { status: bulkStatus } }), 'اتغيرت حالة', 'Updated');
  const bulkDelete = async () => {
    if (!checked.size) return;
    if (!confirmBulkDelete) { setConfirmBulkDelete(true); return; }
    setConfirmBulkDelete(false); setSelected(null);
    await runBulk((id) => adminFetch(`/orders?id=${id}`, { method: 'DELETE', token }), 'اتحذف', 'Deleted');
  };

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const deleteOrder = async (o: Order) => {
    if (confirmDeleteId !== o.id) { setConfirmDeleteId(o.id); return; }
    setConfirmDeleteId(null);
    setUpdating(true);
    try {
      await adminFetch(`/orders?id=${o.id}`, { method: 'DELETE', token });
      showToast(t('saved'), 'success');
      setSelected(null);
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const statusColor = (s: string) => {
    switch (s) {
      case 'new': return 'bg-amber-50 text-amber-700';
      case 'accepted': return 'bg-blue-50 text-blue-700';
      case 'preparing': return 'bg-sky-50 text-sky-700';
      case 'ready': return 'bg-teal-50 text-teal-700';
      case 'out_for_delivery': return 'bg-orange-50 text-orange-700';
      case 'completed': return 'bg-emerald-50 text-emerald-700';
      case 'cancelled': return 'bg-red-50 text-red-600';
      default: return 'bg-coal-100 text-coal-500';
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
      <h1 className="font-display text-2xl font-bold text-coal-900">{t('orders')}</h1>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-coal-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('searchOrders')} className="input-field ps-10" dir="auto" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-auto">
          <option value="all">{t('all')}</option>
          {STATUS_FLOW.map((s) => (
            <option key={s} value={s}>{t(`status_${s}` as never)}</option>
          ))}
        </select>
      </div>

      <div className="card flex flex-wrap items-center gap-2 p-3">
        <button onClick={selectAllVisible} className="btn-secondary !py-2 text-xs">{allVisibleChecked ? (lang === 'ar' ? 'إلغاء تحديد الكل' : 'Deselect all') : (lang === 'ar' ? 'تحديد الكل' : 'Select all')} ({filtered.length})</button>
        <select defaultValue="" onChange={(e) => selectByStatus(e.target.value)} className="input-field w-auto !py-2 text-xs">
          <option value="">{lang === 'ar' ? 'تحديد حسب الحالة…' : 'Select by status…'}</option>
          {STATUS_FLOW.map((s) => (
            <option key={s} value={s}>{t(`status_${s}` as never)} ({(orders || []).filter((o) => o.status === s).length})</option>
          ))}
        </select>
        {checked.size > 0 && (
          <>
            <span className="text-xs font-extrabold text-brand-700">{checked.size} {lang === 'ar' ? 'محدد' : 'selected'}</span>
            <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)} className="input-field w-auto !py-2 text-xs">
              {STATUS_FLOW.map((s) => (
                <option key={s} value={s}>{t(`status_${s}` as never)}</option>
              ))}
            </select>
            <button onClick={bulkUpdateStatus} disabled={updating} className="btn-primary !py-2 text-xs">{lang === 'ar' ? 'تغيير الحالة' : 'Change status'}</button>
            <button onClick={bulkDelete} disabled={updating} className={`btn-secondary !py-2 text-xs !text-red-500 ${confirmBulkDelete ? '!bg-red-500 !text-white' : ''}`}>
              <Trash2 className="h-3.5 w-3.5" /> {confirmBulkDelete ? (lang === 'ar' ? `متأكد؟ حذف ${checked.size}` : `Sure? Delete ${checked.size}`) : (lang === 'ar' ? 'حذف المحدد' : 'Delete selected')}
            </button>
            <button onClick={() => { setChecked(new Set()); setConfirmBulkDelete(false); }} className="btn-secondary !py-2 text-xs">{lang === 'ar' ? 'إلغاء التحديد' : 'Clear'}</button>
            {bulkProgress && <span className="text-xs font-extrabold text-coal-500">{bulkProgress.done}/{bulkProgress.total}…</span>}
          </>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-coal-400">{t('noOrders')}</div>
      ) : (
        <div className="card divide-y divide-coal-50 overflow-hidden">
          {filtered.map((o) => (
            <div key={o.id} className={`flex w-full items-center gap-2 px-3 py-1 ${checked.has(o.id) ? 'bg-brand-50' : ''}`}>
            <input type="checkbox" checked={checked.has(o.id)} onChange={() => toggleChecked(o.id)} className="h-4 w-4 shrink-0 accent-orange-600" aria-label="select order" />
            <button onClick={() => setSelected(o)} className="flex flex-1 items-center justify-between gap-3 px-1 py-2.5 text-start hover:bg-coal-50">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-extrabold text-coal-900">
                  <span dir="ltr">{o.order_number}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${statusColor(o.status)}`}>
                    {t(`status_${o.status}` as never)}
                  </span>
                </p>
                <p className="truncate text-xs text-coal-400">
                  {o.customer_name} · <span dir="ltr">{o.customer_phone}</span> · {o.order_type === 'delivery' ? t('delivery') : t('pickup')}
                </p>
              </div>
              <div className="text-end">
                <p className="text-sm font-extrabold text-brand-700">{formatPrice(Number(o.total), lang)}</p>
                <p className="text-[10px] text-coal-400" dir="ltr">
                  {new Date(o.created_at).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-AE', { dateStyle: 'short', timeStyle: 'short' })}
                </p>
              </div>
            </button>
            </div>
          ))}
        </div>
      )}

      {/* detail modal */}
      {selected && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4" onClick={() => setSelected(null)}>
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl thin-scroll" onClick={(e) => e.stopPropagation()}>
            {/* printable receipt */}
            <div className="print-area p-6" data-printer="Cash">
              <div className="mb-3 border-b border-coal-900 pb-3 text-center thermal-rule">
                <p className="text-[13px] font-extrabold tracking-wide">EL GENDY RESTAURANT</p>
                <p className="text-[12px] font-bold">مطعم الجندي</p>
                <p className="mt-1 text-[10px] font-bold">CASH</p>
              </div>
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <p className="font-display text-xl font-bold text-coal-900" dir="ltr">{selected.order_number}</p>
                  <p className="text-xs text-coal-400" dir="ltr">
                    {new Date(selected.created_at).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-AE')}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${statusColor(selected.status)}`}>
                  {t(`status_${selected.status}` as never)}
                </span>
              </div>

              <div className="mb-4 grid grid-cols-2 gap-3 rounded-2xl bg-coal-50 p-4 text-xs">
                <div>
                  <p className="font-bold text-coal-400">{t('customer')}</p>
                  <p className="font-extrabold text-coal-900">{selected.customer_name}</p>
                  <p dir="ltr" className="font-bold text-brand-700">{selected.customer_phone}</p>
                </div>
                <div>
                  <p className="font-bold text-coal-400">{t('orderType')}</p>
                  <p className="font-extrabold text-coal-900">{selected.order_type === 'delivery' ? t('delivery') : t('pickup')}</p>
                  <p className="font-extrabold text-coal-900">{selected.payment_method === 'cash' ? t('cash') : t('card')}</p>
                </div>
                {selected.order_type === 'delivery' && (
                  <div className="col-span-2">
                    <p className="font-bold text-coal-400">{t('deliveryAddress')}</p>
                    <p className="font-bold text-coal-800" dir="auto">
                      {selected.emirate} · {selected.area} — {selected.address}
                      {selected.building ? ` · ${selected.building}` : ''}
                      {selected.apartment ? ` · ${selected.apartment}` : ''}
                    </p>
                    {selected.location_instructions && <p className="text-coal-500">{selected.location_instructions}</p>}
                    {selected.latitude != null && (
                      <a
                        href={`https://www.google.com/maps?q=${selected.latitude},${selected.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 font-bold text-brand-700 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" /> {t('viewLocation')}
                      </a>
                    )}
                  </div>
                )}
                {selected.general_notes && (
                  <div className="col-span-2">
                    <p className="font-bold text-coal-400">{t('generalNotes')}</p>
                    <p className="text-coal-800" dir="auto">{selected.general_notes}</p>
                  </div>
                )}
              </div>

              <div className="mb-4 space-y-2">
                {selected.items.map((it, i) => (
                  <div key={i} className="flex items-start justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <p className="font-bold text-coal-900" dir="auto">
                        {it.quantity} × {lang === 'ar' ? it.name_ar : it.name_en}
                        {it.size_label_en ? ` (${lang === 'ar' ? it.size_label_ar : it.size_label_en})` : ''}
                      </p>
                      {(it.customization_ar || it.item_note) && (
                        <p className="text-xs text-coal-400" dir="auto">
                          {it.customization_ar ? (lang === 'ar' ? it.customization_ar : it.customization_en) : ''}
                          {it.item_note ? ` — ${it.item_note}` : ''}
                        </p>
                      )}
                    </div>
                    <span className="whitespace-nowrap font-bold">{formatPrice(it.unit_price * it.quantity, lang)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 border-t border-coal-100 pt-3 text-sm">
                <div className="flex justify-between"><span className="text-coal-500">{t('subtotal')}</span><span className="font-bold">{formatPrice(Number(selected.subtotal), lang)}</span></div>
                {Number(selected.delivery_fee) > 0 && (
                  <div className="flex justify-between"><span className="text-coal-500">{t('deliveryFee')}</span><span className="font-bold">{formatPrice(Number(selected.delivery_fee), lang)}</span></div>
                )}
                <div className="flex justify-between text-base"><span className="font-extrabold">{t('total')}</span><span className="font-extrabold text-brand-700">{formatPrice(Number(selected.total), lang)}</span></div>
              </div>
            </div>

            {/* actions */}
            <div className="sticky bottom-0 border-t border-coal-100 bg-white p-4">
              <label className="label-text">{t('updateStatus')}</label>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {STATUS_FLOW.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateStatus(selected, s)}
                    disabled={updating || selected.status === s}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition-colors ${
                      selected.status === s ? 'bg-coal-900 text-white' : 'bg-coal-50 text-coal-500 hover:bg-coal-100'
                    }`}
                  >
                    {t(`status_${s}` as never)}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={triggerPrint} className="btn-secondary flex-1">
                  <Printer className="h-4 w-4" /> Cash · {t('print')}
                </button>
                <button onClick={() => deleteOrder(selected)} disabled={updating} className={`btn-secondary !text-red-500 ${confirmDeleteId === selected.id ? '!bg-red-500 !text-white' : ''}`} aria-label="delete">
                  <Trash2 className="h-4 w-4" />
                  {confirmDeleteId === selected.id && <span className="text-xs font-extrabold">{lang === 'ar' ? 'متأكد؟' : 'Sure?'}</span>}
                </button>
                <button onClick={() => setSelected(null)} className="btn-primary flex-1">{t('close')}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
