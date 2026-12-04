import type { RegistryReview } from './annual-review.js';
import { historicalCooperativeResidualChecks } from './historical-cooperative-probe.js';
import {
    accountMonetaryCells,
    annualSourceRefs,
    monetaryFields,
    preparationScopeValid,
    type AssumptionScope,
    type MonetaryDecision,
} from './preparation-contracts.js';
import { sourceRecordsForYear } from './source-records.js';
import { historicalCooperativeTaxPeriodComparison } from '../historical-cooperative-netting.js';
import { roundProduct } from '../rounding.js';

/** Developer research draft only. A complete ledger accounts for reported
 * cells, not unreported deemed income or absences. No default divisor or levy
 * choice and no PensionRow: this must never authorize the active estimate. */
export function isolated1991CooperativeNettingDraft(
    review: RegistryReview,
    options: {
        assumedExcludedDays: number;
        deductionModel: 'pension-only-reference' | 'pension-and-worker-reference';
        assumeReportedRegularIsEntireTaxableEligibleGross: true;
    },
) {
    const year = 1991;
    if (
        options.assumeReportedRegularIsEntireTaxableEligibleGross !== true ||
        !['pension-only-reference', 'pension-and-worker-reference'].includes(options.deductionModel) ||
        !Number.isSafeInteger(options.assumedExcludedDays) ||
        options.assumedExcludedDays < 0 ||
        options.assumedExcludedDays >= 365
    )
        return;
    const c = historicalCooperativeResidualChecks(review, year);
    if (
        c?.status !== 'compared' ||
        !c.fullYear ||
        c.recognition !== 'full' ||
        c.workdayServiceReferenceMatch !== 'both' ||
        c.incomeShape !== 'regular-only' ||
        !c.regularOnly ||
        c.regularTenPercentReferenceMatch !== true
    )
        return;
    const entry = review.years.find((e) => e.year === year);
    if (
        !entry ||
        entry.conditionalSources.length ||
        entry.issues.some(
            (i) => !['agricultural-cooperative-unresolved', 'unrecognised-category', 'missing-earnings'].includes(i),
        )
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const [i] = insurance,
        [e] = earnings;
    if (!i || !e) return;
    const scope: AssumptionScope = {
        year,
        rule: 'historical-cooperative-1991-netting-research',
        sources: annualSourceRefs(review, year),
    };
    if (!preparationScopeValid(review, scope)) return;
    const decisions: MonetaryDecision[] = monetaryFields.map((field) => ({
        source: { table: 'earnings', page: e.page, serial: e.serial, field },
        role:
            field === 'regular'
                ? 'regular'
                : field === 'paidPensionContribution'
                  ? 'corroborating'
                  : e[field] === null
                    ? 'absent'
                    : 'zero',
        reason:
            field === 'regular'
                ? 'Hypothesis: entire eligible taxable regular income'
                : field === 'paidPensionContribution'
                  ? '10% arithmetic corroboration only'
                  : 'No additional reported monetary component',
    }));
    const ledger = accountMonetaryCells(earnings, decisions);
    if (ledger.status !== 'complete') return;
    const gross = ledger.totals.regular;
    // These are reference hypotheses, not a reconstruction of actual payroll.
    // The combined 10.2% uses the existing ordinary annual rounding convention.
    const deductionRateTenths = options.deductionModel === 'pension-only-reference' ? 100 : 102;
    const deduction = roundProduct(gross, deductionRateTenths, 1000);
    const recognisedDays = i.recognisedDays,
        divisorDays = recognisedDays - options.assumedExcludedDays;
    const taxPeriodComparison = historicalCooperativeTaxPeriodComparison({
        year,
        membershipDays: 365,
        recognisedDays,
        divisorDays,
        taxableAfterContributions: gross - deduction,
        taxPeriodModel: 'thirty-day-proportional',
    });
    return {
        status: 'research-only' as const,
        scope,
        ledger,
        gross,
        deductionRateTenths,
        deduction,
        assumedExcludedDays: options.assumedExcludedDays,
        divisorEvidence: 'assumed-not-established' as const,
        incomeEvidence: 'assumed-taxable-eligible' as const,
        netting: taxPeriodComparison.thirtyDayReference,
        taxPeriodComparison,
    };
}

/** Compare both deduction and both tax-period hypotheses together. The
 * exclusion count is a researcher-selected sensitivity parameter, not a
 * finding of absence days. Consent to this matrix is distinct from the
 * older single-reference draft and from all active preparation scopes. */
export function isolated1991CooperativeReferences(review: RegistryReview, assumedExcludedDays: number) {
    const options = { assumedExcludedDays, assumeReportedRegularIsEntireTaxableEligibleGross: true as const };
    const pension = isolated1991CooperativeNettingDraft(review, {
        ...options,
        deductionModel: 'pension-only-reference',
    });
    const worker = isolated1991CooperativeNettingDraft(review, {
        ...options,
        deductionModel: 'pension-and-worker-reference',
    });
    if (!pension || !worker) return;
    const scope = {
        ...pension.scope,
        rule: `historical-cooperative-1991-four-references-excluded-${assumedExcludedDays}`,
    };
    const values = (d: typeof pension) => ({
        thirtyDay: d.taxPeriodComparison.thirtyDayReference.valorised,
        calendar: d.taxPeriodComparison.ordinaryCalendarReference.valorised,
    });
    return {
        status: 'research-only' as const,
        scope,
        assumedExcludedDays,
        gross: pension.gross,
        days: pension.netting.divisorDays,
        recognisedDays: pension.netting.recognisedDays,
        valorised: { pensionOnly: values(pension), pensionAndWorker: values(worker) },
        incomeEvidence: pension.incomeEvidence,
        divisorEvidence: pension.divisorEvidence,
    };
}
