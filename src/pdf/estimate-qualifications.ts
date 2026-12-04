import { hasConfirmedScenario } from './estimate-assumptions.js';
import type {
    BaselineAssumption,
    BaselineYear,
    PdfCalculationOutcome,
    PdfResultQualifications,
    PdfEstimate,
    ResultQualification,
} from './estimate-types.js';
import type { RegistryReview } from './annual-review.js';

// Ordinary-model assumptions are distinguished from additional preparation
// assumptions even though earlier career completeness remains unverified.
const ordinaryModelAssumptions: readonly BaselineAssumption[] = [
    'reported-history-only',
    'amount-service-equals-entitlement',
    'ordinary-domestic-no-delay',
    'standard-ordinary-netting',
    'blank-years-no-reported-earnings',
];
export function evidenceYearQualifications(years: readonly BaselineYear[]) {
    const missingEarningsYears = years
        .filter(
            (y) =>
                y.status === 'missing-earnings-scenario' ||
                (y.status === 'sequential-1996-scenario' && y.trace.uncoveredDays > 0),
        )
        .map((y) => y.year);
    const benefitYears = years
        .filter(
            (y) =>
                y.status === 'benefit-baseline' ||
                y.status === 'mixed-benefit-baseline' ||
                y.status === 'historical-unemployment-scenario' ||
                y.status === 'taxable-unemployment-efo-scenario' ||
                y.status === 'mixed-1998-scenario',
        )
        .map((y) => y.year);
    const benefitContinuityYears = years
        .filter((y) => y.status === 'historical-unemployment-scenario' && y.continuationHypothesis)
        .map((y) => y.year);
    const incompleteBenefitYears = years
        .filter(
            (y) =>
                y.status === 'historical-unemployment-scenario' &&
                y.continuationHypothesis &&
                y.trace.reportedBaseIncomplete,
        )
        .map((y) => y.year);
    return {
        missingEarningsYears,
        benefitYears,
        benefitContinuityYears,
        incompleteBenefitYears,
        benefitEfo: years.some((y) => y.status === 'taxable-unemployment-efo-scenario'),
    };
}
export function qualifyEstimate(
    outcome: PdfCalculationOutcome,
    history: PdfResultQualifications['history'],
    uncoveredAfterStatementDays: number | null,
): PdfEstimate {
    if (outcome.status !== 'calculated') return outcome;
    const { years, assumptions, result } = outcome;
    const { missingEarningsYears, benefitYears, benefitContinuityYears, incompleteBenefitYears, benefitEfo } =
        evidenceYearQualifications(years);
    const conditional =
        history === 'reported-history-with-supplement' ||
        hasConfirmedScenario(years) ||
        assumptions.some((a) => !ordinaryModelAssumptions.includes(a));
    const flags = (deferred: boolean, additionalAssumptions = false): ResultQualification[] => {
        const values: ResultQualification[] = [];
        if (conditional || additionalAssumptions) values.push('conditional-assumptions');
        if (missingEarningsYears.length) values.push('known-earnings-only');
        if (benefitContinuityYears.length) values.push('unverified-benefit-continuity');
        if (incompleteBenefitYears.length) values.push('incomplete-benefit-evidence');
        if (benefitEfo) values.push('unverified-benefit-efo-divisor');
        if (deferred && benefitYears.length) values.push('deferred-favourable-calculation');
        // No PDF-only input establishes the absence of earlier recognised service.
        // Do not label an amount as supported on the strength of the end date alone.
        return values;
    };
    const d = result.detailed;
    const detailed =
        d.status === 'favourable-calculated'
            ? flags(false, true)
            : d.status === 'calculated' || d.status === 'conditional-calculated'
              ? flags(
                    true,
                    d.status === 'conditional-calculated' ||
                        d.years.some((y) => y.status === 'estimated' || y.status === 'pdf-data'),
                )
              : null;
    return {
        ...outcome,
        qualifications: {
            history,
            earlierHistory: 'not-established',
            uncoveredAfterStatementDays,
            missingEarningsYears,
            benefitYears,
            ...(benefitContinuityYears.length ? { benefitContinuityYears } : {}),
            ...(incompleteBenefitYears.length ? { incompleteBenefitYears } : {}),
            simplified: flags(true),
            detailed,
        },
    };
}
export function daysAfterStatement(review: RegistryReview): number | null {
    if (!review.coverage) return null;
    const days = (Date.parse(review.start) - Date.parse(review.coverage.end)) / 86400000 - 1;
    return Number.isSafeInteger(days) && days >= 0 ? days : null;
}
