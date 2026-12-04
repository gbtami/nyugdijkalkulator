import { disjointYearServiceAvailable } from './service-reconciliation.js';
import { dailyCeiling } from '../historical.js';
import type { PensionRow } from '../pension.js';
import type { AnnualReview, RegistryReview, ReviewCode } from './annual-review.js';
import { proportionalPeriodService } from './proportional-service.js';
import type { SourceRow, EarningsRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';

const DAY = 86400000;
const span = (r: SourceRow) => (Date.parse(r.end) - Date.parse(r.start)) / DAY + 1;
const allowed: readonly ReviewCode[] = [
    'passive-sickness-review',
    'missing-earnings',
    'no-earnings-record',
    'partial-document-year',
];
const zero = (v: number | null) => v === null || v === 0;
const special = (r: SourceRow) =>
    r.benefitKind ||
    r.ekhoEvidence ||
    r.paidSickLeaveEvidence ||
    r.sicknessBenefit ||
    r.accidentSicknessBenefit ||
    r.childCareSicknessBenefit ||
    r.unpaidLeave;
const extraMoney = (r: EarningsRow) => [r.bonus, r.profitShare, r.exemptRegular, r.exemptBonus, r.contributionBase];
export interface PassiveSicknessTrace {
    passiveDays: number;
    wageDays: number;
    explicitBenefitRow: boolean;
}

/** Recognised service after insurance, not an absence subtracted from wages.
 * One exact service row, optional matching zero-money benefit row, optionally
 * one disjoint ordinary wage pair with no cap or proportional-service issue.
 * Do not adjudicate benefit entitlement or reconstruct historical pay. */
export function passiveSickness(
    review: RegistryReview,
    entry: AnnualReview,
): { trace: PassiveSicknessTrace; row?: PensionRow } | undefined {
    const { year, issues } = entry;
    if (
        year < 1999 ||
        year > 2011 ||
        !review.coverage ||
        !disjointYearServiceAvailable(review, year) ||
        review.layoutIssues.length ||
        !issues.includes('passive-sickness-review') ||
        issues.some((i) => !allowed.includes(i))
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    if (
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        insurance.length > 2 ||
        earnings.length > 2
    )
        return;
    const valid = (r: SourceRow) =>
        r.start.startsWith(`${year}-`) &&
        r.end.startsWith(`${year}-`) &&
        r.end < review.start &&
        r.start >= review.coverage!.start &&
        r.end <= review.coverage!.end &&
        Number.isSafeInteger(span(r)) &&
        span(r) > 0 &&
        [r.start, r.end].every(
            (d) => Number.isFinite(Date.parse(d)) && new Date(Date.parse(d)).toISOString().slice(0, 10) === d,
        ) &&
        !special(r);
    if ([...insurance, ...earnings].some((r) => !valid(r))) return;
    const passive = insurance.filter((r) => r.category === 'passive-sickness');
    if (passive.length !== 1) return;
    const p = passive[0]!,
        n = span(p);
    if (!p.passiveSicknessBenefit || p.end > '2011-06-30' || p.recognisedDays !== n) return;
    const benefits = earnings.filter((r) => r.category === 'passive-sickness');
    if (benefits.length > 1) return;
    const b = benefits[0];
    if (
        b &&
        (!b.passiveSicknessBenefit ||
            b.start !== p.start ||
            b.end !== p.end ||
            ![b.regular, ...extraMoney(b), b.paidPensionContribution].every(zero) ||
            !(zero(b.unpaidDays) || b.unpaidDays === n))
    )
        return;
    const trace = { passiveDays: n, wageDays: 0, explicitBenefitRow: Boolean(b) };
    const insured = insurance.filter((r) => r !== p),
        wages = earnings.filter((r) => r !== b);
    if (!insured.length && !wages.length) return { trace };
    if (insured.length !== 1 || wages.length !== 1) return;
    const i = insured[0]!,
        w = wages[0]!,
        days = span(w);
    if (
        i.category !== 'employee' ||
        w.category !== 'employee' ||
        i.passiveSicknessBenefit ||
        w.passiveSicknessBenefit ||
        i.start !== w.start ||
        i.end !== w.end ||
        i.recognisedDays !== days ||
        (p.start <= w.end && w.start <= p.end) ||
        w.regular === null ||
        !Number.isSafeInteger(w.regular) ||
        w.regular <= 0 ||
        ![...extraMoney(w), w.unpaidDays].every(zero)
    )
        return;
    const limit = dailyCeiling(year),
        service = proportionalPeriodService(w.start, w.end, w.regular);
    if (limit === null || w.regular > limit * days || !service || service.amountDays !== days) return;
    return { trace: { ...trace, wageDays: days }, row: { year, regular: w.regular, bonus: 0, exempt: 0, days } };
}
