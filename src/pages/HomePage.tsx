import { useState } from 'react';
import { Flame, ArrowLeft, ArrowRight, UtensilsCrossed, MapPin, Phone } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useCart, type Product } from '@/context/CartContext';
import { useMenuData } from '@/context/MenuDataContext';
import { useSettings } from '@/lib/hooks';
import { formatPrice, placeholderDataUri } from '@/lib/data';
import { ProductCard } from '@/pages/MenuPage';
import ProductModal from '@/components/ProductModal';

export default function HomePage({ navigate }: { navigate: (p: string) => void }) {
  const { lang, t } = useLang();
  const { categories, products, loading } = useMenuData();
  const { settings, deliverySettings } = useSettings();
  const { count } = useCart();
  const [selected, setSelected] = useState<Product | null>(null);

  const featured = products.filter((p) => p.is_featured && p.is_available && !p.is_note).slice(0, 8);
  const visibleCats = categories.filter((c) => c.is_active);
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const name = lang === 'ar' ? settings.name_ar : settings.name_en;
  const description = lang === 'ar' ? settings.description_ar : settings.description_en;

  return (
    <main>
      {/* announcement */}
      {settings.announcement_active && (lang === 'ar' ? settings.announcement_ar : settings.announcement_en) && (
        <div className="bg-emerald-600 px-4 py-2.5 text-center text-sm font-bold text-white" dir="auto">
          {lang === 'ar' ? settings.announcement_ar : settings.announcement_en}
        </div>
      )}

      {/* hero */}
      <section className="relative overflow-hidden bg-coal-950">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "url('https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=1600')",
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-coal-950/70 via-coal-950/85 to-coal-950" />
        <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-20 text-center md:py-28">
          <img
            src={settings.logo_url || '/assets/images/chef-logo.png'}
            alt={name}
            className="h-32 w-52 object-contain drop-shadow-[0_18px_18px_rgba(0,0,0,0.4)] animate-fade-up md:h-44 md:w-72"
          />
          <h1 className="max-w-2xl font-display text-4xl font-bold leading-tight text-white animate-fade-up md:text-6xl" style={{ animationDelay: '80ms' }}>
            {name}
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-coal-200 animate-fade-up md:text-lg" style={{ animationDelay: '160ms' }} dir="auto">
            {description || (lang === 'ar' ? 'ألذ المأكولات المصرية الأصيلة في الإمارات' : 'Authentic Egyptian cuisine in the UAE')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 animate-fade-up" style={{ animationDelay: '240ms' }}>
            <button onClick={() => navigate('/menu')} className="btn-primary px-8 py-3.5 text-base">
              {t('viewMenu')}
            </button>
            {deliverySettings.delivery_enabled && (
              <button onClick={() => navigate('/checkout')} className="btn-secondary border-white/20 bg-white/10 px-8 py-3.5 text-base text-white hover:bg-white/15">
                {t('orderNow')}
              </button>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-coal-300">
            <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5">
              <MapPin className="h-3.5 w-3.5 text-brand-400" /> {t('deliveryAreasInfo')}
            </span>
            {settings.phone && (
              <a href={`tel:${settings.phone}`} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 hover:text-white">
                <Phone className="h-3.5 w-3.5 text-brand-400" /> <span dir="ltr">{settings.phone}</span>
              </a>
            )}
          </div>
        </div>
      </section>

      {/* featured */}
      {!loading && featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-coal-900 md:text-3xl">
              <Flame className="h-6 w-6 text-brand-600" /> {t('featured')}
            </h2>
            <button onClick={() => navigate('/menu')} className="flex items-center gap-1 text-sm font-bold text-brand-700 hover:gap-2 transition-all">
              {t('viewMenu')} <ArrowIcon className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} onOpen={setSelected} />
            ))}
          </div>
        </section>
      )}

      {/* categories */}
      <section className="mx-auto max-w-7xl px-4 py-8">
        <h2 className="mb-6 font-display text-2xl font-bold text-coal-900 md:text-3xl">{t('menu')}</h2>
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-coal-100" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {visibleCats.map((cat) => {
              const catProducts = products.filter((p) => p.category_id === cat.id && !p.is_note);
              const img = catProducts.find((p) => p.image_url)?.image_url;
              return (
                <button
                  key={cat.id}
                  onClick={() => navigate('/menu')}
                  className="tilt-card group flex items-center gap-3 rounded-2xl border border-coal-100 bg-white p-4 text-start shadow-sm transition-all"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-coal-900">
                    {img ? (
                      <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <UtensilsCrossed className="h-5 w-5 text-brand-400" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-extrabold text-coal-900">
                      {lang === 'ar' ? cat.name_ar : cat.name_en}
                    </span>
                    <span className="block text-xs font-semibold text-coal-400">
                      {catProducts.length} {t('items')}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {count > 0 && (
        <button
          onClick={() => navigate('/checkout')}
          className="fixed bottom-4 end-4 z-[60] flex items-center gap-2 rounded-full bg-brand-600 px-5 py-3.5 text-sm font-bold text-white shadow-2xl transition-transform hover:scale-105"
        >
          {t('checkout')} · {count} {t('items')}
        </button>
      )}

      {selected && <ProductModal product={selected} onClose={() => setSelected(null)} />}
    </main>
  );
}
