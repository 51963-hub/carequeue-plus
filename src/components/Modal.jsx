import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { spring } from '../lib/motion';
import { cx } from '../lib/utils';
import { useLang } from '../context/LanguageContext';

const sizes = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl', xl: 'sm:max-w-5xl' };

let openCount = 0;

/**
 * Liquid Glass modal. Bottom sheet on phones, centred dialog on larger screens.
 * Opens with a soft scale + backdrop blur.
 */
export default function Modal({ open, onClose, title, children, size = 'md', header, footer, labelledBy }) {
  const { t } = useLang();
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    openCount += 1;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    const focusTimer = setTimeout(() => panelRef.current?.focus(), 50);
    return () => {
      openCount -= 1;
      if (openCount <= 0) document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4"
          initial={{ pointerEvents: 'auto' }}
          animate={{ pointerEvents: 'auto' }}
          exit={{ pointerEvents: 'none' }}
        >
          <motion.div
            className="absolute inset-0 bg-slate-900/25"
            initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            animate={{ opacity: 1, backdropFilter: 'blur(10px)' }}
            exit={{ opacity: 0, backdropFilter: 'blur(0px)', transition: { duration: 0.2 } }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            aria-label={labelledBy ? undefined : typeof title === 'string' ? title : undefined}
            initial={{ opacity: 0, scale: 0.94, y: 40, filter: 'blur(6px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.96, y: 30, filter: 'blur(6px)', transition: { duration: 0.2, ease: 'easeIn' } }}
            transition={spring}
            className={cx(
              'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-white/80 bg-white/85 shadow-[0_24px_80px_rgba(15,23,42,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] outline-none backdrop-blur-2xl sm:rounded-[28px]',
              sizes[size],
            )}
          >
            <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-slate-300/70 sm:hidden" aria-hidden />
            {header ||
              (title && (
                <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-4 sm:px-6 sm:pt-5">
                  <h2 className="text-lg font-bold text-slate-800">{title}</h2>
                  <CloseBtn onClick={onClose} label={t('common.close')} />
                </div>
              ))}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-6 sm:pb-6">{children}</div>
            {footer && <div className="glass-soft shrink-0 border-x-0 border-b-0 px-5 py-3 pb-safe sm:px-6">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function CloseBtn({ onClick, label, className }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.9 }}
      aria-label={label}
      className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/70 text-slate-500 shadow-sm hover:bg-white hover:text-slate-800', className)}
    >
      <X className="h-5 w-5" />
    </motion.button>
  );
}
