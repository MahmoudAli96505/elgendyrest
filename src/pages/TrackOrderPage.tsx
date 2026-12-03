import { useEffect, useState, type FormEvent } from 'react';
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

  // prefill right after a fresh checkout, if present
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('eg_last_order');
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved?.order_number) setOrderNumber(saved.order_number);
        if (saved?.phone) setPhone(saved.phone);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !phone.trim()) return;
    setLoading(true);
    setNotFound(false);
    setOrder(null);
    try {
      const res = await callEdgeFunction<{ data: TrackedOrder }>('track-order', {
        order_number: orderNumber.trim(),
        phone: phone.trim(),
      });
      setOrder(res.data);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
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
