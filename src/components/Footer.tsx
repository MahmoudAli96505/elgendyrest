import { Phone, Mail, MapPin, Clock } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useSettings } from '@/lib/hooks';

export default function Footer({ navigate }: { navigate: (p: string) => void }) {
  const { lang, t } = useLang();
  const { settings } = useSettings();
  const name = lang === 'ar' ? settings.name_ar : settings.name_en;

  return (
    <footer className="relative mt-16 overflow-hidden pb-24 text-coal-200 md:pb-0" style={{ background: 'linear-gradient(160deg,#241209,#0d0704 60%)' }}>
      <div className="pointer-events-none absolute -top-32 start-1/4 h-64 w-64 rounded-full blur-3xl" style={{ background: 'rgba(245,158,11,.22)' }} />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-3">
        <div>
          <div className="mb-4 flex items-center gap-3">
            <img src={settings.logo_url || '/assets/images/chef-logo.png'} alt={name} className="h-16 w-24 object-contain" />
            <span className="font-display text-xl font-bold text-white">{name}</span>
          </div>
          <p className="text-sm leading-relaxed text-coal-300">
            {lang === 'ar'
              ? settings.description_ar || 'مطعم الجندي - ألذ المأكولات المصرية الأصيلة.'
              : settings.description_en || 'El Gendy Restaurant - authentic Egyptian cuisine.'}
          </p>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-brand-400">{t('contactUs')}</h3>
          <ul className="space-y-3 text-sm">
            {settings.phone && (
              <li>
                <a href={`tel:${settings.phone}`} className="flex items-center gap-2.5 hover:text-brand-300">
                  <Phone className="h-4 w-4 text-brand-400" /> <span dir="ltr">{settings.phone}</span>
                </a>
              </li>
            )}
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`} className="flex items-center gap-2.5 hover:text-brand-300">
                  <Mail className="h-4 w-4 text-brand-400" /> {settings.email}
                </a>
              </li>
            )}
            {(lang === 'ar' ? settings.address_ar : settings.address_en) && (
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
                {lang === 'ar' ? settings.address_ar : settings.address_en}
              </li>
            )}
            {(lang === 'ar' ? settings.hours_ar : settings.hours_en) && (
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
                {lang === 'ar' ? settings.hours_ar : settings.hours_en}
              </li>
            )}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-brand-400">{t('menu')}</h3>
          <ul className="space-y-2 text-sm">
            <li><button onClick={() => navigate('/menu')} className="hover:text-brand-300">{t('ourMenu')}</button></li>
            <li><button onClick={() => navigate('/checkout')} className="hover:text-brand-300">{t('orderNow')}</button></li>
            <li><button onClick={() => navigate('/track')} className="hover:text-brand-300">{t('trackOrder')}</button></li>
            <li className="text-coal-400">{t('deliveryAreasInfo')}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-coal-400">
        ©{' '}{new Date().getFullYear()}{' '}{name} — {t('rightsReserved')}
      </div>
    </footer>
  );
}
