import { useMemo, useState } from 'react';
import {
  Banknote, Building2, CreditCard, Loader2, MapPin, ShoppingBag,
  Store, StickyNote, Truck, Banknote as CashIcon,
} from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useCart, unitPriceOf, type DeliveryArea } from '@/context/CartContext';
import { useDeliveryAreas, useSettings } from '@/lib/hooks';
import { callEdgeFunction } from '@/lib/supabase';
import { formatPrice } from '@/lib/data';
import { useToast } from '@/components/Toast';

interface Props {
  navigate: (p: string) => void;
}

interface SuccessOrder {
  order_number: string;
  total: number;
}

export default function CheckoutPage({ navigate }: Props) {
  const { lang, t } = useLang();
  const { items, updateItem, removeItem, clear, subtotal } = useCart();
  const areas = useDeliveryAreas();
  const { deliverySettings } = useSettings();
  const { showToast } = useToast();

  const [orderType, setOrderType] = useState<'pickup' | 'delivery'>('pickup');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [payment, setPayment] = useState<'cash' | 'card'>('cash');
  const [emirate, setEmirate] = useState<'ajman' | 'sharjah'>('ajman');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [building, setBuilding] = useState('');
  const [apartment, setApartment] = useState('');
  const [locationInstructions, setLocationInstructions] = useState('');
  const [generalNotes, setGeneralNotes] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<SuccessOrder | null>(null);

  const activeAreas = useMemo(
    () => areas.filter((a) => a.emirate === emirate && a.is_active),
    [areas, emirate]
  );

  const deliveryFee = useMemo(() => {
    if (orderType !== 'delivery') return 0;
    const selected = activeAreas.find((a) => a.name_ar === area || a.name_en === area);
    if (!selected) return 0;
    if (deliverySettings.free_delivery_threshold > 0 && subtotal >= deliverySettings.free_delivery_threshold) return 0;
    return Number(selected.fee);
  }, [orderType, area, activeAreas, subtotal, deliverySettings.free_delivery_threshold]);

  const total = subtotal + deliveryFee;

  const showLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocError(t('locationDenied'));
      return;
    }
    setLocating(true);
    setLocError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
        showToast(t('locationSaved'), 'success');
      },
      () => {
        setLocError(t('locationDenied'));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!customerName.trim()) e.name = t('requiredField');
    if (!phone.trim()) e.phone = t('requiredField');
    else if (!/^[+\d][\d\s-]{6,19}$/.test(phone.trim())) e.phone = t('invalidPhone');
    if (orderType === 'delivery') {
      if (!area) e.area = t('requiredField');
      if (!address.trim() || address.trim().length < 5) e.address = t('requiredField');
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        order_type: orderType,
        customer_name: customerName.trim(),
        customer_phone: phone.trim(),
        payment_method: payment,
        emirate: orderType === 'delivery' ? emirate : undefined,
        area: orderType === 'delivery' ? area : undefined,
        address: orderType === 'delivery' ? address.trim() : undefined,
        building: building.trim() || undefined,
        apartment: apartment.trim() || undefined,
        location_instructions: locationInstructions.trim() || undefined,
        latitude: coords?.lat,
        longitude: coords?.lng,
        location_address: undefined,
        general_notes: generalNotes.trim(),
        items: items.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
          size_index: item.size_index,
          customization_ar: item.customization_ar,
          customization_en: item.customization_en,
          item_note: item.item_note,
        })),
      };
      const res = await callEdgeFunction<{ data: SuccessOrder }>('submit-order', payload);
      clear();
      try {
        sessionStorage.setItem('eg_last_order', JSON.stringify({ order_number: res.data.order_number, phone: phone.trim(), fresh: true }));
      } catch { /* ignore */ }
      showToast(t('orderSuccess'), 'success');
      navigate('/track');
      window.scrollTo(0, 0);
    } catch (err) {
      const code = (err as Error).message;
      if (code === 'below_minimum') {
        showToast(`${t('minOrderMsg')}: ${formatPrice(deliverySettings.min_order, lang)}`, 'error');
      } else if (code === 'rate_limited') {
        showToast(t('rateLimited'), 'error');
      } else {
        showToast(t('error'), 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // ---------- success screen ----------
  if (success) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-5 px-4 py-20 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
          <CashIcon className="h-10 w-10 text-emerald-600" />
        </span>
        <h1 className="font-display text-3xl font-bold text-coal-900">{t('orderSuccess')}</h1>
        <div className="card w-full p-5">
          <p className="text-sm font-semibold text-coal-500">{t('orderNumber')}</p>
          <p className="my-1 font-display text-3xl font-extrabold tracking-wide text-brand-700" dir="ltr">
            {success.order_number}
          </p>
          <p className="mt-2 text-sm font-extrabold text-coal-800">{t('total')}: {formatPrice(Number(success.total), lang)}</p>
        </div>
        <p className="text-sm leading-relaxed text-coal-500">{t('orderSuccessMsg')}</p>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            onClick={() => {
              try {
                sessionStorage.setItem('eg_last_order', JSON.stringify({ order_number: success.order_number, phone }));
              } catch {
                /* ignore */
              }
              navigate('/track');
            }}
            className="btn-dark"
          >
            {t('trackOrderBtn')}
          </button>
          <button onClick={() => navigate('/')} className="btn-primary">{t('backHome')}</button>
        </div>
      </div>
    );
  }

  // ---------- empty cart ----------
  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-24 text-center">
        <ShoppingBag className="h-16 w-16 text-coal-200" />
        <h1 className="text-xl font-extrabold text-coal-800">{t('emptyCart')}</h1>
        <p className="text-sm text-coal-400">{t('emptyCartHint')}</p>
        <button onClick={() => navigate('/menu')} className="btn-primary">{t('viewMenu')}</button>
      </div>
    );
  }

  const emirateLabel = (e: 'ajman' | 'sharjah') => (e === 'ajman' ? t('emirateAjman') : t('emirateSharjah'));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="mb-6 font-display text-3xl font-bold text-coal-900">{t('checkout')}</h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        {/* ============ form ============ */}
        <div className="space-y-5">
          {/* order type */}
          <section className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-coal-900">
              <Store className="h-4 w-4 text-brand-600" /> {t('chooseOrderType')}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {deliverySettings.pickup_enabled && (
                <button
                  onClick={() => setOrderType('pickup')}
                  className={`rounded-2xl border-2 p-4 text-start transition-all ${
                    orderType === 'pickup' ? 'border-brand-600 bg-brand-50' : 'border-coal-200 hover:border-coal-300'
                  }`}
                >
                  <Store className={`mb-2 h-6 w-6 ${orderType === 'pickup' ? 'text-brand-600' : 'text-coal-400'}`} />
                  <p className="text-sm font-extrabold text-coal-900">{t('pickup')}</p>
                  <p className="text-xs text-coal-400">{t('pickupDesc')}</p>
                </button>
              )}
              {deliverySettings.delivery_enabled && (
                <button
                  onClick={() => setOrderType('delivery')}
                  className={`rounded-2xl border-2 p-4 text-start transition-all ${
                    orderType === 'delivery' ? 'border-brand-600 bg-brand-50' : 'border-coal-200 hover:border-coal-300'
                  }`}
                >
                  <Truck className={`mb-2 h-6 w-6 ${orderType === 'delivery' ? 'text-brand-600' : 'text-coal-400'}`} />
                  <p className="text-sm font-extrabold text-coal-900">{t('delivery')}</p>
                  <p className="text-xs text-coal-400">{t('deliveryDesc')}</p>
                </button>
              )}
            </div>
          </section>

          {/* customer info */}
          <section className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-coal-900">
              <Building2 className="h-4 w-4 text-brand-600" /> {t('customerInfo')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text">{t('fullName')} *</label>
                <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="input-field" dir="auto" />
                {errors.name && <p className="mt-1 text-xs font-bold text-red-500">{errors.name}</p>}
              </div>
              <div>
                <label className="label-text">{t('phoneNumber')} *</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field"
                  dir="ltr"
                  type="tel"
                  inputMode="tel"
                />
                {errors.phone && <p className="mt-1 text-xs font-bold text-red-500">{errors.phone}</p>}
              </div>
            </div>

            <div className="mt-4">
              <label className="label-text">{t('paymentMethod')} *</label>
              <div className="grid grid-cols-2 gap-3">
                {(['cash', 'card'] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPayment(p)}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-bold transition-all ${
                      payment === p ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-coal-200 text-coal-600 hover:border-coal-300'
                    }`}
                  >
                    {p === 'cash' ? <Banknote className="h-5 w-5" /> : <CreditCard className="h-5 w-5" />}
                    {p === 'cash' ? t('cash') : t('card')}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* delivery address */}
          {orderType === 'delivery' && (
            <section className="card p-5">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-coal-900">
                <MapPin className="h-4 w-4 text-brand-600" /> {t('deliveryAddress')}
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">{t('chooseEmirate')} *</label>
                  <select
                    value={emirate}
                    onChange={(e) => {
                      setEmirate(e.target.value as 'ajman' | 'sharjah');
                      setArea('');
                    }}
                    className="input-field"
                  >
                    <option value="ajman">{emirateLabel('ajman')}</option>
                    <option value="sharjah">{emirateLabel('sharjah')}</option>
                  </select>
                </div>

                {emirate === 'ajman' ? (
                  <div>
                    <label className="label-text">{t('chooseArea')} *</label>
                    <select value={area} onChange={(e) => setArea(e.target.value)} className="input-field">
                      <option value="">{t('selectArea')}</option>
                      {activeAreas.map((a: DeliveryArea) => (
                        <option key={a.id} value={a.name_ar}>
                          {a.name_ar} — {formatPrice(Number(a.fee), lang)}
                        </option>
                      ))}
                    </select>
                    {errors.area && <p className="mt-1 text-xs font-bold text-red-500">{errors.area}</p>}
                  </div>
                ) : (
                  <div>
                    <label className="label-text">{t('chooseArea')} *</label>
                    {activeAreas.length > 0 ? (
                      <>
                        <select value={area} onChange={(e) => setArea(e.target.value)} className="input-field">
                          <option value="">{t('selectArea')}</option>
                          {activeAreas.map((a: DeliveryArea) => (
                            <option key={a.id} value={a.name_ar}>
                              {a.name_ar} — {formatPrice(Number(a.fee), lang)}
                            </option>
                          ))}
                        </select>
                        <input
                          value={area}
                          onChange={(e) => setArea(e.target.value)}
                          placeholder={t('areaOrAddress')}
                          className="input-field mt-2"
                        />
                      </>
                    ) : (
                      <input value={area} onChange={(e) => setArea(e.target.value)} className="input-field" placeholder={t('areaOrAddress')} />
                    )}
                    {errors.area && <p className="mt-1 text-xs font-bold text-red-500">{errors.area}</p>}
                  </div>
                )}
              </div>

              <div className="mt-4">
                <label className="label-text">{t('fullAddress')} *</label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-field min-h-20"
                  dir="auto"
                />
                {errors.address && <p className="mt-1 text-xs font-bold text-red-500">{errors.address}</p>}
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">{t('building')}</label>
                  <input value={building} onChange={(e) => setBuilding(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="label-text">{t('apartment')}</label>
                  <input value={apartment} onChange={(e) => setApartment(e.target.value)} className="input-field" />
                </div>
              </div>

              <div className="mt-4">
                <label className="label-text">{t('locationInstructions')}</label>
                <input value={locationInstructions} onChange={(e) => setLocationInstructions(e.target.value)} className="input-field" dir="auto" />
              </div>

              {/* location button */}
              <div className="mt-4">
                <button onClick={showLocation} disabled={locating} className="btn-secondary w-full sm:w-auto">
                  {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
                  {locating ? t('locating') : t('showMyLocation')}
                </button>
                {coords && (
                  <p className="mt-2 text-xs font-bold text-emerald-600" dir="ltr">
                    {t('locationSaved')}: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                  </p>
                )}
                {locError && <p className="mt-2 text-xs font-bold text-amber-600">{locError}</p>}
              </div>
            </section>
          )}

          {/* general notes */}
          <section className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-coal-900">
              <StickyNote className="h-4 w-4 text-brand-600" /> {t('generalNotes')}
            </h2>
            <textarea
              value={generalNotes}
              onChange={(e) => setGeneralNotes(e.target.value)}
              placeholder={t('generalNotesPlaceholder')}
              className="input-field min-h-20"
              maxLength={500}
              dir="auto"
            />
          </section>
        </div>

        {/* ============ summary ============ */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card overflow-hidden">
            <div className="border-b border-coal-100 px-5 py-4">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-coal-900">
                <ShoppingBag className="h-4 w-4 text-brand-600" /> {t('yourCart')} ({items.length})
              </h2>
            </div>
            <div className="max-h-72 space-y-3 overflow-y-auto p-4 thin-scroll">
              {items.map((item) => {
                const nm = lang === 'ar' ? item.product.name_ar : item.product.name_en;
                const unit = unitPriceOf(item.product, item.size_index);
                return (
                  <div key={item.key} className="flex items-start justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-coal-800">{nm}</p>
                      <p className="text-xs text-coal-400">
                        {item.quantity} × {formatPrice(unit, lang)}
                      </p>
                      {item.customization_ar && <p className="truncate text-xs font-bold text-emerald-600">{lang === 'ar' ? item.customization_ar : item.customization_en}</p>}
                      {item.item_note && <p className="truncate text-xs italic text-coal-400">{item.item_note}</p>}
                      <div className="mt-1 flex items-center gap-1">
                        <button
                          onClick={() => (item.quantity <= 1 ? removeItem(item.key) : updateItem(item.key, { quantity: item.quantity - 1 }))}
                          className="rounded border border-coal-200 px-1.5 text-xs font-bold text-coal-500 hover:border-brand-400"
                        >
                          −
                        </button>
                        <button
                          onClick={() => updateItem(item.key, { quantity: Math.min(99, item.quantity + 1) })}
                          className="rounded border border-coal-200 px-1.5 text-xs font-bold text-coal-500 hover:border-brand-400"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <span className="whitespace-nowrap font-extrabold text-coal-900">
                      {formatPrice(unit * item.quantity, lang)}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="space-y-2 border-t border-coal-100 px-5 py-4 text-sm">
              <div className="flex justify-between">
                <span className="text-coal-500">{t('subtotal')}</span>
                <span className="font-bold">{formatPrice(subtotal, lang)}</span>
              </div>
              {orderType === 'delivery' && (
                <div className="flex justify-between">
                  <span className="text-coal-500">{t('deliveryFee')}</span>
                  <span className="font-bold">{deliveryFee > 0 ? formatPrice(deliveryFee, lang) : '—'}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-coal-100 pt-2 text-base">
                <span className="font-extrabold">{t('total')}</span>
                <span className="font-extrabold text-brand-700">{formatPrice(total, lang)}</span>
              </div>
              <button onClick={submit} disabled={submitting} className="btn-primary mt-2 w-full py-3.5">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {submitting ? t('submitting') : t('submitOrder')}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
