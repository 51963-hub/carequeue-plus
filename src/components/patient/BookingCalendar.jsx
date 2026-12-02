import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Clock, UserRoundCheck } from 'lucide-react';
import SegmentedTabs from '../SegmentedTabs';
import { useLang } from '../../context/LanguageContext';
import { useCare } from '../../context/CareStore';
import { spring } from '../../lib/motion';
import { cx, toISODate } from '../../lib/utils';

const MAX_MONTHS_AHEAD = 3;

function startOfWeek(d) {
  const x = new Date(d);
  x.setDate(x.getDate() - x.getDay());
  x.setHours(0, 0, 0, 0);
  return x;
}

/**
 * Interactive calendar: green dot = available, grey = full/holiday.
 * Pick a day to reveal time slots. value: { date, time }
 */
export default function BookingCalendar({ doctor, value, onChange, excludeAppointmentId }) {
  const { t, lang } = useLang();
  const { dayAvailability, getDaySlots, scheduleFor, today } = useCare();
  const [view, setView] = useState('month');
  const [cursor, setCursor] = useState(() => new Date(`${value?.date || today}T00:00:00`));

  const todayDate = new Date(`${today}T00:00:00`);
  const maxDate = new Date(todayDate);
  maxDate.setMonth(maxDate.getMonth() + MAX_MONTHS_AHEAD);

  const days = useMemo(() => {
    if (view === 'week') {
      const s = startOfWeek(cursor);
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(s);
        d.setDate(s.getDate() + i);
        return d;
      });
    }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const s = startOfWeek(first);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(s);
      d.setDate(s.getDate() + i);
      return d;
    });
  }, [view, cursor]);

  const step = (dir) => {
    const n = new Date(cursor);
    if (view === 'week') n.setDate(n.getDate() + dir * 7);
    else n.setMonth(n.getMonth() + dir, 1);
    setCursor(n);
  };
  const canPrev = view === 'week' ? startOfWeek(cursor) > todayDate : cursor.getFullYear() * 12 + cursor.getMonth() > todayDate.getFullYear() * 12 + todayDate.getMonth();
  const canNext = view === 'week' ? startOfWeek(cursor) < maxDate : cursor.getFullYear() * 12 + cursor.getMonth() < maxDate.getFullYear() * 12 + maxDate.getMonth();

  const heading =
    view === 'week'
      ? `${days[0].toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
      : cursor.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { month: 'long', year: 'numeric' });

  const slots = value?.date ? getDaySlots(doctor, value.date, excludeAppointmentId) : [];
  const leave = value?.date ? scheduleFor(doctor).leave[value.date] : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <NavBtn onClick={() => step(-1)} disabled={!canPrev} label={t('schedule.prev')}>
            <ChevronLeft className="h-5 w-5" />
          </NavBtn>
          <p className="min-w-[9rem] text-center text-sm font-bold text-slate-800 sm:text-base">{heading}</p>
          <NavBtn onClick={() => step(1)} disabled={!canNext} label={t('schedule.next')}>
            <ChevronRight className="h-5 w-5" />
          </NavBtn>
        </div>
        <SegmentedTabs
          id="cal-view"
          size="sm"
          fullWidth={false}
          value={view}
          onChange={setView}
          options={[
            { value: 'month', label: t('booking.month') },
            { value: 'week', label: t('booking.week') },
          ]}
        />
      </div>

      <div className="glass-soft rounded-3xl p-2 sm:p-3">
        <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[11px] font-semibold uppercase text-slate-400">
          {t('weekdaysShort').map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((d) => {
            const iso = toISODate(d);
            const inMonth = view === 'week' || d.getMonth() === cursor.getMonth();
            const past = d < todayDate;
            const beyond = d > maxDate;
            const avail = past || beyond ? 'closed' : dayAvailability(doctor, iso, excludeAppointmentId);
            const selectable = avail === 'available';
            const selected = value?.date === iso;
            return (
              <motion.button
                key={iso}
                type="button"
                disabled={!selectable}
                whileTap={selectable ? { scale: 0.92 } : undefined}
                onClick={() => onChange({ date: iso, time: null })}
                aria-pressed={selected}
                aria-label={`${d.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { dateStyle: 'full' })} — ${selectable ? t('booking.available') : t('booking.full')}`}
                className={cx(
                  'relative flex flex-col items-center justify-center rounded-2xl text-sm font-semibold transition-colors',
                  view === 'week' ? 'min-h-[68px]' : 'aspect-square min-h-[42px] sm:aspect-auto sm:h-14',
                  !inMonth && 'opacity-35',
                  selectable ? 'text-slate-700 hover:bg-white/80' : 'cursor-not-allowed text-slate-300',
                  selected && 'text-white',
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="cal-day-pill"
                    transition={spring}
                    className="absolute inset-0 rounded-2xl bg-gradient-to-br from-teal-500 to-sky-500 shadow-[0_6px_18px_rgba(13,148,136,0.35),inset_0_1px_1px_rgba(255,255,255,0.5)]"
                  />
                )}
                {view === 'week' && <span className={cx('relative text-[10px] font-medium', selected ? 'text-white/80' : 'text-slate-400')}>{d.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { month: 'short' })}</span>}
                <span className={cx('relative', iso === today && !selected && 'text-teal-700 underline decoration-2 underline-offset-4')}>{d.getDate()}</span>
                {!past && !beyond && inMonth && avail !== 'closed' && (
                  <span
                    className={cx(
                      'relative mt-0.5 h-1.5 w-1.5 rounded-full',
                      selected ? 'bg-white' : avail === 'available' ? 'bg-emerald-500' : 'bg-slate-300',
                    )}
                  />
                )}
                {!past && !beyond && inMonth && avail === 'closed' && <span className="relative mt-0.5 h-1.5 w-1.5 rounded-full bg-slate-200" />}
              </motion.button>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> {t('booking.available')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-300" /> {t('booking.full')}
          </span>
        </div>
      </div>

      <div>
        <p className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-700">
          <Clock className="h-4 w-4 text-teal-600" aria-hidden />
          {value?.date ? t('booking.slots') : t('booking.selectDay')}
        </p>
        {leave && (
          <p className="mb-2 flex items-center gap-2 rounded-2xl bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800">
            <UserRoundCheck className="h-4 w-4" aria-hidden />
            {t('schedule.substitute')}: {leave}
          </p>
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={value?.date || 'none'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={spring}
            className="grid grid-cols-3 gap-2 sm:grid-cols-4"
          >
            {value?.date && !slots.length && <p className="col-span-full text-sm text-slate-400">{t('booking.noSlots')}</p>}
            {slots.map((s) => {
              const on = value?.time === s.time;
              const full = s.status === 'full';
              return (
                <motion.button
                  key={s.time}
                  type="button"
                  disabled={full}
                  whileTap={full ? undefined : { scale: 0.95 }}
                  onClick={() => onChange({ date: value.date, time: s.time })}
                  aria-pressed={on}
                  className={cx(
                    'relative min-h-[46px] rounded-2xl border text-sm font-bold transition-colors',
                    full ? 'cursor-not-allowed border-slate-100 bg-slate-100/70 text-slate-300 line-through' : on ? 'border-transparent text-white' : 'border-white/80 bg-white/70 text-slate-700 hover:border-teal-200',
                  )}
                >
                  {on && <motion.span layoutId="slot-pill" transition={spring} className="absolute inset-0 rounded-2xl bg-gradient-to-br from-teal-500 to-sky-500 shadow-md" />}
                  <span className="relative">{s.time}</span>
                  {full && <span className="relative block text-[10px] font-medium no-underline">{t('booking.slotFull')}</span>}
                </motion.button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function NavBtn({ onClick, disabled, label, children }) {
  return (
    <motion.button
      type="button"
      whileTap={disabled ? undefined : { scale: 0.92 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid h-10 w-10 place-items-center rounded-full bg-white/70 text-slate-600 shadow-sm hover:bg-white disabled:opacity-30"
    >
      {children}
    </motion.button>
  );
}
