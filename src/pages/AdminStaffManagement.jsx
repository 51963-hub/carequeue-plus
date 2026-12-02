import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, CalendarClock, FileUp, GraduationCap, ImagePlus, KeyRound, RotateCcw, Save, ShieldCheck, Stethoscope, Trash2, UserCog, UsersRound } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import Button from '../components/Button';
import Field from '../components/Field';
import Modal from '../components/Modal';
import PdpaConsent from '../components/PdpaConsent';
import { DissolveText } from '../components/DissolveText';
import { useLang } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useCare } from '../context/CareStore';
import { useAuth } from '../context/AuthContext';
import { departments, doctorPrefixes } from '../schemas/mockEntities';
import { deptLabel, personName } from '../lib/display';
import { submitPayload } from '../lib/payloadLog';
import { fileToThumb } from '../lib/image';
import { riseItem, spring, staggerContainer } from '../lib/motion';
import { buildSlots, cx, isEmail, isLicense, toMinutes, uid } from '../lib/utils';

const ROLES = ['doctor', 'nurse', 'pharmacist'];
const PER_QUEUE = [10, 15, 20, 30];

const emptyForm = () => ({
  prefix: 'นพ.',
  firstName: '',
  lastName: '',
  licenseNo: '',
  licenseFile: null,
  photo: '',
  department: 'internal_medicine',
  specialty: '',
  education: '',
  experience: '',
  days: [1, 2, 3],
  start: '09:00',
  end: '12:00',
  perQueue: 15,
  account: '',
  password: '',
  role: 'doctor',
  twoFactor: true,
  pdpa: false,
});

export default function AdminStaffManagement() {
  const { t, lang, pick } = useLang();
  const { toast } = useToast();
  const { user } = useAuth();
  const { staff, addStaff, removeStaff, notify } = useCare();
  const [f, setF] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [payload, setPayload] = useState(null);
  const [payloadOpen, setPayloadOpen] = useState(false);
  const formRef = useRef(null);

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }));
  const slots = useMemo(() => (toMinutes(f.end) > toMinutes(f.start) ? buildSlots(f.start, f.end, f.perQueue) : []), [f.start, f.end, f.perQueue]);

  const onLicenseFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrors((x) => ({ ...x, licenseFile: t('admin.fileTooLarge') }));
      e.target.value = '';
      return;
    }
    setErrors((x) => ({ ...x, licenseFile: undefined }));
    setF((s) => ({ ...s, licenseFile: { name: file.name, size: file.size, type: file.type } }));
  };

  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrors((x) => ({ ...x, photo: t('admin.fileTooLarge') }));
      e.target.value = '';
      return;
    }
    try {
      const thumb = await fileToThumb(file);
      setErrors((x) => ({ ...x, photo: undefined }));
      setF((s) => ({ ...s, photo: thumb }));
    } catch {
      setErrors((x) => ({ ...x, photo: t('admin.fileTooLarge') }));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.firstName.trim()) errs.firstName = t('common.required');
    if (!f.lastName.trim()) errs.lastName = t('common.required');
    if (!isLicense(f.licenseNo)) errs.licenseNo = t('admin.licenseInvalid');
    else if (staff.some((s) => (s.licenseNo || '').replace(/\s/g, '') === normLicense(f.licenseNo))) errs.licenseNo = t('admin.duplicate');
    if (!f.days.length) errs.days = t('admin.daysRequired');
    if (toMinutes(f.end) <= toMinutes(f.start)) errs.time = t('admin.timeInvalid');
    if (!f.account.trim() || (f.account.includes('@') && !isEmail(f.account))) errs.account = f.account.trim() ? t('login.emailInvalid') : t('common.required');
    if (f.password.length < 8) errs.password = t('admin.passwordInvalid');
    if (!f.pdpa) errs.pdpa = true;
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast(t('common.fillRequired'), 'warning');
      const first = formRef.current?.querySelector('[aria-invalid="true"], .input-error');
      first?.focus?.();
      return;
    }

    const prefixEn = doctorPrefixes.find((p) => p.value === f.prefix)?.en || '';
    const record = {
      id: uid('dr'),
      role: f.role,
      prefix: { th: f.prefix, en: prefixEn.replace(/\s*\(.*\)/, '') },
      firstName: { th: f.firstName.trim(), en: f.firstName.trim() },
      lastName: { th: f.lastName.trim(), en: f.lastName.trim() },
      licenseNo: normLicense(f.licenseNo),
      email: f.account.includes('@') ? f.account.trim() : '',
      username: f.account.includes('@') ? '' : f.account.trim(),
      department: f.department,
      specialty: { th: f.specialty.trim(), en: f.specialty.trim() },
      education: f.education.trim(),
      experience: f.experience.trim(),
      photo: f.photo || '',
      schedule: { days: [...f.days].sort(), start: f.start, end: f.end, minutesPerPatient: Number(f.perQueue), maxPerHour: Math.max(1, Math.floor(60 / f.perQueue)) },
      room: { th: '-', en: '-' },
      twoFactor: f.twoFactor,
      licenseFile: f.licenseFile?.name || '',
    };

    const body = {
      professional_identity: { prefix: f.prefix, first_name: record.firstName.th, last_name: record.lastName.th, license_no: record.licenseNo, license_document: f.licenseFile },
      public_profile: { department: f.department, specialty: record.specialty.th, education: record.education, experience: record.experience, has_photo: !!f.photo },
      schedule: { ...record.schedule, generated_time_slots: slots },
      account: { email: record.email || null, username: record.username || null, password: '********', role: f.role, two_factor_enabled: f.twoFactor },
      pdpa_accepted: true,
    };

    addStaff(record);
    await submitPayload('/admin/staff', body);
    notify('admin', 'notif.staffAdded', { name: `${f.prefix} ${record.firstName.th} ${record.lastName.th}` }, 'appointment');
    toast(t('admin.success', { name: `${f.prefix} ${record.firstName.th}` }), 'success', 4500);
    setPayload(body);
    setPayloadOpen(true);
    setF(emptyForm());
    setErrors({});
  };

  return (
    <div className="space-y-5">
      <GlassCard initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden p-5 sm:p-6">
        <div aria-hidden className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gradient-to-br from-teal-200/60 to-emerald-100/60 blur-2xl" />
        <div className="relative flex items-start gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-lg">
            <UserCog className="h-7 w-7" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-slate-800 sm:text-2xl">
              <DissolveText text={t('admin.title')} />
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              <DissolveText text={t('admin.subtitle', { name: pick(user.firstName), position: pick(user.position) })} />
            </p>
          </div>
        </div>
      </GlassCard>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <motion.form ref={formRef} onSubmit={submit} noValidate variants={staggerContainer} initial="hidden" animate="show" className="min-w-0 space-y-4">
          {/* 1. Professional identity */}
          <Section n={1} Icon={BadgeCheck} title={t('admin.s1')}>
            <div className="grid gap-4 sm:grid-cols-[140px_1fr_1fr]">
              <Field label={t('admin.prefix')} htmlFor="st-prefix" required>
                <select id="st-prefix" className="input" value={f.prefix} onChange={set('prefix')}>
                  {doctorPrefixes.map((p) => (
                    <option key={p.value} value={p.value}>
                      {lang === 'th' ? p.value : `${p.value} — ${p.en}`}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t('admin.firstName')} htmlFor="st-fn" required error={errors.firstName}>
                <input id="st-fn" className={cx('input', errors.firstName && 'input-error')} aria-invalid={!!errors.firstName} value={f.firstName} onChange={set('firstName')} />
              </Field>
              <Field label={t('admin.lastName')} htmlFor="st-ln" required error={errors.lastName}>
                <input id="st-ln" className={cx('input', errors.lastName && 'input-error')} aria-invalid={!!errors.lastName} value={f.lastName} onChange={set('lastName')} />
              </Field>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label={t('admin.license')} htmlFor="st-lic" required error={errors.licenseNo}>
                <input
                  id="st-lic"
                  className={cx('input font-semibold tracking-wide', errors.licenseNo && 'input-error')}
                  aria-invalid={!!errors.licenseNo}
                  placeholder={t('admin.licensePlaceholder')}
                  value={f.licenseNo}
                  onChange={set('licenseNo')}
                />
              </Field>
              <Field label={t('admin.licenseUpload')} hint={t('admin.uploadHint')} error={errors.licenseFile}>
                <FileDrop id="st-licfile" accept=".pdf,.jpg,.jpeg,.png" onChange={onLicenseFile} label={f.licenseFile?.name || t('admin.chooseFile')} Icon={FileUp} filled={!!f.licenseFile} />
              </Field>
            </div>
          </Section>

          {/* 2. Public profile */}
          <Section n={2} Icon={GraduationCap} title={t('admin.s2')}>
            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="shrink-0">
                <p className="label">{t('admin.photo')}</p>
                <label htmlFor="st-photo" className="group relative grid h-28 w-28 cursor-pointer place-items-center overflow-hidden rounded-3xl border-2 border-dashed border-teal-200 bg-white/60 hover:border-teal-400">
                  {f.photo ? <img src={f.photo} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-8 w-8 text-teal-400" aria-hidden />}
                  <input id="st-photo" type="file" accept="image/png,image/jpeg" className="sr-only" onChange={onPhoto} />
                </label>
                <p className={errors.photo ? 'error-text' : 'hint'}>{errors.photo || t('admin.photoHint')}</p>
              </div>
              <div className="grid flex-1 gap-4 sm:grid-cols-2">
                <Field label={t('admin.department')} htmlFor="st-dept" required>
                  <select id="st-dept" className="input" value={f.department} onChange={set('department')}>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d[lang]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t('admin.specialty')} htmlFor="st-spec">
                  <input id="st-spec" className="input" value={f.specialty} onChange={set('specialty')} placeholder={t('admin.specialtyPlaceholder')} />
                </Field>
                <Field label={t('admin.education')} htmlFor="st-edu" className="sm:col-span-2">
                  <textarea id="st-edu" rows={2} className="input resize-y" value={f.education} onChange={set('education')} placeholder={t('admin.educationPlaceholder')} />
                </Field>
                <Field label={t('admin.experience')} htmlFor="st-exp" className="sm:col-span-2">
                  <textarea id="st-exp" rows={2} className="input resize-y" value={f.experience} onChange={set('experience')} placeholder={t('admin.experiencePlaceholder')} />
                </Field>
              </div>
            </div>
          </Section>

          {/* 3. Schedule setup */}
          <Section n={3} Icon={CalendarClock} title={t('admin.s3')}>
            <Field label={t('admin.days')} required error={errors.days}>
              <div className="grid grid-cols-7 gap-1.5">
                {t('weekdaysShort').map((d, i) => {
                  const on = f.days.includes(i);
                  return (
                    <motion.button
                      key={d}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      aria-pressed={on}
                      aria-label={t('weekdaysLong')[i]}
                      onClick={() => setF((s) => ({ ...s, days: on ? s.days.filter((x) => x !== i) : [...s.days, i] }))}
                      className={cx(
                        'min-h-[46px] rounded-2xl border text-sm font-bold transition-colors',
                        on ? 'border-transparent bg-gradient-to-br from-teal-500 to-sky-500 text-white shadow-md' : 'border-slate-200/70 bg-white/60 text-slate-500',
                      )}
                    >
                      {d}
                    </motion.button>
                  );
                })}
              </div>
            </Field>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Field label={t('admin.start')} htmlFor="st-start" required>
                <input id="st-start" type="time" step={300} className={cx('input', errors.time && 'input-error')} value={f.start} onChange={set('start')} />
              </Field>
              <Field label={t('admin.end')} htmlFor="st-end" required>
                <input id="st-end" type="time" step={300} className={cx('input', errors.time && 'input-error')} value={f.end} onChange={set('end')} />
              </Field>
              <Field label={t('admin.perQueue')} htmlFor="st-pq" required className="col-span-2 sm:col-span-1">
                <select id="st-pq" className="input" value={f.perQueue} onChange={(e) => setF((s) => ({ ...s, perQueue: Number(e.target.value) }))}>
                  {PER_QUEUE.map((m) => (
                    <option key={m} value={m}>
                      {m} {t('common.minutes')}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {errors.time && <p className="error-text">{errors.time}</p>}
            <div className="mt-4 rounded-2xl bg-teal-50/70 p-3">
              <p className="text-xs font-bold text-teal-800">{t('admin.slotsPreview', { n: slots.length })}</p>
              <motion.div layout className="mt-2 flex flex-wrap gap-1.5">
                <AnimatePresence initial={false}>
                  {slots.map((s) => (
                    <motion.span
                      key={s}
                      layout
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={spring}
                      className="rounded-lg bg-white px-2 py-1 font-mono text-xs font-semibold text-teal-700 shadow-sm"
                    >
                      {s}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </motion.div>
            </div>
          </Section>

          {/* 4. Account & security */}
          <Section n={4} Icon={KeyRound} title={t('admin.s4')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('admin.accountId')} htmlFor="st-acc" required error={errors.account}>
                <input
                  id="st-acc"
                  className={cx('input', errors.account && 'input-error')}
                  aria-invalid={!!errors.account}
                  autoComplete="off"
                  value={f.account}
                  onChange={set('account')}
                  placeholder={t('admin.accountPlaceholder')}
                />
              </Field>
              <Field label={t('admin.password')} htmlFor="st-pw" required hint={t('admin.passwordHint')} error={errors.password}>
                <input
                  id="st-pw"
                  type="password"
                  autoComplete="new-password"
                  className={cx('input', errors.password && 'input-error')}
                  aria-invalid={!!errors.password}
                  value={f.password}
                  onChange={set('password')}
                />
              </Field>
              <Field label={t('admin.role')} htmlFor="st-role">
                <select id="st-role" className="input" value={f.role} onChange={set('role')}>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="flex items-end">
                <Toggle checked={f.twoFactor} onChange={(v) => setF((s) => ({ ...s, twoFactor: v }))} label={t('admin.twofa')} hint={t('admin.twofaHint')} />
              </div>
            </div>
            <div className="mt-4">
              <PdpaConsent checked={f.pdpa} onChange={(v) => setF((s) => ({ ...s, pdpa: v }))} error={errors.pdpa} id="staff-pdpa" />
            </div>
          </Section>

          <motion.div variants={riseItem} className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="glass" onClick={() => { setF(emptyForm()); setErrors({}); }}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              {t('admin.reset')}
            </Button>
            <Button type="submit" size="lg">
              <Save className="h-5 w-5" aria-hidden />
              {t('admin.submit')}
            </Button>
          </motion.div>
        </motion.form>

        {/* Staff list */}
        <aside className="lg:sticky lg:top-28">
          <GlassCard className="p-4 sm:p-5">
            <h2 className="section-title mb-3">
              <UsersRound className="h-5 w-5 text-teal-600" aria-hidden />
              {t('admin.staffList')} <span className="chip bg-teal-50 text-teal-700">{staff.length}</span>
            </h2>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {staff.map((s) => (
                  <motion.li
                    key={s.id}
                    layout
                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 40, height: 0 }}
                    transition={spring}
                    className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/60 p-3"
                  >
                    {s.photo ? (
                      <img src={s.photo} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-100 to-sky-100 text-teal-700">
                        <Stethoscope className="h-5 w-5" aria-hidden />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-800">{personName(s, pick)}</p>
                      <p className="truncate text-xs text-slate-500">
                        {deptLabel(s.department, lang)} · {s.licenseNo}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {s.schedule.days.map((d) => t('weekdaysShort')[d]).join(' ')} · {s.schedule.start}–{s.schedule.end}
                        {s.twoFactor && ' · 2FA'}
                      </p>
                    </div>
                    {s.seed ? (
                      <span className="chip shrink-0 bg-slate-100 text-slate-500">{t('admin.seed')}</span>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => {
                          removeStaff(s.id);
                          toast(t('admin.removed'), 'info');
                        }}
                        aria-label={`${t('admin.remove')} ${personName(s, pick)}`}
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </motion.button>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </GlassCard>
        </aside>
      </div>

      <Modal open={payloadOpen} onClose={() => setPayloadOpen(false)} size="md" title={t('admin.payloadTitle')}>
        <p className="mb-3 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-teal-600" aria-hidden />
          {t('admin.payloadNote')}
        </p>
        <pre className="overflow-x-auto rounded-2xl bg-slate-900/90 p-4 font-mono text-xs leading-relaxed text-teal-100">{payload && JSON.stringify(payload, null, 2)}</pre>
      </Modal>
    </div>
  );
}

const normLicense = (v) => `ว.${(v || '').replace(/\D/g, '')}`;

function Section({ n, Icon, title, children }) {
  return (
    <GlassCard stagger className="p-4 sm:p-6">
      <h2 className="mb-4 flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-500 to-sky-500 text-sm font-extrabold text-white shadow-md">{n}</span>
        <span className="flex items-center gap-2 text-base font-bold text-slate-800 sm:text-lg">
          <Icon className="hidden h-5 w-5 text-teal-600 sm:block" aria-hidden />
          {title}
        </span>
      </h2>
      {children}
    </GlassCard>
  );
}

function FileDrop({ id, accept, onChange, label, Icon, filled }) {
  return (
    <label
      htmlFor={id}
      className={cx(
        'flex min-h-[50px] cursor-pointer items-center gap-2 rounded-2xl border-2 border-dashed px-4 text-sm font-semibold transition-colors',
        filled ? 'border-teal-300 bg-teal-50/70 text-teal-800' : 'border-slate-200 bg-white/60 text-slate-500 hover:border-teal-300',
      )}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden />
      <span className="truncate">{label}</span>
      <input id={id} type="file" accept={accept} className="sr-only" onChange={onChange} />
    </label>
  );
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-start gap-3 rounded-2xl border border-white/80 bg-white/60 p-3 text-left"
    >
      <span className={cx('relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors', checked ? 'bg-teal-600' : 'bg-slate-300')}>
        <motion.span layout transition={spring} className={cx('absolute top-1 h-5 w-5 rounded-full bg-white shadow', checked ? 'right-1' : 'left-1')} />
      </span>
      <span>
        <span className="block text-sm font-semibold text-slate-700">{label}</span>
        <span className="block text-xs text-slate-500">{hint}</span>
      </span>
    </button>
  );
}
