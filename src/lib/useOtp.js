import { useEffect, useState } from 'react';

/** Prototype OTP flow: generates a code locally (no SMS gateway yet) with a resend countdown. */
export function useOtp(seconds = 60) {
  const [code, setCode] = useState(null);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (left <= 0) return undefined;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const request = () => {
    const c = String(Math.floor(100000 + Math.random() * 900000));
    setCode(c);
    setLeft(seconds);
    return c;
  };

  return { code, left, request, verify: (v) => !!code && v === code, reset: () => setCode(null) };
}
