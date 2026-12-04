import type { RegistryReview } from './annual-review.js';
import { sourceRecordsForYear } from './source-records.js';

const supported = (year: number) => year >= 1997 && year <= 2026 && year !== 2020;

// Allow 2020 geometry for distinct wage/EKHO insurance in the career proof.
// The ordinary concurrent adapter still excludes its own 2020 transition.
function hasEkhoInsuranceOverlap(review: RegistryReview, year: number): boolean {
    const { insurance } = sourceRecordsForYear(review, year);
    return insurance.some(
        (i) =>
            i.category === 'ekho' &&
            i.ekhoEvidence &&
            insurance.some((w) => w.category === 'employee' && i.start <= w.end && w.start <= i.end),
    );
}

// Allow distinct 2020 mixed-category geometry in the career proof.
// This does not certify the deduction timing or any local annual proposal.
function hasMixedInsuranceOverlap2020(review: RegistryReview): boolean {
    const { insurance, earnings } = sourceRecordsForYear(review, 2020);
    const families = ['contractor', 'ekho', 'casual-employment'];
    return (
        families.filter((f) => earnings.some((e) => e.category === f)).length >= 2 &&
        insurance.some(
            (i) =>
                (i.category === 'employee' || families.includes(i.category ?? '')) &&
                insurance.some(
                    (j) =>
                        i.category !== j.category &&
                        (j.category === 'employee' || families.includes(j.category ?? '')) &&
                        i.start <= j.end &&
                        j.start <= i.end,
                ),
        )
    );
}
/** This verifies the service statement, not amount-specific service time.
 * Every overlapping year must separately pass its applicable preparation rule
 * before a result is released. Historical geometry is opt-in and does not
 * establish earnings eligibility. Manual review keeps its original flags. */
export function reconciledConcurrentService(
    review: RegistryReview,
    allowHistoricalMandate = false,
    allowEkho2020 = false,
    allowMixed2020 = false,
): boolean {
    const proof = review.concurrentService;
    return (
        !!proof &&
        !!review.coverage &&
        !review.layoutIssues.length &&
        review.serviceIssues.includes('overlapping-insurance') &&
        review.serviceIssues.every((i) => i === 'overlapping-insurance' || i === 'service-mismatch') &&
        proof.uniqueDays === review.recognisedDays &&
        proof.overlapYears.length > 0 &&
        proof.overlapYears.every(
            (y) =>
                supported(y) ||
                (allowHistoricalMandate && y >= 1988 && y <= 1996) ||
                (y === 2020 &&
                    ((allowEkho2020 && hasEkhoInsuranceOverlap(review, y)) ||
                        (allowMixed2020 && hasMixedInsuranceOverlap2020(review)))),
        )
    );
}

/** Disjoint-year preparers may rely on the same career-wide service proof
 * as final preparation, but never handle an overlap in their own year.
 * This is only a service diagnostic gate: annual source checks and all
 * applicable overlap-year preparations and confirmations remain mandatory. */
export function disjointYearServiceAvailable(review: RegistryReview, year: number): boolean {
    return (
        !review.serviceIssues.length ||
        (reconciledConcurrentService(review, true, true, true) &&
            !review.concurrentService!.overlapYears.includes(year))
    );
}

/** Own-year overlap preparers share the final career's service proof.
 * The caller still enforces its own income-year/category eligibility,
 * local overlap geometry, monetary checks and confirmations. An overlap
 * of another supported kind elsewhere in the career is not a local veto. */
export function overlapYearServiceAvailable(review: RegistryReview, year: number): boolean {
    return (
        reconciledConcurrentService(review, true, true, true) && review.concurrentService!.overlapYears.includes(year)
    );
}
