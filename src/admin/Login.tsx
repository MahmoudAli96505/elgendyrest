import { useState } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { callEdgeFunction } from '@/lib/supabase';


interface Props {
  onLogin: (token: string, username: string) => void;
}

export default function Login({ onLogin }: Props) {
  const { lang, t } = useLang();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await callEdgeFunction<{ token: string; username: string }>('admin-auth/login', {
        username,
        password,
      });
      onLogin(res.token, res.username);
    } catch (err) {
      const code = (err as Error).message;
      if (code === 'rate_limited') setError(t('rateLimited'));
      else setError(t('invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-coal-950 px-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <img src="/assets/images/chef-logo.png" alt="El Gendy Restaurant" className="h-28 w-40 object-contain" />
          <h1 className="font-display text-2xl font-bold text-coal-900">{t('adminPanel')}</h1>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label-text">{t('username')}</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input-field"
              dir="ltr"
              autoComplete="username"
            />
          </div>
          <div>
            <label className="label-text">{t('password')}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              dir="ltr"
              autoComplete="current-password"
            />
          </div>
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600" dir="auto">
              {error}
            </p>
          )}
          <button type="submit" disabled={loading || !username || !password} className="btn-dark w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {loading ? t('signingIn') : t('signIn')}
          </button>
        </form>
      </div>
    </div>
  );
}
