import type { SourceRow, EarningsRow, InsuranceRow } from './registry-layout.js';
import { emptyOrZero, inclusiveSpan, withinCalendarYear, validDay } from './preparation-evidence.js';

/** Exact, mutually exclusive lexical hints, not a benefit eligibility ruling.
 * Accident and child-care sickness use the uncapped pre-floor preparation window only. */
export function supportedSickness(row: SourceRow): boolean {
    if (
        row.category !== 'unpaid' ||
        row.unpaidLeave ||
        row.benefitKind ||
        row.ekhoEvidence ||
        row.paidSickLeaveEvidence ||
        row.passiveSicknessBenefit
    )
        return false;
    const hints = [row.sicknessBenefit, row.accidentSicknessBenefit, row.childCareSicknessBenefit];
    if (hints.filter(Boolean).length !== 1) return false;
    return row.sicknessBenefit === true || (row.start >= '2013-01-01' && row.end <= '2019-12-31');
}

/** A shorter earnings divisor is compatible with fully recognised employee
 * insurance for supported sickness, not for leave or unidentified absences.
 * Shared by generic wage proposals and the relationship-level divisor draft.
 * Do not interpret calendar unions as proof of absence identity or eligibility.
 * Dedicated partial-recognition preparers retain their own evidence contracts. */
export function fullyRecognisedEmployeeSicknessEvidence(
    year: number,
    absences: readonly EarningsRow[],
    insurance: readonly InsuranceRow[],
): boolean {
    const ordered = [...absences].sort((a, b) => a.start.localeCompare(b.start));
    let last = '';
    for (const a of ordered) {
        if (
            !withinCalendarYear(a, year) ||
            !supportedSickness(a) ||
            a.kataEvidence ||
            a.agriculturalProducerEvidence ||
            a.agriculturalCooperativeEvidence ||
            a.cooperativeEvidence ||
            a.cooperativeSubtype ||
            a.casualEmploymentEvidence ||
            a.unpaidDays !== inclusiveSpan(a) ||
            ![
                a.regular,
                a.bonus,
                a.profitShare,
                a.exemptRegular,
                a.exemptBonus,
                a.contributionBase,
                a.paidPensionContribution,
            ].every(emptyOrZero) ||
            a.start <= last
        )
            return false;
        const owners = insurance.filter((i) => i.start <= a.end && a.start <= i.end),
            i = owners[0];
        if (
            owners.length !== 1 ||
            !i ||
            i.category !== 'employee' ||
            !validDay(i.start) ||
            !validDay(i.end) ||
            i.start > a.start ||
            i.end < a.end ||
            i.recognisedDays !== inclusiveSpan(i)
        )
            return false;
        last = a.end;
    }
    return true;
}
