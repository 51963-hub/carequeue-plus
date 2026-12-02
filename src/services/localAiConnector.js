/**
 * CareQueue+ Local AI Connector
 * -------------------------------------------------------------
 * On-Premises Privacy Rule: every request goes ONLY to the endpoint the
 * hospital team configures (localhost / hospital LAN). Patient records are
 * never sent to any external cloud service. No API key is hard-coded here.
 *
 * Config resolution order (highest wins):
 *   1. Values saved from the "Local AI Connection Settings" modal (localStorage)
 *   2. .env defaults: VITE_LOCAL_AI_ENDPOINT, VITE_API_BASE_URL
 *   3. Built-in per-mode defaults below
 */
import { load, save, KEYS } from '../lib/storage';

const ENV_AI = import.meta.env.VITE_LOCAL_AI_ENDPOINT || '';
const ENV_API = import.meta.env.VITE_API_BASE_URL || '';

export const AI_MODES = {
  demo: { id: 'demo', defaultEndpoint: '', defaultModel: 'demo-simulator' },
  ollama: { id: 'ollama', defaultEndpoint: 'http://localhost:11434', defaultModel: 'qwen2.5' },
  openai: { id: 'openai', defaultEndpoint: ENV_AI || 'http://localhost:1234/v1', defaultModel: 'local-model' },
  backend: { id: 'backend', defaultEndpoint: ENV_API || 'http://localhost:8000/api/v1', defaultModel: 'hospital-default' },
};

/** Connection status values used across the whole UI */
export const AI_STATUS = {
  PENDING: 'pending', // not configured / waiting for model integration (default)
  LOADING: 'loading',
  ONLINE: 'online',
  OFFLINE: 'offline', // configured but unreachable
};

const API_KEY_SESSION = 'cq_local_ai_key';

export const DEFAULT_CONFIG = {
  mode: 'demo',
  endpoint: '',
  model: AI_MODES.demo.defaultModel,
  demoStatus: AI_STATUS.PENDING,
};

/** Read saved config. The optional API key lives only in sessionStorage (this tab). */
export function loadAiConfig() {
  const saved = load(KEYS.ai, null);
  const cfg = { ...DEFAULT_CONFIG, ...(saved || {}) };
  if (!cfg.endpoint && cfg.mode !== 'demo') cfg.endpoint = AI_MODES[cfg.mode]?.defaultEndpoint || '';
  let apiKey = '';
  try {
    apiKey = window.sessionStorage.getItem(API_KEY_SESSION) || '';
  } catch {
    /* ignore */
  }
  return { ...cfg, apiKey };
}

export function saveAiConfig({ apiKey, ...cfg }) {
  save(KEYS.ai, cfg);
  try {
    if (apiKey) window.sessionStorage.setItem(API_KEY_SESSION, apiKey);
    else window.sessionStorage.removeItem(API_KEY_SESSION);
  } catch {
    /* ignore */
  }
}

const trimSlash = (u) => (u || '').trim().replace(/\/+$/, '');

function headers(apiKey) {
  const h = { 'Content-Type': 'application/json' };
  if (apiKey) h.Authorization = `Bearer ${apiKey}`;
  return h;
}

async function fetchWithTimeout(url, options = {}, ms = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: options.signal || ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Test the connection and list models.
 *   Ollama:            GET {endpoint}/api/tags          -> { models: [{ name }] }
 *   OpenAI-compatible: GET {endpoint}/models            -> { data: [{ id }] }   (endpoint already ends with /v1)
 *   Hospital backend:  GET {endpoint}/ai/models         -> { models: ["..."] } or { data: [{ id }] }
 * Returns { ok, status, models, message, latencyMs }
 */
export async function testConnection(config) {
  const { mode, apiKey, demoStatus } = config;
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 900));
    return {
      ok: demoStatus === AI_STATUS.ONLINE,
      status: demoStatus,
      models: demoStatus === AI_STATUS.ONLINE ? ['demo-simulator'] : [],
      message: 'demo',
      latencyMs: 0,
    };
  }

  const base = trimSlash(config.endpoint);
  if (!base) return { ok: false, status: AI_STATUS.PENDING, models: [], message: 'Endpoint URL is empty' };

  const url = mode === 'ollama' ? `${base}/api/tags` : mode === 'openai' ? `${base}/models` : `${base}/ai/models`;
  const t0 = performance.now();
  try {
    const res = await fetchWithTimeout(url, { headers: headers(apiKey) });
    const latencyMs = Math.round(performance.now() - t0);
    if (!res.ok) {
      return { ok: false, status: AI_STATUS.OFFLINE, models: [], message: `HTTP ${res.status} ${res.statusText}`, latencyMs };
    }
    const json = await res.json().catch(() => ({}));
    let models = [];
    if (Array.isArray(json.models)) models = json.models.map((m) => (typeof m === 'string' ? m : m.name || m.model || m.id));
    else if (Array.isArray(json.data)) models = json.data.map((m) => m.id || m.name);
    return { ok: true, status: AI_STATUS.ONLINE, models: models.filter(Boolean), message: 'OK', latencyMs };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - t0);
    const message =
      err?.name === 'AbortError'
        ? 'Timeout — server did not respond within 8 s'
        : 'Network/CORS error — server unreachable or CORS not enabled';
    return { ok: false, status: AI_STATUS.OFFLINE, models: [], message, latencyMs };
  }
}

/* ------------------------------------------------------------------ */
/* Data schemas                                                        */
/* ------------------------------------------------------------------ */

/**
 * Input Data Ingestion Schema (sent to the AI)
 * {
 *   patient_hn, age_and_gender, chief_complaint, duration,
 *   drug_allergies: string[], chronic_diseases: string[]
 * }
 */
export function buildIngestionPayload(patient, booking) {
  const genderTh = { male: 'ชาย', female: 'หญิง', other: 'อื่นๆ' }[patient.gender] || '-';
  return {
    patient_hn: patient.hn,
    age_and_gender: `${patient.age ?? '-'} / ${genderTh}`,
    chief_complaint: booking?.chiefComplaint || '',
    duration: booking?.duration || '',
    drug_allergies: [...(patient.drugAllergies || [])],
    chronic_diseases: [...(patient.chronicDiseases || [])],
  };
}

export const URGENCY_LEVELS = ['Normal', 'Urgent', 'Emergency'];

/** Normalise whatever the model returns into the Expected Output JSON. */
export function normalizeOutput(raw) {
  const obj = typeof raw === 'string' ? extractJson(raw) : raw;
  if (!obj || typeof obj !== 'object') throw new Error('AI response is not valid JSON');
  const urgency = URGENCY_LEVELS.find((u) => u.toLowerCase() === String(obj.urgency_level || '').toLowerCase()) || 'Normal';
  return {
    clinical_summary: String(obj.clinical_summary || ''),
    urgency_level: urgency,
    recommended_department: String(obj.recommended_department || ''),
    allergy_warning: String(obj.allergy_warning || ''),
  };
}

function extractJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try {
      return JSON.parse(m[0]);
    } catch {
      return null;
    }
  }
}

const SYSTEM_PROMPT = `คุณคือผู้ช่วยคัดกรองทางคลินิกของโรงพยาบาล ทำงานแบบ On-Premises
สรุปข้อมูลผู้ป่วยให้แพทย์อ่านภายใน 30 วินาที เป็นภาษาไทย ห้ามวินิจฉัยแทนแพทย์
ตอบกลับเป็น JSON เท่านั้น ตามโครงสร้างนี้:
{"clinical_summary":"สรุปอาการสำหรับแพทย์","urgency_level":"Normal | Urgent | Emergency","recommended_department":"แผนกที่แนะนำ","allergy_warning":"คำเตือนความเสี่ยงแพ้ยา หรือ ว่าง"}`;

function buildMessages(ingestion) {
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: JSON.stringify(ingestion, null, 2) },
  ];
}

/**
 * Streaming chat. Supports Ollama NDJSON (/api/chat) and OpenAI-compatible SSE
 * (/chat/completions). Calls onToken(textChunk) as tokens arrive and resolves
 * with the full text.
 */
export async function streamChat(config, messages, { onToken, signal } = {}) {
  const base = trimSlash(config.endpoint);
  const isOllama = config.mode === 'ollama';
  const url = isOllama ? `${base}/api/chat` : `${base}/chat/completions`;
  const body = isOllama
    ? { model: config.model, messages, stream: true, format: 'json', options: { temperature: 0.2 } }
    : { model: config.model, messages, stream: true, temperature: 0.2 };

  const res = await fetch(url, { method: 'POST', headers: headers(config.apiKey), body: JSON.stringify(body), signal });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);

  if (!res.body?.getReader) {
    const json = await res.json();
    const text = isOllama ? json.message?.content : json.choices?.[0]?.message?.content;
    onToken?.(text || '');
    return text || '';
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8'); // handles multi-byte Thai characters across chunks
  let buffer = '';
  let full = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      let chunk = '';
      if (isOllama) {
        try {
          chunk = JSON.parse(trimmed).message?.content || '';
        } catch {
          /* partial line */
        }
      } else if (trimmed.startsWith('data:')) {
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') continue;
        try {
          chunk = JSON.parse(data).choices?.[0]?.delta?.content || '';
        } catch {
          /* partial line */
        }
      }
      if (chunk) {
        full += chunk;
        onToken?.(chunk);
      }
    }
  }
  return full;
}

/**
 * Analyse a pre-visit intake and return the Expected Output JSON:
 * { clinical_summary, urgency_level, recommended_department, allergy_warning }
 *
 * Hospital backend contract: POST {endpoint}/ai/clinical-summary
 *   body: { model, input: <Ingestion Schema> }  -> Expected Output JSON
 */
export async function analyzeIntake(config, ingestion, opts = {}) {
  if (config.mode === 'demo') {
    throw new Error('DEMO_MODE_NO_ANALYSIS');
  }
  if (config.mode === 'backend') {
    const res = await fetchWithTimeout(
      `${trimSlash(config.endpoint)}/ai/clinical-summary`,
      { method: 'POST', headers: headers(config.apiKey), body: JSON.stringify({ model: config.model, input: ingestion }), signal: opts.signal },
      60000,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
    return normalizeOutput(await res.json());
  }
  const text = await streamChat(config, buildMessages(ingestion), opts);
  return normalizeOutput(text);
}
