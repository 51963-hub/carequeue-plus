import { departments } from '../schemas/mockEntities';

export function personName(p, pick, { withPrefix = true } = {}) {
  if (!p) return '';
  const prefix = withPrefix ? pick(p.prefix) || '' : '';
  return `${prefix}${prefix ? ' ' : ''}${pick(p.firstName) || ''} ${pick(p.lastName) || ''}`.trim();
}

export function deptLabel(id, lang) {
  const d = departments.find((x) => x.id === id);
  return d ? d[lang] || d.th : id;
}

export function chronicList(patient, lang) {
  if (lang === 'en' && patient.chronicDiseasesEn?.length) return patient.chronicDiseasesEn;
  return patient.chronicDiseases || [];
}

export function initials(p, pick) {
  return (pick(p.firstName) || '?').slice(0, 1);
}
