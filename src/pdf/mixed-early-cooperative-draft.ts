import type { RegistryReview } from './annual-review.js';
import {
    accountMonetaryCells,
    annualSourceRefs,
    monetaryFields,
    preparationScopeValid,
    type MonetaryDecision,
} from './preparation-contracts.js';
import {
    calendarCoverage,
    completeYearSources,
    emptyOrZero,
    inclusiveSpan,
    positiveMoney,
} from './preparation-evidence.js';
import { conflictingHistoricalCooperativeEvidence } from './historical-cooperative-probe.js';
import { ordinaryGrossAccounting } from './ordinary-money.js';
import { mixedEarlyCooperativeTaxReferences } from '../historical-cooperative-netting.js';
import { roundProduct } from '../rounding.js';

/** Research-only, independently matched disjoint sources. The recognised
 * service is not recomputed from workdays; those units may include credited
 * days. No overlapping or cross-year amounts are apportioned. No candidate
 * is a prepared pension row, and no active assumption inventory changes. */
export function mixedEarlyCooperativeDraft(
    review: RegistryReview,
    year: number,
    options: {
        assumedExcludedCooperativeDays: number;
        assumeReportedRegularIsEntireTaxableEligibleGross: true;
    },
) {
    if (
        !Number.isInteger(year) ||
        year < 1988 ||
        year > 1990 ||
        options.assumeReportedRegularIsEntireTaxableEligibleGross !== true ||
        !Number.isSafeInteger(options.assumedExcludedCooperativeDays) ||
        options.assumedExcludedCooperativeDays < 0
    )
        return;
    const entry = review.years.find((e) => e.year === year);
    if (
        !entry?.issues.includes('agricultural-cooperative-unresolved') ||
        entry.issues.some(
            (i) =>
                ![
                    'agricultural-cooperative-unresolved',
                    'unrecognised-category',
                    'missing-earnings',
                    'partially-recognised-insurance',
                    'contribution-base',
                ].includes(i),
        )
    )
        return;
    const sources = completeYearSources(review, entry, { clipFullyRecognisedEmployeeInsurance: true });
    if (!sources) return;
    const { insurance, earnings } = sources,
        all = [...insurance, ...earnings];
    const scope = {
        year,
        rule: `historical-cooperative-mixed-tax-references-excluded-${options.assumedExcludedCooperativeDays}`,
        sources: annualSourceRefs(review, year),
    };
    if (
        !preparationScopeValid(review, scope) ||
        all.some(conflictingHistoricalCooperativeEvidence) ||
        all.some((r) => r.category !== 'employee' && r.category !== 'agricultural-cooperative') ||
        all.some((r) => r.category === 'employee' && r.agriculturalCooperativeEvidence)
    )
        return;
    const geometry = calendarCoverage(year, insurance, earnings);
    if (
        !geometry ||
        geometry.overlappingInsuranceDays ||
        geometry.overlappingEarningsDays ||
        geometry.uncoveredInsuranceDays ||
        geometry.uncoveredEarningsDays ||
        insurance.length !== earnings.length
    )
        return;
    const cooperative = insurance.filter((r) => r.category === 'agricultural-cooperative');
    if (cooperative.length !== 1 || insurance.length < 2) return;
    const c = cooperative[0]!;
    const S = c.recognisedDays,
        D = S - options.assumedExcludedCooperativeDays;
    if (
        !Number.isSafeInteger(S) ||
        D < 1 ||
        S > inclusiveSpan(c) ||
        typeof c.tenHourWorkdays !== 'number' ||
        !Number.isSafeInteger(c.tenHourWorkdays) ||
        c.tenHourWorkdays < 1
    )
        return;
    const decisions: MonetaryDecision[] = [];
    let cooperativeGross = 0,
        ordinaryRegular = 0,
        ordinaryBonus = 0,
        ordinaryExempt = 0,
        ordinaryDays = 0;
    for (const i of insurance) {
        const matches = earnings.filter((e) => e.category === i.category && e.start === i.start && e.end === i.end);
        if (matches.length !== 1) return;
        const e = matches[0]!;
        if (!emptyOrZero(e.unpaidDays)) return;
        if (i === c) {
            if (
                !positiveMoney(e.regular) ||
                ![e.bonus, e.profitShare, e.exemptRegular, e.exemptBonus].every(emptyOrZero) ||
                (!emptyOrZero(e.contributionBase) && e.contributionBase !== e.regular) ||
                !positiveMoney(e.paidPensionContribution) ||
                e.paidPensionContribution !== roundProduct(e.regular, 10, 100)
            )
                return;
            cooperativeGross = e.regular;
            decisions.push(
                ...monetaryFields.map((field): MonetaryDecision => ({
                    source: { table: 'earnings', page: e.page, serial: e.serial, field },
                    role:
                        e[field] === null
                            ? 'absent'
                            : e[field] === 0
                              ? 'zero'
                              : field === 'regular'
                                ? 'regular'
                                : 'corroborating',
                    reason:
                        field === 'regular'
                            ? 'Hypothesis: entire eligible taxable cooperative income'
                            : 'Absent/zero field or matching monetary corroboration; not additional earnings',
                })),
            );
        } else {
            if (i.recognisedDays !== inclusiveSpan(i) || !emptyOrZero(i.tenHourWorkdays ?? null)) return;
            const ledger = ordinaryGrossAccounting(year, e, []);
            if (!ledger) return;
            decisions.push(...ledger.cells);
            ordinaryRegular += ledger.totals.regular;
            ordinaryBonus += ledger.totals.bonus;
            ordinaryExempt += ledger.totals.exempt;
            ordinaryDays += i.recognisedDays;
        }
    }
    const ledger = accountMonetaryCells(earnings, decisions);
    if (
        ledger.status !== 'complete' ||
        ledger.totals.regular !== cooperativeGross + ordinaryRegular ||
        ledger.totals.bonus !== ordinaryBonus ||
        ledger.totals.exempt !== ordinaryExempt ||
        ledger.totals.regular + ledger.totals.bonus + ledger.totals.exempt > 1e12
    )
        return;
    const references = mixedEarlyCooperativeTaxReferences({
        year,
        cooperativeGross,
        cooperativeRecognisedDays: S,
        cooperativeDivisorDays: D,
        ordinaryRegular,
        ordinaryBonus,
        ordinaryExempt,
        ordinaryDays,
    });
    return {
        status: 'research-only' as const,
        scope,
        ledger,
        references,
        cooperativeRecognisedDays: S,
        incomeEvidence: 'assumed-taxable-eligible' as const,
        divisorEvidence: 'assumed-not-established' as const,
    };
}
