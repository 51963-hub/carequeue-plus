import { AnimatePresence, motion } from 'framer-motion';
import { useLang } from '../context/LanguageContext';
import { cx } from '../lib/utils';

const blurOut = { opacity: 0, filter: 'blur(8px)', y: -4, scale: 0.98 };
const blurIn = { opacity: 0, filter: 'blur(8px)', y: 4, scale: 0.98 };
const shown = { opacity: 1, filter: 'blur(0px)', y: 0, scale: 1 };

/**
 * Text Dissolve Effect: the old text blurs away while the new text condenses in.
 * Both layers share one grid cell so the swap never shifts surrounding layout.
 */
export function DissolveText({ text, className }) {
  return (
    <span className={cx('inline-grid', className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={text}
          initial={blurIn}
          animate={shown}
          exit={blurOut}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="[grid-area:1/1]"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Shorthand: <T k="login.cardTitle" vars={{ name }} /> */
export function T({ k, vars, className }) {
  const { t } = useLang();
  return <DissolveText text={t(k, vars)} className={className} />;
}

export default DissolveText;
