import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, CircleDashed, Cpu, Laptop, Lightbulb, Loader2, Server, ShieldCheck, WifiOff, Wrench, XCircle } from 'lucide-react';
import Modal, { CloseBtn } from './Modal';
import Button from './Button';
import { DissolveText } from './DissolveText';
import { useAi } from '../context/AiContext';
import { useLang } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useCare } from '../context/CareStore';
import { useAuth } from '../context/AuthContext';
import { AI_MODES, AI_STATUS, testConnection } from '../services/localAiConnector';
import { spring } from '../lib/motion';
import { cx } from '../lib/utils';

const MODE_META = [
  { id: 'demo', Icon: Wrench, port: 'no server' },
  { id: 'ollama', Icon: Laptop, port: 'http://localhost:11434' },
  { id: 'openai', Icon: Cpu, port: 'http://localhost:1234/v1' },
  { id: 'backend', Icon: Server, port: 'http://localhost:8000/api/v1' },
];

const DEMO_STATES = [
  { id: AI_STATUS.PENDING, Icon: WifiOff, cls: 'text-amber-600' },
  { id: AI_STATUS.LOADING, Icon: Loader2, cls: 'text-sky-600' },
  { id: AI_STATUS.ONLINE, Icon: CheckCircle2, cls: 'text-emerald-600' },
];

export default function LocalAiSettingsModal({ open, onClose }) {
  const { config, saveConfig } = useAi();
  const { t } = useLang();
  const { toast } = useToast();
  const { notify } = useCare();
  const { role } = useAuth();

  const [draft, setDraft] = useState(config);
  const [test, setTest] = useState(null); // { ok, status, models, message, latencyMs } | 'running'

  useEffect(() => {
    if (open) {
      setDraft(config);
      setTest(null);
    }
  }, [open, config]);

  const selectMode = (mode) => {
    setTest(null);
    setDraft((d) => ({
      ...d,
      mode,
      endpoint: mode === 'demo' ? '' : AI_MODES[mode].defaultEndpoint,
      model: mode === config.mode ? config.model : AI_MODES[mode].defaultModel,
    }));
  };

  const runTest = async () => {
    setTest('running');
    const res = await testConnection(draft);
    setTest(res);
  };

  const onSave = () => {
    const known = test && test !== 'running' ? test.status : undefined;
    const finalStatus = draft.mode === 'demo' ? draft.demoStatus : known;
    saveConfig(draft, finalStatus);
    toast(t('ai.saved'), 'success');
    if (role) notify(role, 'notif.aiSaved', { status: `ai.status.${finalStatus || 'loading'}` }, 'ai');
    onClose();
  };

  const guide = t(`ai.guide.${draft.mode}`);
  const isDemo = draft.mode === 'demo';

  const header = (
    <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-sky-500 via-teal-500 to-emerald-400 px-5 pb-5 pt-5 text-white sm:px-6">
      <div aria-hidden className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/20 blur-2xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/25 shadow-inner backdrop-blur">
            <Cpu className="h-6 w-6" aria-hidden />
          </span>
          <div>
            <h2 id="ai-modal-title" className="text-lg font-bold leading-snug sm:text-xl">
              <DissolveText text={t('ai.modalTitle')} />
            </h2>
            <p className="mt-1 text-sm text-white/90">
              <DissolveText text={t('ai.modalDesc')} />
            </p>
          </div>
        </div>
        <CloseBtn onClick={onClose} label={t('common.close')} className="bg-white/25 text-white hover:bg-white/40 hover:text-white" />
      </div>
    </div>
  );

  const footer = (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="glass" onClick={onClose}>
        {t('common.cancel')}
      </Button>
      <Button onClick={onSave}>
        <ShieldCheck className="h-4 w-4" aria-hidden />
        {t('ai.saveBtn')}
      </Button>
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} size="lg" header={header} footer={footer} labelledBy="ai-modal-title">
      <div className="space-y-6 pt-5">
        {/* 1. Mode cards */}
        <section>
          <h3 className="section-title mb-3">{t('ai.modeTitle')}</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {MODE_META.map(({ id, Icon, port }) => {
              const active = draft.mode === id;
              return (
                <motion.button
                  key={id}
                  type="button"
                  onClick={() => selectMode(id)}
                  whileTap={{ scale: 0.97 }}
                  whileHover={{ y: -2 }}
                  transition={spring}
                  aria-pressed={active}
                  className={cx(
                    'relative overflow-hidden rounded-2xl border p-4 text-left transition-colors',
                    active ? 'border-teal-300 bg-white' : 'border-white/80 bg-white/55 hover:bg-white/80',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="ai-mode-pill"
                      transition={spring}
                      className="absolute inset-0 rounded-2xl ring-2 ring-teal-400/70 shadow-[0_8px_28px_rgba(13,148,136,0.18)]"
                    />
                  )}
                  <div className="relative flex items-start gap-3">
                    <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', active ? 'bg-teal-600 text-white' : 'bg-teal-50 text-teal-700')}>
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-800">{t(`ai.modes.${id}.title`)}</span>
                        <span className="chip bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">{t(`ai.modes.${id}.tag`)}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">{t(`ai.modes.${id}.desc`)}</p>
                      <p className="mt-1.5 break-all font-mono text-[11px] text-teal-700">{port}</p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* 2. Fields */}
        <section>
          <h3 className="section-title mb-3">{t('ai.fieldsTitle')}</h3>
          <AnimatePresence mode="wait" initial={false}>
            {isDemo ? (
              <motion.div key="demo" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={spring}>
                <p className="label">{t('ai.demoStatus')}</p>
                <div className="grid grid-cols-3 gap-2">
                  {DEMO_STATES.map(({ id, Icon, cls }) => {
                    const active = draft.demoStatus === id;
                    return (
                      <motion.button
                        key={id}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          setTest(null);
                          setDraft((d) => ({ ...d, demoStatus: id }));
                        }}
                        aria-pressed={active}
                        className={cx(
                          'relative flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border px-2 text-center text-xs font-semibold',
                          active ? 'border-teal-300 bg-white text-slate-800' : 'border-white/80 bg-white/55 text-slate-500',
                        )}
                      >
                        {active && <motion.span layoutId="demo-state-pill" transition={spring} className="absolute inset-0 rounded-2xl ring-2 ring-teal-400/70" />}
                        <Icon className={cx('relative h-5 w-5', cls, id === 'loading' && active && 'animate-spin')} aria-hidden />
                        <span className="relative leading-tight">{t(`ai.status.${id}`)}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="real"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={spring}
                className="grid gap-4 sm:grid-cols-2"
              >
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="ai-endpoint">
                    {t('ai.endpoint')}
                  </label>
                  <input
                    id="ai-endpoint"
                    className="input font-mono text-sm"
                    value={draft.endpoint}
                    onChange={(e) => setDraft((d) => ({ ...d, endpoint: e.target.value }))}
                    placeholder={AI_MODES[draft.mode].defaultEndpoint}
                    inputMode="url"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="ai-model">
                    {t('ai.model')}
                  </label>
                  <input
                    id="ai-model"
                    className="input"
                    list="ai-model-list"
                    value={draft.model}
                    onChange={(e) => setDraft((d) => ({ ...d, model: e.target.value }))}
                    placeholder={t('ai.modelPlaceholder')}
                    autoComplete="off"
                  />
                  <datalist id="ai-model-list">
                    {['local-model', 'typhoon', 'qwen2.5', 'llama3.2', ...((test && test.models) || [])].map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="label" htmlFor="ai-key">
                    {t('ai.apiKey')}
                  </label>
                  <input
                    id="ai-key"
                    type="password"
                    className="input"
                    value={draft.apiKey || ''}
                    onChange={(e) => setDraft((d) => ({ ...d, apiKey: e.target.value }))}
                    placeholder={t('ai.apiKeyPlaceholder')}
                    autoComplete="off"
                  />
                  <p className="hint">{t('ai.apiKeyHint')}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-4 flex flex-col gap-3">
            <Button variant="soft" onClick={runTest} loading={test === 'running'} className="w-full sm:w-fit">
              {test !== 'running' && <CircleDashed className="h-4 w-4" aria-hidden />}
              {test === 'running' ? t('ai.testing') : t('ai.test')}
            </Button>
            <AnimatePresence>
              {test && test !== 'running' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={spring}
                  className="overflow-hidden"
                >
                  <TestResult test={test} isDemo={isDemo} onPick={(m) => setDraft((d) => ({ ...d, model: m }))} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* 3. Dynamic setup guide */}
        <section>
          <h3 className="section-title mb-3">{t('ai.guideTitle')}</h3>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={draft.mode}
              initial={{ opacity: 0, filter: 'blur(6px)', y: 6 }}
              animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
              exit={{ opacity: 0, filter: 'blur(6px)', y: -6 }}
              transition={{ duration: 0.28 }}
              className="rounded-2xl border border-sky-200 bg-sky-50/90 p-4"
            >
              <p className="mb-2 flex items-center gap-2 text-sm font-bold text-sky-800">
                <Lightbulb className="h-4 w-4" aria-hidden />
                {t(`ai.modes.${draft.mode}.title`)}
              </p>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-sky-900/90">
                {(Array.isArray(guide) ? guide : []).map((line) => (
                  <li key={line}>
                    <GuideLine text={line} />
                  </li>
                ))}
              </ol>
              {!isDemo && <p className="mt-3 text-xs leading-relaxed text-sky-800/80">{t('ai.httpsNote')}</p>}
            </motion.div>
          </AnimatePresence>
        </section>

        <p className="flex items-start gap-2 rounded-2xl bg-teal-50/80 p-3 text-xs leading-relaxed text-teal-800">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {t('ai.privacy')}
        </p>
      </div>
    </Modal>
  );
}

/** Render code-ish fragments (URLs, env vars, commands) in monospace. */
function GuideLine({ text }) {
  const parts = text.split(/(OLLAMA_ORIGINS="\*"|launchctl setenv OLLAMA_ORIGINS "\*"|ollama pull \S+|https?:\/\/[^\s)]+|\/api\/\S+|\{endpoint\}\/\S+|VITE_\w+)/g);
  return parts.map((p, i) =>
    i % 2 === 1 ? (
      <code key={i} className="break-all rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-[12px] text-sky-900">
        {p}
      </code>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

function TestResult({ test, isDemo, onPick }) {
  const { t } = useLang();
  if (isDemo) {
    return (
      <p className="rounded-2xl border border-teal-200 bg-teal-50/90 p-3 text-sm font-semibold text-teal-800">
        {t('ai.testDemo', { status: t(`ai.status.${test.status}`) })}
      </p>
    );
  }
  if (!test.ok) {
    return (
      <p className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 p-3 text-sm font-semibold text-rose-700">
        <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        {t('ai.testFail', { msg: test.message })}
      </p>
    );
  }
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
        <CheckCircle2 className="h-4 w-4" aria-hidden />
        {t('ai.testOk', { n: test.models.length, ms: test.latencyMs })}
      </p>
      {test.models.length > 0 && (
        <>
          <p className="mt-2 text-xs text-emerald-800/80">{t('ai.pickModel')}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {test.models.slice(0, 20).map((m) => (
              <motion.button
                key={m}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onPick(m)}
                className="rounded-full border border-emerald-200 bg-white px-3 py-1.5 font-mono text-xs text-emerald-800 hover:bg-emerald-100"
              >
                {m}
              </motion.button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
