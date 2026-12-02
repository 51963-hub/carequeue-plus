import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';
import { spring } from '../lib/motion';

const ToastContext = createContext(null);

const icons = {
  success: <CheckCircle2 className="h-5 w-5 text-teal-600" aria-hidden />,
  info: <Info className="h-5 w-5 text-sky-600" aria-hidden />,
  warning: <AlertTriangle className="h-5 w-5 text-amber-500" aria-hidden />,
  error: <XCircle className="h-5 w-5 text-rose-500" aria-hidden />,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((ts) => ts.filter((x) => x.id !== id)), []);

  const toast = useCallback(
    (message, type = 'success', ms = 3200) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((ts) => [...ts.slice(-3), { id, message, type }]);
      setTimeout(() => dismiss(id), ms);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-[5.25rem] z-[100] flex flex-col items-center gap-2 px-4 sm:top-24"
        role="status"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {toasts.map((x) => (
            <motion.button
              type="button"
              layout
              key={x.id}
              onClick={() => dismiss(x.id)}
              initial={{ opacity: 0, y: -16, scale: 0.95, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, scale: 0.96, filter: 'blur(6px)' }}
              transition={spring}
              className="glass pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium text-slate-700"
            >
              <span className="mt-0.5 shrink-0">{icons[x.type] || icons.info}</span>
              <span className="min-w-0 break-words">{x.message}</span>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
