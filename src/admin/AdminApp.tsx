import { useEffect, useState } from 'react';
import { Loader2, LogOut, Moon, Sun } from 'lucide-react';
import { useLang, LanguageProvider } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { callEdgeFunction } from '@/lib/supabase';
import { Toaster } from '@/components/Toast';
import Login from '@/admin/Login';
import Dashboard from '@/admin/Dashboard';

const SESSION_KEY = 'eg-admin-token';
const SESSION_USER = 'eg-admin-user';

export function getSessionToken(): string {
  return sessionStorage.getItem(SESSION_KEY) || '';
}

export function adminLogout() {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_USER);
}

function AdminShell({ route, navigate }: { route: string; navigate: (p: string) => void }) {
  const { lang, setLang, t } = useLang();
  const { theme, toggleTheme } = useTheme();
  const [token, setToken] = useState(getSessionToken());
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setChecking(false), 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    document.title = `${t('adminPanel')} | El Gendy`;
  }, [lang]);

  const handleLogin = (newToken: string, username: string) => {
    sessionStorage.setItem(SESSION_KEY, newToken);
    sessionStorage.setItem(SESSION_USER, username);
    setToken(newToken);
    navigate('/admin');
  };

  const handleLogout = () => {
    adminLogout();
    setToken('');
    navigate('/admin/login');
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-coal-950">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if (!token) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-coal-50" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="sticky top-0 z-40 bg-coal-950">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <img src="/assets/images/chef-logo.png" alt={t('adminPanel')} className="h-11 w-16 object-contain" />
            <span className="font-display text-lg font-bold text-white">{t('adminPanel')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="rounded-lg border border-white/15 p-2 text-white hover:border-brand-400"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-bold text-white hover:border-brand-400"
            >
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-600"
            >
              <LogOut className="h-4 w-4" /> {t('logout')}
            </button>
          </div>
        </div>
      </header>
      <Dashboard route={route} navigate={navigate} token={token} onLogout={handleLogout} />
    </div>
  );
}

export default function AdminApp({ route, navigate }: { route: string; navigate: (p: string) => void }) {
  return (
    <LanguageProvider>
      <Toaster>
        <AdminShell route={route} navigate={navigate} />
      </Toaster>
    </LanguageProvider>
  );
}
