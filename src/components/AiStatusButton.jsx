import { motion } from 'framer-motion';
import { Cpu, Loader2 } from 'lucide-react';
import { useAi } from '../context/AiContext';
import { useLang } from '../context/LanguageContext';
import { DissolveText } from './DissolveText';
import { spring } from '../lib/motion';
import { cx } from '../lib/utils';

export const aiTone = {
  pending: { dot: 'bg-amber-400', ring: 'ring-amber-200', text: 'text-amber-700', bg: 'bg-amber-50/90 border-amber-200', pulse: true },
  loading: { dot: 'bg-sky-500', ring: 'ring-sky-200', text: 'text-sky-700', bg: 'bg-sky-50/90 border-sky-200', pulse: false },
  online: { dot: 'bg-emerald-500', ring: 'ring-emerald-200', text: 'text-emerald-700', bg: 'bg-emerald-50/90 border-emerald-200', pulse: false },
  offline: { dot: 'bg-rose-500', ring: 'ring-rose-200', text: 'text-rose-700', bg: 'bg-rose-50/90 border-rose-200', pulse: true },
};

/** Status button shown on every top navbar; opens the Local AI settings modal. */
export default function AiStatusButton() {
  const { status, openSettings } = useAi();
  const { t } = useLang();
  const tone = aiTone[status] || aiTone.pending;
  return (
    <motion.button
      type="button"
      onClick={openSettings}
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -1 }}
      transition={spring}
      aria-label={t(`ai.status.${status}`)}
      title={t(`ai.status.${status}`)}
      className={cx('flex h-10 items-center gap-2 rounded-full border px-2.5 text-xs font-bold shadow-glass backdrop-blur-2xl sm:h-11 sm:px-3', tone.bg, tone.text)}
    >
      <span className="relative flex h-5 w-5 items-center justify-center">
        {status === 'loading' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Cpu className="h-4 w-4" aria-hidden />}
        <span className={cx('absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white', tone.dot, tone.pulse && 'animate-pulse')} />
      </span>
      <DissolveText text={t(`ai.status.${status}`)} className="hidden whitespace-nowrap xl:inline-grid" />
    </motion.button>
  );
}

/** Inline badge with the long status sentence (used in modals and panels). */
export function AiStatusBadge({ status, className }) {
  const { t } = useLang();
  const tone = aiTone[status] || aiTone.pending;
  return (
    <span className={cx('inline-flex items-start gap-2 rounded-2xl border px-3 py-2 text-xs font-bold leading-snug sm:text-sm', tone.bg, tone.text, className)}>
      <span className={cx('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', tone.dot, tone.pulse && 'animate-pulse')} />
      <DissolveText text={t(`ai.${status}Badge`)} />
    </span>
  );
}
