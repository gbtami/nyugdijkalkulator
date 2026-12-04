import type { RegistryReview, AnnualReview } from './annual-review.js';
import { followingYearOtherWorkCompositionDraft } from './mandate-composition.js';
import { ordinaryRegimeForYear } from '../ordinary-insured-contributions.js';
import { annualNotionalTax, netEarnings } from '../net-earnings.js';
import { roundProduct } from '../rounding.js';

/** Research only, 2010 reporting interval and possible 2011 liability, 2026
 * award. Keep the original calendar allocation as a sensitivity reference,
 * NOT a finding that its tax/valorisation year or ceiling is correct. The
 * alternative payment-year allocation needs both years' evidence and
 * explicit treatment of the historical ceiling exceptions. Never transfer income or add service here. */
export function followingYearOtherWorkNettingReferences(review: RegistryReview, entry: AnnualReview) {
    if (entry.year !== 2010 || !review.start.startsWith('2026-')) return;
    const draft = followingYearOtherWorkCompositionDraft(review, entry);
    if (
        !draft ||
        draft.row.exempt !== 0 ||
        draft.trace.mandateBase <= 0 ||
        draft.trace.mandateBase >= draft.row.regular ||
        draft.row.capAlreadyApplied !== true ||
        !draft.scopes.some((s) => s.rule === 'other-work-following-year-payment-research')
    )
        return;
    const current = ordinaryRegimeForYear(2010, 'standard-insured-mandate');
    const following = ordinaryRegimeForYear(2011, 'standard-insured-mandate');
    if (current?.rateTenths !== 155 || following?.rateTenths !== 160 || draft.trace.rateTenths !== current.rateTenths)
        return;
    try {
        const { row, trace } = draft;
        // Existing reported-year arithmetic as a counterfactual, not an
        // authorization to disregard the contribution discrepancy.
        const reportedYearReference = netEarnings({
            ...row,
            assumedMandateBase: trace.mandateBase,
            assumedMandatePeriod: '1997-2012-composed-standard',
        });
        const old = reportedYearReference.assumedMandateContribution;
        if (!old || old.rate !== 15.5) return;
        const afterContributions = roundProduct(trace.mandateBase, 1000 - following.rateTenths, 1000);
        const regularAfterContributions =
            reportedYearReference.regularAfterContributions - old.afterContributions + afterContributions;
        const bonusAfterContributions = reportedYearReference.bonusAfterContributions;
        const tax = annualNotionalTax(row.year, row.days, regularAfterContributions, bonusAfterContributions);
        const net = regularAfterContributions + bonusAfterContributions - tax.tax;
        if (net < 0) return;
        const followingYearDeductionReference = {
            year: row.year,
            days: row.days,
            eligibleGross: reportedYearReference.eligibleGross,
            mandateContribution: {
                gross: trace.mandateBase,
                rate: following.rateTenths / 10,
                afterContributions,
                contributions: trace.mandateBase - afterContributions,
            },
            regularAfterContributions,
            bonusAfterContributions,
            ...tax,
            net,
            valorised: roundProduct(net, reportedYearReference.factorThousandths, 1000),
        };
        return {
            status: 'research-only' as const,
            draft,
            reportedYearReference,
            followingYearDeductionReference,
            paymentDate: 'not-established' as const,
            incomeYear: 'not-established' as const,
            ceilingAttribution: 'not-established' as const,
        };
    } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return;
    }
}

/** Compare annual income-year attribution, holding the Phase 361 hypothetical
 * 2011 contribution and source-year ceiling attribution fixed. The following
 * row must come from the existing preparation run, not a reconstructed payroll
 * history. This does not certify either allocation, change consent, settle a
 * destination-year ceiling or provide a whole-career pension estimate. */
export function followingYearOtherWorkAllocationReferences(
    review: RegistryReview,
    entry: AnnualReview,
    following: import('./simplified-estimate.js').BaselineYear | undefined,
) {
    const reference = followingYearOtherWorkNettingReferences(review, entry);
    if (!reference || !following || following.year !== 2011 || !('row' in following) || following.row.year !== 2011)
        return;
    // Restrict the receiving year to existing wage/mandate/EKHO preparations;
    // no favourable-benefit, missing-income or other special income inference.
    if (
        ![
            'reported',
            'reported-partial-year',
            'daily-ceiling-baseline',
            'partial-insurance-baseline',
            'overlapping-wage-scenario',
            'composed-mandate-scenario',
            'ekho-scenario',
            'mixed-regime-scenario',
        ].includes(following.status)
    )
        return;
    const row: import('../pension.js').PensionRow = following.row;
    if (
        row.exempt !== 0 ||
        row.gaps?.length ||
        row.ordinaryInsuredIncome ||
        row.ordinaryInsuredIncomes ||
        row.assumedEfoOutsideCap !== undefined ||
        row.assumedHistoricalRegime !== undefined ||
        row.assumedEarlyEntrepreneurBase !== undefined
    )
        return;
    try {
        const next = netEarnings(row);
        // Reject implicit clipping in the receiving year. We do not invent a
        // settlement for the delayed payment; the source-year cap is held fixed.
        if (next.eligibleGross !== row.regular + row.bonus || next.exemptAfterContributions !== 0) return;
        const current = reference.followingYearDeductionReference;
        const payment = current.mandateContribution;
        const annual = (year: number, days: number, gross: number, R: number, B: number, factor: number) => {
            const tax = annualNotionalTax(year, days, R, B);
            const net = R + B - tax.tax;
            if (net < 0 || !Number.isSafeInteger(gross) || gross < 0)
                throw new RangeError('Invalid research allocation');
            return {
                year,
                days,
                eligibleGross: gross,
                regularAfterContributions: R,
                bonusAfterContributions: B,
                ...tax,
                net,
                valorised: roundProduct(net, factor, 1000),
            };
        };
        const reportedYearAllocation = [current, next] as const;
        const paymentYearAllocation = [
            annual(
                2010,
                current.days,
                current.eligibleGross - payment.gross,
                current.regularAfterContributions - payment.afterContributions,
                current.bonusAfterContributions,
                reference.reportedYearReference.factorThousandths,
            ),
            annual(
                2011,
                next.days,
                next.eligibleGross + payment.gross,
                next.regularAfterContributions + payment.afterContributions,
                next.bonusAfterContributions,
                next.factorThousandths,
            ),
        ] as const;
        const total = (rows: readonly { days: number; eligibleGross: number; net: number; valorised: number }[]) =>
            rows.reduce(
                (t, r) => ({
                    days: t.days + r.days,
                    gross: t.gross + r.eligibleGross,
                    net: t.net + r.net,
                    valorised: t.valorised + r.valorised,
                }),
                { days: 0, gross: 0, net: 0, valorised: 0 },
            );
        return {
            status: 'research-only' as const,
            reportedYearAllocation,
            paymentYearAllocation,
            reportedYearTotal: total(reportedYearAllocation),
            paymentYearTotal: total(paymentYearAllocation),
            receivingYearStatus: following.status,
            ceilingHypothesis: 'source-year-held-fixed' as const,
            incomeYear: 'not-established' as const,
        };
    } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return;
    }
}
