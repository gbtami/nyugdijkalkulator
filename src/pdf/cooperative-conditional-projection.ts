import type { RegistryReview } from './annual-review.js';
import type { PreparationAcceptance } from './preparation-contracts.js';
import { combinedCooperativeCareerReferences } from './simplified-estimate.js';

type CareerReferences = NonNullable<ReturnType<typeof combinedCooperativeCareerReferences>>;
type ReferenceRange = CareerReferences['simplified'];

// Deliberately omit annual money, source identifiers and the private geometry
// carriers. An endpoint is a witness, not a recommended or selected estimate.
function projectionRange(range: ReferenceRange) {
    const endpoint = (w: ReferenceRange['minimum']) => ({
        monthlyPension: w.monthlyPension,
        hypotheses: w.choices.map(({ year, model }) => ({ year, model })),
    });
    return { lowestTested: endpoint(range.minimum), highestTested: endpoint(range.maximum), spread: range.spread };
}

/** Private conditional research contract, not an ordinary preparation result.
 * Existing source-scoped research acceptance is mandatory (including the
 * existing matrix's stress alternatives); no token is issued here. The full
 * matrix is evaluated but only its special-period zero-exclusion subset is
 * exposed. No new rate, assumed day count, or favourable choice is introduced. */
export function cooperativeConditionalProjection(review: RegistryReview, acceptance: PreparationAcceptance) {
    const result = combinedCooperativeCareerReferences(review, acceptance);
    const subset = result?.researchSubsets.find((s) => s.kind === 'specialPeriodZeroExclusions');
    // Do not publish a partial subset if any of its alternatives were rejected.
    if (
        !result ||
        !subset?.simplified ||
        !subset.detailed ||
        !subset.evaluatedCount ||
        subset.coverageRejectedCount !== 0 ||
        subset.evaluatedCount !== subset.combinationCount
    )
        return;
    return {
        status: 'conditional-research-projection' as const,
        ordinaryEstimateStatus: 'withheld' as const,
        rangeKind: 'tested-hypotheses-not-legal-bounds' as const,
        cooperativeYears: result.annualOptions.map((a) => a.year),
        assumptions: {
            eligibleIncome: 'reported-taxable-eligible-assumed' as const,
            pre1993TaxPeriod: 'special-thirty-day-candidate-not-independently-validated' as const,
            finalMonthlyConversion: '365/12' as const,
            excludedCooperativeDays: 0 as const,
            divisorEvidence: 'not-established' as const,
            contributionClassification: 'tested-alternatives-not-established' as const,
            ceilingAllocation: 'aggregate-reference-not-established' as const,
            service: 'authority-recognised-preserved-for-cooperative-years' as const,
            otherPreparationAssumptions: result.assumptions,
        },
        qualifications: {
            history: result.history,
            earlierHistory: result.earlierHistory,
            uncoveredAfterStatementDays: result.uncoveredAfterStatementDays,
            missingEarningsYears: result.missingEarningsYears,
            deferredBenefitYears: result.deferredBenefitYears,
            benefitContinuityYears: result.benefitContinuityYears,
            incompleteBenefitYears: result.incompleteBenefitYears,
            benefitEfo: result.benefitEfo,
            allocation1993: result.annualOptions.some((a) => a.year === 1993)
                ? ('reported-income-allocation-not-independently-established' as const)
                : null,
        },
        combinationCount: subset.combinationCount,
        evaluatedCount: subset.evaluatedCount,
        simplified: projectionRange(subset.simplified),
        detailed: projectionRange(subset.detailed),
    };
}
