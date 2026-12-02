import { cx } from '../lib/utils';

/** Label + control + hint/error wrapper. */
export default function Field({ label, htmlFor, required, hint, error, className, children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="error-text" id={htmlFor ? `${htmlFor}-err` : undefined}>
          {error}
        </p>
      ) : (
        hint && <p className={cx('hint')}>{hint}</p>
      )}
    </div>
  );
}
