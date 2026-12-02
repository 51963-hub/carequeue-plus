import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight, CalendarCheck2, CalendarClock, ClipboardList, HeartPulse, Pencil } from 'lucide-react';
import Modal from '../Modal';
import Button from '../Button';
import Field from '../Field';
import BookingCalendar from './BookingCalendar';
import { useLang } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useCare } from '../../context/CareStore';
import { chronicList, deptLabel, personName } from '../../lib/display';
import { submitPayload } from '../../lib/payloadLog';
import { spring } from '../../lib/motion';
import { cx, formatDate } from '../../lib/utils';

/**
 * mode = 'book'       → date/time → pre-screening → confirm
 * mode = 'reschedule' → date/time → confirm
 */
export default function BookingModal({ open, onClose, doctor, patient, mode = 'book', appointment, onBooked, onEditHealth }) {
  const { t, lang, pick } = useLang();
  const { toast } = useToast();
  const { bookAppointment, rescheduleAppointment } = useCare();
  const [step, setStep] = useState(1);
  const [pick_, setPick] = useState({ date: null, time: null });
  const [cc, setCc] = useState('');
  const [duration, setDuration] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(1);
      setPick({ date: null, time: null });
      setCc(appointment?.chiefComplaint || '');
      setDuration(appointment?.duration || '');
      setError('');
    }
  }, [open, appointment]);

  if (!doctor || !patient) return null;
  const isBook = mode === 'book';
  const durations = t('booking.durations');

  const confirm = async () => {
    if (isBook && (!cc.trim() || !duration)) {
      setError(t('booking.complaintRequired'));
      return;
    }
    if (!isBook && pick_.date === appointment.date && pick_.time === appointment.time) {
      setError(t('booking.sameSlot'));
      return;
    }
    setBusy(true);
    if (isBook) {
      const apt = bookAppointment({ patientId: patient.id, doctor, date: pick_.date, time: pick_.time, chiefComplaint: cc.trim(), duration });
      await submitPayload('/appointments', {
        patient_hn: patient.hn,
        doctor_license: doctor.licenseNo,
        department: doctor.department,
        date: apt.date,
        time: apt.time,
        queue_no: apt.queueNo,
        pre_screening: { chief_complaint: apt.chiefComplaint, duration: apt.duration, drug_allergies: patient.drugAllergies, chronic_diseases: patient.chronicDiseases },
        pdpa_accepted: true,
      });
      setBusy(false);
      onBooked?.(apt);
    } else {
      const apt = rescheduleAppointment(appointment.id, pick_.date, pick_.time);
      await submitPayload(`/appointments/${appointment.id}/reschedule`, { date: pick_.date, time: pick_.time, pdpa_accepted: true });
      setBusy(false);
      toast(t('booking.rescheduled'), 'success');
      onBooked?.(apt);
    }
  };

  const steps = isBook ? [t('booking.stepDate'), t('booking.stepScreen')] : [t('booking.stepDate')];
  const doctorLine = `${personName(doctor, pick)} · ${deptLabel(doctor.department, lang)}`;
  const allergies = patient.drugAllergies || [];

  const footer = (
    <div className="flex gap-2">
      {step === 2 && (
        <Button variant="glass" onClick={() => setStep(1)} className="shrink-0">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">{t('common.back')}</span>
        </Button>
      )}
      {step === 1 && isBook ? (
        <Button className="flex-1" disabled={!pick_.time} onClick={() => setStep(2)}>
          {t('booking.toScreening')}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      ) : (
        <Button className="flex-1" size="lg" disabled={!pick_.time} loading={busy} onClick={confirm}>
          {!busy && <CalendarCheck2 className="h-5 w-5" aria-hidden />}
          {isBook ? t('booking.confirm') : t('booking.confirmReschedule')}
        </Button>
      )}
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} size="lg" title={isBook ? t('booking.title') : t('booking.rescheduleTitle')} footer={footer}>
      <p className="-mt-1 text-sm font-semibold text-teal-700">{doctorLine}</p>
      {steps.length > 1 && (
        <ol className="mt-3 flex gap-2">
          {steps.map((s, i) => (
            <li key={s} className={cx('flex flex-1 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold', step === i + 1 ? 'bg-teal-600 text-white' : step > i + 1 ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-400')}>
              <span className="grid h-5 w-5 place-items-center rounded-full bg-white/25">{i + 1}</span>
              <span className="truncate">{s}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-5">
        <AnimatePresence mode="wait" initial={false}>
          {step === 1 ? (
            <motion.div key="s1" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={spring}>
              {!isBook && appointment && (
                <p className="mb-4 flex items-center gap-2 rounded-2xl bg-slate-100/80 px-3 py-2 text-sm text-slate-600">
                  <CalendarClock className="h-4 w-4" aria-hidden />
                  <span className="line-through">
                    {formatDate(appointment.date, lang)} · {appointment.time}
                  </span>
                </p>
              )}
              <BookingCalendar doctor={doctor} value={pick_} onChange={(v) => { setPick(v); setError(''); }} excludeAppointmentId={appointment?.id} />
              {error && <p className="error-text">{error}</p>}
            </motion.div>
          ) : (
            <motion.div key="s2" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={spring} className="space-y-5">
              <h3 className="section-title">
                <ClipboardList className="h-5 w-5 text-teal-600" aria-hidden />
                {t('booking.screeningTitle')}
              </h3>
              <Field label={t('booking.chiefComplaint')} htmlFor="bk-cc" required>
                <textarea id="bk-cc" rows={3} className="input resize-none" value={cc} onChange={(e) => { setCc(e.target.value); setError(''); }} placeholder={t('booking.ccPlaceholder')} />
              </Field>
              <Field label={t('booking.duration')} required>
                <div className="flex flex-wrap gap-2">
                  {durations.map((d) => (
                    <motion.button
                      key={d}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      aria-pressed={duration === d}
                      onClick={() => { setDuration(d); setError(''); }}
                      className={cx(
                        'min-h-[42px] rounded-full border px-4 text-sm font-semibold',
                        duration === d ? 'border-teal-500 bg-teal-600 text-white' : 'border-slate-200 bg-white/70 text-slate-600',
                      )}
                    >
                      {d}
                    </motion.button>
                  ))}
                </div>
              </Field>

              <section className="rounded-3xl border border-white/80 bg-white/60 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-slate-700">
                    <HeartPulse className="h-4 w-4 text-teal-600" aria-hidden />
                    {t('booking.reviewTitle')}
                  </h4>
                  <button type="button" onClick={onEditHealth} className="flex min-h-[36px] items-center gap-1 rounded-xl px-2 text-xs font-semibold text-teal-700 hover:bg-teal-50">
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                    {t('booking.reviewEdit')}
                  </button>
                </div>
                <div className={cx('flex items-start gap-2 rounded-2xl p-3 text-sm', allergies.length ? 'bg-rose-50 text-rose-700' : 'bg-slate-50 text-slate-600')}>
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>
                    <b>{t('booking.reviewAllergy')}:</b> {allergies.length ? allergies.join(', ') : t('common.none')}
                  </span>
                </div>
                <p className="mt-2 px-1 text-sm text-slate-600">
                  <b>{t('booking.reviewChronic')}:</b> {chronicList(patient, lang).join(', ') || t('common.none')}
                </p>
              </section>

              <section className="rounded-3xl bg-gradient-to-br from-teal-50 to-sky-50 p-4 text-sm">
                <p className="font-bold text-slate-700">{t('booking.summary')}</p>
                <p className="mt-1 text-slate-600">
                  {formatDate(pick_.date, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {pick_.time} {t('booking.timeUnit')}
                </p>
                <p className="text-slate-600">{doctorLine}</p>
              </section>
              {error && <p className="error-text">{error}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Modal>
  );
}
