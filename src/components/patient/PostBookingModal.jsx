import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarCheck2, CheckCircle2, Cpu, Loader2, Settings2 } from 'lucide-react';
import Modal from '../Modal';
import Button from '../Button';
import { AiStatusBadge } from '../AiStatusButton';
import { DissolveText } from '../DissolveText';
import { useLang } from '../../context/LanguageContext';
import { useAi } from '../../context/AiContext';
import { useCare } from '../../context/CareStore';
import { analyzeIntake, buildIngestionPayload, AI_STATUS } from '../../services/localAiConnector';
import { spring } from '../../lib/motion';
import { formatDate } from '../../lib/utils';

/**
 * Shown right after "Confirm appointment".
 * Default (no server): amber "Pending Model Integration" — never a fake chatbot.
 * Real Local AI online: sends the Ingestion Schema and stores the result for the doctor.
 */
export default function PostBookingModal({ open, onClose, appointment, patient, onViewAppointments }) {
  const { t, lang } = useLang();
  const { status: globalStatus, config, isRealOnline, openSettings } = useAi();
  const { setAppointmentAi } = useCare();
  const [runStatus, setRunStatus] = useState(null); // status of a real AI run for this appointment
  const ran = useRef(null);

  useEffect(() => {
    if (!open || !appointment || !isRealOnline) return;
    if (ran.current === appointment.id) return;
    ran.current = appointment.id;
    const setStatus = setRunStatus;
    setStatus(AI_STATUS.LOADING);
    analyzeIntake(config, buildIngestionPayload(patient, appointment))
      .then((result) => {
        setAppointmentAi(appointment.id, { ...result, model: config.model, at: Date.now() });
        setStatus(AI_STATUS.ONLINE);
      })
      .catch(() => setStatus(AI_STATUS.OFFLINE));
  }, [open, appointment, patient, isRealOnline, config, setAppointmentAi]);

  if (!appointment) return null;
  const status = (ran.current === appointment.id && runStatus) || globalStatus;
  const isDemo = config.mode === 'demo';
  const desc =
    status === AI_STATUS.ONLINE
      ? isDemo
        ? t('postBooking.demoOnline')
        : t('postBooking.onlineDesc')
      : status === AI_STATUS.LOADING
        ? t('postBooking.loadingDesc')
        : status === AI_STATUS.OFFLINE
          ? t('postBooking.offlineDesc')
          : t('postBooking.pendingDesc');

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      footer={
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="glass" className="flex-1" onClick={onViewAppointments}>
            <CalendarCheck2 className="h-4 w-4" aria-hidden />
            {t('postBooking.viewAppointments')}
          </Button>
          <Button className="flex-1" onClick={onClose}>
            {t('postBooking.done')}
          </Button>
        </div>
      }
    >
      <div className="pt-4 text-center">
        <motion.span
          initial={{ scale: 0.4, rotate: -20, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ ...spring, delay: 0.1 }}
          className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-[0_10px_30px_rgba(13,148,136,0.35)]"
        >
          <CheckCircle2 className="h-9 w-9" aria-hidden />
        </motion.span>
        <h2 className="mt-4 text-xl font-extrabold text-slate-800">{t('postBooking.title')}</h2>
        <p className="mt-1 text-sm text-slate-500">
          {t('postBooking.subtitle', {
            date: formatDate(appointment.date, lang),
            time: appointment.time,
            queue: t('booking.queueNo', { no: appointment.queueNo }),
          })}
        </p>
      </div>

      <section className="mt-6 rounded-3xl border border-white/80 bg-white/70 p-4 text-left shadow-glass sm:p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <Cpu className="h-4 w-4 text-teal-600" aria-hidden />
          {t('postBooking.aiTitle')}
        </h3>
        <AiStatusBadge status={status} className="mt-3 w-full" />
        <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-slate-600">
          {status === AI_STATUS.LOADING && <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-sky-600" aria-hidden />}
          <DissolveText text={desc} />
        </p>
        {status !== AI_STATUS.ONLINE && status !== AI_STATUS.LOADING && (
          <button type="button" onClick={openSettings} className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2 text-xs font-semibold text-teal-700 hover:bg-teal-50">
            <Settings2 className="h-4 w-4" aria-hidden />
            {t('doctor.openAiSettings')}
          </button>
        )}
      </section>
    </Modal>
  );
}
