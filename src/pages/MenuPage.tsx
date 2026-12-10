import { useMemo, useState } from 'react';
import { Flame, Search, UtensilsCrossed, Plus } from 'lucide-react';
import { Reveal, useTilt } from '@/components/fx';
import { useLang } from '@/context/LanguageContext';
import { useCart, type Product } from '@/context/CartContext';
import { useMenuData } from '@/context/MenuDataContext';
import { formatPrice, placeholderDataUri } from '@/lib/data';
import ProductModal from '@/components/ProductModal';

export function ProductCard({ product, onOpen }: { product: Product; onOpen: (p: Product) => void }) {
  const { lang, t } = useLang();
  const tilt = useTilt<HTMLButtonElement>();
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
      ref={tilt.ref}
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
      onClick={() => product.is_available && onOpen(product)}
      aria-label={`${name} - ${t('tapDish')}`}
      className="card tilt-card group flex h-full w-full flex-col overflow-hidden text-start disabled:opacity-60"
      disabled={!product.is_available}
    >
      <div className="relative h-36 overflow-hidden bg-coal-100 sm:h-44">
        <img
          src={img}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110 group-hover:rotate-1"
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
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full px-2.5 py-1 text-sm font-extrabold" style={{ background: 'color-mix(in srgb,var(--brand) 13%,transparent)', color: 'var(--brand)' }}>{priceLabel}</span>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-90" style={{ background: 'linear-gradient(135deg,var(--brand),var(--brand-2))' }} aria-hidden="true"><Plus className="h-5 w-5" /></span>
          {product.size_options?.length > 0 && (
            <span className="text-[10px] font-bold text-coal-400">
              {product.size_options.length}{' '}{lang === 'ar' ? 'أحجام' : 'sizes'}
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
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-6 md:pb-10">
      <h1 className="mb-1 font-display text-4xl font-bold" style={{ color: 'var(--ink)' }}>{t('ourMenu')}</h1>
      <p className="mb-5 text-sm font-bold" style={{ color: 'var(--ink-3)' }}>{t('tapDish')}</p>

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
      <div className="glass sticky top-[72px] z-30 -mx-2 mb-6 rounded-3xl px-3 py-2.5 shadow-lg">
        <div className="flex gap-2 overflow-x-auto pb-1 thin-scroll">
          <button
            onClick={() => setActiveCat('all')}
            style={activeCat === 'all' ? { background: 'linear-gradient(135deg,var(--brand),var(--brand-2))' } : undefined}
            className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-extrabold transition-all ${
              activeCat === 'all' ? 'text-white shadow-lg' : 'bg-white text-coal-600 shadow-sm hover:bg-coal-50'
            }`}
          >
            {t('allCategories')}
          </button>
          {visibleCats.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCat(cat.id)}
              style={activeCat === cat.id ? { background: 'linear-gradient(135deg,var(--brand),var(--brand-2))' } : undefined}
              className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-extrabold transition-all ${
                activeCat === cat.id ? 'text-white shadow-lg' : 'bg-white text-coal-600 shadow-sm hover:bg-coal-50'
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
            <h2 className="mb-4 flex items-center gap-3 font-display text-3xl font-bold" style={{ color: 'var(--ink)' }}><span className="h-8 w-1.5 rounded-full" style={{ background: 'linear-gradient(180deg,var(--brand),var(--brand-2))' }} />
              {lang === 'ar' ? cat.name_ar : cat.name_en}
            </h2>
            <div className="perspective-shell grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {items.map((p, i) => (
                <Reveal key={p.id} delay={(i % 4) * 70}>
                  <ProductCard product={p} onOpen={setSelected} />
                </Reveal>
              ))}
            </div>
          </section>
        ))
      )}

      {/* mobile floating cart button */}
      {count > 0 && (
        <button
          onClick={() => navigate('/checkout')}
          className="fixed bottom-24 end-4 z-[60] flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-2xl md:hidden"
        >
          {t('checkout')} ({count})
        </button>
      )}

      {selected && <ProductModal product={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
