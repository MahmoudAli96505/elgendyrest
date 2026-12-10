import { useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useAdminData } from '@/admin/useAdminData';
import { adminFetch } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { formatPrice } from '@/lib/data';
import type { DeliveryArea } from '@/context/CartContext';

interface Props {
  token: string;
}

interface DeliverySettingsRow {
  min_order: number;
  free_delivery_threshold: number;
  delivery_enabled: boolean;
  pickup_enabled: boolean;
}

export default function DeliverySection({ token }: Props) {
  const { lang, t } = useLang();
  const { showToast } = useToast();
  const { data: areas, loading, reload } = useAdminData<DeliveryArea[]>('/delivery-areas', token);
  const { data: settings, reload: reloadSettings } = useAdminData<Record<string, DeliverySettingsRow>>('/settings', token);
  const [savingSettings, setSavingSettings] = useState(false);
  const [newArea, setNewArea] = useState({ emirate: 'ajman' as 'ajman' | 'sharjah', name_ar: '', fee: 0 });

  const delivery = settings?.delivery;
  const ajman = (areas || []).filter((a) => a.emirate === 'ajman');
  const sharjah = (areas || []).filter((a) => a.emirate === 'sharjah');

  const updateArea = async (a: DeliveryArea, patch: Partial<DeliveryArea>) => {
    try {
      await adminFetch(`/delivery-areas?id=${a.id}`, { method: 'PUT', token, body: patch });
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const removeArea = async (a: DeliveryArea) => {
    try {
      await adminFetch(`/delivery-areas?id=${a.id}`, { method: 'DELETE', token });
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const addArea = async () => {
    if (!newArea.name_ar.trim()) return;
    try {
      await adminFetch('/delivery-areas', {
        method: 'POST',
        token,
        body: { ...newArea, name_ar: newArea.name_ar.trim(), sort_order: 999 },
      });
      setNewArea({ emirate: newArea.emirate, name_ar: '', fee: 0 });
      showToast(t('saved'), 'success');
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const saveSettings = async () => {
    if (!delivery) return;
    setSavingSettings(true);
    try {
      await adminFetch('/settings', { method: 'PUT', token, body: { delivery } });
      showToast(t('saved'), 'success');
      reloadSettings();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  const AreaList = ({ list, title }: { list: DeliveryArea[]; title: string }) => (
    <div className="card overflow-hidden">
      <h3 className="border-b border-coal-100 bg-coal-50 px-4 py-3 text-xs font-extrabold text-coal-700">{title}</h3>
      <div className="max-h-96 divide-y divide-coal-50 overflow-y-auto thin-scroll">
        {list.map((a) => (
          <div key={a.id} className="flex items-center gap-2 px-4 py-2.5">
            <input
              defaultValue={a.name_ar}
              onBlur={(e) => e.target.value !== a.name_ar && updateArea(a, { name_ar: e.target.value })}
              className="input-field flex-1 py-1.5 text-xs"
              dir="rtl"
            />
            <input
              type="number"
              step="0.5"
              min="0"
              defaultValue={Number(a.fee)}
              onBlur={(e) => Number(e.target.value) !== Number(a.fee) && updateArea(a, { fee: Number(e.target.value) })}
              className="input-field w-20 py-1.5 text-xs"
              dir="ltr"
            />
            <span className="w-16 shrink-0 text-end text-[10px] font-bold text-coal-400">{formatPrice(Number(a.fee), lang)}</span>
            <label className="shrink-0">
              <input
                type="checkbox"
                checked={a.is_active}
                onChange={(e) => updateArea(a, { is_active: e.target.checked })}
                className="h-4 w-4 accent-emerald-600"
                title={t('active')}
              />
            </label>
            <button onClick={() => removeArea(a)} className="shrink-0 rounded-lg p-1.5 text-coal-300 hover:bg-red-50 hover:text-red-500" aria-label={t('delete')}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {list.length === 0 && <p className="p-6 text-center text-xs text-coal-400">—</p>}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-coal-900">{t('deliverySetup')}</h1>

      {/* global settings */}
      {delivery && (
        <div className="card p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex items-center gap-2 text-sm font-bold text-coal-700">
              <input
                type="checkbox"
                checked={!!delivery.delivery_enabled}
                onChange={(e) => { Object.assign(delivery, { delivery_enabled: e.target.checked }); reloadSettings(); }}
                className="h-4 w-4 accent-brand-600"
              />
              {t('deliveryEnabled')}
            </label>
            <label className="flex items-center gap-2 text-sm font-bold text-coal-700">
              <input
                type="checkbox"
                checked={!!delivery.pickup_enabled}
                onChange={(e) => { Object.assign(delivery, { pickup_enabled: e.target.checked }); reloadSettings(); }}
                className="h-4 w-4 accent-brand-600"
              />
              {t('pickupEnabled')}
            </label>
            <div>
              <label className="label-text">{t('minOrder')} <span className="font-semibold text-coal-400">({t('zeroMeansOff')})</span></label>
              <input
                type="number"
                min="0"
                value={delivery.min_order ?? 0}
                onChange={(e) => { Object.assign(delivery, { min_order: Number(e.target.value) }); }}
                onBlur={saveSettings}
                className="input-field py-2"
                dir="ltr"
              />
            </div>
            <div>
              <label className="label-text">{t('freeThreshold')} <span className="font-semibold text-coal-400">({t('zeroMeansOff')})</span></label>
              <input
                type="number"
                min="0"
                value={delivery.free_delivery_threshold ?? 0}
                onChange={(e) => { Object.assign(delivery, { free_delivery_threshold: Number(e.target.value) }); }}
                onBlur={saveSettings}
                className="input-field py-2"
                dir="ltr"
              />
            </div>
          </div>
        </div>
      )}

      {/* add area */}
      <div className="card p-5">
        <p className="mb-3 text-xs font-extrabold text-coal-700">{t('addArea')}</p>
        <div className="grid gap-3 sm:grid-cols-[180px_1fr_120px_auto]">
          <select
            value={newArea.emirate}
            onChange={(e) => setNewArea({ ...newArea, emirate: e.target.value as 'ajman' | 'sharjah' })}
            className="input-field py-2"
          >
            <option value="ajman">{t('emirateAjman')}</option>
            <option value="sharjah">{t('emirateSharjah')}</option>
          </select>
          <input
            value={newArea.name_ar}
            onChange={(e) => setNewArea({ ...newArea, name_ar: e.target.value })}
            placeholder={t('nameAr')}
            className="input-field py-2"
            dir="rtl"
          />
          <input
            type="number"
            min="0"
            value={newArea.fee || ''}
            onChange={(e) => setNewArea({ ...newArea, fee: Number(e.target.value) })}
            placeholder={t('fee')}
            className="input-field py-2"
            dir="ltr"
          />
          <button onClick={addArea} disabled={!newArea.name_ar.trim()} className="btn-primary px-4 py-2 text-xs">
            <Plus className="h-4 w-4" /> {t('add')}
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <AreaList list={ajman} title={t('ajmanAreas')} />
        <AreaList list={sharjah} title={t('sharjahAreas')} />
      </div>
    </div>
  );
}
