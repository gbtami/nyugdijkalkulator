import { disjointYearServiceAvailable } from './service-reconciliation.js';
import type { PensionRow } from '../pension.js';
import type { AnnualReview, RegistryReview, ReviewCode } from './annual-review.js';
import type { SourceRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';
import {
    accountMonetaryCells,
    annualSourceRefs,
    monetaryFields,
    preparationScopeValid,
    type AssumptionScope,
    type AccountedMonetaryCell,
    type MonetaryDecision,
} from './preparation-contracts.js';
import { dailyCeiling } from '../historical.js';

const DAY = 86400000;
const allowed: readonly ReviewCode[] = [
    'insured-income-regime',
    'contribution-base',
    'missing-earnings',
    'partial-document-year',
];
const span = (r: SourceRow) => (Date.parse(r.end) - Date.parse(r.start)) / DAY + 1;
const valid = (r: SourceRow) =>
    r.start.startsWith('1996-') && r.end.startsWith('1996-') && Number.isSafeInteger(span(r)) && span(r) > 0;
const disjoint = (a: SourceRow, b: SourceRow) => a.end < b.start || b.end < a.start;
const zero = (v: number | null) => v === null || v === 0;
const positive = (v: number | null): v is number => v !== null && Number.isSafeInteger(v) && v > 0 && v <= 1e12;
const special = (r: SourceRow) =>
    r.benefitKind ||
    r.sicknessBenefit ||
    r.accidentSicknessBenefit ||
    r.childCareSicknessBenefit ||
    r.passiveSicknessBenefit ||
    r.unpaidLeave ||
    r.ekhoEvidence ||
    r.kataEvidence ||
    r.agriculturalProducerEvidence ||
    r.agriculturalCooperativeEvidence ||
    r.cooperativeEvidence ||
    r.cooperativeSubtype ||
    r.casualEmploymentEvidence ||
    r.paidSickLeaveEvidence;
export interface Sequential1996Trace {
    salary: number;
    bonus: number;
    reportedBase: number;
    salaryDays: number;
    baseDays: number;
    recognisedDays: number;
    uncoveredDays: number;
    dailyLimit: number;
    salaryCeiling: number;
    baseCeiling: number;
    monetaryCells: readonly AccountedMonetaryCell[];
}

/** Development scenario only. The caller must explicitly select it: neither
 * JENYI primary status nor the reason for uncovered JEL insurance is known.
 * Include eligible earnings unchanged; account for other cells without
 * manufacturing gap earnings or treating reported contributions as deductions. */
export function composedSequential1996Preparation(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: Sequential1996Trace; scopes: AssumptionScope[] } | undefined {
    if (
        entry.year !== 1996 ||
        !entry.issues.includes('insured-income-regime') ||
        !entry.issues.includes('contribution-base') ||
        entry.issues.some((i) => !allowed.includes(i)) ||
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, entry.year) ||
        entry.conditionalSources.length
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, 1996);
    if (
        insurance.length !== 2 ||
        earnings.length !== 2 ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        [...insurance, ...earnings].some((r) => !valid(r) || special(r)) ||
        insurance.some((r) => r.recognisedDays !== span(r))
    )
        return;
    const salary = earnings.find((r) => r.category === 'mixed-insured'),
        base = earnings.find((r) => r.category === 'primary-company-member');
    const employee = insurance.find((r) => r.category === 'employee' || r.category === 'mixed-insured'),
        company = insurance.find((r) => r.category === 'company-member' || r.category === 'primary-company-member');
    if (
        !salary ||
        !base ||
        !employee ||
        !company ||
        !disjoint(employee, company) ||
        !disjoint(salary, base) ||
        salary.start !== employee.start ||
        salary.end !== employee.end ||
        base.start < company.start ||
        base.end > company.end
    )
        return;
    if (
        !positive(salary.regular) ||
        !(zero(salary.bonus) || positive(salary.bonus)) ||
        ![
            salary.profitShare,
            salary.exemptRegular,
            salary.exemptBonus,
            salary.contributionBase,
            salary.unpaidDays,
        ].every(zero) ||
        !positive(base.contributionBase) ||
        ![base.regular, base.bonus, base.profitShare, base.exemptRegular, base.exemptBonus, base.unpaidDays].every(zero)
    )
        return;
    const salaryDays = span(salary),
        baseDays = span(base),
        recognisedDays = employee.recognisedDays + company.recognisedDays;
    const bonus = salary.bonus ?? 0,
        dailyLimit = dailyCeiling(1996);
    // Use only the paid interval for the cap check. Do not transfer unused
    // ceiling headroom from another occupation or from uncovered service days.
    if (
        dailyLimit === null ||
        salary.regular + bonus > dailyLimit * salaryDays ||
        base.contributionBase > dailyLimit * baseDays
    )
        return;
    const scope: AssumptionScope = {
        year: 1996,
        rule: 'composed-sequential-1996-netting',
        sources: annualSourceRefs(review, 1996),
    };
    if (!preparationScopeValid(review, scope)) return;
    const decisions: MonetaryDecision[] = earnings.flatMap((e) =>
        monetaryFields.map((field) => {
            const source = { table: 'earnings' as const, page: e.page, serial: e.serial, field };
            const value = e[field];
            if (value === null || value === 0)
                return {
                    source,
                    role: value === null ? 'absent' : 'zero',
                    reason: 'No additional reported amount in this cell',
                };
            if (e === salary && field === 'regular')
                return { source, role: 'regular', reason: 'Conditional primary JENYI salary' };
            if (e === salary && field === 'bonus') return { source, role: 'bonus', reason: 'Conditional JENYI bonus' };
            if (e === base && field === 'contributionBase')
                return { source, role: 'regular', reason: 'Conditional primary JEL reported base, counted once' };
            if (field === 'paidPensionContribution')
                return {
                    source,
                    role: 'corroborating',
                    reason: 'Reported contribution only; no verified ratio or statutory deduction inferred',
                };
            return { source, role: 'unresolved', reason: 'Unexpected monetary component' };
        }),
    );
    const ledger = accountMonetaryCells(earnings, decisions);
    if (ledger.status !== 'complete') return;
    const days = salaryDays + baseDays;
    return {
        row: {
            year: 1996,
            regular: ledger.totals.regular,
            bonus: ledger.totals.bonus,
            exempt: ledger.totals.exempt,
            days,
            capAlreadyApplied: true,
        },
        trace: {
            salary: salary.regular,
            bonus,
            reportedBase: base.contributionBase,
            salaryDays,
            baseDays,
            recognisedDays,
            uncoveredDays: recognisedDays - days,
            dailyLimit,
            salaryCeiling: salaryDays * dailyLimit,
            baseCeiling: baseDays * dailyLimit,
            monetaryCells: ledger.cells,
        },
        scopes: [scope],
    };
}
