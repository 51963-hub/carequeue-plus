// Prototype "API" sink: logs the JSON payload that would be POSTed to the backend.
// No real network call is made for registration/booking in the default build.
export function submitPayload(endpoint, payload) {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
  // eslint-disable-next-line no-console
  console.info(`[CareQueue+] POST ${base}${endpoint}`, payload);
  return Promise.resolve({ ok: true, endpoint: `${base}${endpoint}`, payload });
}
