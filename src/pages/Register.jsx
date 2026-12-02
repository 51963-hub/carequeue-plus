import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, BadgeCheck, Cake, Check, Mail, MessageCircle, Phone, UserPlus } from 'lucide-react';
import TopNavbar from '../components/TopNavbar';
import AmbientBackground from '../components/AmbientBackground';
import SegmentedTabs from '../components/SegmentedTabs';
import Button from '../components/Button';
import Field from '../components/Field';
import OtpInput from '../components/OtpInput';
import PdpaConsent from '../components/PdpaConsent';
import { T } from '../components/DissolveText';
import { useLang } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useAuth, ROLE_HOME } from '../context/AuthContext';
import { useCare } from '../context/CareStore';
import { useOtp } from '../lib/useOtp';
import { submitPayload } from '../lib/payloadLog';
import { spring } from '../lib/motion';
import { calcAge, cx, isEmail, isThaiMobile, isValidIdOrPassport, toISODate } from '../lib/utils';

export default function Register() {
  const { t } = useLang();
  const { toast } = useToast();
  const { login } = useAuth();
  const { registerPatient } = useCare();
  const navigate = useNavigate();
  const otp = useOtp();

  const [method, setMethod] = useState('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [email, setEmail] = useState('');
  const [lineLinked, setLineLinked] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', birthDate: '', gender: '', idNumber: '' });
  const [pdpa, setPdpa] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const age = useMemo(() => calcAge(form.birthDate), [form.birthDate]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target ? e.target.value : e }));

  const verified = (method === 'phone' && phoneVerified) || (method === 'email' && isEmail(email)) || (method === 'line' && lineLinked);

  const requestOtp = () => {
    if (!isThaiMobile(phone)) return setErrors((e) => ({ ...e, phone: t('login.phoneInvalid') }));
    setErrors((e) => ({ ...e, phone: undefined }));
    const c = otp.request();
    toast(t('login.otpSent', { code: c }), 'info', 7000);
    return undefined;
  };

  const verifyOtp = () => {
    if (otp.verify(code)) {
      setPhoneVerified(true);
      setErrors((e) => ({ ...e, otp: undefined, verify: undefined }));
      toast(t('register.otpVerified'), 'success');
    } else {
      setErrors((e) => ({ ...e, otp: otp.code ? t('login.otpInvalid') : t('login.otpRequestFirst') }));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!verified) errs.verify = method === 'email' ? t('login.emailInvalid') : t('register.verifyRequired');
    if (!form.firstName.trim()) errs.firstName = t('common.required');
    if (!form.lastName.trim()) errs.lastName = t('common.required');
    if (!form.birthDate || age == null) errs.birthDate = t('common.required');
    if (!form.gender) errs.gender = t('common.required');
    if (!isValidIdOrPassport(form.idNumber)) errs.idNumber = t('register.idInvalid');
    if (!pdpa) errs.pdpa = true;
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast(errs.pdpa && Object.keys(errs).length === 1 ? t('pdpa.required') : t('common.fillRequired'), 'warning');
      return;
    }

    setBusy(true);
    const { patient, existing } = registerPatient({
      ...form,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      age,
      phone: method === 'phone' ? phone.replace(/[\s-]/g, '') : '',
      email: method === 'email' ? email.trim() : '',
      lineLinked: method === 'line',
    });

    await submitPayload('/patients/register', {
      verification_method: method,
      phone: method === 'phone' ? phone.replace(/[\s-]/g, '') : null,
      email: method === 'email' ? email.trim() : null,
      line_linked: method === 'line',
      first_name: form.firstName.trim(),
      last_name: form.lastName.trim(),
      birth_date: form.birthDate,
      age,
      gender: form.gender,
      national_id_or_passport: form.idNumber.replace(/[\s-]/g, ''),
      hn: patient.hn,
      role: 'patient',
      pdpa_accepted: true,
    });

    login('patient', patient.id);
    toast(existing ? t('register.existing', { hn: patient.hn }) : t('register.success', { hn: patient.hn }), 'success', 5000);
    setBusy(false);
    navigate(ROLE_HOME.patient);
  };

  const methodTabs = [
    { value: 'phone', label: t('register.methods.phone'), icon: <Phone className="h-4 w-4" aria-hidden /> },
    { value: 'email', label: t('register.methods.email'), icon: <Mail className="h-4 w-4" aria-hidden /> },
    { value: 'line', label: t('register.methods.line'), icon: <MessageCircle className="h-4 w-4" aria-hidden /> },
  ];

  return (
    <div className="relative flex min-h-[100dvh] flex-col">
      <AmbientBackground />
      <TopNavbar />
      <main className="mx-auto w-full max-w-2xl flex-1 px-3 py-6 sm:px-5 sm:py-10">
        <Link to="/login" className="mb-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-slate-600 hover:text-teal-700">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {t('common.back')}
        </Link>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="glass rounded-[28px] p-4 sm:p-8">
          <div className="text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-500 text-white shadow-lg">
              <UserPlus className="h-7 w-7" aria-hidden />
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-800">
              <T k="register.title" />
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              <T k="register.subtitle" />
            </p>
          </div>

          {/* Step indicator */}
          <ol className="mt-6 grid grid-cols-2 gap-2">
            {[
              { n: 1, k: 'register.step1', sub: null, active: true },
              { n: 2, k: 'register.step2', sub: 'register.step2Hint', active: false },
            ].map((s) => (
              <li key={s.n} className={cx('flex items-center gap-2.5 rounded-2xl border p-2.5', s.active ? 'border-teal-200 bg-teal-50/80' : 'border-white/80 bg-white/50')}>
                <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold', s.active ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-500')}>{s.n}</span>
                <span className="min-w-0 leading-tight">
                  <span className={cx('block text-sm font-bold', s.active ? 'text-teal-800' : 'text-slate-500')}>{t(s.k)}</span>
                  {s.sub && <span className="block text-[11px] text-slate-400">{t(s.sub)}</span>}
                </span>
              </li>
            ))}
          </ol>

          <form onSubmit={submit} noValidate className="mt-7 space-y-6">
            {/* Identity verification */}
            <section className="space-y-3">
              <p className="label mb-0">
                {t('register.verifyMethod')} <span className="text-rose-500">*</span>
              </p>
              <SegmentedTabs id="reg-method" options={methodTabs} value={method} onChange={(v) => setMethod(v)} size="sm" />
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={method}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={spring}
                  className="space-y-3"
                >
                  {method === 'phone' &&
                    (phoneVerified ? (
                      <VerifiedRow text={`${t('register.otpVerified')} · ${phone}`} />
                    ) : (
                      <>
                        <Field label={t('login.phone')} htmlFor="reg-phone" error={errors.phone}>
                          <div className="flex gap-2">
                            <input
                              id="reg-phone"
                              type="tel"
                              inputMode="tel"
                              autoComplete="tel"
                              className={cx('input min-w-0 flex-1', errors.phone && 'input-error')}
                              placeholder={t('login.phonePlaceholder')}
                              value={phone}
                              onChange={(e) => setPhone(e.target.value.replace(/[^\d-\s]/g, '').slice(0, 12))}
                            />
                            <Button variant="soft" onClick={requestOtp} disabled={otp.left > 0} className="shrink-0 whitespace-nowrap px-3 sm:px-4">
                              {otp.left > 0 ? t('login.resendIn', { s: otp.left }) : t('login.requestOtp')}
                            </Button>
                          </div>
                        </Field>
                        <Field label={t('login.otpLabel')} error={errors.otp}>
                          <OtpInput value={code} onChange={setCode} error={!!errors.otp} label={t('login.otpLabel')} idPrefix="reg-otp" />
                        </Field>
                        <Button variant="glass" onClick={verifyOtp} disabled={code.length !== 6} className="w-full">
                          <BadgeCheck className="h-4 w-4" aria-hidden />
                          {t('register.verifyOtp')}
                        </Button>
                      </>
                    ))}
                  {method === 'email' && (
                    <Field label={t('register.email')} htmlFor="reg-email" required>
                      <input
                        id="reg-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        className="input"
                        placeholder={t('register.emailPlaceholder')}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </Field>
                  )}
                  {method === 'line' &&
                    (lineLinked ? (
                      <VerifiedRow text={t('register.lineConnected')} />
                    ) : (
                      <Button
                        variant="line"
                        size="lg"
                        className="w-full"
                        onClick={() => {
                          setLineLinked(true);
                          toast(t('login.lineToast'), 'info');
                        }}
                      >
                        <MessageCircle className="h-5 w-5" aria-hidden />
                        {t('register.lineConnect')}
                      </Button>
                    ))}
                </motion.div>
              </AnimatePresence>
              {errors.verify && <p className="error-text">{errors.verify}</p>}
            </section>

            {/* Basic info */}
            <section className="space-y-4">
              <h2 className="section-title">{t('register.basicInfo')}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t('register.firstName')} htmlFor="reg-fn" required error={errors.firstName}>
                  <input id="reg-fn" autoComplete="given-name" className={cx('input', errors.firstName && 'input-error')} value={form.firstName} onChange={set('firstName')} />
                </Field>
                <Field label={t('register.lastName')} htmlFor="reg-ln" required error={errors.lastName}>
                  <input id="reg-ln" autoComplete="family-name" className={cx('input', errors.lastName && 'input-error')} value={form.lastName} onChange={set('lastName')} />
                </Field>
                <Field label={t('register.birthDate')} htmlFor="reg-bd" required error={errors.birthDate}>
                  <div className="relative">
                    <input
                      id="reg-bd"
                      type="date"
                      autoComplete="bday"
                      max={toISODate(new Date())}
                      min="1900-01-01"
                      className={cx('input', errors.birthDate && 'input-error')}
                      value={form.birthDate}
                      onChange={set('birthDate')}
                    />
                  </div>
                  <AnimatePresence>
                    {age != null && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.9, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={spring}
                        className="chip mt-2 bg-teal-50 text-teal-700"
                      >
                        <Cake className="h-3.5 w-3.5" aria-hidden />
                        {t('register.age', { n: age })} · {t('register.ageAuto')}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Field>
                <Field label={t('register.gender')} required error={errors.gender}>
                  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('register.gender')}>
                    {['male', 'female', 'other'].map((g) => {
                      const active = form.gender === g;
                      return (
                        <motion.button
                          key={g}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setForm((f) => ({ ...f, gender: g }))}
                          className={cx(
                            'relative min-h-[48px] rounded-2xl border px-2 text-sm font-semibold leading-tight',
                            active ? 'border-teal-300 bg-white text-teal-700' : 'border-slate-200/70 bg-white/60 text-slate-500',
                          )}
                        >
                          {active && <motion.span layoutId="gender-pill" transition={spring} className="absolute inset-0 rounded-2xl ring-2 ring-teal-400/60" />}
                          <span className="relative">{t(`register.genders.${g}`)}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </Field>
              </div>
              <Field label={t('register.idLabel')} htmlFor="reg-id" required hint={t('register.idHint')} error={errors.idNumber}>
                <input
                  id="reg-id"
                  className={cx('input tracking-wide', errors.idNumber && 'input-error')}
                  placeholder={t('register.idPlaceholder')}
                  value={form.idNumber}
                  onChange={(e) => setForm((f) => ({ ...f, idNumber: e.target.value.slice(0, 17) }))}
                  autoComplete="off"
                />
              </Field>
            </section>

            <PdpaConsent checked={pdpa} onChange={setPdpa} error={errors.pdpa} id="reg-pdpa" />

            <Button type="submit" size="lg" loading={busy} className="w-full">
              {!busy && <Check className="h-5 w-5" aria-hidden />}
              {t('register.submit')}
            </Button>
            <p className="text-center text-xs text-slate-400">{t('register.payloadNote')}</p>
            <p className="text-center text-sm text-slate-600">
              {t('register.haveAccount')}{' '}
              <Link to="/login" className="font-bold text-teal-700 underline decoration-teal-300 underline-offset-4">
                {t('register.signIn')}
              </Link>
            </p>
          </form>
        </motion.div>
      </main>
    </div>
  );
}

function VerifiedRow({ text }) {
  return (
    <motion.p
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={spring}
      className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3.5 text-sm font-semibold text-emerald-700"
    >
      <BadgeCheck className="h-5 w-5" aria-hidden />
      {text}
    </motion.p>
  );
}
