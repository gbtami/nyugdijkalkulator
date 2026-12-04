import type { BaselineAssumption, BaselineYear } from './estimate-types.js';
import { selectedProposalKind } from './scenario-descriptors.js';

type YearWithStatus<S extends BaselineYear['status']> = Extract<BaselineYear, { status: S }>;
function hasMandateCompositionTrace(
    y: BaselineYear,
): y is YearWithStatus<'composed-mandate-scenario' | 'mixed-regime-scenario'> {
    return y.status === 'composed-mandate-scenario' || y.status === 'mixed-regime-scenario';
}
function hasSpecialPaymentTrace(
    y: BaselineYear,
): y is YearWithStatus<'composed-mandate-scenario' | 'mixed-regime-scenario' | 'ekho-scenario'> {
    return hasMandateCompositionTrace(y) || y.status === 'ekho-scenario';
}
function hasWageGroupTrace(
    y: BaselineYear,
): y is YearWithStatus<
    | 'overlapping-wage-scenario'
    | 'composed-mandate-scenario'
    | 'ekho-scenario'
    | 'mixed-regime-scenario'
    | 'concurrent-efo-scenario'
> {
    return (
        hasSpecialPaymentTrace(y) || y.status === 'overlapping-wage-scenario' || y.status === 'concurrent-efo-scenario'
    );
}

/** Ordered disclosure descriptors, not legal eligibility or consent rules.
 * Evaluate before/after service reconciliation at the same checkpoints as v0.2.0. */
interface Disclosure {
    readonly assumptions: readonly BaselineAssumption[];
    applies(year: BaselineYear): unknown;
}
const preparationDisclosures: readonly Disclosure[] = [
    {
        assumptions: ['historical-profit-share'],
        applies: (y) =>
            ((y.status === 'reported' || y.status === 'reported-partial-year') && y.profitShareGross) ||
            (y.status === 'partial-insurance-baseline' && y.trace.historicalProfitShareGross),
    },
    {
        assumptions: ['reconciled-unpaid-leave'],
        applies: (y) =>
            y.status === 'partial-insurance-baseline' &&
            y.trace.historicalCeiling === undefined &&
            !y.trace.transitionCeiling &&
            !y.trace.modernFloor,
    },
    {
        assumptions: ['confirmed-modern-ordinary-absence'],
        applies: (y) => y.status === 'partial-insurance-baseline' && y.trace.modernFloor,
    },
    {
        assumptions: ['confirmed-transition-ordinary-absence'],
        applies: (y) => y.status === 'partial-insurance-baseline' && y.trace.transitionCeiling,
    },
    {
        assumptions: ['confirmed-capped-ordinary-absence'],
        applies: (y) => y.status === 'partial-insurance-baseline' && y.trace.ceilingDays !== undefined,
    },
    {
        assumptions: ['confirmed-unidentified-non-earning-absence'],
        applies: (y) =>
            ((y.status === 'partial-insurance-baseline' && y.trace.ceilingDays !== undefined) ||
                y.status === 'overlapping-wage-scenario' ||
                y.status === 'composed-mandate-scenario' ||
                y.status === 'mixed-regime-scenario' ||
                y.status === 'concurrent-efo-scenario' ||
                y.status === 'ekho-scenario') &&
            y.trace.assumedUnidentifiedAbsenceDays !== undefined,
    },
    {
        assumptions: ['confirmed-mandate-pooled-service'],
        applies: (y) => y.status === 'composed-mandate-scenario' && y.trace.pooledService,
    },
    {
        assumptions: ['confirmed-unexplained-recognition-deficit'],
        applies: (y) => y.status === 'composed-mandate-scenario' && y.trace.unexplainedExcludedDays,
    },
    {
        assumptions: ['confirmed-taxable-unemployment-efo-research'],
        applies: (y) => y.status === 'taxable-unemployment-efo-scenario',
    },
    {
        assumptions: ['confirmed-historical-unemployment-exclusion'],
        applies: (y) => y.status === 'historical-unemployment-scenario' && !y.continuationHypothesis,
    },
    {
        assumptions: ['confirmed-historical-unemployment-continuity'],
        applies: (y) => y.status === 'historical-unemployment-scenario' && y.continuationHypothesis,
    },
    { assumptions: ['mixed-benefit'], applies: (y) => y.status === 'mixed-benefit-baseline' && !y.trace.exclusionOnly },
    {
        assumptions: ['historical-gyes-exclusion'],
        applies: (y) => y.status === 'mixed-benefit-baseline' && y.trace.exclusionOnly,
    },
    { assumptions: ['isolated-benefit'], applies: (y) => y.status === 'benefit-baseline' && !y.trace.exclusionOnly },
    {
        assumptions: ['historical-benefit-only-exclusion'],
        applies: (y) => y.status === 'benefit-baseline' && y.trace.exclusionOnly,
    },
    { assumptions: ['sequential-wage-mandate'], applies: (y) => y.status === 'sequential-wage-mandate-baseline' },
    {
        assumptions: ['concurrent-ordinary', 'unresolved-concurrent-proportional-service'],
        applies: (y) => y.status === 'concurrent-baseline',
    },
    { assumptions: ['concurrent-capped'], applies: (y) => y.status === 'concurrent-baseline' && y.trace.ceiling },
    {
        assumptions: ['standard-reported-base'],
        applies: (y) => y.status === 'reported-base-baseline' && y.year >= 2021,
    },
    {
        assumptions: ['transition-reported-base'],
        applies: (y) => y.status === 'reported-base-baseline' && y.year === 2020,
    },
    {
        assumptions: ['historical-reported-base'],
        applies: (y) => y.status === 'reported-base-baseline' && y.year >= 2013 && y.year < 2020,
    },
    { assumptions: ['jenyi-salary'], applies: (y) => y.status === 'jenyi-baseline' },
    {
        assumptions: ['confirmed-1993-jenyi-sickness'],
        applies: (y) => y.status === 'jenyi-baseline' && y.trace.assumedSicknessDays !== undefined,
    },
    {
        assumptions: ['primary-jel-base'],
        applies: (y) =>
            y.status === 'reported-base-baseline' &&
            y.year < 1997 &&
            y.trace.sources.some((s) => s.category === 'primary-company-member'),
    },
    {
        assumptions: ['capped-reported-base'],
        applies: (y) => y.status === 'reported-base-baseline' && y.year >= 1997 && y.year < 2013,
    },
    {
        assumptions: ['historical-sole-proprietor-base'],
        applies: (y) =>
            y.status === 'reported-base-baseline' && y.trace.sources.some((s) => s.category === 'self-employed'),
    },
    { assumptions: ['daily-aggregate-ceilings'], applies: (y) => y.status === 'daily-ceiling-baseline' },
    {
        assumptions: ['early-aggregate-ceilings'],
        applies: (y) => y.status === 'early-ceiling-baseline' || (y.status === 'jenyi-baseline' && y.trace.earlyLimit),
    },
    {
        assumptions: ['passive-sickness'],
        applies: (y) => y.status === 'passive-sickness' || y.status === 'mixed-passive-sickness',
    },
    { assumptions: ['full-year-sickness'], applies: (y) => y.status === 'full-year-sickness' },
    {
        assumptions: ['confirmed-mandate-pre1997-secondary-exclusion'],
        applies: (y) => y.status === 'composed-mandate-scenario' && y.trace.excludedSecondaryBase !== undefined,
    },
    {
        assumptions: ['confirmed-mandate-pre1997-primary'],
        applies: (y) => y.status === 'composed-mandate-scenario' && y.trace.pre1997Primary,
    },
    {
        assumptions: ['confirmed-mandate-independent-service'],
        applies: (y) => y.status === 'composed-mandate-scenario' && y.trace.independentService,
    },
    { assumptions: ['confirmed-composed-mandate-scenario'], applies: (y) => y.status === 'composed-mandate-scenario' },
    {
        assumptions: ['confirmed-special-payment-cross-relationship'],
        applies: (y) => hasSpecialPaymentTrace(y) && y.trace.specialCrossRelationship,
    },
    {
        assumptions: ['confirmed-special-payment-absence-envelope'],
        applies: (y) => hasSpecialPaymentTrace(y) && y.trace.specialAbsenceEnvelope,
    },
    {
        assumptions: ['confirmed-other-work-standard-mandate-regime'],
        applies: (y) => hasMandateCompositionTrace(y) && y.trace.assumedOtherWorkRegime,
    },
    {
        assumptions: ['confirmed-distinct-mandate-same-window'],
        applies: (y) => hasMandateCompositionTrace(y) && y.trace.sameWindowMandateGroups,
    },
    {
        assumptions: ['confirmed-distinct-overlapping-mandate-payments'],
        applies: (y) => hasMandateCompositionTrace(y) && y.trace.overlappingMandatePayments,
    },
    {
        assumptions: ['confirmed-mandate-reporting-window-ceiling'],
        applies: (y) => hasMandateCompositionTrace(y) && y.trace.mandateWindowExcesses?.length,
    },
    {
        assumptions: ['confirmed-mandate-historical-ceiling'],
        applies: (y) => y.status === 'composed-mandate-scenario' && y.trace.historicalCeiling !== undefined,
    },
    {
        assumptions: ['confirmed-mandate-historical-standard'],
        applies: (y) =>
            y.status === 'composed-mandate-scenario' &&
            (y.trace.pre1997Primary || y.trace.historicalCeiling !== undefined),
    },
    {
        assumptions: ['confirmed-mandate-2020-timing'],
        applies: (y) => y.status === 'composed-mandate-scenario' && y.year === 2020,
    },
    {
        assumptions: ['confirmed-mandate-long-term-reported-base'],
        applies: (y) => hasMandateCompositionTrace(y) && y.trace.longTerm,
    },
    {
        assumptions: ['confirmed-mandate-ordinary-floor'],
        applies: (y) => y.status === 'composed-mandate-scenario' && y.trace.assumedOrdinaryFloor,
    },
    { assumptions: ['confirmed-mixed-regime-scenario'], applies: (y) => y.status === 'mixed-regime-scenario' },
    {
        assumptions: ['confirmed-mixed-regime-overlap-paid'],
        applies: (y) => y.status === 'mixed-regime-scenario' && y.trace.overlapDays,
    },
    { assumptions: ['confirmed-concurrent-efo-scenario'], applies: (y) => y.status === 'concurrent-efo-scenario' },
    {
        assumptions: ['confirmed-efo-historical-ceiling'],
        applies: (y) => y.status === 'concurrent-efo-scenario' && y.trace.historicalCeiling,
    },
    {
        assumptions: ['confirmed-independent-efo-days'],
        applies: (y) => y.status === 'concurrent-efo-scenario' && (y.trace.additionalEfoDays ?? 0) > 0,
    },
    {
        assumptions: ['confirmed-distinct-wage-exact-absences'],
        applies: (y) => hasWageGroupTrace(y) && y.trace.wageAbsences,
    },
    {
        assumptions: ['confirmed-distinct-wage-absence-envelope'],
        applies: (y) => hasWageGroupTrace(y) && y.trace.wageAbsences?.spanningPayments,
    },
    {
        assumptions: ['confirmed-distinct-wage-same-window'],
        applies: (y) => hasWageGroupTrace(y) && y.trace.sameWindowGroups,
    },
    {
        assumptions: ['confirmed-distinct-wage-partition-coverage'],
        applies: (y) => hasWageGroupTrace(y) && y.trace.partitionGroups,
    },
    {
        assumptions: ['confirmed-distinct-wage-cross-owner-envelope'],
        applies: (y) => hasWageGroupTrace(y) && y.trace.crossOwnerEnvelopes,
    },
    { assumptions: ['confirmed-overlapping-wage-scenario'], applies: (y) => y.status === 'overlapping-wage-scenario' },
    {
        assumptions: ['confirmed-recognition-preserving-leave'],
        applies: (y) =>
            (y.status === 'ekho-scenario' || y.status === 'mixed-regime-scenario') &&
            y.trace.recognitionPreservedLeaveDays,
    },
    {
        assumptions: ['confirmed-ordinary-bonus-full-service'],
        applies: (y) => y.status === 'ekho-scenario' && y.trace.bonusService,
    },
    { assumptions: ['confirmed-composed-ekho-scenario'], applies: (y) => y.status === 'ekho-scenario' },
    {
        assumptions: ['confirmed-ekho-historical-ceiling'],
        applies: (y) => y.status === 'ekho-scenario' && y.trace.historicalCeiling !== undefined,
    },
    {
        assumptions: ['confirmed-ekho-independent-service'],
        applies: (y) => y.status === 'ekho-scenario' && y.trace.independentService?.length,
    },
    {
        assumptions: ['confirmed-ekho-overlap-paid'],
        applies: (y) => y.status === 'ekho-scenario' && y.trace.independentService?.some((t) => t.overlapDays > 0),
    },
    {
        assumptions: ['confirmed-ekho-ordinary-floor'],
        applies: (y) => y.status === 'ekho-scenario' && y.trace.assumedOrdinaryFloor,
    },
    { assumptions: ['confirmed-missing-earnings-scenario'], applies: (y) => y.status === 'missing-earnings-scenario' },
    { assumptions: ['confirmed-mixed-1998-scenario'], applies: (y) => y.status === 'mixed-1998-scenario' },
    { assumptions: ['confirmed-cooperative-scenario'], applies: (y) => y.status === 'cooperative-scenario' },
    { assumptions: ['confirmed-sequential-1996-scenario'], applies: (y) => y.status === 'sequential-1996-scenario' },
    { assumptions: ['blank-years-no-reported-earnings'], applies: (y) => y.status === 'no-records' },
];
const serviceDisclosures: readonly Disclosure[] = [
    { assumptions: ['assumed-sequential-service'], applies: (y) => y.sequentialService },
    {
        assumptions: ['unresolved-sequential-service'],
        applies: (y) => y.status === 'sequential-wage-mandate-baseline' && !y.sequentialService,
    },
    {
        assumptions: ['assumed-mandate-service'],
        applies: (y) => y.status === 'reported-base-baseline' && y.proportionalService,
    },
    { assumptions: ['ordinary-company-service'], applies: (y) => y.ordinaryCompanyService },
    { assumptions: ['ordinary-sole-proprietor-service'], applies: (y) => y.ordinarySoleProprietorService },
    { assumptions: ['unresolved-mandate-service'], applies: (y) => y.mandateServiceUnresolved },
    { assumptions: ['confirmed-monthly-contribution-floor'], applies: (y) => y.monthlyContributionFloor },
    { assumptions: ['assumed-contribution-floor'], applies: (y) => y.contributionFloor },
    { assumptions: ['unresolved-contribution-floor'], applies: (y) => y.contributionFloorUnresolved },
];
function collect(descriptors: readonly Disclosure[], years: readonly BaselineYear[]) {
    return descriptors.flatMap((d) => (years.some(d.applies) ? d.assumptions : []));
}
export function preparationAssumptions(years: readonly BaselineYear[]) {
    return collect(preparationDisclosures, years);
}
export function serviceAssumptions(years: readonly BaselineYear[]) {
    return collect(serviceDisclosures, years);
}

export function hasConfirmedScenario(years: readonly BaselineYear[]): boolean {
    return years.some((y) => {
        if (y.monthlyContributionFloor) return true;
        // Keep the original estimate qualifier's truthiness test for absence.
        // Private export scope matching uses a defined-field test instead.
        if (y.status === 'partial-insurance-baseline') {
            return y.trace.historicalCeiling !== undefined || !!y.trace.transitionCeiling || !!y.trace.modernFloor;
        }
        return selectedProposalKind(y) !== undefined;
    });
}
