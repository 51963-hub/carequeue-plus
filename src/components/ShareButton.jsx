import { motion } from 'framer-motion';
import { Link2, Check } from 'lucide-react';
import { useState } from 'react';
import { useLang } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { spring } from '../lib/motion';
import { cx } from '../lib/utils';

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/** Copies the current URL and confirms with a toast. */
export default function ShareButton({ showLabel = true, className }) {
  const { t } = useLang();
  const { toast } = useToast();
  const [done, setDone] = useState(false);

  const onClick = async () => {
    const ok = await copyText(window.location.href);
    if (ok) {
      toast(t('common.linkCopied'), 'success');
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } else {
      toast(t('common.copyFailed'), 'error');
    }
  };

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -1 }}
      transition={spring}
      aria-label={t('common.share')}
      title={t('common.share')}
      className={cx('glass flex h-10 items-center gap-2 rounded-full px-2.5 text-sm font-semibold text-slate-700 sm:h-11 sm:px-3', className)}
    >
      {done ? <Check className="h-[18px] w-[18px] text-teal-600" aria-hidden /> : <Link2 className="h-[18px] w-[18px] text-teal-600" aria-hidden />}
      {showLabel && <span className="hidden xl:inline">{t('common.share')}</span>}
    </motion.button>
  );
}
