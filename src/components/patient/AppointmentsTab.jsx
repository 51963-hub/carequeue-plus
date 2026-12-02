import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarClock, CalendarX2, ClipboardList, Stethoscope } from 'lucide-react';
import Button from '../Button';
import Modal from '../Modal';
import { useLang } from '../../context/LanguageContext';
import { useCare } from '../../context/CareStore';
import { useToast } from '../../context/ToastContext';
import { deptLabel, personName } from '../../lib/display';
import { submitPayload } from '../../lib/payloadLog';
import { riseItem, spring, staggerContainer } from '../../lib/motion';
import { cx, formatDate } from '../../lib/utils';

export default function AppointmentsTab({ patient, onReschedule }) {
  const { t, lang, pick } = useLang();
  const { appointments, getDoctor, cancelAppointment, today } = useCare();
  const { toast } = useToast();
  const [cancelTarget, setCancelTarget] = useState(null);

  const mine = appointments.filter((a) => a.patientId === patient.id);
  const upcoming = mine.filter((a) => a.status === 'booked' && a.date >= today).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const past = mine.filter((a) => !upcoming.includes(a)).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));

  const doCancel = async () => {
    cancelAppointment(cancelTarget.id);
    await submitPayload(`/appointments/${cancelTarget.id}/cancel`, { patient_hn: patient.hn, pdpa_accepted: true });
    toast(t('booking.cancelled'), 'success');
    setCancelTarget(null);
  };

  const statusLabel = (a) => (a.status === 'booked' ? t('booking.statusBooked') : a.status === 'completed' ? t('booking.statusCompleted') : t('booking.statusCancelled'));

  return (
    <div className="space-y-6">
      <section>
        <h3 className="section-title mb-3">
          <CalendarClock className="h-5 w-5 text-teal-600" aria-hidden />
          {t('booking.upcoming')}
        </h3>
        {!upcoming.length && <p className="glass-soft rounded-3xl p-6 text-center text-sm text-slate-500">{t('booking.noUpcoming')}</p>}
        <motion.ul variants={staggerContainer} initial="hidden" animate="show" className="space-y-3">
          <AnimatePresence initial={false}>
            {upcoming.map((a) => {
              const doc = getDoctor(a.doctorId);
              return (
                <motion.li key={a.id} layout variants={riseItem} exit={{ opacity: 0, x: -40, height: 0 }} transition={spring} className="glass rounded-3xl p-4">
                  <div className="flex items-start gap-3">
                    <div className="grid w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-500 py-2 text-white shadow-md">
                      <span className="text-[11px] font-semibold uppercase">{formatDate(a.date, lang, { month: 'short' })}</span>
                      <span className="text-2xl font-extrabold leading-none">{new Date(`${a.date}T00:00:00`).getDate()}</span>
                      <span className="text-[11px] font-semibold">{a.time}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="chip bg-teal-50 text-teal-700">{t('booking.queueNo', { no: a.queueNo })}</span>
                        <span className="chip bg-emerald-50 text-emerald-700">{statusLabel(a)}</span>
                        {a.date === today && <span className="chip bg-[#FB7185]/15 text-rose-600">{t('common.today')}</span>}
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 font-bold text-slate-800">
                        <Stethoscope className="h-4 w-4 shrink-0 text-teal-600" aria-hidden />
                        <span className="truncate">{doc ? personName(doc, pick) : '-'}</span>
                      </p>
                      <p className="text-sm text-slate-500">{doc && deptLabel(doc.department, lang)}</p>
                      {a.chiefComplaint && (
                        <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-600">
                          <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                          {a.chiefComplaint}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button variant="glass" size="sm" onClick={() => onReschedule(a)}>
                      <CalendarClock className="h-4 w-4" aria-hidden />
                      {t('booking.rescheduleBtn')}
                    </Button>
                    <Button variant="ghost" size="sm" className="border border-rose-200 text-rose-600 hover:bg-rose-50" onClick={() => setCancelTarget(a)}>
                      <CalendarX2 className="h-4 w-4" aria-hidden />
                      {t('booking.cancelBtn')}
                    </Button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      </section>

      {past.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-500">{t('booking.past')}</h3>
          <ul className="space-y-2">
            {past.map((a) => {
              const doc = getDoctor(a.doctorId);
              return (
                <li key={a.id} className="glass-soft flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block font-semibold text-slate-700">
                      {formatDate(a.date, lang)} · {a.time}
                    </span>
                    <span className="block truncate text-xs text-slate-500">{doc ? personName(doc, pick) : '-'}</span>
                  </span>
                  <span className={cx('chip shrink-0', a.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>{statusLabel(a)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Modal
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        size="sm"
        title={t('booking.cancelTitle')}
        footer={
          <div className="flex gap-2">
            <Button variant="glass" className="flex-1" onClick={() => setCancelTarget(null)}>
              {t('booking.keep')}
            </Button>
            <Button variant="danger" className="flex-1" onClick={doCancel}>
              {t('booking.cancelBtn')}
            </Button>
          </div>
        }
      >
        {cancelTarget && <p className="text-sm text-slate-600">{t('booking.cancelDesc', { date: formatDate(cancelTarget.date, lang), time: cancelTarget.time })}</p>}
      </Modal>
    </div>
  );
}
