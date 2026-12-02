import { motion, useReducedMotion } from 'framer-motion';

const blobs = [
  { color: '#0D9488', size: 'h-[46vmax] w-[46vmax]', pos: '-left-[12vmax] -top-[14vmax]', opacity: 0.22, path: { x: [0, 60, -20, 0], y: [0, 40, 80, 0] }, dur: 28 },
  { color: '#0284C7', size: 'h-[40vmax] w-[40vmax]', pos: '-right-[12vmax] top-[10vh]', opacity: 0.16, path: { x: [0, -70, 10, 0], y: [0, 60, -30, 0] }, dur: 34 },
  { color: '#CCFBF1', size: 'h-[50vmax] w-[50vmax]', pos: 'left-[20vw] -bottom-[22vmax]', opacity: 0.7, path: { x: [0, 50, -60, 0], y: [0, -50, 10, 0] }, dur: 40 },
];

export default function AmbientBackground() {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[#F0FDFA] via-[#F5FAFF] to-[#ECFEFF]" />
      {blobs.map((b, i) => (
        <motion.div
          key={i}
          className={`absolute rounded-full blur-3xl ${b.size} ${b.pos}`}
          style={{ background: `radial-gradient(circle at 30% 30%, ${b.color}, transparent 70%)`, opacity: b.opacity }}
          animate={reduce ? undefined : b.path}
          transition={{ duration: b.dur, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
      <div className="absolute inset-0 bg-[radial-gradient(rgba(13,148,136,0.06)_1px,transparent_1px)] [background-size:22px_22px]" />
    </div>
  );
}
