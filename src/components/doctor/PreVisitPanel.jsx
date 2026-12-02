import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertOctagon, Braces, CheckCircle2, ClipboardList, Cpu, Droplet, HeartPulse, NotebookPen, Phone, Pill, Settings2, Sparkles, UserRound } from 'lucide-react';
import GlassCard from '../GlassCard';
import Button from '../Button';
import { AiStatusBadge } from '../AiStatusButton';
import { DissolveText } from '../DissolveText';
import { useLang } from '../../context/LanguageContext';
import { useCare } from '../../context/CareStore';
import { useAi } from '../../context/AiContext';
import { analyzeIntake, buildIngestionPayload } from '../../services/localAiConnector';
import { chronicList, personName } from '../../lib/display';
import { spring } from '../../lib/motion';
import { cx } from '../../lib/utils';

const urgencyTone = {
  Normal: 'bg-emerald-100 text-emerald-700',
  Urgent: 'bg-amber-100 text-amber-800',
  Emergency: 'bg-rose-600 text-white',
};

export default function PreVisitPanel({ entry }) {
  const { t, lang, pick } = useLang();
  const { patients, appointments, notes, setNote, setAppointmentAi } = useCare();
  const { status, config, isRealOnline, openSettings } = useAi();
  const [draft, setDraft] = useState('');
  const [saved, setSaved] = useState(false);
  const [gen, setGen] = useState({ running: false, stream: '', error: '' });
  const abortRef = useRef(null);

  const patient = entry?.patientId ? patients[entry.patientId] : null;
  const apt = entry?.appointmentId ? appointments.find((a) => a.id === entry.appointmentId) : null;
  const noteKey = entry ? `${entry.id}` : null;

  useEffect(() => {
    setDraft(noteKey ? notes[noteKey] || '' : '');
    setSaved(false);
    setGen({ running: false, stream: '', error: '' });
    abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteKey]);

  // debounce-save clinical notes to LocalStorage
  useEffect(() => {
    if (!noteKey || draft === (notes[noteKey] || '')) return undefined;
    const id = setTimeout(() => {
      setNote(noteKey, draft);
      setSaved(true);
    }, 600);
    return () => clearTimeout(id);
  }, [draft, noteKey, notes, setNote]);

  if (!entry) {
    return (
      <GlassCard className="grid min-h-[300px] place-items-center p-6 text-center text-sm text-slate-400">
        <span>
          <UserRound className="mx-auto mb-2 h-10 w-10 text-slate-300" aria-hidden />
          {t('doctor.selectPatient')}
        </span>
      </GlassCard>
    );
  }

  const ingestion = patient ? buildIngestionPayload(patient, apt) : null;
  const ai = apt?.aiSummary;

  const generate = async () => {
    if (!patient) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setGen({ running: true, stream: '', error: '' });
    try {
      const result = await analyzeIntake(config, ingestion, {
        signal: ctrl.signal,
        onToken: (tok) => setGen((g) => ({ ...g, stream: g.stream + tok })),
      });
      if (apt) setAppointmentAi(apt.id, { ...result, model: config.model, at: Date.now() });
      setGen({ running: false, stream: '', error: '' });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setGen({ running: false, stream: '', error: err?.message || 'error' });
    }
  };

  const allergies = patient?.drugAllergies || [];

  return (
    <GlassCard className="overflow-hidden p-0">
      <div className="border-b border-white/70 bg-gradient-to-r from-teal-50/80 to-sky-50/80 p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">{t('doctor.previsit')}</p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={entry.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={spring} className="mt-1">
            <h2 className="text-xl font-extrabold text-slate-800">{patient ? personName(patient, pick) : t('doctor.anonymous', { no: entry.no })}</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {t('booking.queueNo', { no: entry.no })} · {entry.time}
              {patient && ` · ${patient.hn} · ${ingestion.age_and_gender}`}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {patient ? (
          <>
            {/* Allergy alert — red, prominent */}
            {allergies.length > 0 ? (
              <motion.div
                initial={{ scale: 0.98, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={spring}
                role="alert"
                className="flex items-start gap-3 rounded-2xl bg-gradient-to-r from-rose-600 to-red-500 p-4 text-white shadow-[0_10px_30px_rgba(225,29,72,0.35)]"
              >
                <AlertOctagon className="h-7 w-7 shrink-0 animate-pulse" aria-hidden />
                <div>
                  <p className="text-base font-extrabold">{t('doctor.allergyAlert', { list: allergies.join(', ') })}</p>
                  <p className="text-sm text-white/90">{t('doctor.allergyAlertSub')}</p>
                </div>
              </motion.div>
            ) : (
              <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                {t('doctor.noAllergy')}
              </p>
            )}

            <dl className="grid gap-3 sm:grid-cols-2">
              <Info Icon={ClipboardList} label={t('doctor.complaint')} value={apt?.chiefComplaint || '-'} wide />
              <Info Icon={ClipboardList} label={t('doctor.duration')} value={apt?.duration || '-'} />
              <Info Icon={HeartPulse} label={t('doctor.chronic')} value={chronicList(patient, lang).join(', ') || t('common.none')} />
              <Info Icon={Pill} label={t('doctor.meds')} value={patient.regularMedications || '-'} />
              <Info Icon={Droplet} label={t('doctor.blood')} value={patient.bloodType || t('health.unknown')} />
              <Info
                Icon={Phone}
                label={t('doctor.emergencyContact')}
                value={patient.emergencyContact?.name ? `${patient.emergencyContact.name} (${patient.emergencyContact.relation || '-'}) ${patient.emergencyContact.phone}` : '-'}
                wide
              />
            </dl>
          </>
        ) : (
          <p className="rounded-2xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">{t('doctor.anonymousNote')}</p>
        )}

        {/* AI Clinical Summary */}
        <section className="rounded-3xl border border-white/80 bg-white/65 p-4 shadow-glass">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-700">
              <Cpu className="h-4 w-4 text-teal-600" aria-hidden />
              {t('doctor.aiSummary')}
            </h3>
            <button type="button" onClick={openSettings} className="flex min-h-[36px] items-center gap-1.5 rounded-xl px-2 text-xs font-semibold text-teal-700 hover:bg-teal-50">
              <Settings2 className="h-4 w-4" aria-hidden />
              {t('doctor.openAiSettings')}
            </button>
          </div>

          {ai ? (
            <div className="mt-3 space-y-2.5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cx('chip', urgencyTone[ai.urgency_level])}>
                  {t('doctor.urgency')}: {ai.urgency_level}
                </span>
                {ai.recommended_department && (
                  <span className="chip bg-sky-50 text-sky-700">
                    {t('doctor.recommendedDept')}: {ai.recommended_department}
                  </span>
                )}
                {ai.model && <span className="chip bg-slate-100 font-mono text-slate-500">{ai.model}</span>}
              </div>
              <p className="leading-relaxed text-slate-700">{ai.clinical_summary}</p>
              {ai.allergy_warning && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 font-semibold text-rose-700">
                  {t('doctor.allergyWarning')}: {ai.allergy_warning}
                </p>
              )}
            </div>
          ) : (
            <>
              <AiStatusBadge status={status} className="mt-3 w-full" />
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                <DissolveText text={config.mode === 'demo' && status === 'online' ? t('doctor.aiDemoNote') : t('doctor.aiPendingNote')} />
              </p>
            </>
          )}

          {patient && isRealOnline && (
            <div className="mt-3">
              <Button variant="soft" size="sm" onClick={generate} loading={gen.running}>
                {!gen.running && <Sparkles className="h-4 w-4" aria-hidden />}
                {gen.running ? t('doctor.generating') : t('doctor.generate')}
              </Button>
              {gen.stream && <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-900/90 p-3 font-mono text-xs text-teal-100">{gen.stream}</pre>}
              {gen.error && <p className="error-text">{t('doctor.aiError', { msg: gen.error })}</p>}
            </div>
          )}

          {ingestion && (
            <details className="group mt-3 rounded-xl bg-slate-50/80 px-3 py-2 text-xs text-slate-600">
              <summary className="flex min-h-[32px] cursor-pointer items-center gap-1.5 font-semibold">
                <Braces className="h-3.5 w-3.5" aria-hidden />
                {t('doctor.ingestion')}
              </summary>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed">{JSON.stringify(ingestion, null, 2)}</pre>
            </details>
          )}
        </section>

        {/* Clinical notes */}
        <section>
          <label htmlFor="clinical-notes" className="label flex items-center gap-2">
            <NotebookPen className="h-4 w-4 text-teal-600" aria-hidden />
            {t('doctor.notes')}
          </label>
          <textarea
            id="clinical-notes"
            rows={5}
            className="input resize-y font-mono text-sm"
            placeholder={t('doctor.notesPlaceholder')}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setSaved(false);
            }}
          />
          <AnimatePresence>
            {saved && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="hint flex items-center gap-1 text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                {t('doctor.notesSaved')}
              </motion.p>
            )}
          </AnimatePresence>
        </section>
      </div>
    </GlassCard>
  );
}

function Info({ Icon, label, value, wide }) {
  return (
    <div className={cx('rounded-2xl border border-white/80 bg-white/60 p-3', wide && 'sm:col-span-2')}>
      <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-semibold text-slate-800">{value}</dd>
    </div>
  );
}
