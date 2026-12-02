import { motion } from 'framer-motion';
import { riseItem, spring } from '../lib/motion';
import { cx } from '../lib/utils';

/** Liquid Glass card. `hover` lifts it and brightens the glass edge. */
export default function GlassCard({ as = 'div', hover = false, stagger = false, className, children, ...rest }) {
  const Comp = motion[as] || motion.div;
  return (
    <Comp
      variants={stagger ? riseItem : undefined}
      whileHover={hover ? { y: -3, boxShadow: '0 16px 44px rgba(13,148,136,0.16), inset 0 1px 1px rgba(255,255,255,1)' } : undefined}
      transition={spring}
      className={cx('glass rounded-3xl', className)}
      {...rest}
    >
      {children}
    </Comp>
  );
}
