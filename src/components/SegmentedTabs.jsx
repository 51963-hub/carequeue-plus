import { motion } from 'framer-motion';
import { spring } from '../lib/motion';
import { cx } from '../lib/utils';

/**
 * Tabs with a Liquid Shared-Element Pill (layoutId) that glides between options.
 * options: [{ value, label, icon?, sub? }]
 */
export default function SegmentedTabs({ id, options, value, onChange, className, size = 'md', fullWidth = true }) {
  return (
    <div
      role="tablist"
      className={cx('glass-soft relative flex gap-1 rounded-2xl p-1', fullWidth ? 'w-full' : 'w-fit max-w-full overflow-x-auto scrollbar-none', className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <motion.button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            whileTap={{ scale: 0.97 }}
            className={cx(
              'relative flex min-w-0 flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl font-semibold transition-colors',
              size === 'sm' ? 'min-h-[38px] px-3 text-sm' : 'min-h-[48px] px-1.5 py-1 text-sm sm:px-3 sm:text-[15px]',
              active ? 'text-teal-700' : 'text-slate-500 hover:text-slate-700',
            )}
          >
            {active && (
              <motion.span
                layoutId={`pill-${id}`}
                transition={spring}
                className="absolute inset-0 rounded-xl border border-white bg-white/90 shadow-[0_4px_16px_rgba(13,148,136,0.14),inset_0_1px_1px_rgba(255,255,255,1)]"
              />
            )}
            <span className="relative z-10 flex min-w-0 flex-col items-center leading-tight">
              <span className={cx('flex items-center gap-1.5 text-center', !fullWidth && 'whitespace-nowrap')}>
                {o.icon && <span className={cx('shrink-0', fullWidth && 'hidden min-[420px]:inline-flex')}>{o.icon}</span>}
                <span className={cx(fullWidth && 'text-[13px] leading-tight sm:text-[15px]')}>{o.label}</span>
              </span>
              {o.sub && <span className="hidden text-[10px] font-medium uppercase tracking-wide text-slate-400 sm:block">{o.sub}</span>}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
