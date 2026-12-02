import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { translations } from '../i18n/translations';
import { usePersistentState } from '../lib/usePersistentState';
import { KEYS } from '../lib/storage';

const LanguageContext = createContext(null);

function resolve(obj, path) {
  return path.split('.').reduce((acc, k) => (acc == null ? acc : acc[k]), obj);
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = usePersistentState(KEYS.lang, 'th');

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback(
    (key, vars) => {
      let v = resolve(translations[lang], key);
      if (v == null) v = resolve(translations.th, key);
      if (v == null) return key;
      if (typeof v === 'string' && vars) {
        v = v.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
      }
      return v;
    },
    [lang],
  );

  /** pick a {th, en} object */
  const pick = useCallback((obj) => (obj && typeof obj === 'object' ? obj[lang] ?? obj.th : obj), [lang]);

  const toggle = useCallback(() => setLang(lang === 'th' ? 'en' : 'th'), [lang, setLang]);

  const value = useMemo(() => ({ lang, setLang, toggle, t, pick }), [lang, setLang, toggle, t, pick]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLang = () => useContext(LanguageContext);
