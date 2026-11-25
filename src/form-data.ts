import {calculatePension, type PensionInput, type PensionRow} from './pension.js';

const DAY = 86_400_000;
export const FIRST_YEAR = 1988;
export const AWARD_YEAR = 2026;
export const DEMO_DATE = '2026-12-01';
export interface RowFields {
  year: number;
  regular: string;
  bonus: string;
  exempt: string;
  days: string;
  capConfirmed: boolean;
}
export interface FormFields {
  start: string;
  years: string;
  days: string;
  reduced: boolean;
  amountYears: string;
  amountDays: string;
  rows: readonly RowFields[];
  confirmed: boolean;
}
export class FormError extends Error {
  constructor(message: string, readonly field: string) { super(message); }
}
export function parseInteger(value: string, label: string, field: string, min: number, max: number, blankZero = false): number {
  // Allow ordinary Hungarian digit grouping (space, NBSP, narrow NBSP), not decimal fractions.
  const raw = value.trim();
  if (!raw && blankZero) return 0;
  if (!/^(?:[0-9]+|[0-9]{1,3}(?:[ \u00a0\u202f][0-9]{3})+)$/.test(raw)) throw new FormError(`${label}: egész számot adjon meg.`, field);
  const n = Number(raw.replace(/[ \u00a0\u202f]/g, ''));
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new FormError(`${label}: ${min} és ${max} közötti érték szükséges.`, field);
  return n;
}
export function validStart(start: string): boolean {
  return /^2026-\d{2}-\d{2}$/.test(start) && Number.isFinite(Date.parse(start)) && new Date(start).toISOString().slice(0, 10) === start;
}
export function availableDays(year: number, start: string): number {
  if (!validStart(start)) return 0;
  return Math.max(0, (Math.min(Date.parse(start), Date.UTC(year + 1, 0, 1)) - Date.UTC(year, 0, 1)) / DAY);
}
export function emptyRows(): RowFields[] {
  return Array.from({length: AWARD_YEAR - FIRST_YEAR + 1}, (_, i) => ({year: FIRST_YEAR + i, regular: '', bonus: '', exempt: '', days: '', capConfirmed: false}));
}
export function demoFields(): FormFields {
  // Same synthetic earnings history as the independently verified service-40 scenario.
  return {start: DEMO_DATE, years: '40', days: '0', reduced: false, amountYears: '', amountDays: '', confirmed: false,
    rows: emptyRows().map(r => r.year >= 2006 && r.year <= 2025 ? {...r, regular: '3600000', days: String(availableDays(r.year, DEMO_DATE))} : r)};
}
export function toPensionInput(fields: FormFields): PensionInput {
  if (!validStart(fields.start)) throw new FormError('2026. évi nyugdíjkezdő napot adjon meg.', 'start');
  const serviceDays = parseInteger(fields.years, 'Szolgálati idő (év)', 'years', 15, 82) * 365 + parseInteger(fields.days, 'További napok', 'days', 0, 364, true);
  if (serviceDays > 30000) throw new FormError('A szolgálati idő legfeljebb 30 000 nap lehet.', 'years');
  const amountServiceDays = fields.reduced ? parseInteger(fields.amountYears, 'Számításhoz elismert évek', 'amount-years', 15, 82) * 365 + parseInteger(fields.amountDays, 'Számításhoz elismert további napok', 'amount-days', 0, 364, true) : serviceDays;
  if (amountServiceDays > serviceDays) throw new FormError('Az összeghez figyelembe vett szolgálati idő nem lehet hosszabb a teljes szolgálati időnél.', 'amount-years');
  const earnings: PensionRow[] = [];
  const seen = new Set<number>();
  for (const r of fields.rows) {
    if (!Number.isInteger(r.year) || r.year < FIRST_YEAR || r.year > AWARD_YEAR || seen.has(r.year)) throw new FormError('Érvénytelen vagy ismétlődő év.', 'earnings');
    seen.add(r.year);
    const label = `${r.year}. év`;
    const regular = parseInteger(r.regular, `${label}, kereset`, `regular-${r.year}`, 0, 1e12, true);
    const bonus = parseInteger(r.bonus, `${label}, jutalom`, `bonus-${r.year}`, 0, 1e12, true);
    const exempt = parseInteger(r.exempt, `${label}, adómentes kereset`, `exempt-${r.year}`, 0, r.year <= 1990 ? 1e12 : 0, true);
    const days = parseInteger(r.days, `${label}, osztónapok`, `days-${r.year}`, 0, availableDays(r.year, fields.start), true);
    if (!regular && !bonus && !exempt && !days) continue;
    if (!days || !(regular || bonus || exempt)) throw new FormError(`${label}: kereset és osztónap egyaránt szükséges.`, !days ? `days-${r.year}` : `regular-${r.year}`);
    if (r.year >= 1992 && r.year <= 1993 && !r.capConfirmed) throw new FormError(`${label}: a járulékfizetési felsőhatár szerint már ellenőrzött éves kereset szükséges.`, `cap-${r.year}`);
    earnings.push({year: r.year, regular, bonus, exempt, days, ...(r.year >= 1992 && r.year <= 1993 ? {capAlreadyApplied: true} : {})});
  }
  if (!earnings.length) throw new FormError('Legalább egy kereseti évet töltsön ki.', 'regular-1988');
  const required = Math.ceil(Math.min(serviceDays, (Date.parse(fields.start) - Date.UTC(FIRST_YEAR, 0, 1)) / DAY) / 2);
  if (earnings.reduce((n, r) => n + r.days, 0) < required) throw new FormError(`Legalább ${required} osztónap szükséges. A hiányzó keresetek pótlása ebben a felületben még nem érhető el.`, 'earnings');
  if (!fields.confirmed) throw new FormError('Erősítse meg a tesztadatok és a számítás feltételeit.', 'confirmed');
  return {start: fields.start, historyConfirmed: true, serviceDays, amountServiceDays, pensionType: serviceDays >= 20 * 365 ? 'full' : 'partial', delayDays: 0, earnings};
}
export function calculateForm(fields: FormFields) {
  return calculatePension(toPensionInput(fields));
}
