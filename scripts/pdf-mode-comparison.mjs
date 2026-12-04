// Local developer audit only. Never contact an external service or store records.
import {
    estimatePdfComparison,
    prepareSimplifiedPdf,
    prepareDetailedPlan,
    calculatePreparedOrdinaryPdf,
} from '../dist/pdf/simplified-estimate.js';
import { privateMakFill } from './pdf-mak-fill.mjs';
import { requirePrivateProposalConfirmations } from './pdf-private-proposal-policy.mjs';

function annualAmounts(a) {
    const afterContributions = a.regularAfterContributions + a.bonusAfterContributions + a.exemptAfterContributions;
    return {
        days: a.days,
        gross: a.eligibleGross,
        contributions: a.eligibleGross - afterContributions,
        afterContributions,
        tax: a.tax,
        net: a.net,
        valorised: a.valorised,
    };
}
function summary(c) {
    const { days, total, monthly, degressed, serviceYears, percent, final } = c;
    return { days, total, monthly, degressed, serviceYears, percent, final };
}
const delta = (a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, b[k] - a[k]]));

export function privateModeComparison(review, acceptance = { confirmations: [] }) {
    let e = estimatePdfComparison(review, acceptance);
    let comparisonBasis = 'prepared-detailed';
    if (e.status !== 'calculated') throw Error('Comparison unavailable');
    const selected = requirePrivateProposalConfirmations(review, e.years, acceptance, 'comparison');
    const accepted = selected.map((p) => p.year);
    // An automatically prepared absence may have no differently rated detailed
    // year. For this private diagnostic only, reconcile the unchanged baseline
    // using explicit fallback decisions. Do not invent a detailed refinement
    // or replace a genuinely unavailable detailed calculation.
    if (e.result.detailed.status === 'not-prepared' && e.years.some((y) => y.status === 'partial-insurance-baseline')) {
        const preparation = prepareSimplifiedPdf(review, acceptance);
        if (preparation.status !== 'prepared') throw Error('Comparison unavailable');
        const plan = prepareDetailedPlan(preparation.years, true);
        if (!plan || plan.some((y) => y.status !== 'simplified'))
            throw Error('Ordinary detailed comparison unavailable');
        const originalQualifications = e.qualifications;
        e = calculatePreparedOrdinaryPdf(preparation, plan);
        if (e.status !== 'calculated') throw Error('Comparison unavailable');
        e = {
            ...e,
            qualifications: {
                ...e.qualifications,
                uncoveredAfterStatementDays: originalQualifications.uncoveredAfterStatementDays,
            },
        };
        comparisonBasis = 'unchanged-baseline';
    }
    const { simplified: s, detailed: d } = e.result;
    if (d.status !== 'calculated' && d.status !== 'conditional-calculated')
        throw Error('Ordinary detailed comparison unavailable');
    const c = d.calculation;
    if (s.pre1988.length || c.pre1988.length || s.days !== s.actualDays || c.days !== c.actualDays)
        throw Error('Supplemented comparison unsupported');
    const byYear = new Map(c.annual.map((a) => [a.year, a]));
    if (byYear.size !== s.annual.length || s.annual.some((a) => !byYear.has(a.year)))
        throw Error('Different annual coverage');
    const annual = s.annual.map((a) => {
        const b = byYear.get(a.year),
            simplified = annualAmounts(a),
            detailed = annualAmounts(b);
        const plan = d.years.find((y) => y.year === a.year);
        if (!plan) throw Error('Missing detailed decision');
        return {
            year: a.year,
            preparation: e.years.find((y) => y.year === a.year).status,
            decision: plan.status,
            reason: plan.reason,
            simplified,
            detailed,
            delta: delta(simplified, detailed),
        };
    });
    const difference = delta(summary(s), summary(c));
    if (
        annual.reduce((n, a) => n + a.delta.valorised, 0) !== difference.total ||
        annual.reduce((n, a) => n + a.delta.days, 0) !== difference.days
    )
        throw Error('Annual reconciliation failed');
    const changed = annual.filter((a) => Object.values(a.delta).some((n) => n !== 0));
    // Use the existing strict export guard; never emit the generated expression.
    let makFillAllowed = false;
    try {
        privateMakFill(review, acceptance);
        makFillAllowed = true;
    } catch {
        /* not equivalent or not supported */
    }
    const makForm = {
        status: makFillAllowed ? 'existing-private-helper-available' : 'not-supported-by-private-helper',
        ekhoYears: e.years
            .filter(
                (y) =>
                    y.status === 'ekho-scenario' || (y.status === 'mixed-regime-scenario' && y.trace.ekhoOriginalBase),
            )
            .map((y) => y.year),
        unverifiedScenarioYears: selected
            .filter((p) => !['missing', 'sequential', 'mixed1998'].includes(p.kind))
            .map((p) => p.year),
    };
    return {
        awardStart: review.start,
        confirmedYears: accepted,
        assumptions: e.assumptions,
        comparisonBasis,
        qualifications: e.qualifications,
        detailedStatus: d.status,
        deferredBenefitYears: d.deferredBenefitYears ?? [],
        makForm,
        simplified: summary(s),
        detailed: summary(c),
        delta: difference,
        changedYears: changed.map((a) => a.year),
        annual,
    };
}
