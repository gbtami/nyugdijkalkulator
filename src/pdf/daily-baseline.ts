import { dailyCeiling } from '../historical.js';
import type { PensionRow } from '../pension.js';
import type { AnnualReview, RegistryReview } from './annual-review.js';
import { sourceRecordsForYear } from './source-records.js';

const DAY = 86400000;
export interface DailyBaselineTrace {
    reportedRegular: number;
    dailyLimit: number;
    ceilingDays: number;
    ceiling: number;
}

/** Simplified annual aggregate only: use paid ordinary calendar days as cap
 * days where the reviewed records establish both without any absences.
 * Do not infer mixed-income allocation, shared concurrent ceilings or bases. */
export function dailyBaseline(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: DailyBaselineTrace } | undefined {
    const { year, issues } = entry;
    if (
        year < 1994 ||
        year > 2012 ||
        !issues.includes('mixed-ceiling') ||
        issues.some((i) => i !== 'mixed-ceiling' && i !== 'partial-document-year')
    )
        return;
    const { earnings, insurance } = sourceRecordsForYear(review, year);
    if (
        !earnings.length ||
        earnings.length !== entry.sources.length ||
        !insurance.length ||
        insurance.length !== entry.insuranceSources.length
    )
        return;
    // The annual review already checks coverage and overlapping intervals. Keep
    // the cap scenario narrower: no unpaid rows or partially recognised insurance.
    if (
        insurance.some(
            (r) =>
                r.category !== 'employee' || r.recognisedDays !== (Date.parse(r.end) - Date.parse(r.start)) / DAY + 1,
        )
    )
        return;
    let reportedRegular = 0;
    const paid = new Set<number>();
    for (const r of earnings) {
        if (
            r.category !== 'employee' ||
            r.regular === null ||
            !Number.isSafeInteger(r.regular) ||
            r.regular <= 0 ||
            r.regular > 1e12 ||
            [r.bonus, r.unpaidDays, r.contributionBase, r.profitShare, r.exemptRegular, r.exemptBonus].some(
                (v) => v !== null && v !== 0,
            )
        )
            return;
        const a = Date.parse(r.start),
            b = Date.parse(r.end);
        if (
            !Number.isFinite(a) ||
            !Number.isFinite(b) ||
            a < Date.UTC(year, 0, 1) ||
            b >= Date.UTC(year + 1, 0, 1) ||
            b < a
        )
            return;
        for (let d = a; d <= b; d += DAY) {
            if (paid.has(d)) return;
            paid.add(d);
        }
        reportedRegular += r.regular;
    }
    const dailyLimit = dailyCeiling(year);
    if (dailyLimit === null || !paid.size || reportedRegular > 1e12) return;
    const ceilingDays = paid.size,
        ceiling = dailyLimit * ceilingDays;
    if (reportedRegular <= ceiling) return;
    return {
        row: { year, regular: ceiling, bonus: 0, exempt: 0, days: ceilingDays, capAlreadyApplied: true },
        trace: { reportedRegular, dailyLimit, ceilingDays, ceiling },
    };
}
