import { disjointYearServiceAvailable } from './service-reconciliation.js';
import { earlyAggregateCeiling } from './early-baseline.js';
import { dailyCeiling, employeeRate } from '../historical.js';
import type { PensionRow } from '../pension.js';
import type { AnnualReview, RegistryReview, ReviewCode } from './annual-review.js';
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

const DAY = 86400000;
const allowedIssues: readonly ReviewCode[] = [
    'insured-income-regime',
    'missing-earnings',
    'partial-document-year',
    'early-ceiling',
];
export interface JenyiBaselineTrace {
    sources: readonly {
        page: number;
        serial: number;
        start: string;
        end: string;
        regular: number;
        bonus: number | null;
        category: string;
    }[];
    dailyLimit: number | null;
    earlyLimit?: {
        cappedPeriodMonths: number;
        dailyPeriodDays: number;
        uncappedEarnings: number;
        partialMonthDays?: number;
        partialMonthCeiling?: number;
    };
    ceiling: number;
    rate: number;
    assumedSicknessDays?: number;
    recognisedDays?: number;
    monetaryCells?: readonly AccountedMonetaryCell[];
}

/** A record-only simplified scenario, not proof of primary occupation or
 * actual contributions. JENYI is a reporting form, not a payroll regime.
 * Require complete, disjoint salary-shaped records and employee insurance. */
export function jenyiBaseline(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: JenyiBaselineTrace } | undefined {
    const { year, issues } = entry;
    if (
        year < 1992 ||
        year > 1996 ||
        !issues.includes('insured-income-regime') ||
        issues.some((i) => !allowedIssues.includes(i))
    )
        return;
    if (!review.coverage || review.layoutIssues.length || !disjointYearServiceAvailable(review, year)) return;
    const { earnings, insurance } = sourceRecordsForYear(review, year);
    if (
        !earnings.length ||
        earnings.length !== entry.sources.length ||
        !insurance.length ||
        insurance.length !== entry.insuranceSources.length
    )
        return;
    const from = Date.UTC(year, 0, 1),
        until = Math.min(Date.UTC(year + 1, 0, 1), Date.parse(review.start));
    const insured = new Set<number>(),
        paid = new Set<number>();
    for (const r of insurance) {
        const a = Date.parse(r.start),
            b = Date.parse(r.end);
        if (
            r.category !== 'employee' ||
            !Number.isFinite(a) ||
            !Number.isFinite(b) ||
            b < a ||
            r.recognisedDays !== (b - a) / DAY + 1
        )
            return;
        for (let d = Math.max(a, from); d <= Math.min(b, until - DAY); d += DAY) {
            if (insured.has(d)) return;
            insured.add(d);
        }
    }
    const amount = (n: number | null): n is number => n !== null && Number.isSafeInteger(n) && n >= 0 && n <= 1e12;
    let regular = 0,
        bonus = 0,
        uncappedEarnings = 0;
    const march = Date.UTC(1992, 2, 1);
    const sources: JenyiBaselineTrace['sources'][number][] = [];
    for (const r of earnings) {
        const a = Date.parse(r.start),
            b = Date.parse(r.end);
        const uncapped = year === 1992 && r.category === 'employee' && b < march;
        const jenyi = r.category === 'mixed-insured' && (year !== 1992 || a >= march);
        if (
            (!uncapped && !jenyi) ||
            !Number.isFinite(a) ||
            !Number.isFinite(b) ||
            a < from ||
            b >= until ||
            b < a ||
            !amount(r.regular) ||
            (r.bonus !== null && !amount(r.bonus)) ||
            !(r.regular + (r.bonus ?? 0)) ||
            [r.contributionBase, r.profitShare, r.exemptRegular, r.exemptBonus, r.unpaidDays].some(
                (v) => v !== null && v !== 0,
            )
        )
            return;
        for (let d = a; d <= b; d += DAY) {
            if (!insured.has(d) || paid.has(d)) return;
            paid.add(d);
        }
        regular += r.regular;
        bonus += r.bonus ?? 0;
        if (uncapped) uncappedEarnings += r.regular + (r.bonus ?? 0);
        sources.push({
            page: r.page,
            serial: r.serial,
            start: r.start,
            end: r.end,
            regular: r.regular,
            bonus: r.bonus,
            category: uncapped ? 'employee' : 'mixed-insured',
        });
    }
    if (
        !paid.size ||
        paid.size !== insured.size ||
        regular > 1e12 ||
        bonus > 1e12 ||
        !sources.some((s) => s.category === 'mixed-insured')
    )
        return;
    const early = year === 1992 || year === 1993 ? earlyAggregateCeiling(year, paid) : undefined;
    const dailyLimit = year <= 1993 ? null : dailyCeiling(year);
    const ceiling = year <= 1993 ? early?.ceiling : dailyLimit === null ? null : dailyLimit * paid.size;
    if (ceiling === null || ceiling === undefined) return;
    // Preserve the reported regular/bonus split. Do not allocate an excess
    // between them, infer missed pay periods or reconstruct actual deductions.
    if (regular + bonus - uncappedEarnings > ceiling) return;
    return {
        row: { year, regular, bonus, exempt: 0, days: paid.size, capAlreadyApplied: true },
        trace: {
            sources,
            dailyLimit,
            ceiling,
            rate: employeeRate(year),
            ...(early
                ? {
                      earlyLimit: {
                          cappedPeriodMonths: early.cappedPeriodMonths,
                          dailyPeriodDays: early.dailyPeriodDays,
                          uncappedEarnings,
                      },
                  }
                : {}),
        },
    };
}

/** Opt-in 1993 salary-shaped JENYI with explicit ordinary sickness days.
 * Retain fully recognised insurance; screen unchanged earnings against the
 * existing hybrid aggregate ceiling, without inventing monthly allocations. */
export function composedJenyiSicknessPreparation(
    review: RegistryReview,
    entry: AnnualReview,
    onFailure?: (reason: string) => void,
): { row: PensionRow; trace: JenyiBaselineTrace; scopes: AssumptionScope[] } | undefined {
    const fail = (reason: string) => {
        onFailure?.(reason);
        return undefined;
    };
    const allowed: readonly ReviewCode[] = [
        'insured-income-regime',
        'missing-earnings',
        'early-ceiling',
        'unpaid-unmatched',
    ];
    if (
        entry.year !== 1993 ||
        !entry.issues.includes('insured-income-regime') ||
        !entry.issues.includes('unpaid-unmatched') ||
        entry.issues.some((i) => !allowed.includes(i)) ||
        entry.conditionalSources.length ||
        !review.coverage ||
        review.coverage.start > '1993-01-01' ||
        review.coverage.end < '1993-12-31' ||
        review.start <= '1993-12-31' ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, entry.year)
    )
        return fail('review-issues');
    const { insurance, earnings } = sourceRecordsForYear(review, 1993);
    const special = (r: import('./registry-layout.js').SourceRow) =>
        r.benefitKind ||
        r.ekhoEvidence ||
        r.kataEvidence ||
        r.agriculturalProducerEvidence ||
        r.agriculturalCooperativeEvidence ||
        r.cooperativeEvidence ||
        r.cooperativeSubtype ||
        r.casualEmploymentEvidence ||
        r.paidSickLeaveEvidence ||
        r.passiveSicknessBenefit ||
        r.accidentSicknessBenefit ||
        r.childCareSicknessBenefit ||
        r.unpaidLeave;
    const valid = (r: import('./registry-layout.js').SourceRow) =>
        [r.start, r.end].every(
            (d) => Number.isFinite(Date.parse(d)) && new Date(Date.parse(d)).toISOString().slice(0, 10) === d,
        ) && r.start <= r.end;
    const i = insurance[0];
    if (
        insurance.length !== 1 ||
        entry.insuranceSources.length !== 1 ||
        !i ||
        !valid(i) ||
        special(i) ||
        i.sicknessBenefit ||
        i.category !== 'employee' ||
        i.start > '1993-01-01' ||
        i.end < '1993-12-31' ||
        i.start < review.coverage.start ||
        i.end > review.coverage.end ||
        i.recognisedDays !== (Date.parse(i.end) - Date.parse(i.start)) / DAY + 1
    )
        return fail('insurance');
    const wages = earnings.filter((r) => r.category === 'mixed-insured'),
        absences = earnings.filter((r) => r.category === 'unpaid');
    if (
        wages.length !== 1 ||
        !absences.length ||
        earnings.length !== wages.length + absences.length ||
        earnings.length !== entry.sources.length ||
        earnings.some((r) => !valid(r) || special(r) || r.start < '1993-01-01' || r.end > '1993-12-31')
    )
        return fail('source-records');
    const w = wages[0]!;
    const zero = (v: number | null) => v === null || v === 0;
    const positive = (v: number | null): v is number => v !== null && Number.isSafeInteger(v) && v > 0 && v <= 1e12;
    if (
        w.start !== '1993-01-01' ||
        w.end !== '1993-12-31' ||
        w.sicknessBenefit ||
        !positive(w.regular) ||
        (!zero(w.bonus) && !positive(w.bonus)) ||
        !positive(w.paidPensionContribution) ||
        ![w.unpaidDays, w.contributionBase, w.profitShare, w.exemptRegular, w.exemptBonus].every(zero)
    )
        return fail('wage-fields');
    const paid = new Set<number>();
    for (let d = Date.UTC(1993, 0, 1); d < Date.UTC(1994, 0, 1); d += DAY) paid.add(d);
    for (const a of absences) {
        if (
            !a.sicknessBenefit ||
            ![
                a.regular,
                a.bonus,
                a.profitShare,
                a.exemptRegular,
                a.exemptBonus,
                a.contributionBase,
                a.paidPensionContribution,
            ].every(zero) ||
            a.unpaidDays !== (Date.parse(a.end) - Date.parse(a.start)) / DAY + 1
        )
            return fail('sickness-fields-or-count');
        for (let d = Date.parse(a.start); d <= Date.parse(a.end); d += DAY)
            if (!paid.delete(d)) return fail('sickness-overlap');
    }
    if (!paid.size) return fail('no-paid-days');
    // Conservative aggregate screen for this opt-in scenario only.
    // Intersect the daily paid-day and reduced monthly limits; no allocation.
    let cappedPeriodMonths = 0,
        partialMonthDays = 0,
        partialMonthCeiling = 0,
        dailyPeriodDays = 0;
    for (let m = 0; m < 2; m++) {
        const a = Date.UTC(1993, m, 1),
            b = Date.UTC(1993, m + 1, 1),
            length = (b - a) / DAY;
        let count = 0;
        for (let d = a; d < b; d += DAY) if (paid.has(d)) count++;
        if (count === length) cappedPeriodMonths++;
        else if (count > 0) {
            partialMonthDays += count;
            partialMonthCeiling += Math.max(0, Math.min(2500 * count, 75000 - 2500 * (length - count)));
        }
    }
    for (const d of paid) if (d >= Date.UTC(1993, 2, 1)) dailyPeriodDays++;
    const limit = {
        ceiling: 75000 * cappedPeriodMonths + partialMonthCeiling + 2500 * dailyPeriodDays,
        cappedPeriodMonths,
        dailyPeriodDays,
    };
    if (w.regular + (w.bonus ?? 0) > limit.ceiling) return fail('aggregate-ceiling');
    const scope: AssumptionScope = {
        year: 1993,
        rule: 'composed-jenyi-sickness-netting',
        sources: annualSourceRefs(review, 1993),
    };
    if (!preparationScopeValid(review, scope)) return fail('invalid-source-scope');
    const decisions: MonetaryDecision[] = earnings.flatMap((e) =>
        monetaryFields.map((field) => {
            const source = { table: 'earnings' as const, page: e.page, serial: e.serial, field },
                value = e[field];
            if (value === null || value === 0)
                return {
                    source,
                    role: value === null ? 'absent' : 'zero',
                    reason: 'No additional reported amount; sickness rows establish days only',
                };
            if (e === w && field === 'regular')
                return { source, role: 'regular', reason: 'Conditional primary-occupation wage' };
            if (e === w && field === 'bonus')
                return { source, role: 'bonus', reason: 'Conditional primary-occupation bonus' };
            if (e === w && field === 'paidPensionContribution')
                return {
                    source,
                    role: 'corroborating',
                    reason: 'Reported contribution only; no statutory deduction inferred',
                };
            return { source, role: 'unresolved', reason: 'Unexpected monetary component' };
        }),
    );
    const ledger = accountMonetaryCells(earnings, decisions);
    if (ledger.status !== 'complete') return fail('monetary-accounting');
    return {
        row: {
            year: 1993,
            regular: ledger.totals.regular,
            bonus: ledger.totals.bonus,
            exempt: 0,
            days: paid.size,
            capAlreadyApplied: true,
        },
        trace: {
            sources: [
                {
                    page: w.page,
                    serial: w.serial,
                    start: w.start,
                    end: w.end,
                    regular: w.regular,
                    bonus: w.bonus,
                    category: 'mixed-insured',
                },
            ],
            dailyLimit: null,
            earlyLimit: {
                cappedPeriodMonths: limit.cappedPeriodMonths,
                dailyPeriodDays: limit.dailyPeriodDays,
                uncappedEarnings: 0,
                ...(partialMonthDays ? { partialMonthDays, partialMonthCeiling } : {}),
            },
            ceiling: limit.ceiling,
            rate: employeeRate(1993),
            assumedSicknessDays: 365 - paid.size,
            recognisedDays: 365,
            monetaryCells: ledger.cells,
        },
        scopes: [scope],
    };
}
