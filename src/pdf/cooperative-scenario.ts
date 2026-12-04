import { disjointYearServiceAvailable } from './service-reconciliation.js';
import type { AnnualReview, RegistryReview, ReviewCode } from './annual-review.js';
import type { SourceRow } from './registry-layout.js';
import {
    accountMonetaryCells,
    annualSourceRefs,
    monetaryFields,
    preparationScopeValid,
    type AssumptionScope,
    type AccountedMonetaryCell,
    type MonetaryDecision,
} from './preparation-contracts.js';
import { sourceRecordsForYear } from './source-records.js';
import { dailyCeiling, employeeRate } from '../historical.js';
import type { PensionRow } from '../pension.js';

export interface ComposedCooperativeTrace {
    reportedBase: number;
    dailyLimit: number;
    ceiling: number;
    rate: number;
    monetaryCells: readonly AccountedMonetaryCell[];
}

/** Opt-in research assumption, not a classification of cooperative work.
 * Identical regular income and pension contribution base are used ONCE.
 * No reconstruction of missing earnings, pay dates, or workday units. */
export function composedCooperativePreparation(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: ComposedCooperativeTrace; scopes: AssumptionScope[] } | undefined {
    const { year, issues } = entry;
    const allowed: readonly ReviewCode[] = [
        'agricultural-cooperative-unresolved',
        'unrecognised-category',
        'contribution-base',
        'missing-earnings',
        'partial-document-year',
    ];
    if (
        year < 1994 ||
        year > 1996 ||
        !issues.includes('agricultural-cooperative-unresolved') ||
        issues.some((i) => !allowed.includes(i)) ||
        entry.conditionalSources.length ||
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, year)
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const [i] = insurance,
        [e] = earnings;
    if (
        insurance.length !== 1 ||
        earnings.length !== 1 ||
        entry.insuranceSources.length !== 1 ||
        entry.sources.length !== 1 ||
        !i ||
        !e
    )
        return;
    const special = (r: SourceRow) =>
        r.category !== 'agricultural-cooperative' ||
        r.cooperativeEvidence ||
        r.cooperativeSubtype ||
        r.benefitKind ||
        r.sicknessBenefit ||
        r.accidentSicknessBenefit ||
        r.childCareSicknessBenefit ||
        r.passiveSicknessBenefit ||
        r.unpaidLeave ||
        r.ekhoEvidence ||
        r.kataEvidence ||
        r.agriculturalProducerEvidence ||
        r.casualEmploymentEvidence ||
        r.paidSickLeaveEvidence;
    if (special(i) || special(e) || (i.tenHourWorkdays != null && i.tenHourWorkdays !== 0)) return;
    const valid = (d: string) =>
        Number.isFinite(Date.parse(d)) && new Date(Date.parse(d)).toISOString().slice(0, 10) === d;
    if (
        ![i.start, i.end, e.start, e.end].every(valid) ||
        i.start > i.end ||
        i.start !== e.start ||
        i.end !== e.end ||
        i.start < `${year}-01-01` ||
        i.end > `${year}-12-31` ||
        i.start < review.coverage.start ||
        i.end > review.coverage.end ||
        i.end >= review.start
    )
        return;
    const days = (Date.parse(i.end) - Date.parse(i.start)) / 86400000 + 1;
    if (i.recognisedDays !== days) return;
    const zero = (v: number | null) => v === null || v === 0;
    const base = e.regular,
        paid = e.paidPensionContribution;
    if (
        base === null ||
        !Number.isSafeInteger(base) ||
        base <= 0 ||
        base > 1e12 ||
        e.contributionBase !== base ||
        ![e.bonus, e.profitShare, e.exemptRegular, e.exemptBonus, e.unpaidDays].every(zero) ||
        paid === null ||
        !Number.isSafeInteger(paid) ||
        paid <= 0
    )
        return;
    const dailyLimit = dailyCeiling(year);
    if (dailyLimit === null || base > dailyLimit * days) return;
    // Deliberately strict aggregate corroboration of the standard 6% pension
    // component. Payment-level rounding can cause genuine records to fail this
    // screen. The ratio says nothing about the separate employee levy.
    if (BigInt(paid) !== (BigInt(base) * 6n + 50n) / 100n) return;
    const scope: AssumptionScope = {
        year,
        rule: 'composed-cooperative-netting',
        sources: annualSourceRefs(review, year),
    };
    if (!preparationScopeValid(review, scope)) return;
    const decisions: MonetaryDecision[] = monetaryFields.map((field) => {
        const source = { table: 'earnings' as const, page: e.page, serial: e.serial, field };
        if (field === 'regular')
            return {
                source,
                role: 'regular',
                reason: 'Reported regular cooperative earnings under the conditional assumption',
            };
        if (field === 'contributionBase' || field === 'paidPensionContribution')
            return {
                source,
                role: 'corroborating',
                reason:
                    field === 'contributionBase'
                        ? 'Equal reported base, not a second payment'
                        : 'Rounded 6% pension contribution screen, not statutory netting',
            };
        return {
            source,
            role: e[field] === null ? 'absent' : 'zero',
            reason: 'No additional reported monetary component under the narrow scenario',
        };
    });
    const ledger = accountMonetaryCells(earnings, decisions);
    if (ledger.status !== 'complete') return;
    return {
        row: {
            year,
            regular: ledger.totals.regular,
            bonus: ledger.totals.bonus,
            exempt: ledger.totals.exempt,
            days,
            capAlreadyApplied: true,
        },
        trace: {
            reportedBase: base,
            dailyLimit,
            ceiling: dailyLimit * days,
            rate: employeeRate(year),
            monetaryCells: ledger.cells,
        },
        scopes: [scope],
    };
}
