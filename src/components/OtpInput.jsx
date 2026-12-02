import { useRef } from 'react';
import { cx } from '../lib/utils';

/** 6-box OTP input with auto-advance, backspace and paste support. */
export default function OtpInput({ value, onChange, length = 6, error, disabled, idPrefix = 'otp', label }) {
  const refs = useRef([]);
  const digits = Array.from({ length }, (_, i) => value[i] || '');

  const setAt = (i, d) => {
    const arr = digits.slice();
    arr[i] = d;
    onChange(arr.join('').slice(0, length));
  };

  const onInput = (i, e) => {
    const v = e.target.value.replace(/\D/g, '');
    if (!v) return setAt(i, '');
    if (v.length > 1) {
      const merged = (digits.slice(0, i).join('') + v).slice(0, length);
      onChange(merged);
      refs.current[Math.min(merged.length, length - 1)]?.focus();
      return undefined;
    }
    setAt(i, v);
    if (i < length - 1) refs.current[i + 1]?.focus();
    return undefined;
  };

  const onKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      refs.current[i - 1]?.focus();
      setAt(i - 1, '');
    }
    if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < length - 1) refs.current[i + 1]?.focus();
  };

  const onPaste = (e) => {
    const v = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (v) {
      e.preventDefault();
      onChange(v);
      refs.current[Math.min(v.length, length - 1)]?.focus();
    }
  };

  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-2" role="group" aria-label={label}>
      {digits.map((d, i) => (
        <input
          key={i}
          id={`${idPrefix}-${i}`}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          disabled={disabled}
          onChange={(e) => onInput(i, e)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={onPaste}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={length}
          aria-label={`${label || 'OTP'} ${i + 1}`}
          className={cx(
            'input h-12 min-w-0 px-0 text-center text-lg font-bold tracking-widest sm:h-14 sm:text-xl',
            d && 'border-teal-300 bg-white',
            error && 'input-error',
          )}
        />
      ))}
    </div>
  );
}
