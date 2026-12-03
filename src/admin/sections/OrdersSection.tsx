import { useMemo, useState } from 'react';
import { ExternalLink, Loader2, Printer, Search } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useAdminData } from '@/admin/useAdminData';
import { adminFetch } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { formatPrice } from '@/lib/data';
import type { Order } from '@/context/CartContext';

const STATUS_FLOW = ['new', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled'] as const;
const CASH_PRINT_KEY = 'eg-cash-printed:';

type TFn = (key: string) => string;

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildReceiptHtml(o: Order, lang: 'ar' | 'en', t: TFn): string {
  const money = (n: number | string) => `${Number(n).toFixed(2)} AED`;
  const date = new Date(o.created_at).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-AE');
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  const itemRows = o.items
    .map((it) => {
      const noteParts = [
        it.customization_ar ? (lang === 'ar' ? it.customization_ar : it.customization_en) : '',
        it.item_note || '',
      ].filter(Boolean);
      return `
        <tr>
          <td class="qty">${it.quantity}&times;</td>
          <td>
            ${esc(lang === 'ar' ? it.name_ar : it.name_en)}${it.size_label_en ? ` (${esc(lang === 'ar' ? it.size_label_ar : it.size_label_en)})` : ''}
            ${noteParts.length ? `<div class="note">${esc(noteParts.join(' — '))}</div>` : ''}
          </td>
          <td class="amt">${money(it.unit_price * it.quantity)}</td>
        </tr>`;
    })
    .join('');

  const deliveryBlock = o.order_type === 'delivery'
    ? `
      <div class="label">${esc(t('deliveryAddress'))}</div>
      <div class="val">${esc(o.emirate)} · ${esc(o.area)} — ${esc(o.address)}${o.building ? ` · ${esc(o.building)}` : ''}${o.apartment ? ` · ${esc(o.apartment)}` : ''}</div>
      ${o.location_instructions ? `<div class="val">${esc(o.location_instructions)}</div>` : ''}`
    : '';

  return `<!DOCTYPE html>
<html dir="${dir}" lang="${lang}">
<head>
<meta charset="utf-8" />
<title>Cash</title>
<style>
  @page { size: 80mm auto; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; color: #000; }
  body {
    width: 80mm;
    padding: 4mm 4mm 8mm;
    font-family: Arial, Tahoma, sans-serif;
    font-size: 10px;
    line-height: 1.4;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .center { text-align: center; }
  .shop { font-size: 13px; font-weight: 800; letter-spacing: 0.5px; }
  .shop-ar { font-size: 12px; font-weight: 700; }
  .tag { font-size: 10px; font-weight: 800; letter-spacing: 2px; margin-top: 2px; }
  .rule { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
  .row { display: flex; justify-content: space-between; gap: 8px; }
  .num { font-size: 14px; font-weight: 800; }
  .muted { font-size: 9px; }
  .label { font-size: 8px; font-weight: 700; margin-top: 4px; }
  .val { font-weight: 600; }
  table.items { width: 100%; border-collapse: collapse; margin-top: 6px; }
  table.items td { padding: 2px 0; vertical-align: top; }
  td.qty { width: 22px; font-weight: 700; white-space: nowrap; }
  td.amt { width: 52px; text-align: ${lang === 'ar' ? 'left' : 'right'}; font-weight: 700; white-space: nowrap; }
  .note { font-size: 8px; }
  .totals { width: 100%; border-collapse: collapse; margin-top: 4px; }
  .totals td { padding: 1px 0; }
  .totals .grand { font-size: 12px; font-weight: 800; border-top: 1px dashed #000; padding-top: 3px; }
  .thanks { margin-top: 8px; text-align: center; font-size: 9px; font-weight: 700; }
</style>
</head>
<body>
  <div class="center">
    <div class="shop">EL GENDY RESTAURANT</div>
    <div class="shop-ar">مطعم الجندي</div>
    <div class="tag">CASH</div>
  </div>
  <hr class="rule" />
  <div class="row">
    <span class="num" dir="ltr">${esc(o.order_number)}</span>
    <span class="muted" dir="ltr">${esc(date)}</span>
  </div>
  <div class="label">${esc(t('customer'))}</div>
  <div class="val">${esc(o.customer_name)} — <span dir="ltr">${esc(o.customer_phone)}</span></div>
  <div class="val">${esc(o.order_type === 'delivery' ? t('delivery') : t('pickup'))} · ${esc(o.payment_method === 'cash' ? t('cash') : t('card'))}</div>
  ${deliveryBlock}
  ${o.general_notes ? `<div class="label">${esc(t('generalNotes'))}</div><div class="val">${esc(o.general_notes)}</div>` : ''}
  <hr class="rule" />
  <table class="items">${itemRows}</table>
  <hr class="rule" />
  <table class="totals">
    <tr><td>${esc(t('subtotal'))}</td><td class="amt">${money(o.subtotal)}</td></tr>
    ${Number(o.delivery_fee) > 0 ? `<tr><td>${esc(t('deliveryFee'))}</td><td class="amt">${money(o.delivery_fee)}</td></tr>` : ''}
    <tr class="grand"><td>${esc(t('total'))}</td><td class="amt">${money(o.total)}</td></tr>
  </table>
  <div class="thanks">${lang === 'ar' ? 'شكراً لزيارتكم' : 'Thank you'}</div>
</body>
</html>`;
}

function printCashReceipt(win: Window, o: Order, lang: 'ar' | 'en', t: TFn) {
  const doc = win.document;
  doc.open();
  doc.write(buildReceiptHtml(o, lang, t));
  doc.close();
  const go = () => {
    win.focus();
    win.print();
  };
  win.addEventListener('afterprint', () => win.close(), { once: true });
  win.setTimeout(go, 250);
}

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
          triggerPrint({ ...o, status });
        }
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const triggerPrint = (o: Order) => {
    const win = window.open('', '_blank', 'width=340,height=600');
    if (!win) {
      showToast(t('printBlocked'), 'error');
      return;
    }
    printCashReceipt(win, o, lang, (key) => t(key as never));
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

      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-coal-400">{t('noOrders')}</div>
      ) : (
        <div className="card divide-y divide-coal-50 overflow-hidden">
          {filtered.map((o) => (
            <button key={o.id} onClick={() => setSelected(o)} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start hover:bg-coal-50">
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
                <button onClick={() => triggerPrint(selected)} className="btn-secondary flex-1">
                  <Printer className="h-4 w-4" /> Cash · {t('print')}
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
