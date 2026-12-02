import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Check, Cpu, Droplet, HeartPulse, PhoneCall } from 'lucide-react';
import Modal from '../Modal';
import Button from '../Button';
import Field from '../Field';
import { useLang } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useCare } from '../../context/CareStore';
import { submitPayload } from '../../lib/payloadLog';
import { spring } from '../../lib/motion';
import { cx, isThaiMobile } from '../../lib/utils';

const BLOOD = ['A', 'B', 'AB', 'O'];
const splitList = (s) => s.split(/[,،\n]/).map((x) => x.trim()).filter(Boolean);

/** Step 2 of onboarding — shown once before the first booking. */
export default function HealthProfileModal({ open, onClose, patient, onSaved }) {
  const { t } = useLang();
  const { toast } = useToast();
  const { updatePatient } = useCare();
  const [f, setF] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open || !patient) return;
    const options = t('health.chronicOptions');
    const known = (patient.chronicDiseases || []).filter((c) => options.includes(c));
    const other = (patient.chronicDiseases || []).filter((c) => !options.includes(c));
    setF({
      drug: (patient.drugAllergies || []).join(', '),
      food: (patient.foodAllergies || []).join(', '),
      noAllergy: patient.healthProfileCompleted && !(patient.drugAllergies || []).length && !(patient.foodAllergies || []).length,
      chronic: known,
      chronicOther: other.join(', '),
      meds: patient.regularMedications || '',
      blood: patient.bloodType || '',
      ecName: patient.emergencyContact?.name || '',
      ecPhone: patient.emergencyContact?.phone || '',
      ecRelation: patient.emergencyContact?.relation || '',
    });
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, patient?.id]);

  if (!f) return null;
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const toggleChronic = (c) => setF((s) => ({ ...s, chronic: s.chronic.includes(c) ? s.chronic.filter((x) => x !== c) : [...s.chronic, c] }));

  const save = async () => {
    const errs = {};
    if (!f.noAllergy && !f.drug.trim() && !f.food.trim()) errs.allergy = t('health.allergyRequired');
    if (!f.ecName.trim()) errs.ecName = t('common.required');
    if (!isThaiMobile(f.ecPhone)) errs.ecPhone = t('login.phoneInvalid');
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const drugAllergies = f.noAllergy ? [] : splitList(f.drug);
    const foodAllergies = f.noAllergy ? [] : splitList(f.food);
    const chronicDiseases = [...f.chronic, ...splitList(f.chronicOther)];
    const patch = {
      drugAllergies,
      foodAllergies,
      chronicDiseases,
      chronicDiseasesEn: undefined,
      regularMedications: f.meds.trim(),
      bloodType: f.blood,
      emergencyContact: { name: f.ecName.trim(), phone: f.ecPhone.replace(/[\s-]/g, ''), relation: f.ecRelation.trim() },
      healthProfileCompleted: true,
    };
    updatePatient(patient.id, patch);
    await submitPayload(`/patients/${patient.hn}/health-profile`, {
      patient_hn: patient.hn,
      drug_allergies: drugAllergies,
      food_allergies: foodAllergies,
      chronic_diseases: chronicDiseases,
      regular_medications: patch.regularMedications,
      blood_type: f.blood || 'unknown',
      emergency_contact: patch.emergencyContact,
      pdpa_accepted: true,
    });
    toast(t('health.saved'), 'success');
    onSaved?.({ ...patient, ...patch });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={t('health.title')}
      footer={
        <Button className="w-full" size="lg" onClick={save}>
          <Check className="h-5 w-5" aria-hidden />
          {t('health.save')}
        </Button>
      }
    >
      <p className="-mt-1 mb-5 text-sm text-slate-500">{t('health.subtitle')}</p>
      <div className="space-y-6">
        {/* Allergies — emphasised */}
        <section className={cx('rounded-3xl border-2 p-4 sm:p-5', errors.allergy ? 'border-rose-400 bg-rose-50/80' : 'border-rose-200 bg-gradient-to-br from-rose-50/90 to-orange-50/80')}>
          <h3 className="flex items-center gap-2 text-base font-bold text-rose-700">
            <AlertTriangle className="h-5 w-5" aria-hidden />
            {t('health.allergyTitle')}
          </h3>
          <p className="mt-2 flex items-start gap-2 rounded-2xl bg-white/80 p-3 text-xs leading-relaxed text-slate-600">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden />
            {t('health.allergyAiNote')}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label={t('health.drugAllergy')} htmlFor="hp-drug">
              <input id="hp-drug" className="input border-rose-200 font-semibold" disabled={f.noAllergy} value={f.drug} onChange={set('drug')} placeholder={t('health.drugPlaceholder')} />
            </Field>
            <Field label={t('health.foodAllergy')} htmlFor="hp-food">
              <input id="hp-food" className="input border-rose-200" disabled={f.noAllergy} value={f.food} onChange={set('food')} placeholder={t('health.foodPlaceholder')} />
            </Field>
          </div>
          <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              className="h-5 w-5 rounded accent-teal-600"
              checked={f.noAllergy}
              onChange={(e) => setF((s) => ({ ...s, noAllergy: e.target.checked }))}
            />
            {t('health.noAllergy')}
          </label>
          {errors.allergy && <p className="error-text">{errors.allergy}</p>}
        </section>

        <section>
          <h3 className="section-title mb-3">
            <HeartPulse className="h-5 w-5 text-teal-600" aria-hidden />
            {t('health.chronic')}
          </h3>
          <div className="flex flex-wrap gap-2">
            {t('health.chronicOptions').map((c) => {
              const on = f.chronic.includes(c);
              return (
                <motion.button
                  key={c}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  transition={spring}
                  aria-pressed={on}
                  onClick={() => toggleChronic(c)}
                  className={cx(
                    'min-h-[42px] rounded-full border px-4 text-sm font-semibold transition-colors',
                    on ? 'border-teal-500 bg-teal-600 text-white shadow-md' : 'border-slate-200 bg-white/70 text-slate-600 hover:border-teal-300',
                  )}
                >
                  {on && <Check className="-ml-1 mr-1 inline h-4 w-4" aria-hidden />}
                  {c}
                </motion.button>
              );
            })}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label={t('health.chronicOther')} htmlFor="hp-co">
              <input id="hp-co" className="input" value={f.chronicOther} onChange={set('chronicOther')} />
            </Field>
            <Field label={t('health.meds')} htmlFor="hp-meds">
              <input id="hp-meds" className="input" value={f.meds} onChange={set('meds')} placeholder={t('health.medsPlaceholder')} />
            </Field>
          </div>
        </section>

        <section>
          <h3 className="section-title mb-3">
            <Droplet className="h-5 w-5 text-rose-500" aria-hidden />
            {t('health.bloodType')}
          </h3>
          <div className="grid grid-cols-5 gap-2">
            {[...BLOOD, ''].map((b) => {
              const on = f.blood === b;
              return (
                <motion.button
                  key={b || 'unknown'}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  aria-pressed={on}
                  onClick={() => setF((s) => ({ ...s, blood: b }))}
                  className={cx('relative min-h-[46px] rounded-2xl border text-sm font-bold', on ? 'border-teal-300 bg-white text-teal-700' : 'border-slate-200/70 bg-white/60 text-slate-500')}
                >
                  {on && <motion.span layoutId="blood-pill" transition={spring} className="absolute inset-0 rounded-2xl ring-2 ring-teal-400/60" />}
                  <span className="relative">{b || t('health.unknown')}</span>
                </motion.button>
              );
            })}
          </div>
        </section>

        <section>
          <h3 className="section-title mb-3">
            <PhoneCall className="h-5 w-5 text-sky-600" aria-hidden />
            {t('health.emergency')}
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t('health.emergencyName')} htmlFor="hp-ecn" required error={errors.ecName} className="sm:col-span-3">
              <input id="hp-ecn" className={cx('input', errors.ecName && 'input-error')} value={f.ecName} onChange={set('ecName')} />
            </Field>
            <Field label={t('health.emergencyPhone')} htmlFor="hp-ecp" required error={errors.ecPhone} className="sm:col-span-2">
              <input id="hp-ecp" type="tel" inputMode="tel" className={cx('input', errors.ecPhone && 'input-error')} value={f.ecPhone} onChange={set('ecPhone')} placeholder="08x-xxx-xxxx" />
            </Field>
            <Field label={t('health.relation')} htmlFor="hp-ecr">
              <input id="hp-ecr" className="input" value={f.ecRelation} onChange={set('ecRelation')} placeholder={t('health.relationPlaceholder')} />
            </Field>
          </div>
        </section>
      </div>
    </Modal>
  );
}
