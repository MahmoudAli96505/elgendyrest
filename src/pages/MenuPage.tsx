import { useMemo, useState } from 'react';
import { Flame, Search, UtensilsCrossed } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useCart, type Product } from '@/context/CartContext';
import { useMenuData } from '@/context/MenuDataContext';
import { formatPrice, placeholderDataUri } from '@/lib/data';
import ProductModal from '@/components/ProductModal';

export function ProductCard({ product, onOpen }: { product: Product; onOpen: (p: Product) => void }) {
  const { lang, t } = useLang();
  const name = lang === 'ar' ? product.name_ar : product.name_en;
  const img = product.image_url || placeholderDataUri(product.name_en || name);

  const priceLabel = useMemo(() => {
    if (product.size_options?.length) {
      return `${formatPrice(Number(product.size_options[product.size_options.length - 1].price), lang)}`;
    }
    return formatPrice(Number(product.base_price ?? 0), lang);
  }, [product, lang]);

  if (product.is_note) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/60 p-4">
        <p className="flex items-start gap-2 text-sm font-semibold leading-relaxed text-brand-800" dir="auto">
          <UtensilsCrossed className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
          {name}
        </p>
      </div>
    );
  }

  return (
    <button
      onClick={() => product.is_available && onOpen(product)}
      className="tilt-card group flex w-full flex-col overflow-hidden rounded-2xl border border-coal-100 bg-white text-start shadow-sm disabled:opacity-60"
      disabled={!product.is_available}
    >
      <div className="relative h-36 overflow-hidden bg-coal-100">
        <img
          src={img}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {product.is_featured && (
          <span className="absolute top-2 start-2 flex items-center gap-1 rounded-full bg-brand-600 px-2.5 py-1 text-[10px] font-extrabold text-white shadow">
            <Flame className="h-3 w-3" /> {lang === 'ar' ? 'مميز' : 'Featured'}
          </span>
        )}
        {!product.is_available && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-sm font-bold text-white">
            {t('unavailable')}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
        <h3 className="text-sm font-extrabold leading-snug text-coal-900">{name}</h3>
        <div className="flex items-center justify-between">
          <span className="text-sm font-extrabold text-brand-700">{priceLabel}</span>
          {product.size_options?.length > 0 && (
            <span className="text-[10px] font-bold text-coal-400">
              {product.size_options.length} {lang === 'ar' ? 'أحجام' : 'sizes'}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

export default function MenuPage({ navigate }: { navigate: (p: string) => void }) {
  const { lang, t } = useLang();
  const { categories, products, loading, error, reload } = useMenuData();
  const { count } = useCart();
  const [activeCat, setActiveCat] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Product | null>(null);

  const visibleCats = categories.filter((c) => c.is_active);

  const filtered = useMemo(() => {
    let list = products;
    if (activeCat !== 'all') list = list.filter((p) => p.category_id === activeCat);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name_ar.toLowerCase().includes(q) ||
          p.name_en.toLowerCase().includes(q) ||
          p.description_ar.toLowerCase().includes(q) ||
          p.description_en.toLowerCase().includes(q)
      );
    }
    return list;
  }, [products, activeCat, query]);

  const grouped = useMemo(() => {
    return visibleCats
      .map((cat) => ({ cat, items: filtered.filter((p) => p.category_id === cat.id) }))
      .filter((g) => g.items.length > 0);
  }, [visibleCats, filtered]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-2xl bg-coal-100" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-center">
        <p className="text-coal-500">{t('error')}</p>
        <button onClick={reload} className="btn-primary">{t('retry')}</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-5 font-display text-3xl font-bold text-coal-900">{t('ourMenu')}</h1>

      {/* search */}
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute top-1/2 start-4 h-4 w-4 -translate-y-1/2 text-coal-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('searchPlaceholder')}
          className="input-field ps-11"
          dir="auto"
        />
      </div>

      {/* category chips */}
      <div className="sticky top-[64px] z-30 -mx-4 mb-6 bg-cream/95 px-4 py-2 backdrop-blur">
        <div className="flex gap-2 overflow-x-auto pb-1 thin-scroll">
          <button
            onClick={() => setActiveCat('all')}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-extrabold transition-all ${
              activeCat === 'all' ? 'bg-coal-900 text-white' : 'bg-white text-coal-600 shadow-sm hover:bg-coal-50'
            }`}
          >
            {t('allCategories')}
          </button>
          {visibleCats.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCat(cat.id)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-extrabold transition-all ${
                activeCat === cat.id ? 'bg-coal-900 text-white' : 'bg-white text-coal-600 shadow-sm hover:bg-coal-50'
              }`}
            >
              {lang === 'ar' ? cat.name_ar : cat.name_en}
            </button>
          ))}
        </div>
      </div>

      {/* items */}
      {grouped.length === 0 ? (
        <div className="py-20 text-center text-coal-400">
          <Search className="mx-auto mb-3 h-10 w-10 text-coal-200" />
          {t('notFound')}
        </div>
      ) : (
        grouped.map(({ cat, items }) => (
          <section key={cat.id} className="mb-10">
            <h2 className="mb-4 font-display text-2xl font-bold text-coal-900">
              {lang === 'ar' ? cat.name_ar : cat.name_en}
            </h2>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} onOpen={setSelected} />
              ))}
            </div>
          </section>
        ))
      )}

      {/* mobile floating cart button */}
      {count > 0 && (
        <button
          onClick={() => navigate('/checkout')}
          className="fixed bottom-20 end-4 z-[60] flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-2xl sm:hidden"
        >
          {t('checkout')} ({count})
        </button>
      )}

      {selected && <ProductModal product={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
