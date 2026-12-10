import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, PackageSearch, Search } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { callEdgeFunction } from '@/lib/supabase';
import { formatPrice } from '@/lib/data';
import type { TranslationKey } from '@/i18n/translations';

interface TrackedItem {
  name_ar: string;
  name_en: string;
  quantity: number;
  unit_price: number;
  size_label_ar?: string;
  size_label_en?: string;
  customization_ar?: string;
  customization_en?: string;
  item_note?: string;
}

interface TrackedOrder {
  order_number: string;
  status: string;
  order_type: 'pickup' | 'delivery';
  emirate: string | null;
  area: string | null;
  payment_method: 'cash' | 'card';
  subtotal: number;
  delivery_fee: number;
  total: number;
  items: TrackedItem[];
  created_at: string;
}

const STATUS_STEPS = ['new', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'completed'];

export default function TrackOrderPage() {
  const { lang, t } = useLang();
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const credsRef = useRef<{ order_number: string; phone: string } | null>(null);

  const fetchOrder = useCallback(async (num: string, ph: string, silent = false) => {
    if (!silent) { setLoading(true); setNotFound(false); }
    try {
      const res = await callEdgeFunction<{ data: TrackedOrder }>('track-order', {
        order_number: num.trim(),
        phone: ph.trim(),
      });
      setOrder(res.data);
      setLastUpdated(new Date());
      credsRef.current = { order_number: num.trim(), phone: ph.trim() };
      setNotFound(false);
      return res.data;
    } catch {
      if (!silent) setNotFound(true);
      return null;
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // prefill + auto-track right after a fresh checkout, if present
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('eg_last_order');
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved?.order_number) setOrderNumber(saved.order_number);
        if (saved?.phone) setPhone(saved.phone);
        if (saved?.order_number && saved?.phone) {
          fetchOrder(saved.order_number, saved.phone);
        }
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // live updates every 5s until the order is completed/cancelled
  const isFinal = order?.status === 'completed' || order?.status === 'cancelled';
  useEffect(() => {
    if (!order || isFinal) return;
    const id = setInterval(() => {
      if (document.hidden) return;
      const c = credsRef.current;
      if (c) fetchOrder(c.order_number, c.phone, true);
    }, 5000);
    return () => clearInterval(id);
  }, [order, isFinal, fetchOrder]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !phone.trim()) return;
    setOrder(null);
    await fetchOrder(orderNumber, phone);
  };

  const activeStepIndex = order
    ? order.status === 'cancelled'
      ? -1
      : STATUS_STEPS.indexOf(order.status)
    : -1;

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100">
          <PackageSearch className="h-7 w-7 text-brand-600" />
        </span>
        <h1 className="font-display text-2xl font-bold text-coal-900">{t('trackOrderTitle')}</h1>
        <p className="text-sm text-coal-500">{t('trackOrderHint')}</p>
      </div>

      <form onSubmit={submit} className="card flex flex-col gap-3 p-5">
        <div>
          <label className="label-text">{t('orderNumber')}</label>
          <input
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder={t('trackOrderNumberPlaceholder')}
            className="input-field"
            dir="ltr"
          />
        </div>
        <div>
          <label className="label-text">{t('phone')}</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="05XXXXXXXX"
            className="input-field"
            dir="ltr"
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          {t('trackSubmit')}
        </button>
      </form>

      {notFound && (
        <p className="mt-4 rounded-xl bg-red-50 p-4 text-center text-sm font-bold text-red-700">
          {t('trackNotFound')}
        </p>
      )}

      {order && (
        <div className="card mt-6 space-y-5 p-5">
          <div className="flex items-center justify-between">
            <span className="font-display text-xl font-extrabold text-brand-700" dir="ltr">
              {order.order_number}
            </span>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-extrabold text-brand-700">
              {t(`status_${order.status}` as TranslationKey)}
            </span>
          </div>
          {!isFinal && (
            <p className="flex items-center gap-2 text-xs font-bold text-emerald-600">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
              {t('liveUpdating')}
              {lastUpdated && <span className="text-coal-400" dir="ltr">{lastUpdated.toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-AE')}</span>}
            </p>
          )}
          <div className="hidden">
          </div>

          {order.status !== 'cancelled' && (
            <div className="flex items-center justify-between">
              {STATUS_STEPS.map((step, i) => (
                <div key={step} className="flex flex-1 flex-col items-center gap-1 last:flex-none">
                  <div className="flex w-full items-center">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full ${
                        i <= activeStepIndex ? 'bg-brand-600 text-white' : 'bg-coal-100 text-coal-400'
                      }`}
                    >
                      {i <= activeStepIndex ? <CheckCircle2 className="h-4 w-4" /> : null}
                    </span>
                    {i < STATUS_STEPS.length - 1 && (
                      <span className={`h-0.5 flex-1 ${i < activeStepIndex ? 'bg-brand-600' : 'bg-coal-100'}`} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2 border-t border-coal-100 pt-4">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="font-semibold text-coal-700">
                  {lang === 'ar' ? item.name_ar : item.name_en}
                  {(lang === 'ar' ? item.size_label_ar : item.size_label_en) ? ` (${lang === 'ar' ? item.size_label_ar : item.size_label_en})` : ''}
                  {' × '}
                  {item.quantity}
                  {item.customization_ar && (
                    <span className="block text-xs font-bold text-emerald-600">
                      {lang === 'ar' ? item.customization_ar : item.customization_en}
                    </span>
                  )}
                  {item.item_note && <span className="block text-xs italic text-coal-400">{item.item_note}</span>}
                </span>
                <span className="text-coal-500">{formatPrice(item.unit_price * item.quantity, lang)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1 border-t border-coal-100 pt-4 text-sm">
            <div className="flex justify-between text-coal-500">
              <span>{t('subtotal')}</span>
              <span>{formatPrice(order.subtotal, lang)}</span>
            </div>
            {order.order_type === 'delivery' && (
              <div className="flex justify-between text-coal-500">
                <span>{t('deliveryFee')}</span>
                <span>{formatPrice(order.delivery_fee, lang)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold text-coal-900">
              <span>{t('total')}</span>
              <span>{formatPrice(order.total, lang)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
