import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarClock, LayoutDashboard, LogOut, Stethoscope, UserCog, ChevronDown } from 'lucide-react';
import Logo from './Logo';
import LanguageSwitcher from './LanguageSwitcher';
import ShareButton from './ShareButton';
import NotificationBell from './NotificationBell';
import AiStatusButton from './AiStatusButton';
import { DissolveText } from './DissolveText';
import { useAuth, ROLE_HOME } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { spring } from '../lib/motion';
import { cx } from '../lib/utils';

const NAV = {
  patient: [{ to: '/patient/dashboard', key: 'nav.patientHome', Icon: LayoutDashboard }],
  doctor: [{ to: '/doctor/dashboard', key: 'nav.doctorHome', Icon: Stethoscope }],
  admin: [
    { to: '/admin/staff-management', key: 'nav.staff', Icon: UserCog },
    { to: '/doctor/dashboard', key: 'nav.doctorSchedule', Icon: CalendarClock },
  ],
};

function NavLinks({ role, compact }) {
  const { t } = useLang();
  const { pathname } = useLocation();
  return (
    <nav className={cx('flex items-center gap-1', compact && 'w-full overflow-x-auto scrollbar-none')} aria-label="Main">
      {(NAV[role] || []).map(({ to, key, Icon }) => {
        const active = pathname.startsWith(to);
        return (
          <NavLink
            key={to}
            to={to}
            className={cx(
              'relative flex min-h-[40px] shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors',
              active ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800',
            )}
          >
            {active && (
              <motion.span
                layoutId={compact ? 'nav-pill-mobile' : 'nav-pill'}
                transition={spring}
                className="absolute inset-0 rounded-full border border-white bg-white/90 shadow-[0_4px_16px_rgba(13,148,136,0.14),inset_0_1px_1px_rgba(255,255,255,1)]"
              />
            )}
            <Icon className="relative z-10 h-4 w-4" aria-hidden />
            <DissolveText text={t(key)} className="relative z-10 whitespace-nowrap" />
          </NavLink>
        );
      })}
    </nav>
  );
}

function UserMenu() {
  const { user, role, logout } = useAuth();
  const { t, pick } = useLang();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  if (!user) return null;
  const name = `${pick(user.prefix) || ''}${user.prefix ? ' ' : ''}${pick(user.firstName)} ${pick(user.lastName)}`.trim();
  const initial = pick(user.firstName)?.[0] || '?';

  return (
    <div ref={ref} className="relative">
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={name}
        className="glass flex h-10 items-center gap-2 rounded-full pl-1 pr-1 sm:h-11 sm:pr-3"
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-sky-500 text-sm font-bold text-white sm:h-9 sm:w-9">{initial}</span>
        <span className="hidden max-w-[140px] truncate text-left text-sm font-semibold text-slate-700 xl:block">{pick(user.firstName)}</span>
        <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" aria-hidden />
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={spring}
            style={{ originX: 1, originY: 0 }}
            className="glass absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-2xl p-2"
          >
            <div className="px-3 py-2">
              <p className="truncate font-semibold text-slate-800">{name}</p>
              <p className="text-xs text-slate-500">
                {t(`nav.roles.${role}`)}
                {user.hn ? ` · ${user.hn}` : user.licenseNo ? ` · ${user.licenseNo}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" aria-hidden />
              {t('common.logout')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function TopNavbar() {
  const { role } = useAuth();
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <div className="glass mx-auto flex max-w-7xl flex-col gap-2 rounded-3xl px-3 py-2 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <Logo to={role ? ROLE_HOME[role] : '/login'} />
          {role && (
            <div className="hidden lg:block">
              <NavLinks role={role} />
            </div>
          )}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <AiStatusButton />
            {role && <NotificationBell />}
            <LanguageSwitcher />
            <ShareButton />
            {role && <UserMenu />}
          </div>
        </div>
        {role && (NAV[role] || []).length > 1 && (
          <div className="lg:hidden">
            <NavLinks role={role} compact />
          </div>
        )}
      </div>
    </header>
  );
}
