import { createContext, useContext, useEffect, useState } from 'react';
import { STORAGE } from '@/config/storageKeys.js';
import { load, save } from '@/shared/lib/storage.js';
import { LANGUAGES, RIGHT_TO_LEFT, STRINGS } from './languages.js';

const I18nContext = createContext(null);

/** Holds the chosen language and gives every component t('key') for its text. */
export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = load(STORAGE.language, 'en');
    return LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = RIGHT_TO_LEFT.has(lang) ? 'rtl' : 'ltr';
  }, [lang]);

  function setLang(code) {
    setLangState(code);
    save(STORAGE.language, code);
  }

  // Looks up the text in the chosen language, falls back to English, then fills in {n} / {road}.
  function t(key, vars = {}) {
    const text = STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? ''));
  }

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside LangProvider');
  return ctx;
}
