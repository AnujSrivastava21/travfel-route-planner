import { createContext, useContext, useEffect, useState } from 'react';
import { load, save } from '../utils/storage.js';
import { LANGUAGES, STRINGS } from './strings.js';
import './i18n.css';

const KEY_LANG = 'trp.lang'; // the language the user chose, kept on this device
const RIGHT_TO_LEFT = new Set(['ur']);
const I18nContext = createContext(null);

/** Holds the chosen language and gives every component t('key') for its text. */
export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = load(KEY_LANG, 'en');
    return LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = RIGHT_TO_LEFT.has(lang) ? 'rtl' : 'ltr';
  }, [lang]);

  function setLang(code) {
    setLangState(code);
    save(KEY_LANG, code);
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
