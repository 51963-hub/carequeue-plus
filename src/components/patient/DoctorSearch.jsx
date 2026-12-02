import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarPlus, Clock, Search, Sparkles, Stethoscope, X } from 'lucide-react';
import Button from '../Button';
import { useLang } from '../../context/LanguageContext';
import { useCare } from '../../context/CareStore';
import { departments } from '../../schemas/mockEntities';
import { deptLabel, personName } from '../../lib/display';
import { riseItem, spring, staggerContainer } from '../../lib/motion';
import { cx, formatDate, toISODate } from '../../lib/utils';

function suggestDepartment(q) {
  const s = q.trim().toLowerCase();
  if (s.length < 2) return null;
  return departments.find((d) => d.keywords.some((k) => s.includes(k.toLowerCase()))) || null;
}

export default function DoctorSearch({ onBook }) {
  const { t, lang, pick } = useLang();
  const { staff, dayAvailability, today } = useCare();
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('all');

  const suggestion = useMemo(() => suggestDepartment(q), [q]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    return staff.filter((d) => {
      if (d.role !== 'doctor') return false;
      if (dept !== 'all' && d.department !== dept) return false;
      if (!s) return true;
      const hay = [pick(d.firstName), pick(d.lastName), d.firstName.th, d.firstName.en, d.lastName.th, d.lastName.en, d.licenseNo, deptLabel(d.department, 'th'), deptLabel(d.department, 'en'), pick(d.specialty)]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(s) || (suggestion && d.department === suggestion.id);
    });
  }, [staff, q, dept, suggestion, pick]);

  const nextAvailable = (doctor) => {
    const d = new Date(`${today}T00:00:00`);
    for (let i = 0; i < 45; i += 1) {
      const iso = toISODate(d);
      if (dayAvailability(doctor, iso) === 'available') return iso;
      d.setDate(d.getDate() + 1);
    }
    return null;
  };

  return (
    <div className="space-y-4">
      <div className="glass flex items-center gap-2 rounded-2xl px-4 focus-within:ring-4 focus-within:ring-teal-500/15">
        <Search className="h-5 w-5 shrink-0 text-teal-600" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('patient.searchPlaceholder')}
          aria-label={t('patient.searchPlaceholder')}
          className="min-h-[54px] w-full min-w-0 bg-transparent text-base text-slate-800 outline-none placeholder:text-slate-400"
        />
        {q && (
          <button type="button" onClick={() => setQ('')} aria-label={t('common.close')} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-white">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {suggestion && (
          <motion.button
            type="button"
            initial={{ opacity: 0, height: 0, y: -6 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={spring}
            onClick={() => setDept(suggestion.id)}
            className="flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 to-sky-50 p-3 text-left"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-teal-600 shadow-sm">
              <Sparkles className="h-5 w-5" aria-hidden />
            </span>
            <span className="text-sm">
              <span className="block font-bold text-teal-800">
                {t('patient.suggested')}: {suggestion[lang]}
              </span>
              <span className="text-xs text-teal-700/80">{t('patient.suggestedFrom')}</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-none" role="tablist" aria-label="departments">
        {[{ id: 'all', th: t('patient.allDepts'), en: t('patient.allDepts') }, ...departments].map((d) => {
          const on = dept === d.id;
          return (
            <motion.button
              key={d.id}
              type="button"
              role="tab"
              aria-selected={on}
              whileTap={{ scale: 0.95 }}
              onClick={() => setDept(d.id)}
              className={cx('relative min-h-[40px] shrink-0 rounded-full px-4 text-sm font-semibold', on ? 'text-white' : 'glass-soft text-slate-600')}
            >
              {on && <motion.span layoutId="dept-pill" transition={spring} className="absolute inset-0 rounded-full bg-gradient-to-r from-teal-600 to-sky-600 shadow-md" />}
              <span className="relative whitespace-nowrap">{d[lang]}</span>
            </motion.button>
          );
        })}
      </div>

      <motion.ul key={`${dept}-${results.length}`} variants={staggerContainer} initial="hidden" animate="show" className="grid gap-3 md:grid-cols-2">
        {results.map((d) => {
          const next = nextAvailable(d);
          return (
            <motion.li
              key={d.id}
              variants={riseItem}
              whileHover={{ y: -3, boxShadow: '0 16px 44px rgba(13,148,136,0.16), inset 0 1px 1px rgba(255,255,255,1)' }}
              transition={spring}
              className="glass flex flex-col gap-3 rounded-3xl p-4"
            >
              <div className="flex items-start gap-3">
                {d.photo ? (
                  <img src={d.photo} alt="" className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal-100 to-sky-100 text-teal-700">
                    <Stethoscope className="h-7 w-7" aria-hidden />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="font-bold text-slate-800">{personName(d, pick)}</p>
                  <p className="text-sm font-semibold text-teal-700">{deptLabel(d.department, lang)}</p>
                  {pick(d.specialty) && <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{pick(d.specialty)}</p>}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                <span className="chip bg-white/80 text-slate-600">
                  <Clock className="h-3.5 w-3.5" aria-hidden />
                  {t('patient.clinicDays')} {d.schedule.days.map((x) => t('weekdaysShort')[x]).join(', ')} · {d.schedule.start}–{d.schedule.end}
                </span>
                <span className="chip bg-white/80 text-slate-500">{d.licenseNo}</span>
              </div>
              <div className="mt-auto flex items-center justify-between gap-2">
                <span className={cx('text-xs font-semibold', next ? 'text-emerald-700' : 'text-slate-400')}>
                  {next ? `● ${t('booking.available')} ${formatDate(next, lang, { weekday: 'short', day: 'numeric', month: 'short' })}` : t('booking.full')}
                </span>
                <Button size="sm" onClick={() => onBook(d)} disabled={!next}>
                  <CalendarPlus className="h-4 w-4" aria-hidden />
                  {t('patient.bookBtn')}
                </Button>
              </div>
            </motion.li>
          );
        })}
      </motion.ul>
      {!results.length && (
        <div className="glass-soft rounded-3xl p-8 text-center">
          <Stethoscope className="mx-auto h-10 w-10 text-slate-300" aria-hidden />
          <p className="mt-2 font-semibold text-slate-600">{t('patient.noDoctor')}</p>
          <p className="mt-1 text-sm text-slate-400">{t('patient.noDoctorHint')}</p>
        </div>
      )}
    </div>
  );
}
