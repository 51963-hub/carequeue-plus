// Safe localStorage helpers: never throw (private mode, quota, blocked storage).
export function load(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable — app keeps working in memory */
  }
}

export function remove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export const KEYS = {
  session: 'cq_session',
  lang: 'cq_lang',
  patients: 'cq_registered_patients',
  appointments: 'cq_appointments',
  queue: 'cq_queue',
  schedule: 'cq_doctor_schedule',
  staff: 'cq_staff',
  notifications: 'cq_notifications',
  ai: 'cq_local_ai_config',
  notes: 'cq_clinical_notes',
  queuePrefs: 'cq_queue_alert_prefs',
};
