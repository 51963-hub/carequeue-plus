import { motion } from 'framer-motion';
import { Download, FileHeart, FileText, Receipt, ShieldCheck, Ticket } from 'lucide-react';
import GlassCard from '../GlassCard';
import Button from '../Button';
import { useLang } from '../../context/LanguageContext';
import { useCare } from '../../context/CareStore';
import { useToast } from '../../context/ToastContext';
import { deptLabel, personName } from '../../lib/display';
import { riseItem, staggerContainer } from '../../lib/motion';
import { formatDate } from '../../lib/utils';

const COVERAGE_RATE = { social_security: 1, health_insurance: 0.8, self_pay: 0 };
const baht = (n, lang) => new Intl.NumberFormat(lang === 'th' ? 'th-TH' : 'en-US', { style: 'currency', currency: 'THB', maximumFractionDigits: 0 }).format(n);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function downloadCertificate({ patient, visit, doctor, lang, t, pick }) {
  const code = `CQ-${visit.id.slice(-6).toUpperCase()}-${patient.hn.replace(/\D/g, '')}`;
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(t('history.certFile'))} ${esc(patient.hn)}</title>
<style>body{font-family:'Noto Sans Thai','Plus Jakarta Sans',sans-serif;max-width:720px;margin:40px auto;padding:32px;border:2px solid #0D9488;border-radius:16px;color:#0f172a}
h1{color:#0D9488;margin:0 0 4px}small{color:#64748b}table{width:100%;margin-top:24px;border-collapse:collapse}td{padding:8px 0;border-bottom:1px solid #e2e8f0;vertical-align:top}td:first-child{color:#64748b;width:40%}
.code{margin-top:24px;padding:12px;background:#f0fdfa;border-radius:12px;font-family:monospace}</style></head><body>
<h1>CareQueue+ — ${esc(t('history.certificate'))}</h1><small>${esc(t('history.certDesc'))}</small>
<table>
<tr><td>HN</td><td>${esc(patient.hn)}</td></tr>
<tr><td>${esc(t('register.firstName'))} - ${esc(t('register.lastName'))}</td><td>${esc(personName(patient, pick, { withPrefix: false }))}</td></tr>
<tr><td>${esc(t('booking.summary'))}</td><td>${esc(formatDate(visit.date, lang, { day: 'numeric', month: 'long', year: 'numeric' }))} · ${esc(visit.time)}</td></tr>
<tr><td>${esc(t('doctor.complaint'))}</td><td>${esc(visit.chiefComplaint)}</td></tr>
<tr><td>${esc(t('nav.roles.doctor'))}</td><td>${esc(doctor ? `${personName(doctor, pick)} (${doctor.licenseNo})` : '-')}</td></tr>
</table>
<div class="code">Verification: ${esc(code)}</div>
<p><small>Prototype document generated in the browser — not a legal medical certificate.</small></p>
</body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `medical-certificate-${patient.hn}-${visit.date}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function HistoryTab({ patient }) {
  const { t, lang, pick } = useLang();
  const { toast } = useToast();
  const { appointments, getDoctor, today } = useCare();

  const mine = appointments.filter((a) => a.patientId === patient.id);
  const visits = mine.filter((a) => a.status === 'completed').sort((a, b) => b.date.localeCompare(a.date));
  const next = mine
    .filter((a) => a.status === 'booked' && a.date >= today)
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];
  const nextDoc = next && getDoctor(next.doctorId);
  const coverage = patient.coverage || 'self_pay';
  const latest = visits[0];
  const costs = latest?.costs || null;
  const total = costs ? Object.values(costs).reduce((s, n) => s + n, 0) : 0;
  const covered = Math.round(total * (COVERAGE_RATE[coverage] ?? 0));

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid gap-4 lg:grid-cols-2">
      {/* Visit records */}
      <GlassCard stagger className="p-5 lg:col-span-2">
        <h3 className="section-title mb-3">
          <FileHeart className="h-5 w-5 text-teal-600" aria-hidden />
          {t('history.visits')}
        </h3>
        {!visits.length && <p className="text-sm text-slate-400">—</p>}
        <ul className="space-y-3">
          {visits.map((v) => {
            const doc = getDoctor(v.doctorId);
            const seed = v.id === 'apt-seed-past';
            return (
              <li key={v.id} className="rounded-2xl border border-white/80 bg-white/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-800">{seed ? t('history.seedVisit.dx') : v.chiefComplaint}</p>
                  <span className="text-xs font-semibold text-slate-500">
                    {formatDate(v.date, lang)} · {v.time}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500">{doc ? `${personName(doc, pick)} · ${deptLabel(doc.department, lang)}` : ''}</p>
                {seed && <p className="mt-2 text-sm leading-relaxed text-slate-600">{t('history.seedVisit.note')}</p>}
                <Button
                  variant="soft"
                  size="sm"
                  className="mt-3"
                  onClick={() => {
                    downloadCertificate({ patient, visit: v, doctor: doc, lang, t, pick });
                    toast(t('history.downloaded'), 'success');
                  }}
                >
                  <Download className="h-4 w-4" aria-hidden />
                  {t('history.certificate')}
                </Button>
              </li>
            );
          })}
        </ul>
      </GlassCard>

      {/* Next appointment slip */}
      <GlassCard stagger className="p-5">
        <h3 className="section-title mb-3">
          <Ticket className="h-5 w-5 text-sky-600" aria-hidden />
          {t('history.nextSlip')}
        </h3>
        {next ? (
          <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-teal-300 bg-gradient-to-br from-teal-50 to-sky-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500">{patient.hn}</p>
                <p className="font-bold text-slate-800">{formatDate(next.date, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                <p className="text-sm text-slate-600">
                  {next.time} · {nextDoc && personName(nextDoc, pick)}
                </p>
              </div>
              <div className="shrink-0 rounded-2xl bg-white px-4 py-2 text-center shadow-sm">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Queue</p>
                <p className="text-2xl font-extrabold text-teal-700">{next.queueNo}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">{t('history.showSlip')}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-400">{t('history.noNext')}</p>
        )}
      </GlassCard>

      {/* Costs & coverage */}
      <GlassCard stagger className="p-5">
        <h3 className="section-title mb-3">
          <Receipt className="h-5 w-5 text-amber-600" aria-hidden />
          {t('history.costs')}
        </h3>
        <p className="mb-3 flex items-center gap-2 text-sm">
          <ShieldCheck className="h-4 w-4 text-teal-600" aria-hidden />
          <span className="text-slate-500">{t('history.coverage')}:</span>
          <span className="chip bg-teal-50 text-teal-700">{t(`history.coverages.${coverage}`)}</span>
        </p>
        {costs ? (
          <dl className="space-y-1.5 text-sm">
            {Object.entries(costs).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2">
                <dt className="text-slate-500">{t(`history.items.${k}`)}</dt>
                <dd className="font-semibold text-slate-700">{baht(v, lang)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-2 border-t border-slate-200 pt-1.5">
              <dt className="font-semibold text-slate-600">{t('history.total')}</dt>
              <dd className="font-bold text-slate-800">{baht(total, lang)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">{t('history.covered')}</dt>
              <dd className="font-semibold text-emerald-700">−{baht(covered, lang)}</dd>
            </div>
            <div className="flex justify-between gap-2 rounded-xl bg-white/70 px-3 py-2">
              <dt className="font-bold text-slate-700">{t('history.youPay')}</dt>
              <dd className="text-lg font-extrabold text-teal-700">{baht(total - covered, lang)}</dd>
            </div>
          </dl>
        ) : (
          <p className="flex items-center gap-2 text-sm text-slate-400">
            <FileText className="h-4 w-4" aria-hidden />—
          </p>
        )}
      </GlassCard>
    </motion.div>
  );
}
