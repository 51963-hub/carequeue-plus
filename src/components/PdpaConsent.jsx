import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ShieldCheck } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';
import { useLang } from '../context/LanguageContext';
import { spring } from '../lib/motion';
import { cx } from '../lib/utils';

/** Mandatory PDPA consent checkbox (patient & doctor forms). */
export default function PdpaConsent({ checked, onChange, error, id = 'pdpa' }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div
        className={cx(
          'flex items-start gap-3 rounded-2xl border p-3.5 transition-colors',
          error ? 'border-rose-300 bg-rose-50/70' : checked ? 'border-teal-200 bg-teal-50/70' : 'border-white/80 bg-white/60',
        )}
      >
        <label htmlFor={id} className="relative mt-0.5 grid h-6 w-6 shrink-0 cursor-pointer place-items-center">
          <input
            id={id}
            type="checkbox"
            required
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-err` : undefined}
            className="peer absolute inset-0 h-6 w-6 cursor-pointer appearance-none rounded-lg border-2 border-slate-300 bg-white transition checked:border-teal-600 checked:bg-teal-600 focus-visible:ring-4 focus-visible:ring-teal-500/25"
          />
          <motion.span initial={false} animate={{ scale: checked ? 1 : 0 }} transition={spring} className="pointer-events-none relative text-white">
            <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
          </motion.span>
        </label>
        <div className="text-sm leading-relaxed text-slate-700">
          <label htmlFor={id} className="cursor-pointer font-semibold">
            {t('pdpa.label')} <span className="text-rose-500">*</span>
          </label>{' '}
          <button type="button" onClick={() => setOpen(true)} className="font-semibold text-teal-700 underline decoration-teal-300 underline-offset-4">
            {t('pdpa.read')}
          </button>
        </div>
      </div>
      {error && (
        <p id={`${id}-err`} className="error-text">
          {t('pdpa.required')}
        </p>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('pdpa.title')}
        size="md"
        footer={
          <Button
            className="w-full"
            onClick={() => {
              onChange(true);
              setOpen(false);
            }}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden />
            {t('pdpa.accept')}
          </Button>
        }
      >
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-600">
          {['p1', 'p2', 'p3', 'p4'].map((k) => (
            <li key={k}>{t(`pdpa.${k}`)}</li>
          ))}
        </ol>
      </Modal>
    </div>
  );
}
