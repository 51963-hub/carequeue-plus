import { motion } from 'framer-motion';
import { Globe2 } from 'lucide-react';
import { useLang } from '../context/LanguageContext';
import { spring } from '../lib/motion';

/** Liquid Glass pill: globe logo + TH ⇄ EN with a gliding highlight. */
export default function LanguageSwitcher() {
  const { lang, toggle, t } = useLang();
  return (
    <motion.button
      type="button"
      onClick={toggle}
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -1 }}
      transition={spring}
      aria-label={`${t('common.switchLang')}: ${lang === 'th' ? 'English' : 'ไทย'}`}
      className="glass flex h-10 items-center gap-0.5 rounded-full px-1 text-xs font-bold sm:h-11 sm:gap-1 sm:px-1.5"
    >
      <span className="hidden h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-sky-500 text-white shadow-inner sm:grid">
        <Globe2 className="h-4 w-4" aria-hidden />
      </span>
      {['th', 'en'].map((l) => (
        <span key={l} className="relative grid h-8 w-8 place-items-center">
          {lang === l && (
            <motion.span layoutId="lang-pill" transition={spring} className="absolute inset-0 rounded-full border border-white bg-white shadow-[0_2px_10px_rgba(13,148,136,0.18)]" />
          )}
          <span className={`relative z-10 ${lang === l ? 'text-teal-700' : 'text-slate-400'}`}>{l.toUpperCase()}</span>
        </span>
      ))}
    </motion.button>
  );
}
