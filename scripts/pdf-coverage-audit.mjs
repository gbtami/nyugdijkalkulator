import { cooperativeConditionalProjection } from '../dist/pdf/cooperative-conditional-projection.js';
import { cooperativeDivisorEvidence } from '../dist/pdf/cooperative-divisor-evidence.js';
import { cooperativeAnnualReferences } from '../dist/pdf/cooperative-career-references.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
// Local development coverage audit, not a financial export or approval to
// accept assumptions. Evaluate the existing engine without changing its inputs.
import {
    estimatePdfComparison,
    followingYearOtherWorkCareerScopes,
    followingYearOtherWorkCareerReferences,
    isolated1991CooperativeCareerReferences,
    combinedCooperativeCareerScopes,
    combinedCooperativeCareerReferences,
} from '../dist/pdf/simplified-estimate.js';
import { unavailableYearDetails } from '../dist/pdf/probe-details.js';
import { historicalBenefitResidualChecks } from '../dist/pdf/historical-benefit-probe.js';
import { isolated1991CooperativeReferences } from '../dist/pdf/historical-cooperative-draft.js';
import { mixedEarlyCooperativeDraft } from '../dist/pdf/mixed-early-cooperative-draft.js';
import { cooperative1993JenyiDraft, aggregate1993JenyiDraft } from '../dist/pdf/cooperative-jenyi-draft.js';
import { cooperative1992TransitionDraft } from '../dist/pdf/cooperative-transition-draft.js';
import { historicalCooperativeResidualChecks } from '../dist/pdf/historical-cooperative-probe.js';
import { efoBenefitResidualChecks, taxableUnemploymentEfoDraft } from '../dist/pdf/efo-benefit-probe.js';
import { taxableUnemploymentEfoNettingReferences } from '../dist/pdf/efo-benefit-netting-reference.js';
import { followingYearOtherWorkAllocationReferences } from '../dist/pdf/other-work-payment-year-reference.js';
import { otherWork2010ResidualChecks } from '../dist/pdf/other-work-probe.js';

function summarize(estimate) {
    const blocked = estimate.years.filter((y) => y.status === 'unavailable');
    const issues = {};
    for (const year of blocked) for (const code of new Set(year.issues)) issues[code] = (issues[code] ?? 0) + 1;
    const benefitYears = estimate.years.filter(
        (y) =>
            y.status === 'benefit-baseline' ||
            y.status === 'mixed-benefit-baseline' ||
            y.status === 'historical-unemployment-scenario' ||
            y.status === 'taxable-unemployment-efo-scenario' ||
            y.status === 'mixed-1998-scenario',
    );
    const detailed = estimate.status === 'calculated' ? estimate.result.detailed : undefined;
    const continuity = benefitYears.filter(
        (y) => y.status === 'historical-unemployment-scenario' && y.continuationHypothesis,
    );
    const incomplete = continuity.filter((y) => y.trace.reportedBaseIncomplete);
    return {
        status: estimate.status,
        blockers: estimate.status === 'unavailable' ? [...estimate.blockers] : [],
        blockedYearCount: blocked.length,
        blockedYearIssueCounts: issues,
        missingWageScenarioCount: estimate.years.filter((y) => y.status === 'missing-earnings-scenario').length,
        benefitYearCount: benefitYears.length,
        ...(benefitYears.some((y) => y.status === 'taxable-unemployment-efo-scenario')
            ? {
                  unverifiedBenefitEfoDivisorCount: benefitYears.filter(
                      (y) => y.status === 'taxable-unemployment-efo-scenario',
                  ).length,
              }
            : {}),
        ...(continuity.length ? { unverifiedBenefitContinuityCount: continuity.length } : {}),
        ...(incomplete.length ? { incompleteBenefitEvidenceCount: incomplete.length } : {}),
        benefitExclusionOnlyCount: benefitYears.filter(
            (y) => y.trace.exclusionOnly === true || y.status === 'mixed-1998-scenario',
        ).length,
        detailedStatus: detailed?.status ?? 'not-reached',
        deferredBenefitCount:
            detailed?.status === 'conditional-calculated'
                ? detailed.deferredBenefitYears.length
                : detailed?.status === 'favourable-unavailable'
                  ? benefitYears.length
                  : null,
    };
}

function runCoverageAudit(review, includeResidualDetails, privateSensitivity = false) {
    const automatic = estimatePdfComparison(review);
    const unavailable = automatic.years.filter((y) => y.status === 'unavailable').map((y) => y.year);
    // This is a hypothetical engine run, not acceptance by an applicant. Only
    // existing guarded scenarios can consume these years; unsupported ones stay
    // blocked. Only the opted-in amount-free residual projection includes years.
    const confirmations = [];
    const attemptedKinds = new Map();
    for (const year of unavailable) {
        const entry = review.years.find((e) => e.year === year);
        if (!entry) continue;
        const inventory = annualProposalInventory(review, entry);
        // Coverage has its own first-match priority. Do not select optional
        // proposals for already prepared years or use alphabetical enumeration.
        for (const kind of [
            'monthly',
            'mixed',
            'ekho',
            'mandate',
            'taxableUnemploymentEfo',
            'efo',
            'wage',
            'cooperative',
            'sequential',
            'mixed1998',
            'historicalUnemployment',
            'jenyi',
            'absence',
            'missing',
        ]) {
            const proposal = inventory.get(kind);
            if (!proposal) continue;
            confirmations.push(...proposal.scopes.map((s) => confirmPreparationAssumption(review, s)));
            attemptedKinds.set(year, kind);
            break;
        }
    }
    const conditional = unavailable.length ? estimatePdfComparison(review, { confirmations }) : automatic;
    const summary = {
        automatic: summarize(automatic),
        allExistingScenarios: summarize(conditional),
        newlyPreparedYearCount: unavailable.length - conditional.years.filter((y) => y.status === 'unavailable').length,
    };
    // Hypothetical local investigation only. Preserve the ordinary coverage
    // acceptance policy and issue additional tokens only for the research run.
    const careerReference = () => {
        const scopes = followingYearOtherWorkCareerScopes(review);
        if (!scopes) return;
        return followingYearOtherWorkCareerReferences(review, {
            confirmations: [...confirmations, ...scopes.map((s) => confirmPreparationAssumption(review, s))],
        });
    };
    if (privateSensitivity === 'cooperative-compatibility') {
        // Explicit allowlist projection. Never serialize a research result, its
        // witnesses, source scopes, service days, or financial values.
        const blocked = conditional.years.filter((y) => y.status === 'unavailable');
        const annual = blocked.map(({ year, issues }) => ({
            year,
            issues: [...new Set(issues)],
            zeroExclusionReferenceAvailable: !!cooperativeAnnualReferences(review, year, 0),
            thirtyExclusionReferenceAvailable: !!cooperativeAnnualReferences(review, year, 30),
            cooperativeDivisorEvidence: cooperativeDivisorEvidence(review, year),
        }));
        let combinedStatus;
        if (blocked.length < 2) combinedStatus = 'fewer-than-two-blocked-years';
        else if (annual.some((a) => !a.zeroExclusionReferenceAvailable))
            combinedStatus = 'annual-reference-unavailable';
        else {
            const acceptance = { confirmations };
            const scopes = combinedCooperativeCareerScopes(review, acceptance);
            if (!scopes) combinedStatus = 'matrix-unavailable';
            else {
                const combined = combinedCooperativeCareerReferences(review, {
                    confirmations: [...confirmations, ...scopes.map((s) => confirmPreparationAssumption(review, s))],
                });
                combinedStatus = combined ? 'available' : 'career-reference-unavailable';
            }
        }
        return { status: 'research-only', ordinaryCoverage: summary, annual, combinedStatus };
    }
    if (privateSensitivity === 'cooperative-projection') {
        // Same hypothetical scoped research acceptance as sensitivity. Not actual
        // applicant confirmation, and never an input to ordinary preparation.
        const scopes = combinedCooperativeCareerScopes(review, { confirmations });
        const projection =
            scopes &&
            cooperativeConditionalProjection(review, {
                confirmations: [...confirmations, ...scopes.map((s) => confirmPreparationAssumption(review, s))],
            });
        return projection
            ? { ...projection, acceptance: 'local-hypothetical-research-only' }
            : { status: 'unavailable' };
    }
    if (privateSensitivity === 'cooperative') {
        // Explicit hypothetical experiment: zero and thirty assumed excluded
        // days are reference points, not reconstructed days or legal bounds.
        const mixedAnnualScenarios = review.years.flatMap(({ year }) =>
            [0, 30].flatMap((assumedExcludedDays) => {
                const a = mixedEarlyCooperativeDraft(review, year, {
                    assumedExcludedCooperativeDays: assumedExcludedDays,
                    assumeReportedRegularIsEntireTaxableEligibleGross: true,
                });
                return a
                    ? [
                          {
                              year,
                              assumedExcludedDays,
                              annualValorised: {
                                  mixedTaxPeriod: a.references.mixedTaxPeriodReference.valorised,
                                  calendar: a.references.ordinaryCalendarReference.valorised,
                              },
                              wholeCareer: null,
                          },
                      ]
                    : [];
            }),
        );
        const transitionAnnualScenarios = [0, 30].flatMap((assumedExcludedDays) => {
            const a = cooperative1992TransitionDraft(review, assumedExcludedDays);
            if (!a) return [];
            const values = (r) => ({
                thirtyDay: r.thirtyDayReference.valorised,
                calendar: r.ordinaryCalendarReference.valorised,
            });
            return [
                {
                    year: 1992,
                    assumedExcludedDays,
                    annualValorised: {
                        pensionHealth: values(a.references.pensionHealth),
                        pensionHealthAndWorker: values(a.references.pensionHealthAndWorker),
                    },
                    ceilingEvidence: a.ceilingEvidence,
                    wholeCareer: null,
                },
            ];
        });
        const jenyiAnnualScenarios = [0, 30].flatMap((assumedExcludedDays) => {
            const a = cooperative1993JenyiDraft(review, assumedExcludedDays);
            if (a)
                return [
                    {
                        year: 1993,
                        assumedExcludedDays,
                        annualValorised: {
                            pensionHealth: a.references.pensionHealth.valorised,
                            pensionHealthAndWorker: a.references.pensionHealthAndWorker.valorised,
                        },
                        ceilingEvidence: a.ceilingEvidence,
                        wholeCareer: null,
                    },
                ];
            const aggregate = aggregate1993JenyiDraft(review, assumedExcludedDays);
            if (!aggregate) return [];
            const r = aggregate.references;
            return [
                {
                    year: 1993,
                    assumedExcludedDays,
                    annualValorised: {
                        uniformWorkerLevy: r.uniformWorkerLevy.valorised,
                        cooperativeLevyExemptMinimumAllocation: r.cooperativeLevyExemptMinimumAllocation.valorised,
                        cooperativeLevyExemptMaximumAllocation: r.cooperativeLevyExemptMaximumAllocation.valorised,
                    },
                    ceilingEvidence: aggregate.ceilingEvidence,
                    allocationEvidence: aggregate.allocationEvidence,
                    wholeCareer: null,
                },
            ];
        });
        const scenarios = [];
        for (const assumedExcludedDays of [0, 30]) {
            const a = isolated1991CooperativeReferences(review, assumedExcludedDays);
            if (!a) continue;
            const result = isolated1991CooperativeCareerReferences(
                review,
                { confirmations: [...confirmations, confirmPreparationAssumption(review, a.scope)] },
                assumedExcludedDays,
            );
            const amounts = ({ pensionOnly, pensionAndWorker }) => ({ pensionOnly, pensionAndWorker });
            scenarios.push({
                assumedExcludedDays,
                annualValorised: amounts(a.valorised),
                wholeCareer: result
                    ? {
                          simplified: amounts(result.simplified),
                          detailed: amounts(result.detailed),
                          missingEarnings: result.missingEarningsYears.length > 0,
                          deferredBenefitComparison: result.deferredBenefitYears.length > 0,
                          unverifiedBenefitContinuity: result.benefitContinuityYears.length > 0,
                          incompleteBenefitEvidence: result.incompleteBenefitYears.length > 0,
                          unverifiedBenefitEfoDivisor: result.benefitEfo,
                          assumptions: result.assumptions,
                          history: result.history,
                      }
                    : null,
            });
        }
        if (
            !scenarios.length &&
            !mixedAnnualScenarios.length &&
            !transitionAnnualScenarios.length &&
            !jenyiAnnualScenarios.length
        )
            return { status: 'unavailable' };
        const acceptance = { confirmations };
        const scopes = combinedCooperativeCareerScopes(review, acceptance);
        const combined =
            scopes &&
            combinedCooperativeCareerReferences(review, {
                confirmations: [...confirmations, ...scopes.map((s) => confirmPreparationAssumption(review, s))],
            });
        const multipleCooperativeBlockers =
            conditional.years.filter(
                (y) => y.status === 'unavailable' && y.issues.includes('agricultural-cooperative-unresolved'),
            ).length > 1;
        return {
            status: 'research-only',
            incomeEvidence: 'assumed-taxable-eligible',
            divisorEvidence: 'assumed-not-established',
            scenarios,
            ...(multipleCooperativeBlockers ? { combinedWholeCareer: combined ?? null } : {}),
            ...(mixedAnnualScenarios.length ? { mixedAnnualScenarios } : {}),
            ...(transitionAnnualScenarios.length ? { transitionAnnualScenarios } : {}),
            ...(jenyiAnnualScenarios.length ? { jenyiAnnualScenarios } : {}),
        };
    }
    if (privateSensitivity) {
        const result = careerReference();
        if (!result) return { status: 'unavailable' };
        const amounts = ({ reportedYear, paymentYear, difference }) => ({ reportedYear, paymentYear, difference });
        return {
            status: result.status,
            simplified: amounts(result.simplified),
            detailed: amounts(result.detailed),
            paymentDate: result.paymentDate,
            incomeYear: result.incomeYear,
            ceilingHypothesis: result.ceilingHypothesis,
            deferredBenefitComparison: result.deferredBenefitYears.length > 0,
            missingEarnings: result.missingEarningsYears.length > 0,
            history: result.history,
        };
    }
    // Report research availability separately: neither annual blocker counts
    // nor ordinary estimate eligibility are altered by a sensitivity result.
    const research = unavailable.includes(2010) ? careerReference() : undefined;
    if (research) summary.otherWorkCareerResearchAvailable = true;
    if (!includeResidualDetails) return summary;
    return {
        ...summary,
        residualYears: unavailableYearDetails(review, conditional.years).map((year) => {
            const checks = otherWork2010ResidualChecks(review, year.year);
            const allocation = checks?.followingYearPaymentResearchAvailable
                ? followingYearOtherWorkAllocationReferences(
                      review,
                      review.years.find((e) => e.year === year.year),
                      conditional.years.find((e) => e.year === year.year + 1),
                  )
                : undefined;
            const career = allocation ? research : undefined;
            const direction = (x) =>
                x.difference === 0 ? 'equal' : x.difference > 0 ? 'payment-year-higher' : 'reported-year-higher';
            const timingChecks = checks?.followingYearPaymentResearchAvailable
                ? {
                      ...checks,
                      incomeYearAllocationResearchAvailable: !!allocation,
                      receivingYearPreparation: allocation?.receivingYearStatus ?? 'not-supported',
                      allocationCeilingHypothesis: allocation?.ceilingHypothesis ?? 'not-established',
                      wholeCareerResearchAvailable: !!career,
                      ...(career
                          ? {
                                wholeCareerSimplifiedEffect: direction(career.simplified),
                                wholeCareerDetailedEffect: direction(career.detailed),
                            }
                          : {}),
                  }
                : checks;
            const efoBenefit = efoBenefitResidualChecks(review, year.year);
            const cooperative =
                historicalCooperativeResidualChecks(review, year.year) ??
                (year.year === 1993 &&
                review.years.find((e) => e.year === 1993)?.issues.includes('agricultural-cooperative-unresolved')
                    ? {
                          status: '1993-jenyi-or-cooperative',
                          jenyiNettingReferencesAvailable: !!cooperativeAnnualReferences(review, 1993, 0),
                      }
                    : undefined);
            const benefits = historicalBenefitResidualChecks(review, year.year);
            // Reuse inventory discovery for the conditional research alternative.
            // Availability is not consent or proof of the earlier benefit subtype.
            const entry = benefits?.continuationChecks ? review.years.find((e) => e.year === year.year) : undefined;
            const benefitDetails = entry
                ? {
                      ...benefits,
                      continuationDraftAvailable: !!annualProposalInventory(review, entry).get('historicalUnemployment')
                          ?.payload.continuationHypothesis,
                  }
                : benefits;
            return {
                ...year,
                hypotheticalProposalKind: attemptedKinds.get(year.year) ?? null,
                ...(efoBenefit
                    ? {
                          efoBenefitChecks: {
                              ...efoBenefit,
                              ...(efoBenefit.benefitChecks?.some(
                                  (b) => b.insuranceLabel === 'taxableUnemploymentBenefit',
                              )
                                  ? {
                                        taxableUnemploymentDraftAvailable: !!taxableUnemploymentEfoDraft(
                                            review,
                                            year.year,
                                        ),
                                        taxableUnemploymentNettingReferencesAvailable:
                                            !!taxableUnemploymentEfoNettingReferences(review, year.year),
                                    }
                                  : {}),
                          },
                      }
                    : {}),
                ...(cooperative
                    ? {
                          historicalCooperativeChecks: {
                              ...cooperative,
                              ...(year.year === 1992 && cooperative.status === 'march-1992-transition-or-later'
                                  ? {
                                        transitionNettingReferencesAvailable: !!cooperative1992TransitionDraft(
                                            review,
                                            0,
                                        ),
                                    }
                                  : {}),
                              ...(year.year === 1991
                                  ? {
                                        isolatedNettingReferencesAvailable: !!isolated1991CooperativeReferences(
                                            review,
                                            0,
                                        ),
                                    }
                                  : {}),
                              ...(year.year >= 1988 &&
                              year.year <= 1990 &&
                              ['not-isolated', 'interval-unresolved'].includes(cooperative.status)
                                  ? {
                                        mixedNettingReferencesAvailable: !!mixedEarlyCooperativeDraft(
                                            review,
                                            year.year,
                                            {
                                                assumedExcludedCooperativeDays: 0,
                                                assumeReportedRegularIsEntireTaxableEligibleGross: true,
                                            },
                                        ),
                                    }
                                  : {}),
                          },
                      }
                    : {}),
                ...(timingChecks ? { otherWork2010Checks: timingChecks } : {}),
                ...(benefitDetails ? { historicalBenefitChecks: benefitDetails } : {}),
            };
        }),
    };
}

export function coverageAudit(review) {
    return runCoverageAudit(review, false);
}

// Opt-in local investigation only. Use the same conditional run, not a
// second selection policy or an automatic probe filtered by year number.
export function residualBlockerAudit(review) {
    return runCoverageAudit(review, true);
}

// Explicit private local output: only final amounts, never annual amounts,
// source identifiers or a MÁK form expression. Not an ordinary estimate.
export function privateOtherWorkSensitivity(review) {
    return runCoverageAudit(review, false, true);
}

// Explicitly private local amounts, including annual valorised references
// even if other cooperative years prevent a complete career comparison.
export function privateCooperativeSensitivity(review) {
    return runCoverageAudit(review, false, 'cooperative');
}

// Local compatibility check; only fixed status codes and annual availability.
export function cooperativeCompatibilityAudit(review) {
    return runCoverageAudit(review, false, 'cooperative-compatibility');
}

// Private projection of the special-period zero-exclusion research subset.
export function privateCooperativeProjection(review) {
    return runCoverageAudit(review, false, 'cooperative-projection');
}
