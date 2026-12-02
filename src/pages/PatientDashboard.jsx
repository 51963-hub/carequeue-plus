import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CalendarPlus, ClipboardCheck, FolderHeart, HeartPulse, IdCard, ListChecks } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import SegmentedTabs from '../components/SegmentedTabs';
import Button from '../components/Button';
import { DissolveText } from '../components/DissolveText';
import DoctorSearch from '../components/patient/DoctorSearch';
import BookingModal from '../components/patient/BookingModal';
import PostBookingModal from '../components/patient/PostBookingModal';
import HealthProfileModal from '../components/patient/HealthProfileModal';
import LiveQueueCard from '../components/patient/LiveQueueCard';
import AppointmentsTab from '../components/patient/AppointmentsTab';
import HistoryTab from '../components/patient/HistoryTab';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { useCare } from '../context/CareStore';
import { chronicList } from '../lib/display';
import { spring } from '../lib/motion';

export default function PatientDashboard() {
  const { user: patient } = useAuth();
  const { t, lang, pick } = useLang();
  const { getDoctor } = useCare();
  const [tab, setTab] = useState('book');
  const [healthOpen, setHealthOpen] = useState(false);
  const [pendingDoctor, setPendingDoctor] = useState(null);
  const [booking, setBookingData] = useState(null); // { doctor, mode, appointment }
  const [bookingOpen, setBookingOpen] = useState(false);
  const [confirmed, setConfirmedData] = useState(null);
  const [confirmedOpen, setConfirmedOpen] = useState(false);

  // keep data mounted while modals animate out
  const setBooking = (b) => {
    if (b) setBookingData(b);
    setBookingOpen(!!b);
  };
  const setConfirmed = (a) => {
    if (a) setConfirmedData(a);
    setConfirmedOpen(!!a);
  };

  const startBooking = (doctor) => {
    if (!patient.healthProfileCompleted) {
      setPendingDoctor(doctor);
      setHealthOpen(true);
      return;
    }
    setBooking({ doctor, mode: 'book' });
  };

  const onHealthSaved = () => {
    setHealthOpen(false);
    if (pendingDoctor) {
      setBooking({ doctor: pendingDoctor, mode: 'book' });
      setPendingDoctor(null);
    }
  };

  const onBooked = (apt) => {
    const wasBook = booking?.mode === 'book';
    setBooking(null);
    if (wasBook) setConfirmed(apt);
  };

  const allergies = patient.drugAllergies || [];
  const tabs = [
    { value: 'book', label: t('patient.tabs.book'), icon: <CalendarPlus className="h-4 w-4" aria-hidden /> },
    { value: 'appointments', label: t('patient.tabs.appointments'), icon: <ListChecks className="h-4 w-4" aria-hidden /> },
    { value: 'history', label: t('patient.tabs.history'), icon: <FolderHeart className="h-4 w-4" aria-hidden /> },
  ];

  return (
    <div className="space-y-5">
      {/* Greeting */}
      <GlassCard initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden p-5 sm:p-6">
        <div aria-hidden className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gradient-to-br from-teal-200/60 to-sky-200/50 blur-2xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-500 text-2xl font-bold text-white shadow-lg">
              {pick(patient.firstName)?.[0]}
            </span>
            <div className="min-w-0">
              <h1 className="text-lg font-bold leading-snug text-slate-800 sm:text-xl">
                <DissolveText text={t('patient.greeting', { name: pick(patient.firstName) })} />
              </h1>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="chip bg-white/80 text-slate-600">
                  <IdCard className="h-3.5 w-3.5" aria-hidden />
                  {patient.hn}
                  {patient.age != null && ` · ${patient.age} ${t('common.years')}`}
                </span>
                {allergies.length > 0 && (
                  <span className="chip bg-rose-100 text-rose-700">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                    {t('patient.allergyChip', { list: allergies.join(', ') })}
                  </span>
                )}
                {chronicList(patient, lang).map((c) => (
                  <span key={c} className="chip bg-sky-50 text-sky-700">
                    <HeartPulse className="h-3.5 w-3.5" aria-hidden />
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </div>
          {!patient.healthProfileCompleted ? (
            <div className="flex flex-col gap-2 rounded-2xl bg-amber-50/90 p-3 sm:max-w-xs">
              <p className="text-xs font-semibold text-amber-800">{t('patient.healthPending')}</p>
              <Button size="sm" variant="soft" onClick={() => setHealthOpen(true)}>
                <ClipboardCheck className="h-4 w-4" aria-hidden />
                {t('patient.completeHealth')}
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="glass" className="self-start sm:self-center" onClick={() => setHealthOpen(true)}>
              <ClipboardCheck className="h-4 w-4" aria-hidden />
              {t('booking.reviewEdit')}
            </Button>
          )}
        </div>
      </GlassCard>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_360px]">
        <div className="order-2 min-w-0 space-y-4 lg:order-1">
          <SegmentedTabs id="patient-tabs" options={tabs} value={tab} onChange={setTab} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
              transition={spring}
            >
              {tab === 'book' && <DoctorSearch onBook={startBooking} />}
              {tab === 'appointments' && (
                <AppointmentsTab patient={patient} onReschedule={(a) => setBooking({ doctor: getDoctor(a.doctorId), mode: 'reschedule', appointment: a })} />
              )}
              {tab === 'history' && <HistoryTab patient={patient} />}
            </motion.div>
          </AnimatePresence>
        </div>
        <aside className="order-1 lg:sticky lg:top-28 lg:order-2">
          <LiveQueueCard patient={patient} />
        </aside>
      </div>

      <HealthProfileModal
        open={healthOpen}
        onClose={() => {
          setHealthOpen(false);
          setPendingDoctor(null);
        }}
        patient={patient}
        onSaved={onHealthSaved}
      />
      <BookingModal
        open={bookingOpen}
        onClose={() => setBooking(null)}
        doctor={booking?.doctor}
        mode={booking?.mode}
        appointment={booking?.appointment}
        patient={patient}
        onBooked={onBooked}
        onEditHealth={() => setHealthOpen(true)}
      />
      <PostBookingModal
        open={confirmedOpen}
        appointment={confirmed}
        patient={patient}
        onClose={() => setConfirmed(null)}
        onViewAppointments={() => {
          setConfirmed(null);
          setTab('appointments');
        }}
      />
    </div>
  );
}
