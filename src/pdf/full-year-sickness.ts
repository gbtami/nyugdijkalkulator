import { disjointYearServiceAvailable } from './service-reconciliation.js';
import { supportedSickness } from './sickness-evidence.js';
import type { AnnualReview, RegistryReview } from './annual-review.js';
import { sourceRecordsForYear } from './source-records.js';

const DAY = 86400000;
export interface FullYearSicknessTrace {
    recognisedDays: number;
    sicknessDays: number;
    divisorDays: 0;
    pensionEarnings: 0;
    absenceRows: number;
    explicitZeroWage: boolean;
}

/** A service-only year, not an empty or omitted unknown wage year. No zero-day
 * earnings row is sent to the statutory engine. Restrict to the same uncapped,
 * pre-floor interval as the combined absence preparer. */
export function fullYearSickness(review: RegistryReview, entry: AnnualReview): FullYearSicknessTrace | undefined {
    const { year, issues } = entry;
    const start = `${year}-01-01`,
        end = `${year}-12-31`;
    if (
        year < 2013 ||
        year > 2019 ||
        !review.coverage ||
        review.coverage.start > start ||
        review.coverage.end < end ||
        end >= review.start ||
        !disjointYearServiceAvailable(review, year) ||
        review.layoutIssues.length ||
        issues.some((i) => i !== 'missing-earnings' && i !== 'unpaid-unmatched')
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const n = (Date.parse(end) - Date.parse(start)) / DAY + 1;
    if (
        insurance.length !== 1 ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length
    )
        return;
    const i = insurance[0]!;
    if (
        i.category !== 'employee' ||
        i.start !== start ||
        i.end !== end ||
        i.recognisedDays !== n ||
        i.benefitKind ||
        i.ekhoEvidence ||
        i.paidSickLeaveEvidence
    )
        return;
    const wages = earnings.filter((r) => r.category === 'employee');
    const absences = earnings.filter((r) => r.category === 'unpaid');
    if (!absences.length || wages.length > 1 || wages.length + absences.length !== earnings.length) return;
    if (
        earnings.some(
            (r) =>
                r.benefitKind ||
                r.ekhoEvidence ||
                r.paidSickLeaveEvidence ||
                r.unpaidLeave ||
                [
                    r.regular,
                    r.bonus,
                    r.profitShare,
                    r.exemptRegular,
                    r.exemptBonus,
                    r.contributionBase,
                    r.paidPensionContribution,
                ].some((v) => v !== null && v !== 0),
        )
    )
        return;
    const w = wages[0];
    if (
        w &&
        (w.start !== start ||
            w.end !== end ||
            w.regular !== 0 ||
            w.sicknessBenefit ||
            w.accidentSicknessBenefit ||
            w.childCareSicknessBenefit ||
            w.passiveSicknessBenefit ||
            (w.unpaidDays !== null && w.unpaidDays !== 0))
    )
        return;
    let next = Date.parse(start);
    for (const a of [...absences].sort((a, b) => a.start.localeCompare(b.start))) {
        const from = Date.parse(a.start),
            to = Date.parse(a.end);
        if (
            !supportedSickness(a) ||
            !Number.isFinite(from) ||
            !Number.isFinite(to) ||
            from !== next ||
            to < from ||
            to > Date.parse(end) ||
            new Date(from).toISOString().slice(0, 10) !== a.start ||
            new Date(to).toISOString().slice(0, 10) !== a.end ||
            a.unpaidDays !== (to - from) / DAY + 1
        )
            return;
        next = to + DAY;
    }
    if (next !== Date.parse(end) + DAY) return;
    return {
        recognisedDays: n,
        sicknessDays: n,
        divisorDays: 0,
        pensionEarnings: 0,
        absenceRows: absences.length,
        explicitZeroWage: Boolean(w),
    };
}
