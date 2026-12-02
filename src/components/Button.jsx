import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { spring, tap } from '../lib/motion';
import { cx } from '../lib/utils';

const variants = {
  primary:
    'text-white bg-gradient-to-r from-teal-600 to-sky-600 shadow-[0_8px_24px_rgba(13,148,136,0.28),inset_0_1px_1px_rgba(255,255,255,0.35)] hover:shadow-[0_12px_32px_rgba(2,132,199,0.32),inset_0_1px_1px_rgba(255,255,255,0.45)]',
  glass: 'glass text-slate-700 hover:bg-white/85 hover:shadow-glass-hover',
  ghost: 'text-slate-600 hover:bg-white/60',
  danger:
    'text-white bg-gradient-to-r from-rose-500 to-orange-500 shadow-[0_8px_24px_rgba(244,63,94,0.25),inset_0_1px_1px_rgba(255,255,255,0.35)]',
  line: 'text-white bg-[#06C755] shadow-[0_8px_24px_rgba(6,199,85,0.25),inset_0_1px_1px_rgba(255,255,255,0.35)] hover:bg-[#05b34c]',
  soft: 'bg-teal-50/90 text-teal-700 border border-teal-100 hover:bg-teal-100/80',
};

const sizes = {
  sm: 'min-h-[38px] px-3.5 text-sm rounded-xl gap-1.5',
  md: 'min-h-[46px] px-5 text-[15px] rounded-2xl gap-2',
  lg: 'min-h-[52px] px-6 text-base rounded-2xl gap-2',
  icon: 'h-11 w-11 rounded-2xl',
};

const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  const off = disabled || loading;
  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={off}
      whileTap={off ? undefined : tap}
      whileHover={off ? undefined : { y: -2 }}
      transition={spring}
      className={cx(
        'inline-flex select-none items-center justify-center font-semibold transition-[background,box-shadow,color] disabled:cursor-not-allowed disabled:opacity-55',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </motion.button>
  );
});

export default Button;
