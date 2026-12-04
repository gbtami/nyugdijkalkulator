import type { AnnualPreparationProposal } from './preparation-proposals.js';
import type { MissingEarningsEvidence } from './missing-earnings.js';
import type { MonthlyFloorTrace } from './monthly-floor.js';
import type { OverlappingWageTrace } from './overlapping-wage-composition.js';
import type { MixedRegimeTrace } from './mixed-regime-composition.js';
import type { ComposedMandateTrace } from './mandate-composition.js';
import type { ComposedEfoTrace } from './efo-composition.js';
import type { AbsenceFailure } from './ordinary-absence.js';
import type { ComposedCooperativeTrace } from './cooperative-scenario.js';
import type { ComposedEkhoTrace } from './ekho-composition.js';
import { benefitUpperBoundReference } from './benefit-upper-bound-reference.js';
import { historicalGyesReferences } from './historical-gyes-reference.js';
import type { Mixed1998Trace } from './mixed-1998.js';
import type { Sequential1996Trace } from './sequential-1996.js';
import type { PassiveSicknessTrace } from './passive-sickness.js';
import type { FullYearSicknessTrace } from './full-year-sickness.js';
import type { PartialInsuranceTrace } from './partial-insurance-baseline.js';
import type {
    SequentialServiceTrace,
    ContributionFloorTrace,
    ProportionalServiceTrace,
} from './proportional-service.js';
import type { JenyiBaselineTrace } from './jenyi-baseline.js';
import { compareAssumedBenefit } from '../favourable.js';
import type { BenefitBaselineTrace } from './benefit-baseline.js';
import { calculateEstimates, type DetailedYearPlan } from '../estimates.js';
import type { PensionInput, PensionRow } from '../pension.js';
import type { ConcurrentBaselineTrace } from './concurrent-baseline.js';
import type { DailyBaselineTrace } from './daily-baseline.js';
import type { ReportedBaseTrace } from './reported-base-baseline.js';
import type { EarlyBaselineTrace } from './early-baseline.js';
import type { ReviewCode } from './annual-review.js';

export type BaselineYear = {
    year: number;
    proportionalService?: ProportionalServiceTrace;
    sequentialService?: SequentialServiceTrace;
    contributionFloor?: ContributionFloorTrace;
    monthlyContributionFloor?: MonthlyFloorTrace;
    contributionFloorUnresolved?: true;
    mandateServiceUnresolved?: true;
    ordinaryCompanyService?: true;
    ordinarySoleProprietorService?: true;
} & (
    | { status: 'reported' | 'reported-partial-year'; row: PensionRow; profitShareGross?: number }
    | { status: 'partial-insurance-baseline'; row: PensionRow; trace: PartialInsuranceTrace }
    | {
          status: 'concurrent-baseline' | 'sequential-wage-mandate-baseline';
          row: PensionRow;
          trace: ConcurrentBaselineTrace;
      }
    | { status: 'jenyi-baseline'; row: PensionRow; trace: JenyiBaselineTrace }
    | { status: 'reported-base-baseline'; row: PensionRow; trace: ReportedBaseTrace }
    | { status: 'daily-ceiling-baseline'; row: PensionRow; trace: DailyBaselineTrace }
    | { status: 'early-ceiling-baseline'; row: PensionRow; trace: EarlyBaselineTrace }
    | { status: 'benefit-baseline'; trace: BenefitBaselineTrace }
    | ({ status: 'historical-unemployment-scenario' } & Pick<
          AnnualPreparationProposal<'historicalUnemployment'>['payload'],
          'row' | 'trace' | 'monetary' | 'wageCeilings' | 'recognisedDays' | 'continuationHypothesis' | 'jenyiResearch'
      >)
    | { status: 'mixed-benefit-baseline'; row: PensionRow; trace: BenefitBaselineTrace }
    | { status: 'passive-sickness'; trace: PassiveSicknessTrace }
    | { status: 'mixed-passive-sickness'; trace: PassiveSicknessTrace; row: PensionRow }
    | { status: 'full-year-sickness'; trace: FullYearSicknessTrace }
    | { status: 'missing-earnings-scenario'; recognisedDays: number; evidence: MissingEarningsEvidence }
    | { status: 'mixed-regime-scenario'; row: PensionRow; trace: MixedRegimeTrace }
    | { status: 'composed-mandate-scenario'; row: PensionRow; trace: ComposedMandateTrace }
    | ({ status: 'taxable-unemployment-efo-scenario' } & Pick<
          AnnualPreparationProposal<'taxableUnemploymentEfo'>['payload'],
          'row' | 'trace'
      >)
    | { status: 'concurrent-efo-scenario'; row: PensionRow; trace: ComposedEfoTrace }
    | { status: 'overlapping-wage-scenario'; row: PensionRow; trace: OverlappingWageTrace }
    | { status: 'ekho-scenario'; row: PensionRow; trace: ComposedEkhoTrace }
    | { status: 'mixed-1998-scenario'; row: PensionRow; trace: Mixed1998Trace }
    | { status: 'cooperative-scenario'; row: PensionRow; trace: ComposedCooperativeTrace }
    | { status: 'sequential-1996-scenario'; row: PensionRow; trace: Sequential1996Trace }
    | { status: 'no-records' | 'outside-document' }
    | { status: 'unavailable'; issues: readonly ReviewCode[]; absenceFailure?: AbsenceFailure }
);
export type BaselineBlocker =
    | 'invalid-review'
    | 'service-unavailable'
    | 'unresolved-years'
    | 'insufficient-coverage'
    | 'engine-rejected';
export type BaselineAssumption =
    | 'confirmed-taxable-unemployment-efo-research'
    | 'confirmed-historical-unemployment-continuity'
    | 'confirmed-historical-unemployment-exclusion'
    | 'confirmed-monthly-contribution-floor'
    | 'confirmed-ordinary-bonus-full-service'
    | 'confirmed-recognition-preserving-leave'
    | 'confirmed-distinct-mandate-same-window'
    | 'confirmed-mandate-pooled-service'
    | 'confirmed-unexplained-recognition-deficit'
    | 'confirmed-special-payment-cross-relationship'
    | 'confirmed-other-work-standard-mandate-regime'
    | 'confirmed-distinct-wage-cross-owner-envelope'
    | 'confirmed-distinct-wage-partition-coverage'
    | 'confirmed-special-payment-absence-envelope'
    | 'confirmed-distinct-overlapping-mandate-payments'
    | 'confirmed-distinct-wage-absence-envelope'
    | 'confirmed-distinct-wage-same-window'
    | 'confirmed-distinct-wage-exact-absences'
    | 'confirmed-unidentified-non-earning-absence'
    | 'confirmed-mandate-reporting-window-ceiling'
    | 'confirmed-mixed-regime-scenario'
    | 'confirmed-mixed-regime-overlap-paid'
    | 'reported-history-only'
    | 'blank-years-no-reported-earnings'
    | 'amount-service-equals-entitlement'
    | 'ordinary-domestic-no-delay'
    | 'standard-ordinary-netting'
    | 'early-aggregate-ceilings'
    | 'daily-aggregate-ceilings'
    | 'standard-reported-base'
    | 'historical-reported-base'
    | 'primary-jel-base'
    | 'jenyi-salary'
    | 'capped-reported-base'
    | 'historical-sole-proprietor-base'
    | 'transition-reported-base'
    | 'sequential-wage-mandate'
    | 'assumed-sequential-service'
    | 'unresolved-sequential-service'
    | 'concurrent-ordinary'
    | 'concurrent-capped'
    | 'isolated-benefit'
    | 'mixed-benefit'
    | 'assumed-proportional-service'
    | 'assumed-contribution-floor'
    | 'unresolved-contribution-floor'
    | 'unresolved-concurrent-proportional-service'
    | 'reconciled-unpaid-leave'
    | 'historical-profit-share'
    | 'full-year-sickness'
    | 'passive-sickness'
    | 'assumed-mandate-service'
    | 'unresolved-mandate-service'
    | 'ordinary-company-service'
    | 'ordinary-sole-proprietor-service'
    | 'historical-gyes-exclusion'
    | 'historical-benefit-only-exclusion'
    | 'confirmed-missing-earnings-scenario'
    | 'confirmed-cooperative-scenario'
    | 'confirmed-sequential-1996-scenario'
    | 'confirmed-mixed-1998-scenario'
    | 'confirmed-composed-ekho-scenario'
    | 'confirmed-ekho-historical-ceiling'
    | 'confirmed-ekho-ordinary-floor'
    | 'confirmed-ekho-independent-service'
    | 'confirmed-ekho-overlap-paid'
    | 'confirmed-overlapping-wage-scenario'
    | 'confirmed-composed-mandate-scenario'
    | 'confirmed-mandate-2020-timing'
    | 'confirmed-mandate-long-term-reported-base'
    | 'confirmed-mandate-ordinary-floor'
    | 'confirmed-mandate-pre1997-primary'
    | 'confirmed-mandate-pre1997-secondary-exclusion'
    | 'confirmed-mandate-independent-service'
    | 'confirmed-mandate-historical-ceiling'
    | 'confirmed-mandate-historical-standard'
    | 'confirmed-capped-ordinary-absence'
    | 'confirmed-modern-ordinary-absence'
    | 'confirmed-transition-ordinary-absence'
    | 'confirmed-1993-jenyi-sickness'
    | 'confirmed-concurrent-efo-scenario'
    | 'confirmed-independent-efo-days'
    | 'confirmed-efo-historical-ceiling';
export interface PreparationTrace {
    years: readonly BaselineYear[];
    assumptions: readonly BaselineAssumption[];
}
export type BaselinePreparation = PreparationTrace &
    ({ status: 'prepared'; input: PensionInput } | { status: 'unavailable'; blockers: readonly BaselineBlocker[] });

export type OrdinaryComparison = ReturnType<typeof calculateEstimates>;
export type PdfComparisonResult = Omit<OrdinaryComparison, 'detailed'> & {
    detailed:
        | OrdinaryComparison['detailed']
        | {
              status: 'favourable-calculated';
              comparison: ReturnType<typeof compareAssumedBenefit>;
              difference: number;
              years: readonly DetailedYearPlan[];
          }
        | { status: 'favourable-unavailable'; reason: string }
        | (Omit<Extract<OrdinaryComparison['detailed'], { status: 'calculated' }>, 'status'> & {
              status: 'conditional-calculated';
              deferredBenefitYears: readonly number[];
              historicalGyesReferences: ReturnType<typeof historicalGyesReferences>;
              benefitUpperBound: ReturnType<typeof benefitUpperBoundReference>;
          });
};
// Successful results expose the exact service inputs shared by both modes.
// Unavailable estimates do not expose a purported calculated service total.
export type PdfCalculationOutcome =
    | (PreparationTrace & {
          status: 'calculated';
          serviceDays: number;
          amountServiceDays: number;
          result: PdfComparisonResult;
      })
    | (PreparationTrace & { status: 'unavailable'; blockers: readonly BaselineBlocker[] });
/** Result qualifications describe evidence, not statutory correctness. They
 * are independent of whether the arithmetic succeeded. A detailed comparison
 * can resolve a benefit choice that the simplified amount has not made. */
export type ResultQualification =
    | 'unverified-benefit-efo-divisor'
    | 'unverified-benefit-continuity'
    | 'incomplete-benefit-evidence'
    | 'supported-estimate'
    | 'conditional-assumptions'
    | 'known-earnings-only'
    | 'deferred-favourable-calculation';
export interface PdfResultQualifications {
    readonly history: 'reported-history-only' | 'reported-history-with-supplement';
    /** A reconciliation interval does not establish that earlier service is absent. */
    readonly earlierHistory: 'not-established';
    /** Explicit supplementary wage-as-base hypothesis below the part-time wage reference. */
    readonly partTimeBelowMinimumMonths?: readonly string[];
    /** Calendar days after the statement not covered by the scenario; null when
     * only a prepared input (without a statement) is available. Not lost service. */
    readonly uncoveredAfterStatementDays: number | null;
    readonly missingEarningsYears: readonly number[];
    readonly benefitYears: readonly number[];
    readonly benefitContinuityYears?: readonly number[];
    readonly incompleteBenefitYears?: readonly number[];
    readonly simplified: readonly ResultQualification[];
    readonly detailed: readonly ResultQualification[] | null;
}
export type PdfEstimate =
    | (Extract<PdfCalculationOutcome, { status: 'calculated' }> & { qualifications: PdfResultQualifications })
    | Extract<PdfCalculationOutcome, { status: 'unavailable' }>;
