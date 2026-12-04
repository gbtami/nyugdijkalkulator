import type { AnnualReview, RegistryReview } from './annual-review.js';
import { disjointYearServiceAvailable } from './service-reconciliation.js';
import { sourceRecordsForYear } from './source-records.js';
import { validDay } from './preparation-evidence.js';
import { preparationScopeValid, type AssumptionScope } from './preparation-contracts.js';

export const missingEarningsRule = 'composed-missing-earnings';
export interface MissingEarningsEvidence {
    readonly status: 'incomplete';
    readonly earnings: 'unknown';
    readonly additionalDivisorDays: 0;
}
export interface MissingEarningsPreparation {
    readonly scopes: readonly AssumptionScope[];
    readonly recognisedDays: number;
    readonly evidence: MissingEarningsEvidence;
}

/** Narrow eligibility for an explicitly confirmed, incomplete research scenario.
 * Absence of rows alone never proves that wages were unavailable or zero. */
export function composedMissingEarningsPreparation(
    review: RegistryReview,
    entry: AnnualReview,
): MissingEarningsPreparation | undefined {
    const { year } = entry;
    if (
        year < 1988 ||
        year > 1996 ||
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, year) ||
        !entry.issues.includes('no-earnings-record') ||
        !entry.issues.includes('missing-earnings') ||
        entry.issues.some(
            (i) => i !== 'no-earnings-record' && i !== 'missing-earnings' && i !== 'partial-document-year',
        ) ||
        entry.sources.length ||
        entry.conditionalSources.length
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    if (earnings.length || !insurance.length || insurance.length !== entry.insuranceSources.length) return;
    const DAY = 86400000,
        from = Date.UTC(year, 0, 1),
        until = Math.min(Date.UTC(year + 1, 0, 1), Date.parse(review.start));
    const recognised = new Set<number>();
    for (const i of insurance) {
        const a = Date.parse(i.start),
            b = Date.parse(i.end);
        if (
            i.category !== 'employee' ||
            i.benefitKind ||
            i.passiveSicknessBenefit ||
            i.ekhoEvidence ||
            i.kataEvidence ||
            i.agriculturalProducerEvidence ||
            i.agriculturalCooperativeEvidence ||
            i.cooperativeEvidence ||
            i.casualEmploymentEvidence ||
            i.paidSickLeaveEvidence ||
            i.cooperativeSubtype ||
            (i.tenHourWorkdays != null && i.tenHourWorkdays !== 0) ||
            !validDay(i.start) ||
            !validDay(i.end) ||
            b < a ||
            i.recognisedDays !== (b - a) / DAY + 1
        )
            return;
        for (let d = Math.max(a, from); d < Math.min(b + DAY, until); d += DAY) {
            if (recognised.has(d)) return;
            recognised.add(d);
        }
    }
    const scope: AssumptionScope = {
        year,
        rule: missingEarningsRule,
        sources: insurance.map(({ page, serial }) => ({ table: 'insurance', page, serial })),
    };
    if (!recognised.size || !preparationScopeValid(review, scope)) return;
    return {
        scopes: [scope],
        recognisedDays: recognised.size,
        evidence: { status: 'incomplete', earnings: 'unknown', additionalDivisorDays: 0 },
    };
}
