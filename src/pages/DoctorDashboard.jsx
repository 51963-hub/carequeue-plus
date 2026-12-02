import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Stethoscope } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import QueuePanel, { QueueStats } from '../components/doctor/QueuePanel';
import PreVisitPanel from '../components/doctor/PreVisitPanel';
import ScheduleGrid from '../components/doctor/ScheduleGrid';
import { DissolveText } from '../components/DissolveText';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { useCare } from '../context/CareStore';
import { mockDoctor } from '../schemas/mockEntities';
import { deptLabel, personName } from '../lib/display';

export default function DoctorDashboard() {
  const { role, user } = useAuth();
  const { t, lang, pick } = useLang();
  const { staff, queue } = useCare();
  const [doctorId, setDoctorId] = useState(role === 'doctor' ? user.id : mockDoctor.id);
  const doctor = staff.find((s) => s.id === doctorId) || mockDoctor;

  const entries = queue.entries.filter((e) => e.doctorId === doctor.id);
  const defaultEntry = entries.find((e) => e.patientId && !['done', 'no_show'].includes(e.status)) || entries.find((e) => e.status === 'in_exam') || entries[0];
  const [selectedId, setSelectedId] = useState(defaultEntry?.id || null);
  const selected = entries.find((e) => e.id === selectedId) || null;
  const panelRef = useRef(null);

  useEffect(() => {
    if (!entries.some((e) => e.id === selectedId)) setSelectedId(defaultEntry?.id || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor.id]);

  const onSelect = (id) => {
    setSelectedId(id);
    if (window.matchMedia('(max-width: 1023px)').matches) {
      setTimeout(() => panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    }
  };

  return (
    <div className="space-y-5">
      <GlassCard initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden p-5 sm:p-6">
        <div aria-hidden className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gradient-to-br from-sky-200/60 to-teal-200/50 blur-2xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-teal-500 text-white shadow-lg">
              <Stethoscope className="h-7 w-7" aria-hidden />
            </span>
            <div>
              <h1 className="text-lg font-bold leading-snug text-slate-800 sm:text-xl">
                <DissolveText text={t('doctor.greeting', { name: personName(doctor, pick) })} />
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {t('doctor.subtitle', { dept: deptLabel(doctor.department, lang), room: pick(doctor.room) || '-' })} · {doctor.licenseNo}
              </p>
            </div>
          </div>
          {role === 'admin' && (
            <label className="w-full sm:w-64">
              <span className="label">{t('nav.roles.doctor')}</span>
              <select className="input" value={doctor.id} onChange={(e) => setDoctorId(e.target.value)}>
                {staff.filter((s) => s.role === 'doctor').map((s) => (
                  <option key={s.id} value={s.id}>
                    {personName(s, pick)} · {deptLabel(s.department, lang)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </GlassCard>

      <QueueStats doctor={doctor} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
        <QueuePanel doctor={doctor} selectedId={selectedId} onSelect={onSelect} />
        <motion.div ref={panelRef} className="scroll-mt-28">
          <PreVisitPanel entry={selected} />
        </motion.div>
      </div>

      <ScheduleGrid doctor={doctor} />
    </div>
  );
}
