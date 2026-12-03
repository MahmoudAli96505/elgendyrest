import { useEffect, useState } from 'react';
import { ShoppingBag, Globe, Menu as MenuIcon, X, Phone, Moon, Sun } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { useSettings } from '@/lib/hooks';
import { useTheme } from '@/context/ThemeContext';

interface Props {
  navigate: (p: string) => void;
  route: string;
}

export default function Header({ navigate, route }: Props) {
  const { lang, setLang, t } = useLang();
  const { count } = useCart();
  const { settings } = useSettings();
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { path: '/', label: t('home') },
    { path: '/menu', label: t('menu') },
    { path: '/track', label: t('trackOrder') },
    { path: '/checkout', label: t('checkout') },
  ];

  const name = lang === 'ar' ? settings.name_ar || 'مطعم الجندي' : settings.name_en || 'El Gendy Restaurant';
  const logoSrc = settings.logo_url || '/assets/images/chef-logo.png';

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-coal-950/95 shadow-lg backdrop-blur' : 'bg-coal-950'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5">
        <button onClick={() => navigate('/')} className="flex min-w-0 items-center gap-2 text-start">
          <img src={logoSrc} alt={name} className="h-12 w-[4.8rem] shrink-0 object-contain object-center sm:h-14 sm:w-24" />
          <span className="hidden min-w-0 leading-tight sm:block">
            <span className="block truncate font-display text-lg font-bold text-white">{name}</span>
            <span className="block text-[11px] font-semibold tracking-wide text-brand-400">
              {lang === 'ar' ? 'للمأكولات الشعبية' : 'Authentic Egyptian cuisine'}
            </span>
          </span>
        </button>

        {/* desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
                route === item.path ? 'bg-white/10 text-brand-300' : 'text-coal-100 hover:bg-white/5 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={toggleTheme}
            className="rounded-lg border border-white/15 p-2 text-white transition-colors hover:border-brand-400 hover:text-brand-300"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {/* language switch */}
          <button
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-white transition-colors hover:border-brand-400 hover:text-brand-300"
            aria-label="switch language"
          >
            <Globe className="h-4 w-4" />
            {lang === 'ar' ? 'EN' : 'عربي'}
          </button>

          {/* cart */}
          <button
            onClick={() => navigate('/checkout')}
            className="relative flex items-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-700"
            aria-label={t('cart')}
          >
            <ShoppingBag className="h-5 w-5" />
            <span className="hidden sm:inline">{t('cart')}</span>
            {count > 0 && (
              <span className="absolute -top-1.5 -end-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[11px] font-extrabold text-white">
                {count}
              </span>
            )}
          </button>

          {/* mobile menu toggle */}
          <button
            className="rounded-lg border border-white/15 p-2 text-white md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* mobile nav */}
      {mobileOpen && (
        <nav className="border-t border-white/10 bg-coal-950 px-4 py-3 md:hidden animate-fade-in">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => {
                navigate(item.path);
                setMobileOpen(false);
              }}
              className={`block w-full rounded-lg px-4 py-3 text-start text-sm font-bold ${
                route === item.path ? 'bg-white/10 text-brand-300' : 'text-coal-100'
              }`}
            >
              {item.label}
            </button>
          ))}
          {settings.phone && (
            <a href={`tel:${settings.phone}`} className="mt-2 flex items-center gap-2 rounded-lg bg-white/5 px-4 py-3 text-sm font-bold text-brand-300">
              <Phone className="h-4 w-4" /> {settings.phone}
            </a>
          )}
        </nav>
      )}
    </header>
  );
}
