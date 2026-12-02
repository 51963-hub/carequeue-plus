import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, CalendarCheck, Eye, EyeOff, HeartPulse, LogIn, MessageCircle, ShieldCheck, Sparkles, Stethoscope, User, UserCog } from 'lucide-react';
import TopNavbar from '../components/TopNavbar';
import AmbientBackground from '../components/AmbientBackground';
import SegmentedTabs from '../components/SegmentedTabs';
import Button from '../components/Button';
import Field from '../components/Field';
import OtpInput from '../components/OtpInput';
import { DissolveText, T } from '../components/DissolveText';
import { useLang } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useAuth, ROLE_HOME } from '../context/AuthContext';
import { useCare } from '../context/CareStore';
import { useOtp } from '../lib/useOtp';
import { mockAdmin, mockDoctor, mockPatient } from '../schemas/mockEntities';
import { spring, staggerContainer, riseItem } from '../lib/motion';
import { cx, isEmail, isLicense, isThaiMobile } from '../lib/utils';

export default function Login() {
  const { t, pick } = useLang();
  const { role: sessionRole, user } = useAuth();
  const [tab, setTab] = useState('patient');

  if (sessionRole && user) return <Navigate to={ROLE_HOME[sessionRole]} replace />;

  const tabs = [
    { value: 'patient', label: t('login.tabs.patient'), sub: t('login.tabs.patientSub'), icon: <User className="h-4 w-4" aria-hidden /> },
    { value: 'doctor', label: t('login.tabs.doctor'), sub: t('login.tabs.doctorSub'), icon: <Stethoscope className="h-4 w-4" aria-hidden /> },
    { value: 'admin', label: t('login.tabs.admin'), sub: t('login.tabs.adminSub'), icon: <UserCog className="h-4 w-4" aria-hidden /> },
  ];

  return (
    <div className="relative flex min-h-[100dvh] flex-col">
      <AmbientBackground />
      <TopNavbar />
      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:py-12">
        {/* Hero */}
        <motion.section variants={staggerContainer} initial="hidden" animate="show" className="order-2 lg:order-1">
          <motion.span variants={riseItem} className="glass inline-flex max-w-full items-start gap-2 rounded-2xl px-3.5 py-2 text-xs font-semibold text-teal-800 sm:text-sm">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden />
            <T k="login.badge" />
          </motion.span>
          <motion.h1 variants={riseItem} className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-slate-800 sm:text-4xl lg:text-5xl">
            <T k="login.heroTitle" />
            <br />
            <span className="bg-gradient-to-r from-teal-600 to-sky-600 bg-clip-text text-transparent">
              <T k="login.heroTitle2" />
            </span>
          </motion.h1>
          <motion.p variants={riseItem} className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            <T k="login.heroSubtitle" />
          </motion.p>
          <motion.ul variants={staggerContainer} className="mt-7 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {[
              { k: 'login.f1', Icon: CalendarCheck },
              { k: 'login.f2', Icon: BellRing },
              { k: 'login.f3', Icon: ShieldCheck },
            ].map(({ k, Icon }) => (
              <motion.li key={k} variants={riseItem} whileHover={{ y: -3 }} transition={spring} className="glass flex items-center gap-3 rounded-2xl p-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-50 to-sky-50 text-teal-700">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="text-sm font-semibold text-slate-700">
                  <T k={k} />
                </span>
              </motion.li>
            ))}
          </motion.ul>
          <motion.div variants={riseItem} className="mt-7 flex items-center gap-3 text-sm text-slate-500">
            <HeartPulse className="h-5 w-5 text-[#FB7185]" aria-hidden />
            <span>
              {pick(mockDoctor.prefix)} {pick(mockDoctor.firstName)} · {pick(mockAdmin.position)}
            </span>
          </motion.div>
        </motion.section>

        {/* Login card */}
        <motion.section
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={spring}
          className="order-1 w-full lg:order-2"
        >
          <motion.div layout transition={spring} className="glass mx-auto w-full max-w-lg rounded-[28px] p-4 sm:p-7">
            <motion.div layout="position" className="mb-5 text-center">
              <h2 className="text-2xl font-extrabold text-slate-800">
                <T k="login.cardTitle" />
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                <T k="login.cardSubtitle" />
              </p>
            </motion.div>
            <SegmentedTabs id="login-role" options={tabs} value={tab} onChange={setTab} />
            <div className="mt-6">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={tab}
                  initial={{ opacity: 0, x: 18, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, x: -18, filter: 'blur(6px)' }}
                  transition={spring}
                >
                  {tab === 'patient' && <PatientLogin />}
                  {tab === 'doctor' && <StaffLogin role="doctor" />}
                  {tab === 'admin' && <StaffLogin role="admin" />}
                </motion.div>
              </AnimatePresence>
            </div>
            <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-400">
              <DissolveText text={t('login.prototypeAuth')} />
            </p>
          </motion.div>
        </motion.section>
      </main>
    </div>
  );
}

function PatientLogin() {
  const { t, pick } = useLang();
  const { toast } = useToast();
  const { login } = useAuth();
  const { findPatientByPhone } = useCare();
  const navigate = useNavigate();
  const otp = useOtp();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState({});

  const finish = (patient) => {
    login('patient', patient.id);
    toast(t('login.welcome', { name: `${pick(patient.firstName)} ${pick(patient.lastName)}` }), 'success');
    navigate(ROLE_HOME.patient);
  };

  const requestOtp = () => {
    if (!isThaiMobile(phone)) return setErrors({ phone: t('login.phoneInvalid') });
    setErrors({});
    const c = otp.request();
    toast(t('login.otpSent', { code: c }), 'info', 7000);
    return undefined;
  };

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!isThaiMobile(phone)) errs.phone = t('login.phoneInvalid');
    else if (!otp.code) errs.otp = t('login.otpRequestFirst');
    else if (!otp.verify(code)) errs.otp = t('login.otpInvalid');
    setErrors(errs);
    if (Object.keys(errs).length) return;
    finish(findPatientByPhone(phone) || mockPatient);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label={t('login.phone')} htmlFor="login-phone" error={errors.phone}>
        <div className="flex gap-2">
          <input
            id="login-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className={cx('input min-w-0 flex-1', errors.phone && 'input-error')}
            placeholder={t('login.phonePlaceholder')}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d-\s]/g, '').slice(0, 12))}
            aria-invalid={!!errors.phone}
          />
          <Button variant="soft" onClick={requestOtp} disabled={otp.left > 0} className="shrink-0 whitespace-nowrap px-3 sm:px-4">
            {otp.left > 0 ? t('login.resendIn', { s: otp.left }) : t('login.requestOtp')}
          </Button>
        </div>
      </Field>
      <Field label={t('login.otpLabel')} error={errors.otp}>
        <OtpInput value={code} onChange={setCode} error={!!errors.otp} label={t('login.otpLabel')} idPrefix="login-otp" />
      </Field>
      <Button type="submit" size="lg" className="w-full">
        <LogIn className="h-5 w-5" aria-hidden />
        {t('login.signIn')}
      </Button>
      <div className="flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        {t('common.or')}
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <Button
        variant="line"
        size="lg"
        className="w-full"
        onClick={() => {
          toast(t('login.lineToast'), 'info');
          finish(mockPatient);
        }}
      >
        <MessageCircle className="h-5 w-5" aria-hidden />
        {t('login.lineLogin')}
      </Button>
      <p className="pt-1 text-center text-sm text-slate-600">
        {t('login.noAccount')}{' '}
        <Link to="/register" className="font-bold text-teal-700 underline decoration-teal-300 underline-offset-4 hover:text-teal-800">
          {t('login.registerLink')}
        </Link>
      </p>
    </form>
  );
}

function StaffLogin({ role }) {
  const { t, pick } = useLang();
  const { toast } = useToast();
  const { login } = useAuth();
  const { staff } = useCare();
  const navigate = useNavigate();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const isDoctor = role === 'doctor';

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (isDoctor ? !(isEmail(id) || isLicense(id)) : !isEmail(id)) errs.id = isDoctor ? t('login.doctorIdInvalid') : t('login.emailInvalid');
    if (password.length < 6) errs.password = t('login.passwordInvalid');
    setErrors(errs);
    if (Object.keys(errs).length) return;

    if (isDoctor) {
      const norm = (s) => s.replace(/\s/g, '').replace(/^ว\.?/, 'ว.').toLowerCase();
      const doc = staff.find((s) => s.email?.toLowerCase() === id.toLowerCase() || norm(s.licenseNo || '') === norm(id)) || mockDoctor;
      login('doctor', doc.id);
      toast(t('login.welcome', { name: `${pick(doc.prefix)} ${pick(doc.firstName)}` }), 'success');
      navigate(ROLE_HOME.doctor);
    } else {
      login('admin', mockAdmin.id);
      toast(t('login.welcome', { name: pick(mockAdmin.firstName) }), 'success');
      navigate(ROLE_HOME.admin);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label={isDoctor ? t('login.doctorId') : t('login.adminEmail')} htmlFor={`${role}-id`} error={errors.id}>
        <input
          id={`${role}-id`}
          type={isDoctor ? 'text' : 'email'}
          inputMode="email"
          autoComplete="username"
          className={cx('input', errors.id && 'input-error')}
          placeholder={isDoctor ? mockDoctor.email : mockAdmin.email}
          value={id}
          onChange={(e) => setId(e.target.value)}
          aria-invalid={!!errors.id}
        />
      </Field>
      <Field label={t('login.password')} htmlFor={`${role}-pw`} error={errors.password}>
        <div className="relative">
          <input
            id={`${role}-pw`}
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            className={cx('input pr-12', errors.password && 'input-error')}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={t('login.showPassword')}
            className="absolute right-1.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-xl text-slate-400 hover:text-slate-600"
          >
            {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
      </Field>
      <Button type="submit" size="lg" className="w-full">
        <LogIn className="h-5 w-5" aria-hidden />
        {t('login.signIn')}
      </Button>
      <p className="text-center text-xs text-slate-500">{t('login.forgot')}</p>
    </form>
  );
}
