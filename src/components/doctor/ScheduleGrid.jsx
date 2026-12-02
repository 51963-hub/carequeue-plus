import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, CalendarOff, ChevronLeft, ChevronRight, Minus, Plus, UserRoundCheck } from 'lucide-react';
import GlassCard from '../GlassCard';
import SegmentedTabs from '../SegmentedTabs';
import { useLang } from '../../context/LanguageContext';
import { useCare } from '../../context/CareStore';
import { useToast } from '../../context/ToastContext';
import { spring } from '../../lib/motion';
import { cx, formatDate, pad, toISODate } from '../../lib/utils';

const HOURS = Array.from({ length: 9 }, (_, i) => 8 + i); // 08:00 – 17:00

function startOfWeek(d) {
  const x = new Date(d);
  x.setDate(x.getDate() - x.getDay());
  x.setHours(0, 0, 0, 0);
  return x;
}

/** Interactive Schedule Calendar Grid: toggle hours, max/hour, leave days & substitute doctor. */
export default function ScheduleGrid({ doctor }) {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const { today, isHourOpen, scheduleFor, updateSchedule, takenTimes } = useCare();
  const [view, setView] = useState('week');
  const [cursor, setCursor] = useState(() => new Date(`${today}T00:00:00`));
  const [focusDay, setFocusDay] = useState(today);

  const sc = scheduleFor(doctor);
  const days = useMemo(() => {
    if (view === 'day') return [new Date(cursor)];
    const s = startOfWeek(cursor);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(s);
      d.setDate(s.getDate() + i);
      return d;
    });
  }, [view, cursor]);

  const shift = (dir) => {
    const n = new Date(cursor);
    n.setDate(n.getDate() + dir * (view === 'week' ? 7 : 1));
    setCursor(n);
    if (view === 'day') setFocusDay(toISODate(n));
  };

  const toggleHour = (iso, hour) => {
    if (iso < today) return;
    const next = !isHourOpen(doctor, iso, hour);
    updateSchedule(doctor.id, (s) => ({ ...s, overrides: { ...s.overrides, [iso]: { ...(s.overrides?.[iso] || {}), [hour]: next } } }));
    toast(t('schedule.saved'), 'success', 1500);
  };

  const setMax = (n) => {
    const v = Math.max(1, Math.min(12, n));
    updateSchedule(doctor.id, (s) => ({ ...s, maxPerHour: v }));
  };

  const leaveVal = sc.leave[focusDay];
  const onLeave = leaveVal !== undefined;
  const setLeave = (val) =>
    updateSchedule(doctor.id, (s) => {
      const leave = { ...(s.leave || {}) };
      if (val === null) delete leave[focusDay];
      else leave[focusDay] = val;
      return { ...s, leave };
    });

  const heading =
    view === 'week'
      ? `${formatDate(toISODate(days[0]), lang, { day: 'numeric', month: 'short' })} – ${formatDate(toISODate(days[6]), lang, { day: 'numeric', month: 'short', year: 'numeric' })}`
      : formatDate(toISODate(days[0]), lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <GlassCard className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">
          <CalendarDays className="h-5 w-5 text-teal-600" aria-hidden />
          {t('schedule.title')}
        </h2>
        <SegmentedTabs
          id="sched-view"
          size="sm"
          fullWidth={false}
          value={view}
          onChange={(v) => {
            setView(v);
            if (v === 'day') setCursor(new Date(`${focusDay}T00:00:00`));
          }}
          options={[
            { value: 'day', label: t('schedule.day') },
            { value: 'week', label: t('schedule.week') },
          ]}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <RoundBtn onClick={() => shift(-1)} label={t('schedule.prev')}>
            <ChevronLeft className="h-5 w-5" />
          </RoundBtn>
          <p className="min-w-[10rem] text-center text-sm font-bold text-slate-700">{heading}</p>
          <RoundBtn onClick={() => shift(1)} label={t('schedule.next')}>
            <ChevronRight className="h-5 w-5" />
          </RoundBtn>
          <button
            type="button"
            onClick={() => {
              setCursor(new Date(`${today}T00:00:00`));
              setFocusDay(today);
            }}
            className="ml-1 min-h-[36px] rounded-full px-3 text-xs font-semibold text-teal-700 hover:bg-teal-50"
          >
            {t('common.today')}
          </button>
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-white/60 p-1 pl-3">
          <span className="text-xs font-semibold text-slate-600">{t('schedule.maxPerHour')}</span>
          <RoundBtn onClick={() => setMax(sc.maxPerHour - 1)} label="-" small>
            <Minus className="h-4 w-4" />
          </RoundBtn>
          <span className="w-6 text-center text-base font-extrabold text-teal-700" aria-live="polite">
            {sc.maxPerHour}
          </span>
          <RoundBtn onClick={() => setMax(sc.maxPerHour + 1)} label="+" small>
            <Plus className="h-4 w-4" />
          </RoundBtn>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl">
        <div className={cx('grid gap-1', view === 'week' ? 'min-w-[620px] grid-cols-[52px_repeat(7,minmax(0,1fr))]' : 'grid-cols-[52px_1fr]')}>
          <span />
          {days.map((d) => {
            const iso = toISODate(d);
            const leave = sc.leave[iso] !== undefined;
            const focused = focusDay === iso;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setFocusDay(iso)}
                aria-pressed={focused}
                className={cx('relative min-h-[52px] rounded-xl px-1 py-1.5 text-center text-xs', iso === today ? 'text-teal-700' : 'text-slate-600')}
              >
                {focused && <motion.span layoutId="sched-day-pill" transition={spring} className="absolute inset-0 rounded-xl border border-white bg-white/90 shadow-sm" />}
                <span className="relative block font-semibold">{t('weekdaysShort')[d.getDay()]}</span>
                <span className="relative block text-base font-extrabold">{d.getDate()}</span>
                {leave && <span className="relative mt-0.5 block rounded-full bg-amber-100 text-[10px] font-bold text-amber-800">{t('schedule.leave')}</span>}
              </button>
            );
          })}
          {HOURS.map((h) => (
            <Row key={h} h={h} days={days} doctor={doctor} sc={sc} today={today} isHourOpen={isHourOpen} takenTimes={takenTimes} onToggle={toggleHour} t={t} />
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
        <Legend cls="bg-gradient-to-br from-teal-500 to-sky-500" label={t('schedule.legendOpen')} />
        <Legend cls="bg-slate-200" label={t('schedule.legendClosed')} />
        <Legend cls="bg-amber-200" label={t('schedule.legendLeave')} />
        <span className="basis-full text-[11px] text-slate-400 sm:basis-auto">{t('schedule.clickHint')}</span>
      </div>

      {/* Leave & substitute management for the focused day */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={focusDay}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={spring}
          className="mt-4 flex flex-col gap-3 rounded-2xl border border-white/80 bg-white/60 p-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <p className="text-sm font-bold text-slate-700">{formatDate(focusDay, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <button
              type="button"
              disabled={focusDay < today}
              onClick={() => setLeave(onLeave ? null : '')}
              className={cx(
                'mt-2 inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3 text-sm font-semibold disabled:opacity-40',
                onLeave ? 'bg-amber-100 text-amber-800' : 'bg-white text-slate-600 shadow-sm',
              )}
            >
              <CalendarOff className="h-4 w-4" aria-hidden />
              {onLeave ? t('schedule.cancelLeave') : t('schedule.setLeave')}
            </button>
          </div>
          {onLeave && (
            <label className="flex-1">
              <span className="label flex items-center gap-1.5">
                <UserRoundCheck className="h-4 w-4 text-sky-600" aria-hidden />
                {t('schedule.substitute')}
              </span>
              <input className="input" value={leaveVal || ''} onChange={(e) => setLeave(e.target.value)} placeholder={t('schedule.substitutePlaceholder')} />
            </label>
          )}
        </motion.div>
      </AnimatePresence>
    </GlassCard>
  );
}

function Row({ h, days, doctor, sc, today, isHourOpen, takenTimes, onToggle, t }) {
  return (
    <>
      <span className="flex items-start justify-end pr-1 pt-1 text-[11px] font-semibold text-slate-400">{pad(h)}:00</span>
      {days.map((d) => {
        const iso = toISODate(d);
        const open = isHourOpen(doctor, iso, h);
        const leave = sc.leave[iso] !== undefined;
        const past = iso < today;
        const taken = open ? [...takenTimes(doctor.id, iso)].filter((x) => x.startsWith(pad(h))).length : 0;
        return (
          <motion.button
            key={iso}
            type="button"
            disabled={past}
            whileTap={past ? undefined : { scale: 0.94 }}
            onClick={() => onToggle(iso, h)}
            aria-pressed={open}
            aria-label={`${iso} ${pad(h)}:00 ${open ? t('schedule.open') : t('schedule.closed')}`}
            className={cx(
              'min-h-[44px] rounded-xl px-1 text-[11px] font-bold transition-colors',
              open
                ? leave
                  ? 'bg-amber-200/80 text-amber-900'
                  : 'bg-gradient-to-br from-teal-500 to-sky-500 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]'
                : leave
                  ? 'bg-[repeating-linear-gradient(135deg,#fef3c7_0_6px,#fde68a_6px_12px)] text-amber-700'
                  : 'bg-slate-100/80 text-slate-300 hover:bg-slate-200/80',
              past && 'opacity-40',
            )}
          >
            {open ? t('schedule.booked', { n: taken, max: sc.maxPerHour }) : '—'}
          </motion.button>
        );
      })}
    </>
  );
}

function RoundBtn({ onClick, label, children, small }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      aria-label={label}
      className={cx('grid place-items-center rounded-full bg-white/80 text-slate-600 shadow-sm hover:bg-white', small ? 'h-9 w-9' : 'h-10 w-10')}
    >
      {children}
    </motion.button>
  );
}

function Legend({ cls, label }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cx('h-3 w-3 rounded', cls)} />
      {label}
    </span>
  );
}
