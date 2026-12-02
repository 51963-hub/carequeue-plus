import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, ChevronRight, ListOrdered, Megaphone, Siren, UserRound } from 'lucide-react';
import GlassCard from '../GlassCard';
import Button from '../Button';
import Modal from '../Modal';
import Field from '../Field';
import { statusTone } from '../patient/LiveQueueCard';
import { useLang } from '../../context/LanguageContext';
import { useCare } from '../../context/CareStore';
import { useToast } from '../../context/ToastContext';
import { queueStatuses } from '../../schemas/mockEntities';
import { personName } from '../../lib/display';
import { submitPayload } from '../../lib/payloadLog';
import { riseItem, spring, staggerContainer } from '../../lib/motion';
import { cx, fromMinutes, toMinutes } from '../../lib/utils';

const DELAYS = [15, 30, 45, 60];

export default function QueuePanel({ doctor, selectedId, onSelect }) {
  const { t, pick } = useLang();
  const { toast } = useToast();
  const { queue, patients, callNext, setQueueStatus, delayAll, notify } = useCare();
  const [emOpen, setEmOpen] = useState(false);
  const [delay, setDelay] = useState(30);
  const [reason, setReason] = useState('');

  const entries = queue.entries.filter((e) => e.doctorId === doctor.id);
  const waitingCount = entries.filter((e) => e.status === 'waiting').length;

  const onCallNext = () => {
    const next = callNext(doctor.id);
    if (!next) return toast(t('doctor.noMore'), 'info');
    toast(t('doctor.calling', { no: next.no }), 'success');
    onSelect(next.id);
    return undefined;
  };

  const onStatus = (e, status) => {
    setQueueStatus(e.id, status);
    toast(t('doctor.statusUpdated', { no: e.no, status: t(`queueStatus.${status}`) }), 'success', 2200);
  };

  const onEmergency = async () => {
    const n = delayAll(doctor.id, delay);
    await submitPayload('/queues/emergency-delay', { doctor_license: doctor.licenseNo, date: queue.date, delay_minutes: delay, reason, affected: n });
    notify('doctor', 'notif.delayed', { n: delay }, 'queue');
    toast(t('doctor.emergencyDone', { n }), 'warning', 4000);
    setEmOpen(false);
    setReason('');
  };

  return (
    <GlassCard className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">
          <ListOrdered className="h-5 w-5 text-teal-600" aria-hidden />
          {t('doctor.queuePanel')}
        </h2>
        <Button variant="danger" size="sm" onClick={() => setEmOpen(true)} disabled={!waitingCount}>
          <Siren className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">{t('doctor.emergency')}</span>
          <span className="sm:hidden">{t('doctor.emergencyShort')}</span>
        </Button>
      </div>

      <Button size="lg" className="mt-4 w-full" onClick={onCallNext} disabled={!waitingCount}>
        <Megaphone className="h-5 w-5" aria-hidden />
        {t('doctor.callNext')}
      </Button>

      <motion.ul variants={staggerContainer} initial="hidden" animate="show" className="mt-4 space-y-2">
        {entries.map((e) => {
          const p = e.patientId ? patients[e.patientId] : null;
          const active = selectedId === e.id;
          const shownTime = e.delay ? fromMinutes(toMinutes(e.time) + e.delay) : e.time;
          return (
            <motion.li key={e.id} variants={riseItem} layout transition={spring}>
              <div
                className={cx(
                  'relative flex items-center gap-3 rounded-2xl border p-2.5 pr-2 transition-colors',
                  active ? 'border-teal-200' : 'border-transparent hover:bg-white/50',
                  e.status === 'in_exam' && 'bg-teal-50/70',
                )}
              >
                {active && (
                  <motion.span layoutId="queue-select-pill" transition={spring} className="absolute inset-0 rounded-2xl bg-white/90 shadow-[0_4px_18px_rgba(13,148,136,0.14),inset_0_1px_1px_rgba(255,255,255,1)]" />
                )}
                <button type="button" onClick={() => onSelect(e.id)} className="relative flex min-w-0 flex-1 items-center gap-3 text-left" aria-pressed={active}>
                  <span
                    className={cx(
                      'grid h-12 w-14 shrink-0 place-items-center rounded-xl text-base font-extrabold',
                      e.status === 'in_exam' ? 'bg-teal-600 text-white shadow-md' : 'bg-white/80 text-slate-700',
                    )}
                  >
                    {e.no}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-800">
                      {p ? <UserRound className="h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden /> : null}
                      <span className="truncate">{p ? personName(p, pick, { withPrefix: false }) : t('doctor.anonymous', { no: e.no })}</span>
                    </span>
                    <span className="block text-xs text-slate-500">
                      {shownTime}
                      {e.delay > 0 && <span className="ml-1 font-semibold text-amber-600">({t('doctor.delayedBy', { n: e.delay })})</span>}
                    </span>
                  </span>
                  <ChevronRight className={cx('h-4 w-4 shrink-0 text-slate-300 lg:hidden', active && 'text-teal-500')} aria-hidden />
                </button>
                <label className="relative shrink-0">
                  <span className="sr-only">{t('doctor.queuePanel')} {e.no}</span>
                  <select
                    value={e.status}
                    onChange={(ev) => onStatus(e, ev.target.value)}
                    className={cx('min-h-[40px] max-w-[8.5rem] cursor-pointer appearance-none rounded-xl border-0 px-3 pr-2 text-xs font-bold outline-none focus-visible:ring-4 focus-visible:ring-teal-500/25 sm:max-w-none', statusTone[e.status])}
                  >
                    {queueStatuses.map((s) => (
                      <option key={s} value={s} className="bg-white text-slate-700">
                        {t(`queueStatus.${s}`)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </motion.li>
          );
        })}
      </motion.ul>

      <Modal
        open={emOpen}
        onClose={() => setEmOpen(false)}
        size="sm"
        title={t('doctor.emergencyTitle')}
        footer={
          <div className="flex gap-2">
            <Button variant="glass" className="flex-1" onClick={() => setEmOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" className="flex-1" onClick={onEmergency}>
              <BellRing className="h-4 w-4" aria-hidden />
              {t('doctor.emergencyConfirm')}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="rounded-2xl bg-rose-50 p-3 text-sm leading-relaxed text-rose-700">{t('doctor.emergencyDesc', { n: waitingCount })}</p>
          <Field label={t('doctor.delayBy')}>
            <div className="grid grid-cols-4 gap-2">
              {DELAYS.map((d) => (
                <motion.button
                  key={d}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  aria-pressed={delay === d}
                  onClick={() => setDelay(d)}
                  className={cx('relative min-h-[46px] rounded-2xl border text-sm font-bold', delay === d ? 'border-rose-300 bg-white text-rose-600' : 'border-slate-200/70 bg-white/60 text-slate-500')}
                >
                  {delay === d && <motion.span layoutId="delay-pill" transition={spring} className="absolute inset-0 rounded-2xl ring-2 ring-rose-400/60" />}
                  <span className="relative">
                    {d} {t('common.minutes')}
                  </span>
                </motion.button>
              ))}
            </div>
          </Field>
          <Field label={t('doctor.reason')} htmlFor="em-reason">
            <input id="em-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('doctor.reasonPlaceholder')} />
          </Field>
        </div>
      </Modal>
    </GlassCard>
  );
}

export function QueueStats({ doctor }) {
  const { t } = useLang();
  const { queue } = useCare();
  const entries = queue.entries.filter((e) => e.doctorId === doctor.id);
  const stats = [
    { k: 'total', v: entries.length, cls: 'from-teal-500 to-sky-500 text-white' },
    { k: 'waiting', v: entries.filter((e) => e.status === 'waiting').length, cls: 'from-white/90 to-white/70 text-sky-700' },
    { k: 'inProgress', v: entries.filter((e) => ['in_exam', 'waiting_lab', 'waiting_pharmacy'].includes(e.status)).length, cls: 'from-white/90 to-white/70 text-teal-700' },
    { k: 'done', v: entries.filter((e) => e.status === 'done').length, cls: 'from-white/90 to-white/70 text-emerald-700' },
  ];
  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((s) => (
        <motion.div key={s.k} variants={riseItem} className={cx('rounded-3xl border border-white/80 bg-gradient-to-br p-4 shadow-glass backdrop-blur-2xl', s.cls)}>
          <p className="text-xs font-semibold opacity-80">{t(`doctor.stats.${s.k}`)}</p>
          <p className="mt-1 text-3xl font-extrabold">{s.v}</p>
        </motion.div>
      ))}
    </motion.div>
  );
}
