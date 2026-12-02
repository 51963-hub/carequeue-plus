export const cx = (...c) => c.filter(Boolean).join(' ');

export function calcAge(birthDate) {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  if (Number.isNaN(b.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age -= 1;
  return age >= 0 && age < 150 ? age : null;
}

export const pad = (n) => String(n).padStart(2, '0');
export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}
export const fromMinutes = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

/** Build time slots between start and end with a fixed interval (minutes). */
export function buildSlots(start, end, interval) {
  const out = [];
  const s = toMinutes(start);
  const e = toMinutes(end);
  const step = Math.max(5, Number(interval) || 15);
  for (let t = s; t + step <= e; t += step) out.push(fromMinutes(t));
  return out;
}

export function formatDate(iso, lang, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', opts);
}

export const uid = (p = 'id') => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Thai national ID (13 digits) checksum or passport (6–9 alnum). */
export function isValidIdOrPassport(v) {
  const s = (v || '').replace(/[\s-]/g, '');
  if (/^\d{13}$/.test(s)) {
    let sum = 0;
    for (let i = 0; i < 12; i += 1) sum += Number(s[i]) * (13 - i);
    return (11 - (sum % 11)) % 10 === Number(s[12]);
  }
  return /^[A-Za-z0-9]{6,9}$/.test(s);
}

export const isThaiMobile = (v) => /^0[689]\d{8}$/.test((v || '').replace(/[\s-]/g, ''));
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');
export const isLicense = (v) => /^ว\.?\s?\d{5}$/.test((v || '').trim());
