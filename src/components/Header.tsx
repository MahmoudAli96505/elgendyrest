import { useEffect, useState } from 'react';
import { ShoppingBag, Globe, Phone, Moon, Sun, Home, UtensilsCrossed, PackageSearch } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { useSettings } from '@/lib/hooks';
import { useTheme } from '@/context/ThemeContext';

interface Props { navigate: (p: string) => void; route: string; }

export default function Header({ navigate, route }: Props) {
  const { lang, setLang, t } = useLang();
  const { count } = useCart();
  const { settings } = useSettings();
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { path: '/', label: t('home'), Icon: Home },
    { path: '/menu', label: t('menu'), Icon: UtensilsCrossed },
    { path: '/track', label: t('trackOrder'), Icon: PackageSearch },
    { path: '/checkout', label: t('cart'), Icon: ShoppingBag },
  ];
  const name = lang === 'ar' ? settings.name_ar || 'مطعم الجندي' : settings.name_en || 'El Gendy Restaurant';
  const logoSrc = settings.logo_url || '/assets/images/chef-logo.png';
  const isActive = (p: string) => (p === '/' ? route === '/' || route === '' : route.startsWith(p));
  const activeStyle = { background: 'linear-gradient(135deg,var(--brand),var(--brand-2))', color: '#fff', boxShadow: 'var(--glow)' } as const;

  return (
    <>
      <header className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? 'glass shadow-[0_16px_40px_-24px_rgba(80,40,0,.45)]' : ''}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-4">
          <button onClick={() => navigate('/')} className="flex min-w-0 items-center gap-2 text-start" aria-label={name}>
            <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-coal-950 shadow-lg ring-1 ring-white/20 sm:h-14 sm:w-14">
              <img src={logoSrc} alt="" className="h-full w-full object-contain p-1" />
            </span>
            <span className="hidden min-w-0 leading-tight min-[420px]:block">
              <span className="block truncate font-display text-lg font-bold" style={{ color: 'var(--ink)' }}>{name}</span>
              <span className="block text-[11px] font-extrabold tracking-wide" style={{ color: 'var(--brand)' }}>
                {lang === 'ar' ? 'للمأكولات الشعبية المصرية' : 'Authentic Egyptian cuisine'}
              </span>
            </span>
          </button>

          <nav className="glass hidden items-center gap-1 rounded-full p-1.5 md:flex" aria-label="main">
            {navItems.map(({ path, label }) => (
              <button key={path} onClick={() => navigate(path)}
                className="rounded-full px-4 py-2 text-sm font-extrabold transition-all duration-300"
                style={isActive(path) ? activeStyle : { color: 'var(--ink-2)' }}>
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {settings.phone && (
              <a href={`tel:${settings.phone}`} className="glass hidden h-11 w-11 place-items-center rounded-full transition-transform hover:scale-105 lg:grid"
                style={{ color: 'var(--brand)' }} aria-label={t('callUs')}>
                <Phone className="h-5 w-5" />
              </a>
            )}
            <button onClick={toggleTheme}
              className="glass grid h-11 w-11 place-items-center rounded-full transition-transform hover:scale-105 active:scale-95"
              style={{ color: 'var(--brand)' }}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
              <span key={theme} className="animate-pop grid place-items-center">
                {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </span>
            </button>
            <button onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="glass flex h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-extrabold transition-transform hover:scale-105 active:scale-95"
              style={{ color: 'var(--ink)' }} aria-label="switch language">
              <Globe className="h-4 w-4" style={{ color: 'var(--brand)' }} />
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
            <button onClick={() => navigate('/checkout')}
              className="relative flex h-11 items-center gap-2 rounded-full px-4 text-sm font-extrabold text-white transition-transform hover:scale-105 active:scale-95"
              style={activeStyle} aria-label={t('cart')}>
              <ShoppingBag className="h-5 w-5" />
              <span className="hidden sm:inline">{t('cart')}</span>
              {count > 0 && (
                <span key={count} className="animate-pop absolute -top-1.5 -end-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-emerald-500 px-1 text-xs font-extrabold text-white ring-2 ring-white/70">{count}</span>
              )}
            </button>
          </div>
        </div>
      </header>

      <nav className="glass fixed inset-x-3 bottom-3 z-[70] grid grid-cols-4 rounded-[1.6rem] p-1.5 shadow-2xl md:hidden"
        style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }} aria-label="mobile">
        {navItems.map(({ path, label, Icon }) => {
          const active = isActive(path);
          return (
            <button key={path} onClick={() => navigate(path)}
              className="relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[1.2rem] text-[11px] font-extrabold transition-all duration-300"
              style={active ? activeStyle : { color: 'var(--ink-2)' }}
              aria-current={active ? 'page' : undefined}>
              <Icon className="h-5 w-5" />
              {label}
              {path === '/checkout' && count > 0 && (
                <span className="absolute end-2 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-extrabold text-white">{count}</span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
