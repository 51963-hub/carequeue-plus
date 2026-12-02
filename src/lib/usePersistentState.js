import { useCallback, useEffect, useRef, useState } from 'react';
import { load, save } from './storage';

/**
 * useState backed by localStorage. Survives refresh and syncs across tabs
 * (the `storage` event) so a doctor's queue update reaches the patient screen.
 */
export function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => {
    const stored = load(key, undefined);
    return stored === undefined ? (typeof initial === 'function' ? initial() : initial) : stored;
  });
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (load(key, undefined) === undefined) save(key, value);
      return;
    }
    save(key, value);
  }, [key, value]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== key || e.newValue == null) return;
      try {
        setValue(JSON.parse(e.newValue));
      } catch {
        /* ignore malformed */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);

  const set = useCallback((v) => setValue(v), []);
  return [value, set];
}
