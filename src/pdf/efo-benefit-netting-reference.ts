import type { RegistryReview } from './annual-review.js';
import { taxableUnemploymentEfoDraft } from './efo-benefit-probe.js';
import { sourceRecordsForYear } from './source-records.js';
import { accountMonetaryCells, type MonetaryDecision } from './preparation-contracts.js';
import { annualNotionalTax, netEarnings } from '../net-earnings.js';
import { yearDays } from '../historical.js';
import { roundProduct } from '../rounding.js';

/** 2026-award, 2020-income-year research references only. The reported
 * benefit base is hypothetically complete taxable gross. The EFO base uses
 * the existing ordinary-netting approximation (not the reported theoretical
 * contribution). Neither the divisor interpretation nor the included benefit
 * netting is verified. Do not select an alternative or issue confirmation. */
export function taxableUnemploymentEfoNettingReferences(review: RegistryReview, year: number) {
    if (year !== 2020 || !review.start.startsWith('2026-')) return;
    const draft = taxableUnemploymentEfoDraft(review, year);
    if (!draft || draft.ledger.totals.exempt !== 0 || draft.ledger.totals.deduction !== 0) return;
    const { regular, bonus, exempt } = draft.ledger.totals;
    const ordinaryOnlyDays = draft.divisorReferences.ordinaryOnly;
    const unionDays = draft.divisorReferences.ordinaryPlusBenefitEfo;
    // The included alternative restores the entire benefit interval. Its EFO
    // days are already in that interval, not an additional set of days.
    const includedDays = ordinaryOnlyDays + draft.benefitDays;
    if (includedDays > draft.recognisedDays || includedDays > yearDays(year) || unionDays > includedDays) return;
    const { earnings } = sourceRecordsForYear(review, year);
    const includedDecisions: MonetaryDecision[] = draft.ledger.cells.map(({ source, role, reason }) =>
        role === 'excluded' && source.field === 'contributionBase'
            ? {
                  source,
                  role: 'regular',
                  reason: 'Hypothetical complete taxable unemployment benefit gross; separate 10% reference deduction',
              }
            : { source, role, reason },
    );
    const includedLedger = accountMonetaryCells(earnings, includedDecisions);
    if (
        includedLedger.status !== 'complete' ||
        includedLedger.totals.regular !== regular + draft.excludedBenefitBase ||
        includedLedger.totals.bonus !== bonus ||
        includedLedger.totals.exempt !== 0 ||
        includedLedger.totals.deduction !== 0 ||
        includedLedger.totals.regular + bonus > 1e12
    )
        return;
    try {
        const ordinaryOnly = netEarnings({ year, regular, bonus, exempt, days: ordinaryOnlyDays });
        const ordinaryPlusBenefitEfo = netEarnings({ year, regular, bonus, exempt, days: unionDays });
        const benefitAfterContributions = roundProduct(draft.excludedBenefitBase, 9, 10);
        // Aggregate taxable income once for annual PIT. In particular do not
        // annualise each payment separately or add independently rounded net pay.
        const regularAfterContributions = ordinaryPlusBenefitEfo.regularAfterContributions + benefitAfterContributions;
        const bonusAfterContributions = ordinaryPlusBenefitEfo.bonusAfterContributions;
        const tax = annualNotionalTax(year, includedDays, regularAfterContributions, bonusAfterContributions);
        const net = regularAfterContributions + bonusAfterContributions - tax.tax;
        const included = {
            days: includedDays,
            eligibleGross: includedLedger.totals.regular + bonus,
            benefitAfterContributions,
            regularAfterContributions,
            bonusAfterContributions,
            ...tax,
            net,
            valorised: roundProduct(net, ordinaryPlusBenefitEfo.factorThousandths, 1000),
        };
        // No calculation of a favourable pension from annual averages alone.
        return {
            status: 'research-only' as const,
            ordinaryOnly,
            ordinaryPlusBenefitEfo,
            included,
            includedLedger,
            recognisedDays: draft.recognisedDays,
            monthlyFloorAssumed: draft.monthlyFloorAssumed,
            scopes: draft.scopes,
            favourableDecision: 'not-established' as const,
        };
    } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return;
    }
}

/** Explicitly conditional 2026 developer calculation. Choose the union-day
 * exclusion reference, NOT the most favourable annual result. Keep the
 * other alternatives research-only and require fresh, exact consent. */
export function composedTaxableUnemploymentEfoPreparation(review: RegistryReview, year: number) {
    const draft = taxableUnemploymentEfoDraft(review, year);
    if (!draft || !taxableUnemploymentEfoNettingReferences(review, year)) return;
    const { regular, bonus, exempt } = draft.ledger.totals;
    const scopes = draft.scopes.map((s) =>
        s.rule === 'taxable-unemployment-efo-research' ? { ...s, rule: 'taxable-unemployment-efo-retained-days' } : s,
    );
    return {
        row: { year, regular, bonus, exempt, days: draft.divisorReferences.ordinaryPlusBenefitEfo },
        trace: {
            ...draft,
            scopes,
            exclusionOnly: true as const,
            divisorHypothesis: 'retain-benefit-efo-days' as const,
        },
        scopes,
    };
}
