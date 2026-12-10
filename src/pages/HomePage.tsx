import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Flame, ArrowLeft, ArrowRight, UtensilsCrossed, MapPin, Phone, Sparkles, MousePointerClick, ShoppingBasket, BadgeCheck, Leaf, Zap } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useCart, type Product } from '@/context/CartContext';
import { useMenuData } from '@/context/MenuDataContext';
import { useSettings } from '@/lib/hooks';
import { ProductCard } from '@/pages/MenuPage';
import ProductModal from '@/components/ProductModal';
import { Reveal } from '@/components/fx';

export default function HomePage({ navigate }: { navigate: (p: string) => void }) {
  const { lang, t } = useLang();
  const { categories, products, loading } = useMenuData();
  const { settings, deliverySettings } = useSettings();
  const { count } = useCart();
  const [selected, setSelected] = useState<Product | null>(null);
  const heroRef = useRef<HTMLDivElement>(null);

  const featured = products.filter((p) => p.is_featured && p.is_available && !p.is_note).slice(0, 8);
  const heroDishes = featured.filter((p) => p.image_url).slice(0, 3);
  const visibleCats = categories.filter((c) => c.is_active);
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const name = lang === 'ar' ? settings.name_ar : settings.name_en;
  const description = lang === 'ar' ? settings.description_ar : settings.description_en;
  const announcement = lang === 'ar' ? settings.announcement_ar : settings.announcement_en;

  const onHeroMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = heroRef.current;
    if (!el || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', String((e.clientX - r.left) / r.width - 0.5));
    el.style.setProperty('--my', String((e.clientY - r.top) / r.height - 0.5));
  };

  const steps = [
    { Icon: MousePointerClick, title: t('step1Title'), desc: t('step1Desc') },
    { Icon: ShoppingBasket, title: t('step2Title'), desc: t('step2Desc') },
    { Icon: BadgeCheck, title: t('step3Title'), desc: t('step3Desc') },
  ];

  return (
    <main className="pb-24 md:pb-0">
      {settings.announcement_active && announcement && (
        <div className="mx-3 mt-3 rounded-2xl px-4 py-3 text-center text-sm font-extrabold text-white shadow-lg sm:mx-auto sm:max-w-3xl"
          style={{ background: 'linear-gradient(92deg,var(--accent),#0d9488)' }} dir="auto">
          {announcement}
        </div>
      )}

      {/* ---------- Hero: layered 3D scene ---------- */}
      <section className="relative overflow-hidden">
        <div ref={heroRef} onPointerMove={onHeroMove}
          className="perspective-shell relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-10 md:grid-cols-2 md:pb-20 md:pt-16"
          style={{ '--mx': 0, '--my': 0 } as CSSProperties}>
          <div className="pointer-events-none absolute -top-24 start-1/3 h-72 w-72 rounded-full blur-3xl"
            style={{ background: 'color-mix(in srgb,var(--brand-2) 35%,transparent)' }} />
          <div className="pointer-events-none absolute bottom-0 end-0 h-64 w-64 rounded-full blur-3xl"
            style={{ background: 'color-mix(in srgb,var(--accent) 25%,transparent)' }} />

          <div className="relative text-center md:text-start">
            <span className="chip animate-fade-up"><Sparkles className="h-4 w-4" style={{ color: 'var(--brand)' }} />{t('heroBadge')}</span>
            <h1 className="mt-5 font-display text-5xl font-bold leading-[1.15] animate-fade-up md:text-7xl" style={{ animationDelay: '80ms', color: 'var(--ink)' }}>
              {name}
              <span className="gradient-text block text-3xl leading-snug md:text-5xl">
                {lang === 'ar' ? 'طعم مصر… على أصوله' : 'The true taste of Egypt'}
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed animate-fade-up md:mx-0 md:text-lg"
              style={{ animationDelay: '160ms', color: 'var(--ink-2)' }} dir="auto">
              {description || (lang === 'ar' ? 'ألذ المأكولات المصرية الأصيلة في الإمارات' : 'Authentic Egyptian cuisine in the UAE')}
            </p>
            <p className="mt-2 text-sm font-bold animate-fade-up" style={{ animationDelay: '200ms', color: 'var(--ink-3)' }}>{t('heroHint')}</p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 animate-fade-up md:justify-start" style={{ animationDelay: '260ms' }}>
              <button onClick={() => navigate('/menu')} className="btn-primary px-8 text-base">
                <UtensilsCrossed className="h-5 w-5" />{t('viewMenu')}
              </button>
              {deliverySettings.delivery_enabled && (
                <button onClick={() => navigate('/checkout')} className="btn-secondary px-8 text-base">{t('orderNow')}</button>
              )}
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-2 animate-fade-up md:justify-start" style={{ animationDelay: '340ms' }}>
              <span className="chip"><MapPin className="h-4 w-4" style={{ color: 'var(--brand)' }} />{t('deliveryAreasInfo')}</span>
              <span className="chip"><Leaf className="h-4 w-4 text-emerald-500" />{t('freshDaily')}</span>
              <span className="chip"><Zap className="h-4 w-4" style={{ color: 'var(--gold)' }} />{t('easyOrder')}</span>
              {settings.phone && (
                <a href={`tel:${settings.phone}`} className="chip transition-transform hover:scale-105">
                  <Phone className="h-4 w-4" style={{ color: 'var(--brand)' }} /><span dir="ltr">{settings.phone}</span>
                </a>
              )}
            </div>
          </div>

          {/* 3D dish stage */}
          <div className="relative mx-auto aspect-square w-full max-w-[430px] animate-fade-up" style={{ animationDelay: '180ms' }} aria-hidden="true">
            <div className="absolute inset-6 rounded-full border-2 border-dashed animate-spin-slow"
              style={{ borderColor: 'color-mix(in srgb,var(--brand) 35%,transparent)' }} />
            <div className="absolute inset-0 rounded-full blur-2xl"
              style={{ background: 'radial-gradient(circle,color-mix(in srgb,var(--brand-2) 32%,transparent),transparent 65%)' }} />
            <div className="absolute inset-[13%] overflow-hidden rounded-full shadow-2xl ring-8 ring-white/40"
              style={{
                transform: 'translate3d(calc(var(--mx) * 14px),calc(var(--my) * 14px),0) rotateX(calc(var(--my) * -6deg)) rotateY(calc(var(--mx) * 8deg))',
                transition: 'transform .35s ease-out',
              }}>
              <img src={heroDishes[0]?.image_url || 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=1000'}
                alt="" className="h-full w-full scale-110 object-cover" />
              <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg,transparent 55%,rgba(20,8,0,.45))' }} />
            </div>
            <div className="steam absolute left-1/2 top-[4%] flex -translate-x-1/2 gap-3"><span /><span /><span /></div>
            <img src={settings.logo_url || '/assets/images/chef-logo.png'} alt=""
              className="glass absolute -bottom-2 start-1/2 w-36 -translate-x-1/2 rounded-3xl bg-coal-950/90 object-contain p-2 shadow-2xl md:w-44"
              style={{ transform: 'translateX(-50%) translate3d(calc(var(--mx) * -18px),calc(var(--my) * -12px),60px)' }} />
            {heroDishes.slice(1).map((p, i) => (
              <img key={p.id} src={p.image_url || ''} alt="" loading="lazy"
                className={`animate-floaty absolute h-20 w-20 rounded-full object-cover shadow-2xl ring-4 ring-white/60 md:h-24 md:w-24 ${i === 0 ? 'start-0 top-[16%]' : 'end-0 top-[52%]'}`}
                style={{ '--rot': i === 0 ? '-6deg' : '6deg', animationDelay: `${i * 1.4}s` } as CSSProperties} />
            ))}
            <span className="chip animate-floaty absolute end-[6%] top-[6%] shadow-xl" style={{ '--rot': '3deg' } as CSSProperties}>
              <Flame className="h-4 w-4" style={{ color: 'var(--brand)' }} />{t('featured')}
            </span>
          </div>
        </div>
      </section>

      {/* ---------- How to order: 3 obvious steps ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-6">
        <Reveal>
          <h2 className="text-center font-display text-3xl font-bold md:text-4xl" style={{ color: 'var(--ink)' }}>{t('howTitle')}</h2>
        </Reveal>
        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          {steps.map(({ Icon, title, desc }, i) => (
            <Reveal key={title} delay={i * 120}>
              <div className="card tilt-card group h-full p-6 text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-[1.3rem] text-white shadow-xl transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110"
                  style={{ background: 'linear-gradient(140deg,var(--brand),var(--brand-2))', boxShadow: 'var(--glow)', transform: 'translateZ(34px)' }}>
                  <Icon className="h-8 w-8" />
                </span>
                <span className="gradient-text mt-4 block font-display text-4xl font-bold">{i + 1}</span>
                <h3 className="mt-1 text-lg font-extrabold" style={{ color: 'var(--ink)' }}>{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--ink-3)' }}>{desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- Featured ---------- */}
      {!loading && featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10">
          <Reveal>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-3xl font-bold md:text-4xl" style={{ color: 'var(--ink)' }}>
                  <Flame className="h-7 w-7" style={{ color: 'var(--brand)' }} />{t('featured')}
                </h2>
                <p className="mt-1 text-sm font-bold" style={{ color: 'var(--ink-3)' }}>{t('featuredHint')} · {t('tapDish')}</p>
              </div>
              <button onClick={() => navigate('/menu')}
                className="btn-secondary !min-h-[44px] px-5">
                {t('viewMenu')}<ArrowIcon className="h-4 w-4" />
              </button>
            </div>
          </Reveal>
          <div className="perspective-shell grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {featured.map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 90}>
                <ProductCard product={p} onOpen={setSelected} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Categories ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-8">
        <Reveal>
          <h2 className="font-display text-3xl font-bold md:text-4xl" style={{ color: 'var(--ink)' }}>{t('menu')}</h2>
          <p className="mt-1 text-sm font-bold" style={{ color: 'var(--ink-3)' }}>{t('categoriesHint')}</p>
        </Reveal>
        {loading ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-3xl bg-coal-100" />)}
          </div>
        ) : (
          <div className="perspective-shell mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {visibleCats.map((cat, i) => {
              const catProducts = products.filter((p) => p.category_id === cat.id && !p.is_note);
              const img = catProducts.find((p) => p.image_url)?.image_url;
              return (
                <Reveal key={cat.id} delay={(i % 4) * 80}>
                  <button onClick={() => navigate('/menu')}
                    className="card tilt-card group flex w-full items-center gap-3 p-4 text-start">
                    <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl shadow-md transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3"
                      style={{ background: 'linear-gradient(140deg,#2b1a10,#120b07)', transform: 'translateZ(26px)' }}>
                      {img
                        ? <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
                        : <UtensilsCrossed className="h-6 w-6" style={{ color: 'var(--brand-2)' }} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-base font-extrabold" style={{ color: 'var(--ink)' }}>
                        {lang === 'ar' ? cat.name_ar : cat.name_en}
                      </span>
                      <span className="block text-xs font-bold" style={{ color: 'var(--ink-3)' }}>
                        {catProducts.length} {t('items')}
                      </span>
                    </span>
                    <ArrowIcon className="ms-auto h-5 w-5 shrink-0 opacity-0 transition-all duration-300 group-hover:opacity-100" style={{ color: 'var(--brand)' }} />
                  </button>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>

      {count > 0 && (
        <button onClick={() => navigate('/checkout')}
          className="fixed bottom-24 end-4 z-[60] hidden items-center gap-2 rounded-full px-6 py-4 text-sm font-extrabold text-white shadow-2xl transition-transform hover:scale-105 md:flex"
          style={{ background: 'linear-gradient(135deg,var(--accent),#0d9488)' }}>
          {t('checkout')} · {count} {t('items')}
        </button>
      )}

      {selected && <ProductModal product={selected} onClose={() => setSelected(null)} />}
    </main>
  );
}
