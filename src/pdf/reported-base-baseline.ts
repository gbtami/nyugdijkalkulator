import { earlyAggregateCeiling } from './early-baseline.js';
import { disjointYearServiceAvailable } from './service-reconciliation.js';
import { dailyCeiling, employeeRate } from '../historical.js';
import {
    assumed2020H1MandateRateTenths,
    ordinaryRegimeForYear,
    type OrdinaryIncomeKind,
} from '../ordinary-insured-contributions.js';
import type { PensionRow } from '../pension.js';
import type { AnnualReview, RegistryReview, ReviewCode } from './annual-review.js';
import type { CategoryHint } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';

const DAY = 86400000;
const supported = (category: CategoryHint | undefined, year: number) =>
    category === 'company-member' ||
    category === 'primary-company-member' ||
    category === 'contractor' ||
    (category === 'self-employed' && year >= 1992 && year <= 2012);
const allowedIssues: readonly ReviewCode[] = [
    'insured-income-regime',
    'self-employed',
    'contribution-base',
    'missing-earnings',
    'partial-document-year',
    'early-ceiling',
];
export interface ReportedBaseTrace {
    reportedBase: number;
    rate: number;
    /** Aggregate scenario check, not evidence that the source was capped. */
    ceiling?: { dailyLimit: number; days: number; amount: number };
    earlyCeiling?: { amount: number; periods: readonly { label: string; amount: number; reportedBase?: number }[] };
    sources: readonly {
        page: number;
        serial: number;
        category: CategoryHint | undefined;
        base: number;
        start: string;
        end: string;
        standardRate: number | null;
    }[];
}

/** A simplified scenario for a positive, unmixed reported pension base in
 * a matched, non-overlapping insured period. Historical standard
 * nonemployee rates are informational; the baseline uses the ordinary
 * annual rate explicitly. Regular is the engine's taxable annual input bucket,
 * not a reclassification of the source as wages. No actual contribution or
 * payment-date reconstruction, and no inferred reviewed regime confirmation. */
export function reportedBaseBaseline(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: ReportedBaseTrace } | undefined {
    const { year, issues } = entry;
    // The simplified annual scenario is not a verified historical regime.
    // Before 1997 allow explicit JEL or the isolated sole-proprietor scenario
    // from March 1992; never select a primary occupation from overlaps.
    // Generic sole proprietors are restricted to pre-KATA capped years.
    if (
        year < 1989 ||
        year > 2026 ||
        !issues.includes('contribution-base') ||
        issues.some((i) => !allowedIssues.includes(i))
    )
        return;
    const dailyLimit = year <= 1993 ? null : dailyCeiling(year);
    if (!review.coverage || review.layoutIssues.length || !disjointYearServiceAvailable(review, year)) return;
    const { earnings, insurance } = sourceRecordsForYear(review, year);
    if (
        !earnings.length ||
        earnings.length !== entry.sources.length ||
        !insurance.length ||
        insurance.length !== entry.insuranceSources.length
    )
        return;
    // Do not infer the tax regime, mix sole-proprietor and other income, or
    // resolve concurrent occupations. Only a sole-proprietor-only year qualifies.
    const sole = [...earnings, ...insurance].some((r) => r.category === 'self-employed');
    if (sole && [...earnings, ...insurance].some((r) => r.category !== 'self-employed')) return;
    // Early JEL and pre-1997 sole-proprietor scenarios have monthly limits.
    // Do not infer identity or transfer headroom between multiple insurance
    // intervals. Split earnings within one interval are OK.
    if ((year < 1992 || (sole && year < 1997)) && insurance.length !== 1) return;
    const rangeStart = Date.UTC(year, 0, 1),
        rangeEnd = Math.min(Date.UTC(year + 1, 0, 1), Date.parse(review.start));
    const insured = new Map<number, CategoryHint>();
    for (const r of insurance) {
        if (
            !supported(r.category, year) ||
            (year < 1997 &&
                r.category !== 'company-member' &&
                r.category !== 'primary-company-member' &&
                r.category !== 'self-employed')
        )
            return;
        const a = Date.parse(r.start),
            b = Date.parse(r.end);
        if (!Number.isFinite(a) || !Number.isFinite(b) || b < a || r.recognisedDays !== (b - a) / DAY + 1) return;
        for (let d = Math.max(a, rangeStart); d <= Math.min(b, rangeEnd - DAY); d += DAY) {
            if (insured.has(d)) return;
            insured.set(d, r.category!);
        }
    }
    const paid = new Set<number>();
    let reportedBase = 0,
        early1992Base = 0;
    const march1992 = Date.UTC(1992, 2, 1);
    const sources: ReportedBaseTrace['sources'][number][] = [];
    for (const r of earnings) {
        if (
            !supported(r.category, year) ||
            (year < 1997 && r.category !== 'primary-company-member' && r.category !== 'self-employed') ||
            r.contributionBase === null ||
            !Number.isSafeInteger(r.contributionBase) ||
            r.contributionBase <= 0 ||
            r.contributionBase > 1e12 ||
            [r.regular, r.bonus, r.profitShare, r.exemptRegular, r.exemptBonus, r.unpaidDays].some(
                (v) => v !== null && v !== 0,
            )
        )
            return;
        const a = Date.parse(r.start),
            b = Date.parse(r.end);
        if (!Number.isFinite(a) || !Number.isFinite(b) || a < rangeStart || b >= rangeEnd || b < a) return;
        // Company members already had a ceiling before March 1992.
        // Never allocate an unsplit source across the transition.
        if (year === 1989 && a < Date.UTC(1989, 6, 1)) return;
        if (year === 1992) {
            if (sole && a < march1992) return;
            if (a < march1992 && b >= march1992) return;
            if (b < march1992) early1992Base += r.contributionBase;
        }
        let standardRate: number | null;
        if (year === 2020) {
            // Record dates are not payment dates. For a straddling mandate the
            // annual base is usable, but its allocation is unknown. Never prorate.
            standardRate =
                r.category !== 'contractor'
                    ? 18.5
                    : r.end < '2020-07-01'
                      ? assumed2020H1MandateRateTenths / 10
                      : r.start >= '2020-07-01'
                        ? 18.5
                        : null;
        } else {
            const kind: OrdinaryIncomeKind =
                year < 1997
                    ? sole
                        ? 'primary-sole-proprietor'
                        : 'primary-company-member'
                    : year >= 2021
                      ? 'standard-unified-insured'
                      : r.category === 'contractor'
                        ? 'standard-insured-mandate'
                        : 'standard-entrepreneur';
            const regime = ordinaryRegimeForYear(year, kind);
            const fullYear = regime?.from === `${year}-01-01` && regime.to === `${year}-12-31`;
            if (year >= 2013 && (!fullYear || (year >= 2021 && regime.rateTenths !== employeeRate(year) * 10))) return;
            // In capped years the simplified method is independent of the historical
            // category-specific rate. Do not extrapolate a partially audited window.
            standardRate = fullYear ? regime.rateTenths / 10 : null;
        }
        for (let d = a; d <= b; d += DAY) {
            const category = insured.get(d);
            if (
                paid.has(d) ||
                !(category === r.category || (r.category === 'primary-company-member' && category === 'company-member'))
            )
                return;
            paid.add(d);
        }
        reportedBase += r.contributionBase;
        sources.push({
            page: r.page,
            serial: r.serial,
            category: r.category,
            base: r.contributionBase,
            start: r.start,
            end: r.end,
            standardRate,
        });
    }
    // Every recognised insurance day must be accounted for. A missing record
    // or unmatched period is not presumed to have zero income.
    if (!paid.size || paid.size !== insured.size || reportedBase > 1e12) return;
    let earlyCeiling: ReportedBaseTrace['earlyCeiling'];
    if (sole && year < 1997) {
        // T. 103/D and the 1992 transitional limit are not JEL/employee rules.
        // In 1994–96 an exact single partial-period base may fit a conservative
        // intersection of the monthly and daily limits (73/1995 AB, II.3/III.2).
        // No allocation of the reported amount across months is inferred.
        let months = 0,
            partialDays = 0;
        for (let m = 0; m < 12; m++) {
            const a = Date.UTC(year, m, 1),
                b = Date.UTC(year, m + 1, 1);
            let count = 0;
            for (let d = a; d < b; d += DAY) if (paid.has(d)) count++;
            if (count && count !== (b - a) / DAY) {
                if (
                    year < 1994 ||
                    earnings.length !== 1 ||
                    earnings[0]!.start !== insurance[0]!.start ||
                    earnings[0]!.end !== insurance[0]!.end
                )
                    return;
                partialDays += count;
            } else if (count) months++;
        }
        const monthly = year === 1992 ? 48000 : 75000;
        const amount = Math.min(900000, monthly * months + 2500 * partialDays);
        if (reportedBase > amount) return;
        // Also satisfy the general simplified ceiling (1993 hybrid or later
        // daily limit). This is a conservative intersection, not a payroll cap
        // reconstruction; February can have a lower general daily limit.
        if (year === 1993) {
            const limit = earlyAggregateCeiling(year, paid);
            if (!limit || limit.ceiling === null || reportedBase > limit.ceiling) return;
        }
        earlyCeiling = {
            amount,
            periods: [
                {
                    label: `${months} teljes hónap × ${year === 1992 ? '48 000' : '75 000'} Ft${partialDays ? ` + ${partialDays} tört havi nap × 2 500 Ft` : ''} (egyéni vállalkozó)`,
                    amount,
                    reportedBase,
                },
            ],
        };
    } else if (year < 1992) {
        // Historical company-member ceiling, not the general employee ceiling.
        // Only whole paid months are supported; no reconstruction of partial
        // membership or excluded benefit days. Preserve the reported base.
        let months = 0;
        for (let m = 0; m < 12; m++) {
            const a = Date.UTC(year, m, 1),
                b = Date.UTC(year, m + 1, 1);
            let count = 0;
            for (let d = a; d < b; d += DAY) if (paid.has(d)) count++;
            if (count && count !== (b - a) / DAY) return;
            if (count) months++;
        }
        const amount = 20000 * months;
        if (reportedBase > amount) return;
        earlyCeiling = { amount, periods: [{ label: `${months} teljes hónap × 20 000 Ft`, amount, reportedBase }] };
    } else if (year === 1992 || year === 1993) {
        const limit = earlyAggregateCeiling(year, paid);
        if (!limit) return;
        if (year === 1992) {
            let months = 0;
            for (let m = 0; m < 2; m++) {
                const a = Date.UTC(year, m, 1),
                    b = Date.UTC(year, m + 1, 1);
                let count = 0;
                for (let d = a; d < b; d += DAY) if (paid.has(d)) count++;
                if (count && count !== (b - a) / DAY) return;
                if (count) months++;
            }
            const first = 20000 * months,
                second = limit.ceiling ?? 0;
            if (early1992Base > first || reportedBase - early1992Base > second) return;
            earlyCeiling = {
                amount: first + second,
                periods: [
                    { label: 'január–február', amount: first, reportedBase: early1992Base },
                    { label: 'március–december', amount: second, reportedBase: reportedBase - early1992Base },
                ],
            };
        } else {
            if (limit.ceiling === null || reportedBase > limit.ceiling) return;
            earlyCeiling = {
                amount: limit.ceiling,
                periods: [
                    { label: 'január–február', amount: 75000 * limit.cappedPeriodMonths },
                    { label: 'március–december', amount: 2500 * limit.dailyPeriodDays },
                ],
            };
        }
    }
    const ceiling = dailyLimit === null ? undefined : { dailyLimit, days: paid.size, amount: dailyLimit * paid.size };
    // Use the reported amount unchanged only if it fits the aggregate pension
    // ceiling. The generic PDF field does not prove that payroll capped it.
    // No clipping, reconstruction from actual contributions or per-row caps.
    if (ceiling && reportedBase > ceiling.amount) return;
    return {
        row: {
            year,
            regular: reportedBase,
            bonus: 0,
            exempt: 0,
            days: paid.size,
            ...(ceiling || earlyCeiling ? { capAlreadyApplied: true } : {}),
        },
        trace: {
            reportedBase,
            rate: employeeRate(year),
            sources,
            ...(ceiling ? { ceiling } : {}),
            ...(earlyCeiling ? { earlyCeiling } : {}),
        },
    };
}
