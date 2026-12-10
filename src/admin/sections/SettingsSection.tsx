import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useAdminData } from '@/admin/useAdminData';
import { adminFetch, callEdgeFunction } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import ImageUpload from '@/admin/components/ImageUpload';
import { FALLBACK_SETTINGS, type RestaurantSettings } from '@/lib/data';

interface Props {
  token: string;
  onLogout: () => void;
}

export default function SettingsSection({ token, onLogout }: Props) {
  const { lang, t } = useLang();
  const { showToast } = useToast();
  const { data, loading, reload } = useAdminData<Record<string, RestaurantSettings & { whatsapp_notify_apikey?: string }>>('/settings', token);
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  const [saving, setSaving] = useState(false);

  // change password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  useEffect(() => {
    if (data?.restaurant) setForm({ ...FALLBACK_SETTINGS, ...data.restaurant, whatsapp_notify_apikey: data.private_notifications?.whatsapp_notify_apikey || data.restaurant.whatsapp_notify_apikey || '' });
  }, [data]);

  const save = async () => {
    if (!form) return;
    setSaving(true);
    try {
      const { whatsapp_notify_apikey, ...publicSettings } = form;
      await adminFetch('/settings', {
        method: 'PUT',
        token,
        body: {
          restaurant: { ...publicSettings, whatsapp_notify_apikey: '' },
          private_notifications: { whatsapp_notify_apikey },
        },
      });
      showToast(t('saved'), 'success');
      reload();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    setChangingPw(true);
    try {
      await callEdgeFunction('admin-auth/change-password', { currentPassword, newPassword }, token);
      showToast(t('passwordChanged'), 'success');
      setTimeout(onLogout, 1200);
    } catch (err) {
      const msg = (err as Error).message;
      showToast(msg === 'weak_password' ? t('passwordTooShort') : msg === 'invalid_credentials' ? t('wrongCurrent') : t('error'), 'error');
    } finally {
      setChangingPw(false);
      setCurrentPassword('');
      setNewPassword('');
    }
  };

  if (loading || !form) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  const set = (patch: Partial<RestaurantSettings>) => setForm({ ...form, ...patch });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-coal-900">{t('settings')}</h1>

      <div className="card space-y-4 p-5">
        <h2 className="text-sm font-extrabold text-coal-900">{t('restaurantName')}</h2>
        <div>
          <label className="label-text">{t('logo')}</label>
          <ImageUpload url={form.logo_url || ''} onChange={(url) => set({ logo_url: url })} token={token} maxSide={512} hint="512×512 px" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">{t('nameAr')}</label>
            <input value={form.name_ar} onChange={(e) => set({ name_ar: e.target.value })} className="input-field" dir="rtl" />
          </div>
          <div>
            <label className="label-text">{t('nameEn')}</label>
            <input value={form.name_en} onChange={(e) => set({ name_en: e.target.value })} className="input-field" dir="ltr" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">{t('description')} ({t('nameAr')})</label>
            <textarea value={form.description_ar} onChange={(e) => set({ description_ar: e.target.value })} className="input-field min-h-20" dir="rtl" />
          </div>
          <div>
            <label className="label-text">{t('description')} ({t('nameEn')})</label>
            <textarea value={form.description_en} onChange={(e) => set({ description_en: e.target.value })} className="input-field min-h-20" dir="ltr" />
          </div>
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <h2 className="text-sm font-extrabold text-coal-900">{t('contactUs')}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-text">{t('phone')}</label>
            <input value={form.phone} onChange={(e) => set({ phone: e.target.value })} className="input-field" dir="ltr" />
          </div>
          <div>
            <label className="label-text">{t('whatsapp')}</label>
            <input value={form.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} className="input-field" dir="ltr" placeholder="+9715XXXXXXXX" />
          </div>
          <div>
            <label className="label-text">{t('email')}</label>
            <input value={form.email} onChange={(e) => set({ email: e.target.value })} className="input-field" dir="ltr" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">{t('address')} ({t('nameAr')})</label>
            <input value={form.address_ar} onChange={(e) => set({ address_ar: e.target.value })} className="input-field" dir="rtl" />
          </div>
          <div>
            <label className="label-text">{t('address')} ({t('nameEn')})</label>
            <input value={form.address_en} onChange={(e) => set({ address_en: e.target.value })} className="input-field" dir="ltr" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">{t('hours')} ({t('nameAr')})</label>
            <input value={form.hours_ar} onChange={(e) => set({ hours_ar: e.target.value })} className="input-field" dir="rtl" />
          </div>
          <div>
            <label className="label-text">{t('hours')} ({t('nameEn')})</label>
            <input value={form.hours_en} onChange={(e) => set({ hours_en: e.target.value })} className="input-field" dir="ltr" />
          </div>
        </div>
      </div>

      <div className="card space-y-3 p-5">
        <h2 className="text-sm font-extrabold text-coal-900">{t('orderNotifications')}</h2>
        <p className="text-xs leading-relaxed text-coal-500">{t('orderNotificationsHint')}</p>
        <div>
          <label className="label-text">{t('whatsappApiKey')}</label>
          <input
            value={form.whatsapp_notify_apikey}
            onChange={(e) => set({ whatsapp_notify_apikey: e.target.value })}
            className="input-field"
            dir="ltr"
            placeholder="123456"
          />
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <h2 className="text-sm font-extrabold text-coal-900">{t('announcement')}</h2>
        <label className="flex items-center gap-2 text-sm font-bold text-coal-700">
          <input type="checkbox" checked={form.announcement_active} onChange={(e) => set({ announcement_active: e.target.checked })} className="h-4 w-4 accent-brand-600" />
          {t('announcementActive')}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <input value={form.announcement_ar} onChange={(e) => set({ announcement_ar: e.target.value })} placeholder={t('nameAr')} className="input-field" dir="rtl" />
          <input value={form.announcement_en} onChange={(e) => set({ announcement_en: e.target.value })} placeholder={t('nameEn')} className="input-field" dir="ltr" />
        </div>
      </div>

      <button onClick={save} disabled={saving} className="btn-primary">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {t('save')}
      </button>

      <div className="card space-y-3 p-5">
        <h2 className="text-sm font-extrabold text-coal-900">{t('changePassword')}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder={t('currentPassword')}
            className="input-field"
            dir="ltr"
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder={t('newPassword')}
            className="input-field"
            dir="ltr"
          />
        </div>
        <button onClick={changePassword} disabled={changingPw || !currentPassword || newPassword.length < 8} className="btn-dark">
          {changingPw ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {t('changePassword')}
        </button>
      </div>
    </div>
  );
}
