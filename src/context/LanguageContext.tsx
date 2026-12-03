import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Lang, TranslationKey } from '@/i18n/translations';
import { t as translate } from '@/i18n/translations';

interface LangContextValue {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
}

const LangContext = createContext<LangContextValue | null>(null);

function detectLang(): Lang {
  const stored = localStorage.getItem('eg-lang');
  if (stored === 'ar' || stored === 'en') return stored;
  const nav = navigator.language?.toLowerCase() || '';
  if (nav.startsWith('ar')) return 'ar';
  return 'ar'; // Arabic default for any other language
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('eg-lang', l);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const value: LangContextValue = {
    lang,
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    setLang,
    t: (key) => translate(key, lang),
  };

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used within LanguageProvider');
  return ctx;
}
