import { cooperativeMonthlyAverageReferences } from '../historical-cooperative-netting.js';
import { cooperativeAnnualReferences, type CooperativeChoice } from './cooperative-career-references.js';
import { isolated1991CooperativeReferences } from './historical-cooperative-draft.js';
import {
    followingYearOtherWorkNettingReferences,
    followingYearOtherWorkAllocationReferences,
} from './other-work-payment-year-reference.js';
import { annualProposalInventory } from './preparation-proposals.js';
import { composedMandateServiceReduction } from './mandate-composition.js';
import {
    annualSourceRefs,
    preparationScopeValid,
    missingPreparationAssumptions,
    type PreparationAcceptance,
} from './preparation-contracts.js';
import {
    forecast2027,
    forecastSensitivityRates,
    type ForecastScenario,
    type ForecastAnnual,
} from './retirement-forecast.js';
import { netEarnings, reviewedOrdinaryComponents } from '../net-earnings.js';
import {
    prepareForecastEmployment,
    prepareRecentEmployment,
    type RecentEmploymentPeriod,
} from './recent-employment.js';
import { benefitUpperBoundReference } from './benefit-upper-bound-reference.js';
import { historicalGyesReferences } from './historical-gyes-reference.js';
import { passiveSickness } from './passive-sickness.js';
import { fullYearSickness } from './full-year-sickness.js';
import { partialInsuranceBaseline } from './partial-insurance-baseline.js';
import {
    assumedSequentialWageMandateService,
    assumedMandateService,
    assumedContributionFloor,
    assumedProportionalService,
} from './proportional-service.js';
import { sourceRecordsForYear } from './source-records.js';
import { jenyiBaseline } from './jenyi-baseline.js';
import { compareAssumedBenefit } from '../favourable.js';
import { benefitBaseline, historicalBenefitOnly } from './benefit-baseline.js';
import { calculateEstimates, type DetailedYearPlan } from '../estimates.js';
import { availableDays, FIRST_YEAR, AWARD_YEAR, validStart } from '../form-data.js';
import { calculatePension, pensionAmount, type PensionRow } from '../pension.js';
import {
    concurrentBaseline,
    sequentialWageMandateBaseline,
    reconciledConcurrentService,
} from './concurrent-baseline.js';
import { dailyBaseline } from './daily-baseline.js';
import { reportedBaseBaseline } from './reported-base-baseline.js';
import { earlyBaseline } from './early-baseline.js';
import type { RegistryReview } from './annual-review.js';

import type {
    BaselineYear,
    BaselineBlocker,
    BaselineAssumption,
    BaselinePreparation,
    PdfCalculationOutcome,
    PdfEstimate,
    OrdinaryComparison,
    PdfResultQualifications,
    ResultQualification,
} from './estimate-types.js';
import { preparationAssumptions, serviceAssumptions, hasConfirmedScenario } from './estimate-assumptions.js';
import { evidenceYearQualifications, qualifyEstimate, daysAfterStatement } from './estimate-qualifications.js';
import { prepareDetailedPlan } from './detailed-plan.js';
export type {
    BaselineYear,
    BaselineBlocker,
    BaselineAssumption,
    BaselinePreparation,
    PdfEstimate,
    PdfResultQualifications,
    ResultQualification,
} from './estimate-types.js';
export { prepareDetailedPlan } from './detailed-plan.js';

/** Prepare a record-only hypothetical baseline from the supported layout.
 * No manual form values, partial wage subsets, automatic unknown benefit classifications,
 * or inferred historical payroll exemptions. Missing years are not certified
 * zero: the incomplete-evidence scenario uses only known earnings and divisor days.
 * The existing release and manual-review gates are not changed. */
export function prepareSimplifiedPdf(
    review: RegistryReview,
    acceptance: PreparationAcceptance = { confirmations: [] },
): BaselinePreparation {
    return preparePdf(review, acceptance);
}

// The optional draft is private to the whole-career research function below.
// It cannot be supplied through the active preparation or estimate API.
function preparePdf(
    review: RegistryReview,
    acceptance: PreparationAcceptance,
    research?: NonNullable<ReturnType<typeof followingYearOtherWorkNettingReferences>>['draft'],
    cooperativeResearch?: ReadonlyMap<number, PensionRow>,
): BaselinePreparation {
    // Untyped/obsolete callers cannot supply consent through a year array.
    if (!Array.isArray(acceptance?.confirmations)) acceptance = { confirmations: [] };
    const expected = Array.from({ length: AWARD_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i).filter(
        (y) => availableDays(y, review.start) > 0,
    );
    const years: BaselineYear[] = [];
    const assumptions: BaselineAssumption[] = [
        'reported-history-only',
        'amount-service-equals-entitlement',
        'ordinary-domestic-no-delay',
        'standard-ordinary-netting',
    ];
    const blockers: BaselineBlocker[] = [];
    const unavailable = (): BaselinePreparation => ({ status: 'unavailable', years, assumptions, blockers });
    if (
        !validStart(review.start) ||
        review.years.length !== expected.length ||
        expected.some((y, i) => review.years[i]?.year !== y)
    ) {
        blockers.push('invalid-review');
        return unavailable();
    }
    const reconciled = reconciledConcurrentService(review, true, true, true);
    if (
        review.layoutIssues.length ||
        !review.coverage ||
        (review.serviceIssues.length && !reconciled) ||
        review.recognisedDays === null ||
        !Number.isSafeInteger(review.recognisedDays) ||
        review.recognisedDays < 15 * 365 ||
        review.recognisedDays > 30000
    )
        blockers.push('service-unavailable');
    for (const entry of review.years) {
        const { year, issues } = entry;
        const source = sourceRecordsForYear(review, year);
        // Discovery is lazy; preserve dispatch priority and terminal guards below.
        const inventory = annualProposalInventory(review, entry);
        const monthly = inventory.get('monthly');
        if (monthly && missingPreparationAssumptions(review, monthly.scopes, acceptance).length === 0) {
            years.push({
                year,
                status: issues.length ? 'reported-partial-year' : 'reported',
                row: monthly.payload.row,
                monthlyContributionFloor: monthly.payload.trace,
            });
            continue;
        }
        const mixedRegime = inventory.get('mixed');
        if (mixedRegime) {
            if (missingPreparationAssumptions(review, mixedRegime.scopes, acceptance).length === 0)
                years.push({
                    year,
                    status: 'mixed-regime-scenario',
                    row: mixedRegime.payload.row,
                    trace: mixedRegime.payload.trace,
                    ...(mixedRegime.payload.trace.monthlyFloor
                        ? { monthlyContributionFloor: mixedRegime.payload.trace.monthlyFloor }
                        : {}),
                });
            else years.push({ year, status: 'unavailable', issues: [...issues] });
            continue;
        }
        if ([...source.insurance, ...source.earnings].some((r) => r.category === 'long-term-mandate')) {
            const composed = inventory.get('mandate');
            if (composed && missingPreparationAssumptions(review, composed.scopes, acceptance).length === 0)
                years.push({
                    year,
                    status: 'composed-mandate-scenario',
                    row: composed.payload.row,
                    trace: composed.payload.trace,
                    ...(composed.payload.trace.monthlyFloor
                        ? { monthlyContributionFloor: composed.payload.trace.monthlyFloor }
                        : {}),
                });
            else years.push({ year, status: 'unavailable', issues: [...issues] });
            continue;
        }
        const taxableEfo = inventory.get('taxableUnemploymentEfo');
        if (taxableEfo) {
            if (missingPreparationAssumptions(review, taxableEfo.scopes, acceptance).length === 0) {
                const { row, trace } = taxableEfo.payload;
                years.push({ year, status: 'taxable-unemployment-efo-scenario', row, trace });
            } else years.push({ year, status: 'unavailable', issues: [...issues] });
            continue;
        }
        const composedEfo = inventory.get('efo');
        if (composedEfo && missingPreparationAssumptions(review, composedEfo.scopes, acceptance).length === 0) {
            const { row, trace } = composedEfo.payload;
            years.push({
                year,
                status: 'concurrent-efo-scenario',
                row,
                trace,
                ...(trace.monthlyFloor ? { monthlyContributionFloor: trace.monthlyFloor } : {}),
            });
            continue;
        }
        const composedEkho = inventory.get('ekho');
        if (composedEkho && missingPreparationAssumptions(review, composedEkho.scopes, acceptance).length === 0) {
            const { row, trace } = composedEkho.payload;
            years.push({
                year,
                status: 'ekho-scenario',
                row,
                trace,
                ...(trace.monthlyFloor ? { monthlyContributionFloor: trace.monthlyFloor } : {}),
            });
            continue;
        }
        if (composedEkho?.payload.trace.monthlyFloor) {
            years.push({ year, status: 'unavailable', issues: [...issues] });
            continue;
        }
        const wageGroup = inventory.get('wage');
        if (wageGroup && missingPreparationAssumptions(review, wageGroup.scopes, acceptance).length === 0) {
            years.push({
                year,
                status: 'overlapping-wage-scenario',
                row: wageGroup.payload.row,
                trace: wageGroup.payload.trace,
            });
            continue;
        }
        const composedMandate = inventory.get('mandate');
        if (composedMandate && missingPreparationAssumptions(review, composedMandate.scopes, acceptance).length === 0) {
            const { row, trace } = composedMandate.payload;
            years.push({
                year,
                status: 'composed-mandate-scenario',
                row,
                trace,
                ...(trace.monthlyFloor ? { monthlyContributionFloor: trace.monthlyFloor } : {}),
            });
            continue;
        }
        if (research && year === research.row.year) {
            years.push({ year, status: 'composed-mandate-scenario', row: research.row, trace: research.trace });
            continue;
        }
        // Private geometry carrier only; never supplied by an active estimate.
        const cooperativeCarrier = cooperativeResearch?.get(year);
        if (cooperativeCarrier) {
            years.push({ year, status: 'reported', row: cooperativeCarrier });
            continue;
        }
        const cooperative = inventory.get('cooperative');
        if (cooperative && missingPreparationAssumptions(review, cooperative.scopes, acceptance).length === 0) {
            years.push({
                year,
                status: 'cooperative-scenario',
                row: cooperative.payload.row,
                trace: cooperative.payload.trace,
            });
            continue;
        }
        const absence = inventory.ordinaryAbsence();
        const capped = year >= 1992 && year <= 2012;
        const conditionalAbsence = capped || year >= 2020;
        const absenceProposal = conditionalAbsence ? inventory.get('absence') : undefined;
        const acceptedCap =
            absenceProposal && missingPreparationAssumptions(review, absenceProposal.scopes, acceptance).length === 0;
        if (absence.status === 'prepared' && (!conditionalAbsence || acceptedCap)) {
            const { row, trace, proportionalService } = absence;
            years.push({
                year,
                status: 'partial-insurance-baseline',
                row,
                trace,
                ...(proportionalService ? { proportionalService } : {}),
            });
            continue;
        }
        if (absence.status === 'unresolved' && !conditionalAbsence) {
            years.push({ year, status: 'unavailable', issues: [...issues], absenceFailure: absence.reason });
            continue;
        }
        // Never pass unresolved same-family earnings, EKHO or profit-share evidence to a preparer.
        if (
            issues.includes('overlapping-earnings') ||
            issues.includes('ekho-unresolved') ||
            issues.includes('kata-unresolved') ||
            issues.includes('agricultural-producer-unresolved') ||
            issues.includes('agricultural-cooperative-unresolved') ||
            issues.includes('casual-employment-unresolved') ||
            issues.includes('sole-proprietor-regime-unresolved') ||
            issues.includes('paid-sick-leave-unresolved') ||
            issues.includes('profit-share')
        ) {
            years.push({ year, status: 'unavailable', issues: [...issues] });
            continue;
        }
        if (issues.includes('passive-sickness-review')) {
            const passive = passiveSickness(review, entry);
            years.push(
                passive
                    ? passive.row
                        ? { year, status: 'mixed-passive-sickness', row: passive.row, trace: passive.trace }
                        : { year, status: 'passive-sickness', trace: passive.trace }
                    : { year, status: 'unavailable', issues: [...issues] },
            );
            continue;
        }
        if (issues.includes('partially-recognised-insurance')) {
            const partial = partialInsuranceBaseline(review, entry);
            years.push(
                partial
                    ? { year, status: 'partial-insurance-baseline', ...partial }
                    : {
                          year,
                          status: 'unavailable',
                          issues: [...issues],
                          ...(absence.status === 'unresolved' ? { absenceFailure: absence.reason } : {}),
                      },
            );
            continue;
        }
        const sickness = fullYearSickness(review, entry);
        if (sickness) {
            years.push({ year, status: 'full-year-sickness', trace: sickness });
            continue;
        }
        const missing = inventory.get('missing');
        if (missing && missingPreparationAssumptions(review, missing.scopes, acceptance).length === 0) {
            years.push({
                year,
                status: 'missing-earnings-scenario',
                recognisedDays: missing.payload.recognisedDays,
                evidence: missing.payload.evidence,
            });
            continue;
        }
        const sequential = inventory.get('sequential');
        if (sequential && missingPreparationAssumptions(review, sequential.scopes, acceptance).length === 0) {
            years.push({
                year,
                status: 'sequential-1996-scenario',
                row: sequential.payload.row,
                trace: sequential.payload.trace,
            });
            continue;
        }
        const mixed = inventory.get('mixed1998');
        if (mixed && missingPreparationAssumptions(review, mixed.scopes, acceptance).length === 0) {
            years.push({ year, status: 'mixed-1998-scenario', row: mixed.payload.row, trace: mixed.payload.trace });
            continue;
        }
        const candidate =
            issues.length === 0
                ? entry.candidate
                : issues.length === 1 && issues[0] === 'partial-document-year'
                  ? entry.documentCandidate
                  : undefined;
        const early = earlyBaseline(review, entry);
        const daily = dailyBaseline(review, entry);
        const concurrent = concurrentBaseline(review, entry);
        const sequentialWageMandate = sequentialWageMandateBaseline(review, entry);
        const base = reportedBaseBaseline(review, entry);
        const benefit = benefitBaseline(review, entry) ?? historicalBenefitOnly(review, entry);
        const historicalUnemployment = inventory.get('historicalUnemployment');
        const scopedJenyi = inventory.get('jenyi');
        const jenyi =
            jenyiBaseline(review, entry) ??
            (scopedJenyi && missingPreparationAssumptions(review, scopedJenyi.scopes, acceptance).length === 0
                ? { row: scopedJenyi.payload.row, trace: scopedJenyi.payload.trace }
                : undefined);
        if (concurrent) {
            years.push({ year, status: 'concurrent-baseline', ...concurrent });
        } else if (reconciled && review.concurrentService!.overlapYears.includes(year)) {
            // Do not fall back to a wage-only candidate in a concurrent year.
            years.push({ year, status: 'unavailable', issues: [...issues] });
        } else if (sequentialWageMandate) {
            years.push({ year, status: 'sequential-wage-mandate-baseline', ...sequentialWageMandate });
        } else if (benefit) {
            years.push(
                benefit.wage
                    ? { year, status: 'mixed-benefit-baseline', row: benefit.wage, trace: benefit }
                    : { year, status: 'benefit-baseline', trace: benefit },
            );
        } else if (
            historicalUnemployment &&
            missingPreparationAssumptions(review, historicalUnemployment.scopes, acceptance).length === 0
        ) {
            const { row, trace, monetary, wageCeilings, recognisedDays, continuationHypothesis, jenyiResearch } =
                historicalUnemployment.payload;
            years.push({
                year,
                status: 'historical-unemployment-scenario',
                row,
                trace,
                monetary,
                wageCeilings,
                recognisedDays,
                ...(continuationHypothesis ? { continuationHypothesis, jenyiResearch } : {}),
            });
        } else if (jenyi) {
            years.push({ year, status: 'jenyi-baseline', ...jenyi });
        } else if (base) {
            years.push({ year, status: 'reported-base-baseline', ...base });
        } else if (daily) {
            years.push({ year, status: 'daily-ceiling-baseline', ...daily });
        } else if (early) {
            years.push({ year, status: 'early-ceiling-baseline', ...early });
        } else if (candidate && entry.sources.length && entry.insuranceSources.length) {
            const profitShareGross =
                year <= 1991
                    ? sourceRecordsForYear(review, year).earnings.reduce((n, r) => n + (r.profitShare ?? 0), 0)
                    : 0;
            years.push({
                year,
                status: issues.length ? 'reported-partial-year' : 'reported',
                row: { year, ...candidate },
                ...(profitShareGross > 0 ? { profitShareGross } : {}),
            });
        } else if (
            !entry.sources.length &&
            !entry.insuranceSources.length &&
            !entry.conditionalSources.length &&
            issues.includes('no-earnings-record') &&
            issues.every((i) => i === 'no-earnings-record' || i === 'outside-document' || i === 'partial-document-year')
        ) {
            years.push({ year, status: issues.includes('outside-document') ? 'outside-document' : 'no-records' });
        } else {
            years.push({
                year,
                status: 'unavailable',
                issues: [...issues],
                ...(absence.status === 'unresolved' ? { absenceFailure: absence.reason } : {}),
            });
        }
    }
    assumptions.push(...preparationAssumptions(years));
    if (
        reconciled &&
        review.concurrentService!.overlapYears.some(
            (y) =>
                !years.some(
                    (e) =>
                        e.year === y &&
                        (e.status === 'concurrent-baseline' ||
                            (e.status === 'mixed-regime-scenario' && !!e.trace.overlapDays) ||
                            (e.status === 'ekho-scenario' &&
                                e.trace.independentService?.some((t) => t.overlapDays > 0)) ||
                            (e.status === 'composed-mandate-scenario' &&
                                (e.trace.excludedSecondaryBase !== undefined ||
                                    e.trace.longTerm?.some((t) => t.additionalDays < t.days)))),
                ),
        )
    )
        blockers.push('service-unavailable');
    if (years.some((y) => y.status === 'unavailable')) blockers.push('unresolved-years');
    if (blockers.length) return unavailable();
    const serviceDays = review.recognisedDays!;
    // Both methods share the assumed pension base and amount-specific service.
    // Entitlement and divisor days remain unchanged.
    let reduction = 0;
    for (const entry of years) {
        // Preserve authority service for the pre-1993 cooperative reference.
        if (cooperativeResearch?.has(entry.year)) continue;
        if (entry.monthlyContributionFloor) {
            const trace = entry.monthlyContributionFloor.service;
            if (trace.amountDays < trace.insuredDays) {
                entry.proportionalService = trace;
                reduction += trace.insuredDays - trace.amountDays;
            }
            continue;
        }
        if (entry.status === 'taxable-unemployment-efo-scenario') {
            if (entry.trace.monthlyFloorAssumed) entry.contributionFloorUnresolved = true;
            continue;
        }
        const ordinary = entry.status === 'reported' || entry.status === 'reported-partial-year';
        const floor = ordinary ? assumedContributionFloor(review, entry.row) : undefined;
        if (floor && ordinary) {
            entry.contributionFloor = floor;
            entry.row = { ...entry.row, regular: floor.pensionBase };
        } else if (
            'row' in entry &&
            !(
                entry.status === 'partial-insurance-baseline' &&
                (entry.trace.modernFloor?.mode === 'single-month-no-uplift' ||
                    entry.trace.modernFloor?.mode === 'composed-no-uplift')
            ) &&
            !(
                (entry.status === 'concurrent-efo-scenario' ||
                    entry.status === 'ekho-scenario' ||
                    entry.status === 'mixed-regime-scenario' ||
                    entry.status === 'overlapping-wage-scenario') &&
                entry.trace.assumedOrdinaryFloor === false
            ) &&
            entry.year >= 2020 &&
            sourceRecordsForYear(review, entry.year).earnings.some(
                (e) => e.category === 'employee' && e.end >= '2020-09-01',
            )
        ) {
            entry.contributionFloorUnresolved = true;
        }
        // Tny 43(1) establishes unique service days, not how overlapping
        // sub-minimum bases are combined under Tny 39 and Vhr 56. The
        // concurrent years retain the explicitly disclosed no-reduction fallback.
        if (entry.status === 'mixed-regime-scenario') {
            reduction += entry.trace.independentPeriods?.reduce((sum, t) => sum + t.days - t.amountDays, 0) ?? 0;
            continue;
        }
        if (entry.status === 'composed-mandate-scenario') {
            reduction += composedMandateServiceReduction(entry.trace);
            continue;
        }
        if (entry.status === 'partial-insurance-baseline') {
            const trace = entry.proportionalService;
            if (trace) reduction += trace.insuredDays - trace.amountDays;
            continue;
        }
        // Tny 39(1) does not enumerate ordinary insured company entrepreneurs.
        // This trace is conditional on the existing ordinary-regime classification;
        // never infer KATA status, cure a contribution debt or resolve overlaps.
        if (
            entry.year >= 2013 &&
            entry.year <= 2019 &&
            entry.status === 'reported-base-baseline' &&
            entry.trace.sources.length > 0 &&
            entry.trace.sources.every((s) => s.category === 'company-member' || s.category === 'primary-company-member')
        ) {
            entry.ordinaryCompanyService = true;
            continue;
        }
        // Pre-KATA ordinary sole proprietors are also outside Tny 39(1).
        // Keep the existing reported-base and regime assumptions; no new earnings path.
        if (
            entry.year >= 1997 &&
            entry.year <= 2012 &&
            entry.status === 'reported-base-baseline' &&
            entry.trace.sources.length > 0 &&
            entry.trace.sources.every((s) => s.category === 'self-employed')
        ) {
            entry.ordinarySoleProprietorService = true;
            continue;
        }
        if (entry.status === 'sequential-wage-mandate-baseline') {
            const trace = assumedSequentialWageMandateService(review, entry.row);
            if (trace) {
                entry.sequentialService = trace;
                reduction += trace.insuredDays - trace.amountDays;
            }
            continue;
        }
        if (entry.status === 'reported-base-baseline' && entry.trace.sources.some((s) => s.category === 'contractor')) {
            const trace = assumedMandateService(review, entry.row);
            if (trace) {
                entry.proportionalService = trace;
                reduction += trace.insuredDays - trace.amountDays;
            } else entry.mandateServiceUnresolved = true;
            continue;
        }
        if (!ordinary) continue;
        const trace = floor?.service ?? assumedProportionalService(review, entry.row);
        if (trace && trace.amountDays < trace.insuredDays) {
            entry.proportionalService = trace;
            reduction += trace.insuredDays - trace.amountDays;
        }
    }
    if (reduction) {
        assumptions.splice(assumptions.indexOf('amount-service-equals-entitlement'), 1, 'assumed-proportional-service');
    }
    assumptions.push(...serviceAssumptions(years));
    const earnings = years.flatMap((y) => ('row' in y ? [y.row] : []));
    const amountServiceDays = serviceDays - reduction;
    if (amountServiceDays < 1) {
        blockers.push('engine-rejected');
        return unavailable();
    }
    const requiredDays = Math.ceil(
        Math.min((Date.parse(review.start) - Date.UTC(FIRST_YEAR, 0, 1)) / 86400000, serviceDays) / 2,
    );
    // Never assert that older earnings have been exhausted or manufacture gap
    // dates to get a result. Supplementation requires additional evidence.
    if (earnings.reduce((n, r) => n + r.days, 0) < requiredDays) {
        blockers.push('insufficient-coverage');
        return unavailable();
    }
    return {
        status: 'prepared',
        years,
        assumptions,
        input: {
            start: review.start,
            // Complete by construction *within the stated hypothetical scenario*, not
            // an assertion of verified real-world history or an authority decision.
            historyConfirmed: true,
            earnings,
            serviceDays,
            amountServiceDays,
            pensionType: serviceDays >= 20 * 365 ? 'full' : 'partial',
            delayDays: 0,
        },
    };
}

/** Discover research-only consent, including the receiving year's complete
 * source scope. Discovery does not issue tokens or activate an estimate. */
export function followingYearOtherWorkCareerScopes(review: RegistryReview) {
    const entry = review.years.find((e) => e.year === 2010);
    const reference = entry && followingYearOtherWorkNettingReferences(review, entry);
    if (!reference || !review.years.some((e) => e.year === 2011)) return;
    const scopes = [
        ...reference.draft.scopes,
        { year: 2011, rule: 'other-work-income-year-allocation-research', sources: annualSourceRefs(review, 2011) },
    ];
    if (scopes.every((s) => preparationScopeValid(review, s))) return scopes;
}

/** Whole-career attribution sensitivity ONLY. No annual proposal is activated,
 * no favourable choice is made, and no prepared input is returned for export.
 * Hold all other preparation assumptions and both years' divisor days fixed. */
export function followingYearOtherWorkCareerReferences(review: RegistryReview, acceptance: PreparationAcceptance) {
    if (!Array.isArray(acceptance?.confirmations)) return;
    const scopes = followingYearOtherWorkCareerScopes(review);
    if (!scopes || missingPreparationAssumptions(review, scopes, acceptance).length) return;
    const original = prepareSimplifiedPdf(review, acceptance);
    if (
        original.status !== 'unavailable' ||
        original.blockers.some((b) => b !== 'unresolved-years') ||
        original.years
            .filter((y) => y.status === 'unavailable')
            .map((y) => y.year)
            .join(',') !== '2010'
    )
        return;
    const entry = review.years.find((e) => e.year === 2010)!;
    const reference = followingYearOtherWorkNettingReferences(review, entry)!;
    const preparation = preparePdf(review, acceptance, reference.draft);
    if (preparation.status !== 'prepared') return;
    const { input, years } = preparation;
    const receiving = years.find((y) => y.year === 2011);
    if (!receiving || !('row' in receiving)) return;
    // Use the ordinary engine for coverage, all unaffected annual arithmetic
    // and validation of service. Replace only the two annual contributions to
    // the valorised total, without exposing this temporary calculation as a
    // baseline result. No supplementation is supported by this preparation.
    const plan = prepareDetailedPlan(years, true, true);
    if (!plan || plan.some((p) => p.status === 'unavailable')) return;
    const evaluate = (detailed: boolean) => {
        const earnings = input.earnings.map((row) =>
            detailed && row.year !== 2010 ? (plan.find((p) => p.year === row.year)?.row ?? row) : row,
        );
        const next = earnings.find((r) => r.year === 2011);
        if (!next) return;
        const allocation = followingYearOtherWorkAllocationReferences(review, entry, { ...receiving, row: next });
        if (!allocation) return;
        const baseline = calculatePension({ ...input, earnings });
        const affected = baseline.annual.filter((a) => a.year === 2010 || a.year === 2011);
        if (
            affected.length !== 2 ||
            baseline.pre1988.length ||
            baseline.annual.some((a) => a.minimumWageDays !== 0) ||
            affected.some(
                (a, i) =>
                    a.days !== allocation.reportedYearAllocation[i]?.days ||
                    a.eligibleGross !== allocation.reportedYearAllocation[i]?.eligibleGross,
            ) ||
            allocation.reportedYearTotal.gross !== allocation.paymentYearTotal.gross ||
            allocation.reportedYearTotal.days !== allocation.paymentYearTotal.days
        )
            return;
        const unaffected = baseline.total - affected.reduce((n, a) => n + a.valorised, 0);
        const amount = (valorised: number) =>
            pensionAmount(
                unaffected + valorised,
                baseline.days,
                input.amountServiceDays,
                input.pensionType,
                input.delayDays,
                input.serviceDays,
            ).final;
        const reportedYear = amount(allocation.reportedYearTotal.valorised),
            paymentYear = amount(allocation.paymentYearTotal.valorised);
        return { reportedYear, paymentYear, difference: paymentYear - reportedYear, divisorDays: baseline.days };
    };
    try {
        const simplified = evaluate(false),
            detailed = evaluate(true);
        if (!simplified || !detailed || simplified.divisorDays !== detailed.divisorDays) return;
        const { missingEarningsYears, benefitYears, benefitContinuityYears, incompleteBenefitYears, benefitEfo } =
            evidenceYearQualifications(years);
        const flags: ResultQualification[] = ['conditional-assumptions'];
        if (missingEarningsYears.length) flags.push('known-earnings-only');
        if (benefitContinuityYears.length) flags.push('unverified-benefit-continuity');
        if (incompleteBenefitYears.length) flags.push('incomplete-benefit-evidence');
        if (benefitEfo) flags.push('unverified-benefit-efo-divisor');
        if (benefitYears.length) flags.push('deferred-favourable-calculation');
        const qualifications: PdfResultQualifications = {
            history: 'reported-history-only',
            earlierHistory: 'not-established',
            uncoveredAfterStatementDays: daysAfterStatement(review),
            missingEarningsYears,
            benefitYears,
            ...(benefitContinuityYears.length ? { benefitContinuityYears } : {}),
            ...(incompleteBenefitYears.length ? { incompleteBenefitYears } : {}),
            simplified: flags,
            detailed: [...flags],
        };
        return {
            status: 'research-only' as const,
            simplified,
            detailed,
            recognisedServiceDays: input.serviceDays,
            amountServiceDays: input.amountServiceDays,
            assumptions: preparation.assumptions,
            qualifications,
            receivingYearStatus: receiving.status,
            ceilingHypothesis: 'source-year-held-fixed' as const,
            paymentDate: 'not-established' as const,
            incomeYear: 'not-established' as const,
            deferredBenefitYears: benefitYears,
            missingEarningsYears,
            history: 'reported-history-only' as const,
        };
    } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return;
    }
}

/** Whole-career comparison for an isolated 1991 source shape only. All
 * other years must be prepared; no missing cooperative year is omitted. The
 * geometry carrier is used exclusively to obtain the existing career service
 * and coverage decisions. Its ordinary netting is NEVER evaluated. */
export function isolated1991CooperativeCareerReferences(
    review: RegistryReview,
    acceptance: PreparationAcceptance,
    assumedExcludedDays: number,
) {
    if (!Array.isArray(acceptance?.confirmations)) return;
    const reference = isolated1991CooperativeReferences(review, assumedExcludedDays);
    if (!reference || missingPreparationAssumptions(review, [reference.scope], acceptance).length) return;
    const original = prepareSimplifiedPdf(review, acceptance);
    if (
        original.status !== 'unavailable' ||
        original.blockers.some((b) => b !== 'unresolved-years') ||
        original.years
            .filter((y) => y.status === 'unavailable')
            .map((y) => y.year)
            .join(',') !== '1991'
    )
        return;
    const carrier = { year: 1991, days: reference.days, regular: reference.gross, bonus: 0, exempt: 0 };
    const preparation = preparePdf(review, acceptance, undefined, new Map([[carrier.year, carrier]]));
    if (preparation.status !== 'prepared') return;
    const { input, years } = preparation;
    const plan = prepareDetailedPlan(years, true, true);
    if (!plan || plan.some((p) => p.year !== 1991 && p.status === 'unavailable')) return;
    const evaluate = (detailed: boolean) => {
        const unaffected = input.earnings
            .filter((r) => r.year !== 1991)
            .map((row) => (detailed ? (plan.find((p) => p.year === row.year)?.row ?? row) : row));
        // The unaffected rows retain the ordinary engine's annual validation.
        // Check award-date geometry explicitly: half-coverage of the unaffected
        // subset alone is not required. Include the cooperative divisor once.
        if (
            new Set(unaffected.map((r) => r.year)).size !== unaffected.length ||
            unaffected.some(
                (row) =>
                    !Number.isSafeInteger(row.days) ||
                    row.days < 1 ||
                    row.days > availableDays(row.year, input.start) ||
                    (row.capDays !== undefined &&
                        (!Number.isSafeInteger(row.capDays) ||
                            row.capDays < (row.assumedEfoOutsideCap === undefined ? 1 : 0) ||
                            row.capDays > availableDays(row.year, input.start))) ||
                    reviewedOrdinaryComponents(row).some((c) => c.paymentTo >= input.start) ||
                    (!row.regular &&
                        !row.bonus &&
                        !row.exempt &&
                        !reviewedOrdinaryComponents(row).some((c) => c.gross)),
            )
        )
            return;
        const annual = unaffected.map((row) => netEarnings(row));
        if (annual.some((a) => a.minimumWageDays !== 0)) return;
        const days = annual.reduce((n, a) => n + a.days, reference.days);
        const requiredDays = Math.ceil(
            Math.min((Date.parse(input.start) - Date.UTC(FIRST_YEAR, 0, 1)) / 86400000, input.serviceDays) / 2,
        );
        if (days < requiredDays || days > input.serviceDays) return;
        const total = annual.reduce((n, a) => n + a.valorised, 0);
        const amount = (v: number) =>
            pensionAmount(
                total + v,
                days,
                input.amountServiceDays,
                input.pensionType,
                input.delayDays,
                input.serviceDays,
            ).final;
        const pair = (v: typeof reference.valorised.pensionOnly) => ({
            thirtyDay: amount(v.thirtyDay),
            calendar: amount(v.calendar),
        });
        return {
            pensionOnly: pair(reference.valorised.pensionOnly),
            pensionAndWorker: pair(reference.valorised.pensionAndWorker),
            divisorDays: days,
        };
    };
    try {
        const simplified = evaluate(false),
            detailed = evaluate(true);
        if (!simplified || !detailed || simplified.divisorDays !== detailed.divisorDays) return;
        const { missingEarningsYears, benefitYears, benefitContinuityYears, incompleteBenefitYears, benefitEfo } =
            evidenceYearQualifications(years);
        return {
            status: 'research-only' as const,
            simplified,
            detailed,
            assumedExcludedDays,
            recognisedServiceDays: input.serviceDays,
            amountServiceDays: input.amountServiceDays,
            assumptions: preparation.assumptions,
            missingEarningsYears,
            deferredBenefitYears: benefitYears,
            benefitContinuityYears,
            incompleteBenefitYears,
            benefitEfo,
            history: 'reported-history-only' as const,
            incomeEvidence: reference.incomeEvidence,
            divisorEvidence: reference.divisorEvidence,
        };
    } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return;
    }
}

/** Discover the exact source-scoped reference matrix for ALL remaining blocked
 * years. No substitution for unrelated unresolved years or unsupported shapes. */
function combinedCooperativeMatrix(review: RegistryReview, acceptance: PreparationAcceptance) {
    const original = prepareSimplifiedPdf(review, acceptance);
    if (original.status !== 'unavailable' || original.blockers.some((b) => b !== 'unresolved-years')) return;
    const blocked = original.years.filter((y) => y.status === 'unavailable');
    if (blocked.length < 2) return;
    const annual = blocked.map(({ year }) =>
        [0, 30].flatMap((excluded) => {
            const reference = cooperativeAnnualReferences(review, year, excluded);
            return reference ? [reference] : [];
        }),
    );
    // Require the zero-exclusion reference for each year. A short cooperative
    // spell may not admit thirty exclusions: report its actual tested set.
    if (annual.some((a) => a[0]?.choices[0]?.assumedExcludedDays !== 0)) return;
    return annual;
}
export function combinedCooperativeCareerScopes(review: RegistryReview, acceptance: PreparationAcceptance) {
    return combinedCooperativeMatrix(review, acceptance)?.flatMap((a) => a.map((r) => r.scope));
}

/** Cartesian sensitivity only, never an estimator or legally favourable
 * selection. Independent year choices are hypotheses, not probability or
 * legal bounds. All other preparation decisions remain fixed. */
export function combinedCooperativeCareerReferences(review: RegistryReview, acceptance: PreparationAcceptance) {
    if (!Array.isArray(acceptance?.confirmations)) return;
    const matrix = combinedCooperativeMatrix(review, acceptance);
    if (
        !matrix ||
        missingPreparationAssumptions(
            review,
            matrix.flatMap((a) => a.map((r) => r.scope)),
            acceptance,
        ).length
    )
        return;
    const carriers = new Map(matrix.map((a) => [a[0]!.carrier.year, a[0]!.carrier]));
    const preparation = preparePdf(review, acceptance, undefined, carriers);
    if (preparation.status !== 'prepared') return;
    const { input, years } = preparation;
    // Do not run even the detailed-plan dispatch for the geometry carriers.
    const plan = prepareDetailedPlan(
        years.filter((y) => !carriers.has(y.year)),
        true,
        true,
    );
    if (!plan || plan.some((p) => p.status === 'unavailable')) return;
    const unaffected = (detailed: boolean) => {
        const rows = input.earnings
            .filter((r) => !carriers.has(r.year))
            .map((r) => (detailed ? (plan.find((p) => p.year === r.year)?.row ?? r) : r));
        if (
            new Set(rows.map((r) => r.year)).size !== rows.length ||
            rows.some(
                (row) =>
                    !Number.isSafeInteger(row.days) ||
                    row.days < 1 ||
                    row.days > availableDays(row.year, input.start) ||
                    (row.capDays !== undefined &&
                        (!Number.isSafeInteger(row.capDays) ||
                            row.capDays < (row.assumedEfoOutsideCap === undefined ? 1 : 0) ||
                            row.capDays > availableDays(row.year, input.start))) ||
                    reviewedOrdinaryComponents(row).some((c) => c.paymentTo >= input.start) ||
                    (!row.regular &&
                        !row.bonus &&
                        !row.exempt &&
                        !reviewedOrdinaryComponents(row).some((c) => c.gross)),
            )
        )
            return;
        const annual = rows.map((r) => netEarnings(r));
        if (annual.some((a) => a.minimumWageDays !== 0)) return;
        return { days: annual.reduce((n, a) => n + a.days, 0), total: annual.reduce((n, a) => n + a.valorised, 0) };
    };
    type Witness = { monthlyPension: number; divisorDays: number; choices: CooperativeChoice[] };
    type Extrema = { minimum: Witness; maximum: Witness };
    try {
        // Ensure the private preparation really consumed exactly the intended
        // carriers rather than an earlier active dispatch branch.
        if ([...carriers].some(([year, row]) => input.earnings.find((r) => r.year === year) !== row)) return;
        const s = unaffected(false),
            d = unaffected(true);
        if (!s || !d || s.days !== d.days) return;
        const requiredDays = Math.ceil(
            Math.min((Date.parse(input.start) - Date.UTC(FIRST_YEAR, 0, 1)) / 86400000, input.serviceDays) / 2,
        );
        const choicesByYear = matrix.map((a) => a.flatMap((r) => r.choices));
        let simplified: Extrema | undefined,
            detailed: Extrema | undefined,
            evaluatedCount = 0,
            coverageRejectedCount = 0;
        let minimumDivisorDays = Infinity,
            maximumDivisorDays = 0;
        // Only zero-exclusion references are eligible for this paired experiment.
        // Use the recognised cooperative portions of the actual matched intervals,
        // not whole-year carrier days in mixed years or post-1992 service.
        const specialDays = matrix.reduce((n, a) => n + a[0]!.pre1993CooperativeServiceDays, 0);
        type MonthlyPair = ReturnType<typeof cooperativeMonthlyAverageReferences>;
        type MonthlyRange = { minimumDifference: MonthlyPair; maximumDifference: MonthlyPair };
        let monthlySimplified: MonthlyRange | undefined,
            monthlyDetailed: MonthlyRange | undefined,
            monthlyCount = 0;
        const extendMonthly = (range: MonthlyRange | undefined, pair: MonthlyPair): MonthlyRange =>
            !range
                ? { minimumDifference: pair, maximumDifference: pair }
                : {
                      minimumDifference:
                          pair.difference < range.minimumDifference.difference ? pair : range.minimumDifference,
                      maximumDifference:
                          pair.difference > range.maximumDifference.difference ? pair : range.maximumDifference,
                  };
        // These are subsets of the existing experiment, not approved defaults.
        // In particular, zero exclusions is not evidence that none occurred.
        const specialPeriodCandidate = (c: CooperativeChoice) =>
            c.year <= 1990
                ? c.model === 'mixedTaxPeriod'
                : c.year === 1991
                  ? ['pensionOnly/thirtyDay', 'pensionAndWorker/thirtyDay'].includes(c.model)
                  : c.year === 1992
                    ? ['pensionHealth/thirtyDay', 'pensionHealthAndWorker/thirtyDay'].includes(c.model)
                    : c.year === 1993;
        const subsets = [
            {
                kind: 'zeroExclusions' as const,
                includes: (cs: CooperativeChoice[]) => cs.every((c) => c.assumedExcludedDays === 0),
            },
            {
                kind: 'specialPeriodZeroExclusions' as const,
                includes: (cs: CooperativeChoice[]) =>
                    cs.every((c) => specialPeriodCandidate(c) && c.assumedExcludedDays === 0),
            },
            {
                kind: 'specialPeriodPre1993Stress' as const,
                includes: (cs: CooperativeChoice[]) =>
                    cs.every((c) => specialPeriodCandidate(c) && (c.year < 1993 || c.assumedExcludedDays === 0)),
            },
        ].map((subset) => ({
            ...subset,
            evaluatedCount: 0,
            coverageRejectedCount: 0,
            simplified: undefined as Extrema | undefined,
            detailed: undefined as Extrema | undefined,
        }));
        const visit = (choices: CooperativeChoice[], index: number, total: number, days: number) => {
            if (index < choicesByYear.length) {
                for (const c of choicesByYear[index]!)
                    visit([...choices, c], index + 1, total + c.valorised, days + c.days);
                return;
            }
            const matching = subsets.filter((subset) => subset.includes(choices));
            if (days < requiredDays || days > input.serviceDays) {
                coverageRejectedCount++;
                for (const subset of matching) subset.coverageRejectedCount++;
                return;
            }
            const witness = (base: number): Witness => ({
                monthlyPension: pensionAmount(
                    base + total,
                    days,
                    input.amountServiceDays,
                    input.pensionType,
                    input.delayDays,
                    input.serviceDays,
                ).final,
                divisorDays: days,
                choices,
            });
            const extend = (range: Extrema | undefined, w: Witness): Extrema =>
                !range
                    ? { minimum: w, maximum: w }
                    : {
                          minimum: w.monthlyPension < range.minimum.monthlyPension ? w : range.minimum,
                          maximum: w.monthlyPension > range.maximum.monthlyPension ? w : range.maximum,
                      };
            const sw = witness(s.total),
                dw = witness(d.total);
            simplified = extend(simplified, sw);
            detailed = extend(detailed, dw);
            evaluatedCount++;
            if (specialDays > 0 && choices.every((c) => specialPeriodCandidate(c) && c.assumedExcludedDays === 0)) {
                monthlySimplified = extendMonthly(
                    monthlySimplified,
                    cooperativeMonthlyAverageReferences(s.total + total, days, specialDays),
                );
                monthlyDetailed = extendMonthly(
                    monthlyDetailed,
                    cooperativeMonthlyAverageReferences(d.total + total, days, specialDays),
                );
                monthlyCount++;
            }
            for (const subset of matching) {
                subset.simplified = extend(subset.simplified, sw);
                subset.detailed = extend(subset.detailed, dw);
                subset.evaluatedCount++;
            }
            minimumDivisorDays = Math.min(minimumDivisorDays, days);
            maximumDivisorDays = Math.max(maximumDivisorDays, days);
        };
        visit([], 0, 0, s.days);
        if (!simplified || !detailed) return;
        const range = (r: Extrema) => ({ ...r, spread: r.maximum.monthlyPension - r.minimum.monthlyPension });
        const { missingEarningsYears, benefitYears, benefitContinuityYears, incompleteBenefitYears, benefitEfo } =
            evidenceYearQualifications(years);
        return {
            status: 'research-only' as const,
            rangeKind: 'tested-hypotheses-not-legal-bounds' as const,
            annualOptions: choicesByYear.map((a) => ({
                year: a[0]!.year,
                excludedDays: [...new Set(a.map((c) => c.assumedExcludedDays))],
                count: a.length,
            })),
            combinationCount: evaluatedCount + coverageRejectedCount,
            evaluatedCount,
            coverageRejectedCount,
            minimumDivisorDays,
            maximumDivisorDays,
            simplified: range(simplified),
            detailed: range(detailed),
            researchSubsets: subsets.map(({ kind, evaluatedCount, coverageRejectedCount, simplified, detailed }) => ({
                kind,
                combinationCount: evaluatedCount + coverageRejectedCount,
                evaluatedCount,
                coverageRejectedCount,
                simplified: simplified ? range(simplified) : null,
                detailed: detailed ? range(detailed) : null,
            })),
            monthlyAveragingComparison: monthlyCount
                ? {
                      status: 'research-only' as const,
                      model: 'weighted-months-zero-cooperative-exclusions' as const,
                      evaluatedCount: monthlyCount,
                      specialDays,
                      simplified: monthlySimplified!,
                      detailed: monthlyDetailed!,
                  }
                : null,
            recognisedServiceDays: input.serviceDays,
            amountServiceDays: input.amountServiceDays,
            assumptions: preparation.assumptions,
            missingEarningsYears,
            deferredBenefitYears: benefitYears,
            benefitContinuityYears,
            incompleteBenefitYears,
            benefitEfo,
            history: 'reported-history-only' as const,
            earlierHistory: 'not-established' as const,
            uncoveredAfterStatementDays: daysAfterStatement(review),
            incomeEvidence: 'assumed-taxable-eligible' as const,
            divisorEvidence: 'assumed-not-established' as const,
        };
    } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return;
    }
}

/** Calculate only when the complete scenario is prepared; keep engine failures
 * distinct from unclassified source records. No partial estimate on failure. */
/** Local read-only audit of the actual simplified input rows and annual results.
 * Do not turn missing/excluded years into zero earnings or split 1992 by inference. */
export function baselineAuditRows(estimate: PdfEstimate) {
    if (estimate.status !== 'calculated') return;
    const annual = estimate.result.simplified.annual;
    return estimate.years.flatMap((entry) => {
        if (!('row' in entry)) return [];
        const r = entry.row,
            net = annual.find((a) => a.year === r.year)!;
        return [
            {
                year: r.year,
                regular: r.regular,
                bonus: r.bonus,
                exempt: r.exempt,
                days: r.days,
                eligibleGross: net.eligibleGross,
                net: net.net,
                valorised: net.valorised,
            },
        ];
    });
}
function estimatePdf(
    review: RegistryReview,
    compare: boolean,
    acceptance: PreparationAcceptance = { confirmations: [] },
): PdfEstimate {
    const preparation = prepareSimplifiedPdf(review, acceptance);
    if (preparation.status === 'unavailable') return preparation;
    return qualifyEstimate(
        estimatePreparedPdf(preparation, compare),
        'reported-history-only',
        daysAfterStatement(review),
    );
}

function estimatePreparedPdf(
    preparation: Extract<BaselinePreparation, { status: 'prepared' }>,
    compare: boolean,
    extraPlan: readonly DetailedYearPlan[] = [],
): PdfCalculationOutcome {
    const { years, assumptions, input } = preparation;
    const service = { serviceDays: input.serviceDays, amountServiceDays: input.amountServiceDays };
    const benefits = years.flatMap((y) =>
        y.status === 'benefit-baseline' ||
        y.status === 'mixed-benefit-baseline' ||
        y.status === 'historical-unemployment-scenario'
            ? [y.trace]
            : [],
    );
    const conditional = hasConfirmedScenario(years);
    const originalPlan = compare
        ? prepareDetailedPlan(years, benefits.length > 0 || conditional, conditional)
        : undefined;
    const plan = originalPlan ? [...originalPlan, ...extraPlan] : undefined;
    if (compare && benefits.length && !conditional) {
        try {
            const { simplified } = calculateEstimates(input);
            if (benefits.some((b) => b.exclusionOnly))
                return {
                    status: 'calculated',
                    years,
                    assumptions,
                    ...service,
                    result: {
                        simplified,
                        detailed: {
                            status: 'favourable-unavailable',
                            reason: 'A történeti ellátások beszámításával járó képzett adó és járulék számítása még nem igazolt; csak az ellátás nélküli egyszerűsített változat érhető el.',
                        },
                    },
                };
            if (benefits.length !== 1)
                return {
                    status: 'calculated',
                    years,
                    assumptions,
                    ...service,
                    result: {
                        simplified,
                        detailed: {
                            status: 'favourable-unavailable',
                            reason: 'Több ellátási év esetén a kedvezőbb számításhoz szükséges jogszabályi csoportosítás még nem tisztázott.',
                        },
                    },
                };
            try {
                // Reuse ordinary detailed refinements in BOTH alternatives. The baseline
                // is independently preserved even if the benefit comparison fails.
                const common = {
                    ...input,
                    earnings: input.earnings.map((row) => plan?.find((p) => p.year === row.year)?.row ?? row),
                };
                const comparison = compareAssumedBenefit(common, benefits[0]!, benefits[0]!.wage);
                const preferred = comparison.preferred === 'included' ? comparison.included : comparison.excluded;
                return {
                    status: 'calculated',
                    years,
                    assumptions,
                    ...service,
                    result: {
                        simplified,
                        detailed: {
                            status: 'favourable-calculated',
                            comparison,
                            difference: preferred.final - simplified.final,
                            years: plan ?? [],
                        },
                    },
                };
            } catch (error) {
                if (!(error instanceof RangeError)) throw error;
                return {
                    status: 'calculated',
                    years,
                    assumptions,
                    ...service,
                    result: {
                        simplified,
                        detailed: {
                            status: 'favourable-unavailable',
                            reason: 'A két ellátási változat nem számítható ki érvényesen.',
                        },
                    },
                };
            }
        } catch (error) {
            if (!(error instanceof RangeError)) throw error;
            return { status: 'unavailable', years, assumptions, blockers: ['engine-rejected'] };
        }
    }
    return calculatePreparedOrdinary(preparation, plan);
}

/** Evaluate a prepared ordinary-only comparison. A rejected refinement never
 * hides a valid baseline. The caller must resolve all preparation blockers first. */
export function calculatePreparedOrdinaryPdf(
    preparation: Extract<BaselinePreparation, { status: 'prepared' }>,
    plan?: readonly DetailedYearPlan[],
): PdfEstimate {
    return qualifyEstimate(calculatePreparedOrdinary(preparation, plan), 'reported-history-only', null);
}
function calculatePreparedOrdinary(
    preparation: Extract<BaselinePreparation, { status: 'prepared' }>,
    plan?: readonly DetailedYearPlan[],
): PdfCalculationOutcome {
    const { years, assumptions, input } = preparation;
    const service = { serviceDays: input.serviceDays, amountServiceDays: input.amountServiceDays };
    try {
        const result = calculateEstimates(input, plan);
        if (hasConfirmedScenario(years) && result.detailed.status === 'calculated') {
            // Conditional ordinary comparison keeps all baseline benefit exclusions,
            // including GYES embedded in the mixed 1998 scenario. No favourable choice.
            const deferredBenefitYears = years
                .filter(
                    (y) =>
                        y.status === 'benefit-baseline' ||
                        y.status === 'mixed-benefit-baseline' ||
                        y.status === 'historical-unemployment-scenario' ||
                        y.status === 'taxable-unemployment-efo-scenario' ||
                        y.status === 'mixed-1998-scenario',
                )
                .map((y) => y.year);
            const gyes = historicalGyesReferences(years, result.detailed.years);
            return {
                status: 'calculated',
                years,
                assumptions,
                ...service,
                result: {
                    simplified: result.simplified,
                    detailed: {
                        ...result.detailed,
                        status: 'conditional-calculated',
                        deferredBenefitYears,
                        historicalGyesReferences: gyes,
                        benefitUpperBound: benefitUpperBoundReference(years, result.detailed.calculation, gyes),
                    },
                },
            };
        }
        return { status: 'calculated', years, assumptions, ...service, result };
    } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        if (plan) {
            // Retry the unchanged baseline only. A failed detailed branch must not
            // suppress it or quietly publish an identical detailed result.
            try {
                const { simplified } = calculateEstimates(input);
                const decisions: DetailedYearPlan[] = plan.map((p) =>
                    p.status === 'estimated' || p.status === 'pdf-data'
                        ? {
                              year: p.year,
                              status: 'unavailable',
                              reason: 'A részletes tesztszámítás nem ad érvényes eredményt.',
                          }
                        : p,
                );
                return {
                    status: 'calculated',
                    years,
                    assumptions,
                    ...service,
                    result: { simplified, detailed: { status: 'unavailable', years: decisions } },
                };
            } catch (baselineError) {
                if (!(baselineError instanceof RangeError)) throw baselineError;
            }
        }
        return { status: 'unavailable', years, assumptions, blockers: ['engine-rejected'] };
    }
}
export function estimateSimplifiedPdf(
    review: RegistryReview,
    acceptance: PreparationAcceptance = { confirmations: [] },
): PdfEstimate {
    return estimatePdf(review, false, acceptance);
}

/** A failed refinement must not remove a valid simplified result. */
export function estimatePdfComparison(
    review: RegistryReview,
    acceptance: PreparationAcceptance = { confirmations: [] },
): PdfEstimate {
    return estimatePdf(review, true, acceptance);
}

/** Separate scenario: leave the PDF-only review, audit and export unchanged.
 * Re-evaluate the whole statutory engine and any supported benefit comparison. */
export function estimateSupplementedPdf(
    review: RegistryReview,
    periods: readonly RecentEmploymentPeriod[],
    acceptance: PreparationAcceptance = { confirmations: [] },
) {
    const preparation = prepareSimplifiedPdf(review, acceptance);
    if (preparation.status !== 'prepared' || !review.coverage)
        throw new RangeError('Előbb érvényes PDF-tesztszámítás szükséges.');
    const supplement = prepareRecentEmployment(preparation.input, review.coverage.end, periods);
    // Only document-external years may be added, even if a PDF year lacks wages.
    if (
        supplement.annual.some(
            (a) => preparation.years.find((y) => y.year === a.row.year)?.status !== 'outside-document',
        )
    )
        throw new RangeError('Csak a dokumentumon kívüli év egészíthető ki.');
    const extraPlan: DetailedYearPlan[] = supplement.annual.map((a) => ({
        year: a.row.year,
        status: 'simplified',
        reason: 'Megadott, teljes havi munkabér; az általános levonást mindkét változatban használjuk.',
    }));
    const estimate = qualifyEstimate(
        estimatePreparedPdf({ ...preparation, input: supplement.input }, true, extraPlan),
        'reported-history-with-supplement',
        supplement.uncoveredDays,
    );
    if (estimate.status !== 'calculated')
        throw new RangeError('A kiegészített tesztszámítás nem ad érvényes eredményt.');
    return {
        supplement,
        result: estimate.result,
        qualifications: {
            ...estimate.qualifications,
            ...(supplement.partTimeBelowMinimumMonths
                ? { partTimeBelowMinimumMonths: supplement.partTimeBelowMinimumMonths }
                : {}),
        },
    };
}

/** Separate hypothetical 2027 scenario using validated 2026 historical traces.
 * Do not pass a future date to calculatePension or reuse a selected favourable
 * branch: its preference can change after supplementation/valorisation. */
function preparePdfForecast(
    review: RegistryReview,
    periods: readonly RecentEmploymentPeriod[],
    acceptance: PreparationAcceptance,
) {
    const preparation = prepareSimplifiedPdf(review, acceptance);
    if (preparation.status !== 'prepared' || !review.coverage)
        throw new RangeError('Előbb érvényes PDF-tesztszámítás szükséges.');
    const estimate = estimatePreparedPdf(preparation, true);
    if (estimate.status !== 'calculated') throw new RangeError('Előbb érvényes PDF-tesztszámítás szükséges.');
    const supplement = prepareForecastEmployment(preparation.input, review.coverage.end, periods);
    const extra = supplement.annual.map((a) => netEarnings(a.row));
    const { serviceDays, amountServiceDays } = supplement;
    const projectScenario = (scenario: ForecastScenario) => {
        const project = (annual: readonly ForecastAnnual[]) =>
            forecast2027([...annual, ...extra], serviceDays, amountServiceDays, scenario);
        const ordinary = (calculation: OrdinaryComparison['simplified']) => {
            if (calculation.pre1988.length || calculation.actualDays !== calculation.days)
                throw new RangeError('Keresetpótlással készült számítás nem vetíthető előre.');
            return project(calculation.annual);
        };
        const simplified = ordinary(estimate.result.simplified);
        const detail = estimate.result.detailed;
        let detailed: ReturnType<typeof forecast2027> | undefined;
        if (detail.status === 'calculated' || detail.status === 'conditional-calculated')
            detailed = ordinary(detail.calculation);
        else if (detail.status === 'favourable-calculated') {
            const c = detail.comparison;
            const included = project([...c.commonAnnual, ...c.included.annual]);
            const excluded = project([...c.commonAnnual, ...c.excluded.annual]);
            detailed = included.final > excluded.final ? included : excluded;
        }
        const qualified = qualifyEstimate(estimate, 'reported-history-with-supplement', supplement.uncoveredDays);
        if (qualified.status !== 'calculated') throw new RangeError('Forecast qualifications unavailable');
        return {
            simplified,
            detailed,
            supplement,
            qualifications: {
                ...qualified.qualifications,
                ...(supplement.partTimeBelowMinimumMonths
                    ? { partTimeBelowMinimumMonths: supplement.partTimeBelowMinimumMonths }
                    : {}),
            },
        };
    };
    return { projectScenario, baseline: estimate.result.simplified, input: preparation.input };
}

export function forecastPdf2027(
    review: RegistryReview,
    periods: readonly RecentEmploymentPeriod[],
    scenario: ForecastScenario,
    acceptance: PreparationAcceptance = { confirmations: [] },
) {
    return preparePdfForecast(review, periods, acceptance).projectScenario(scenario);
}

/** Fixed-input parameter sensitivity, not a statistical uncertainty interval.
 * Prepare the history once and reassess supported benefit branches at each rate.
 * Attribution uses the simplified branch only and one explicit counterfactual
 * ordering: earnings first, then service, then wage growth. */
export function forecastPdf2027Sensitivity(
    review: RegistryReview,
    periods: readonly RecentEmploymentPeriod[],
    scenario: ForecastScenario,
    acceptance: PreparationAcceptance = { confirmations: [] },
) {
    const rates = forecastSensitivityRates(scenario.growthTenths);
    const { projectScenario, baseline, input } = preparePdfForecast(review, periods, acceptance);
    const project = (growthTenths: number) => projectScenario({ ...scenario, growthTenths });
    const central = project(rates.central);
    const lower = rates.lower === rates.central ? central : project(rates.lower);
    const upper = rates.upper === rates.central ? central : project(rates.upper);
    const zero = rates.central === 0 ? central : project(0);
    // Use the augmented earnings/divisor but retain the PDF-only service/type.
    // This is a final-stage arithmetic illustration, not an eligibility claim.
    const earningsOnly = pensionAmount(
        zero.simplified.total,
        zero.simplified.days,
        input.amountServiceDays,
        input.pensionType,
        0,
        input.serviceDays,
    ).final;
    const breakdown = {
        baseline: baseline.final,
        earnings: earningsOnly - baseline.final,
        service: zero.simplified.final - earningsOnly,
        valorisation: central.simplified.final - zero.simplified.final,
        final: central.simplified.final,
    };
    return { rates, lower, central, upper, breakdown };
}
