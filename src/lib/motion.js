export const spring = { type: 'spring', stiffness: 260, damping: 24, mass: 0.9 };

export const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

export const riseItem = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: spring },
};

export const tap = { scale: 0.97 };
export const hoverLift = { y: -2 };
