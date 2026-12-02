import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, Clock3, Mail, MessageCircle, MessageSquareText, Radio, Users } from 'lucide-react';
import GlassCard from '../GlassCard';
import { DissolveText } from '../DissolveText';
import { useLang } from '../../context/LanguageContext';
import { useCare } from '../../context/CareStore';
import { useToast } from '../../context/ToastContext';
import { spring } from '../../lib/motion';
import { cx } from '../../lib/utils';

export const statusTone = {
  waiting: 'bg-sky-100 text-sky-700',
  in_exam: 'bg-teal-600 text-white',
  waiting_lab: 'bg-violet-100 text-violet-700',
  waiting_pharmacy: 'bg-amber-100 text-amber-800',
  no_show: 'bg-rose-100 text-rose-700',
  done: 'bg-emerald-100 text-emerald-700',
};

function BigNumber({ value, className }) {
  return (
    <span className={cx('relative inline-grid', className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={value}
          initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -14, filter: 'blur(6px)' }}
          transition={spring}
          className="[grid-area:1/1]"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function LiveQueueCard({ patient }) {
  const { t, pick } = useLang();
  const { toast } = useToast();
  const { queue, getDoctor, scheduleFor, queuePrefs, setQueuePrefs } = useCare();

  const data = useMemo(() => {
    const mine = queue.entries.find((e) => e.patientId === patient.id && !['done', 'no_show'].includes(e.status));
    if (!mine) return null;
    const same = queue.entries.filter((e) => e.doctorId === mine.doctorId);
    const serving = [...same].reverse().find((e) => e.status === 'in_exam');
    const ahead = same.filter((e) => e.status === 'waiting' && e.time < mine.time).length;
    const doctor = getDoctor(mine.doctorId);
    const mpp = doctor ? scheduleFor(doctor).minutesPerPatient : 15;
    const eta = mine.status === 'waiting' ? ahead * mpp + (serving ? Math.round(mpp / 2) : 0) + (mine.delay || 0) : 0;
    return { mine, serving, ahead, eta, doctor };
  }, [queue, patient.id, getDoctor, scheduleFor]);

  const togglePref = (k) => {
    setQueuePrefs({ ...queuePrefs, [k]: !queuePrefs[k] });
    toast(t('liveQueue.prefSaved'), 'success', 1800);
  };

  return (
    <GlassCard className="overflow-hidden p-0">
      <div className="relative bg-gradient-to-br from-teal-600 via-teal-500 to-sky-500 p-5 text-white">
        <div aria-hidden className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/15 blur-xl" />
        <div className="relative flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-bold">
            <Radio className="h-5 w-5" aria-hidden />
            <DissolveText text={t('liveQueue.title')} />
          </h2>
          <span className="flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold tracking-wider">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#FB7185]" />
            {t('liveQueue.live')}
          </span>
        </div>
        {data ? (
          <div className="relative mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
              <p className="text-xs text-white/80">{t('liveQueue.current')}</p>
              <BigNumber value={data.serving?.no || '—'} className="text-3xl font-extrabold tracking-tight" />
            </div>
            <div className="rounded-2xl bg-white p-3 text-teal-700 shadow-lg">
              <p className="text-xs text-slate-500">{t('liveQueue.yours')}</p>
              <BigNumber value={data.mine.no} className="text-3xl font-extrabold tracking-tight" />
            </div>
          </div>
        ) : (
          <div className="relative mt-4 rounded-2xl bg-white/15 p-4 backdrop-blur">
            <p className="font-semibold">{t('liveQueue.none')}</p>
            <p className="mt-1 text-sm text-white/85">{t('liveQueue.noneHint')}</p>
          </div>
        )}
      </div>

      <div className="space-y-4 p-5">
        {data && (
          <>
            <AnimatePresence>
              {data.mine.status === 'in_exam' && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden rounded-2xl bg-teal-600 px-4 py-3 text-sm font-bold text-white"
                >
                  {t('liveQueue.yourTurn')}
                </motion.p>
              )}
            </AnimatePresence>
            <div className="grid grid-cols-2 gap-3">
              <Stat Icon={Users} label={t('liveQueue.ahead')} value={`${data.ahead} ${t('liveQueue.queues')}`} />
              <Stat Icon={Clock3} label={t('liveQueue.eta')} value={t('liveQueue.etaValue', { n: data.eta })} />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className={cx('chip', statusTone[data.mine.status])}>{t(`queueStatus.${data.mine.status}`)}</span>
              {data.doctor && <span className="text-slate-500">{pick(data.doctor.room)}</span>}
            </div>
            {data.mine.delay > 0 && (
              <p className="rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">{t('liveQueue.delayed', { n: data.mine.delay })}</p>
            )}
          </>
        )}

        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-600">
            <BellRing className="h-4 w-4 text-teal-600" aria-hidden />
            {t('liveQueue.alertsTitle')}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { k: 'sms', Icon: MessageSquareText },
              { k: 'line', Icon: MessageCircle },
              { k: 'email', Icon: Mail },
            ].map(({ k, Icon }) => {
              const on = !!queuePrefs[k];
              return (
                <motion.button
                  key={k}
                  type="button"
                  role="switch"
                  aria-checked={on}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => togglePref(k)}
                  className={cx(
                    'flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl border text-xs font-semibold transition-colors',
                    on ? 'border-teal-300 bg-teal-50 text-teal-700' : 'border-slate-200/70 bg-white/60 text-slate-400',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {t(`liveQueue.${k}`)}
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

function Stat({ Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-white/80 bg-white/60 p-3">
      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {label}
      </p>
      <p className="mt-0.5 text-lg font-bold text-slate-800">
        <DissolveText text={value} />
      </p>
    </div>
  );
}
