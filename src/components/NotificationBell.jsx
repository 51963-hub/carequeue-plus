import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { Bell, CalendarCheck2, Cpu, ListOrdered, Info, X, CheckCheck } from 'lucide-react';
import { useCare } from '../context/CareStore';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { spring } from '../lib/motion';
import { cx, formatDate } from '../lib/utils';

const kindIcon = {
  queue: { Icon: ListOrdered, cls: 'bg-teal-100 text-teal-700' },
  appointment: { Icon: CalendarCheck2, cls: 'bg-sky-100 text-sky-700' },
  ai: { Icon: Cpu, cls: 'bg-amber-100 text-amber-700' },
  info: { Icon: Info, cls: 'bg-slate-100 text-slate-600' },
};

export function useNotificationText() {
  const { t, lang } = useLang();
  return (n) => {
    const vars = {};
    Object.entries(n.vars || {}).forEach(([k, v]) => {
      if (typeof v === 'string' && /^(queueStatus|ai\.status)\./.test(v)) vars[k] = t(v);
      else if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) vars[k] = formatDate(v, lang, { day: 'numeric', month: 'short' });
      else vars[k] = v;
    });
    return t(n.key, vars);
  };
}

function useRelativeTime() {
  const { lang } = useLang();
  return (ts) => {
    const rtf = new Intl.RelativeTimeFormat(lang === 'th' ? 'th' : 'en', { numeric: 'auto' });
    const diff = Math.round((ts - Date.now()) / 60000);
    if (Math.abs(diff) < 60) return rtf.format(diff, 'minute');
    const h = Math.round(diff / 60);
    if (Math.abs(h) < 24) return rtf.format(h, 'hour');
    return rtf.format(Math.round(h / 24), 'day');
  };
}

export default function NotificationBell() {
  const { role } = useAuth();
  const { notifications, markAllRead, dismissNotification } = useCare();
  const { t } = useLang();
  const text = useNotificationText();
  const rel = useRelativeTime();
  const [open, setOpen] = useState(false);
  const [ripples, setRipples] = useState([]);
  const bell = useAnimationControls();
  const wrapRef = useRef(null);

  const items = notifications[role] || [];
  const unread = items.filter((n) => !n.read).length;

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const onClick = () => {
    bell.start({ rotate: [0, -20, 20, -14, 14, -6, 6, 0], transition: { duration: 0.65, ease: 'easeInOut' } });
    const id = Date.now();
    setRipples((r) => [...r, id]);
    setTimeout(() => setRipples((r) => r.filter((x) => x !== id)), 900);
    setOpen((o) => !o);
  };

  if (!role) return null;

  return (
    <div ref={wrapRef} className="relative">
      <motion.button
        type="button"
        onClick={onClick}
        whileTap={{ scale: 0.97 }}
        whileHover={{ y: -1 }}
        transition={spring}
        aria-label={`${t('notif.title')}${unread ? ` (${t('notif.unread', { n: unread })})` : ''}`}
        aria-expanded={open}
        className="glass relative grid h-10 w-10 place-items-center rounded-full text-slate-700 sm:h-11 sm:w-11"
      >
        {ripples.map((id) => (
          <motion.span
            key={id}
            initial={{ scale: 0.6, opacity: 0.55 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-teal-400/70 bg-teal-300/20"
          />
        ))}
        <motion.span animate={bell} style={{ originY: 0.15 }} className="relative">
          <Bell className="h-5 w-5" aria-hidden />
        </motion.span>
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              key="badge"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={spring}
              className="absolute -right-0.5 -top-0.5 grid h-5 min-w-[20px] place-items-center rounded-full bg-[#FB7185] px-1 text-[11px] font-bold text-white shadow-[0_2px_8px_rgba(251,113,133,0.55)] ring-2 ring-white"
            >
              {unread > 9 ? '9+' : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, scale: 0.96, filter: 'blur(6px)' }}
            transition={spring}
            style={{ originX: 1, originY: 0 }}
            className="fixed inset-x-3 top-[4.75rem] z-50 rounded-3xl border border-white/80 bg-white/85 shadow-[0_24px_64px_rgba(15,23,42,0.16),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+10px)] sm:w-[380px]"
          >
            <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-4">
              <div>
                <h3 className="font-bold text-slate-800">{t('notif.title')}</h3>
                <p className="text-xs text-slate-500">{unread ? t('notif.unread', { n: unread }) : t('notif.empty')}</p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                disabled={!unread}
                onClick={() => markAllRead(role)}
                className="flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-40"
              >
                <CheckCheck className="h-4 w-4" aria-hidden />
                {t('notif.markAll')}
              </motion.button>
            </div>
            <ul className="max-h-[60dvh] overflow-y-auto overflow-x-hidden px-2 pb-2">
              <AnimatePresence initial={false}>
                {items.map((n) => {
                  const { Icon, cls } = kindIcon[n.kind] || kindIcon.info;
                  return (
                    <motion.li
                      key={n.id}
                      layout
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0, x: 120, transition: { duration: 0.25 } }}
                      transition={spring}
                      drag="x"
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.6}
                      onDragEnd={(_, info) => {
                        if (Math.abs(info.offset.x) > 90) dismissNotification(role, n.id);
                      }}
                      className="touch-pan-y"
                    >
                      <div className={cx('group my-1 flex items-start gap-3 rounded-2xl p-3', n.read ? 'bg-transparent' : 'bg-teal-50/70')}>
                        <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', cls)}>
                          <Icon className="h-[18px] w-[18px]" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className={cx('text-sm leading-snug', n.read ? 'text-slate-600' : 'font-semibold text-slate-800')}>{text(n)}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">{rel(n.time)}</p>
                        </div>
                        {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#FB7185]" aria-hidden />}
                        <button
                          type="button"
                          onClick={() => dismissNotification(role, n.id)}
                          aria-label={t('notif.dismiss')}
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-white hover:text-slate-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
              {!items.length && <li className="px-4 py-10 text-center text-sm text-slate-400">{t('notif.empty')}</li>}
            </ul>
            {items.length > 0 && <p className="px-4 pb-3 text-center text-[11px] text-slate-400">{t('notif.swipeHint')}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
