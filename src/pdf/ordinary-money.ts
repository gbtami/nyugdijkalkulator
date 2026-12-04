import type { CalendarInterval } from '../divisor-days.js';
import { earlyAggregateCeiling } from './early-baseline.js';
import { dailyCeiling, minimumWage, yearDays } from '../historical.js';
import type { EarningsRow } from './registry-layout.js';
import { emptyOrZero, positiveMoney, withinCalendarYear, inclusiveSpan } from './preparation-evidence.js';
import { accountMonetaryCells, monetaryFields, type MonetaryDecision } from './preparation-contracts.js';
const yearOf = (s: string) => Number(s.slice(0, 4));
// Phase 82: the two explicitly contribution-liable tax-exempt columns
// share one pension-netting component for ordinary 1988–90 wages. A
// standalone award is not evidence of additional paid calendar days.
export const supportedExemptBonus = (year: number, r: EarningsRow) =>
    year >= 1988 &&
    year <= 1990 &&
    r.category === 'employee' &&
    r.regular !== null &&
    Number.isSafeInteger(r.regular) &&
    r.regular > 0 &&
    r.exemptBonus !== null &&
    Number.isSafeInteger(r.exemptBonus) &&
    r.exemptBonus > 0;
export const unresolvedExemptBonus = (year: number, r: EarningsRow) =>
    r.exemptBonus !== null && r.exemptBonus !== 0 && !supportedExemptBonus(year, r);
export const exemptGross = (year: number, r: EarningsRow) =>
    (r.exemptRegular ?? 0) + (supportedExemptBonus(year, r) ? r.exemptBonus! : 0);
// MÁK groups taxable year-end profit sharing with nonregular earnings.
// Restrict this source-column assumption to ordinary wages before the ceiling.
export const supportedProfitShare = (year: number, r: EarningsRow) =>
    year >= 1988 &&
    year <= 1991 &&
    yearOf(r.start) === year &&
    yearOf(r.end) === year &&
    r.category === 'employee' &&
    r.regular !== null &&
    Number.isSafeInteger(r.regular) &&
    r.regular > 0 &&
    r.profitShare !== null &&
    Number.isSafeInteger(r.profitShare) &&
    r.profitShare > 0;
export const unresolvedProfitShare = (year: number, r: EarningsRow) =>
    r.profitShare !== null && r.profitShare !== 0 && !supportedProfitShare(year, r);
export const bonusGross = (year: number, r: EarningsRow) =>
    (r.bonus ?? 0) + (supportedProfitShare(year, r) ? r.profitShare! : 0);

/** Ordinary gross-cell accounting after the caller establishes record ownership
 * and eligible dates. The daily-ceiling regime consumes the same gross
 * components; the ceiling check is independent of the ledger. */
export function ordinaryGrossAccounting(year: number, wage: EarningsRow, absences: readonly EarningsRow[]) {
    const early = year >= 1988 && year <= 1991,
        ordinaryLater = year >= 1992 && year <= 2026;
    if (
        (!early && !ordinaryLater) ||
        wage.category !== 'employee' ||
        !positiveMoney(wage.regular) ||
        !emptyOrZero(wage.contributionBase) ||
        unresolvedProfitShare(year, wage) ||
        unresolvedExemptBonus(year, wage) ||
        (year > 1990 && !emptyOrZero(wage.exemptRegular)) ||
        absences.some((a) => monetaryFields.some((f) => !emptyOrZero(a[f])))
    )
        return;
    const rows = [wage, ...absences];
    const decisions: MonetaryDecision[] = rows.flatMap((r) =>
        monetaryFields.map((field) => ({
            source: { table: 'earnings', page: r.page, serial: r.serial, field },
            role:
                r[field] === null
                    ? 'absent'
                    : r[field] === 0
                      ? 'zero'
                      : field === 'regular'
                        ? 'regular'
                        : field === 'bonus' || field === 'profitShare'
                          ? 'bonus'
                          : field === 'exemptRegular' || field === 'exemptBonus'
                            ? 'exempt'
                            : 'corroborating',
            reason:
                r[field] === null
                    ? 'Irrelevant blank field in matched ordinary source'
                    : r[field] === 0
                      ? 'Explicit zero'
                      : field === 'paidPensionContribution'
                        ? 'Reported contribution is not an additional earning or statutory deduction'
                        : field === 'profitShare'
                          ? 'Historical taxable nonregular source-column assumption'
                          : field === 'exemptRegular' || field === 'exemptBonus'
                            ? 'Historical explicitly tax-exempt contribution-liable source column'
                            : 'Reported ordinary earnings component',
        })),
    );
    const ledger = accountMonetaryCells(rows, decisions);
    return ledger.status === 'complete' ? ledger : undefined;
}

/** Conditional ordinary annual ceiling check, not an allocation of gross above
 * a cap. The caller must establish disjoint ordinary coverage, all earnings and
 * non-contributory days. Under that assumption, use the number of contributing
 * calendar days independently of divisor and service computations. */
export function ordinaryDailyCeiling(year: number, calendarDays: number, nonContributoryDays: number, gross: number) {
    if (
        !Number.isInteger(year) ||
        year < 1994 ||
        year > 2012 ||
        !Number.isInteger(calendarDays) ||
        calendarDays < 1 ||
        calendarDays > yearDays(year) ||
        !Number.isInteger(nonContributoryDays) ||
        nonContributoryDays < 0 ||
        nonContributoryDays >= calendarDays ||
        !positiveMoney(gross)
    )
        return;
    const dailyLimit = dailyCeiling(year);
    if (dailyLimit === null) return;
    const ceilingDays = calendarDays - nonContributoryDays,
        ceiling = dailyLimit * ceilingDays;
    return { dailyLimit, ceilingDays, ceiling, withinCeiling: gross <= ceiling };
}

/** One matched component supplies its paid-day evidence and gross without
 * assigning money to individual months or inventing count-only dates. */
export interface TransitionCeilingComponent {
    period: CalendarInterval;
    exactAbsences: readonly CalendarInterval[];
    countOnlyDays: number;
    gross: number;
}
export interface TransitionAllocationBucket {
    period: string;
    ceiling: number;
    possibleGross: number;
}
function transitionComponentEvidence(
    year: 1992 | 1993,
    { period, exactAbsences, countOnlyDays, gross }: TransitionCeilingComponent,
) {
    const march = `${year}-03-01`,
        DAY = 86400000;
    if (
        (year !== 1992 && year !== 1993) ||
        !withinCalendarYear(period, year) ||
        !positiveMoney(gross) ||
        !Number.isSafeInteger(countOnlyDays) ||
        countOnlyDays < 0 ||
        exactAbsences.some((a) => !withinCalendarYear(a, year) || a.start < period.start || a.end > period.end) ||
        (countOnlyDays && exactAbsences.length)
    )
        return;
    const paid = new Set<number>();
    for (let d = Date.parse(period.start); d <= Date.parse(period.end); d += DAY) paid.add(d);
    for (const a of exactAbsences)
        for (let d = Date.parse(a.start); d <= Date.parse(a.end); d += DAY) if (!paid.delete(d)) return;
    if (countOnlyDays >= paid.size) return;
    if (countOnlyDays && !(year === 1992 && period.end < march) && !(year === 1993 && period.start >= march)) return;
    // Retain the complete capped month requirement per relationship: combining
    // two partial contracts cannot establish the historical withholding rule.
    const limit = earlyAggregateCeiling(year, paid);
    if (!limit) return;
    const months = new Set<string>();
    for (const d of paid) {
        const date = new Date(d).toISOString().slice(0, 10);
        if (year === 1992 ? date >= march : date < march) months.add(date.slice(0, 7));
    }
    return { months, dailyPeriodDays: limit.dailyPeriodDays - (year === 1993 ? countOnlyDays : 0), gross };
}

/** Shared early ceiling screen for disjoint ordinary components. Each month
 * receives an upper bound from every source that might contribute to it;
 * March–December 1993 is one daily pool. A crossing source can contribute
 * its entire gross to either bucket, but its money enters earnings only once.
 * No partial capped month, invented payment allocation or clipping. */
export function ordinaryTransitionComposition(year: 1992 | 1993, components: readonly TransitionCeilingComponent[]) {
    if (!components.length) return;
    const ordered = [...components].sort((a, b) => a.period.start.localeCompare(b.period.start));
    if (ordered.some((c, k) => k > 0 && c.period.start <= ordered[k - 1]!.period.end)) return;
    const monthly = new Map<string, number>();
    let dailyPeriodDays = 0,
        dailyGross = 0;
    for (const component of ordered) {
        const e = transitionComponentEvidence(year, component);
        if (!e) return;
        for (const month of e.months) monthly.set(month, (monthly.get(month) ?? 0) + e.gross);
        if (e.dailyPeriodDays) {
            dailyPeriodDays += e.dailyPeriodDays;
            dailyGross += e.gross;
        }
    }
    const allocationBuckets: TransitionAllocationBucket[] = [...monthly].map(([period, possibleGross]) => ({
        period,
        ceiling: 75000,
        possibleGross,
    }));
    if (dailyPeriodDays)
        allocationBuckets.push({
            period: `${year}-03..12`,
            ceiling: 2500 * dailyPeriodDays,
            possibleGross: dailyGross,
        });
    const cappedPeriodMonths = monthly.size,
        ceiling = year === 1992 && !cappedPeriodMonths ? null : 75000 * cappedPeriodMonths + 2500 * dailyPeriodDays;
    const allocationSafeCeiling = allocationBuckets.length
        ? Math.min(...allocationBuckets.map((b) => b.ceiling))
        : null;
    return {
        ceiling,
        cappedPeriodMonths,
        dailyPeriodDays,
        allocationSafeCeiling,
        withinCeiling: allocationBuckets.every((b) => b.possibleGross <= b.ceiling),
        allocationBuckets,
    };
}

/** Same conservative screen for one ordinary source, preserving the previous
 * single-relationship trace contract. */
export function ordinaryTransitionCeiling(
    year: 1992 | 1993,
    period: CalendarInterval,
    exactAbsences: readonly CalendarInterval[],
    countOnlyDays: number,
    gross: number,
) {
    const result = ordinaryTransitionComposition(year, [{ period, exactAbsences, countOnlyDays, gross }]);
    if (result) {
        const { allocationBuckets: _, ...legacyTrace } = result;
        return legacyTrace;
    }
}

/** The September 2020 floor is monthly, not annual. For one month the
 * reconciled non-contributory day count establishes the ordinary reference
 * (Tbj 27(2)); regular pay alone can establish that no uplift is needed.
 * Across months, do not allocate aggregate money or calculate a floor.
 * A high aggregate is only a plausibility screen for an explicit no-uplift
 * assumption, not evidence that every month's floor was met. */
export function ordinaryModernFloor(period: CalendarInterval, paidDays: number, regular: number, fullService: boolean) {
    const year = Number(period.start.slice(0, 4));
    if (
        year < 2020 ||
        year > 2026 ||
        !withinCalendarYear(period, year) ||
        !positiveMoney(regular) ||
        !Number.isSafeInteger(paidDays) ||
        paidDays < 1 ||
        paidDays > (Date.parse(period.end) - Date.parse(period.start)) / 86400000 + 1
    )
        return;
    if (period.end < '2020-09-01') return { mode: 'pre-floor' as const };
    if (period.start.slice(0, 7) === period.end.slice(0, 7)) {
        // The full-month branch also makes this reusable outside absence preparation.
        const monthStart = period.start.slice(0, 7) + '-01';
        const monthDays = new Date(Date.UTC(year, Number(period.start.slice(5, 7)), 0)).getUTCDate();
        const floor = (minimumWage(monthStart) * (paidDays === monthDays ? 30 : paidDays)) / 100;
        if (regular < floor) return;
        return { mode: 'single-month-no-uplift' as const, floor };
    }
    if (fullService) return { mode: 'assumed-no-monthly-uplift' as const };
}

export interface MonthlyFloorComponent {
    month: string;
    start: string;
    end: string;
    days: number;
    reportedWage: number;
    floor: number;
    adjustment: number;
    pensionBase: number;
}
/** Tbj 27(2), 104(7): exact absence-free monthly period, ordinary non-exempt
 * employment. The caller establishes ownership and completeness of the pre-floor
 * wage. No monthly allocation, no inference of exemption or actual payment. */
export function monthlyFloorComponent(
    period: CalendarInterval,
    reportedWage: number,
): MonthlyFloorComponent | undefined {
    const year = Number(period.start.slice(0, 4));
    if (
        year < 2020 ||
        year > 2026 ||
        !withinCalendarYear(period, year) ||
        period.start.slice(0, 7) !== period.end.slice(0, 7) ||
        !positiveMoney(reportedWage)
    )
        return;
    const month = period.start.slice(0, 7),
        days = inclusiveSpan(period);
    const monthDays = new Date(Date.UTC(year, Number(month.slice(5)), 0)).getUTCDate();
    const floor = period.end < '2020-09-01' ? 0 : (minimumWage(`${month}-01`) * (days === monthDays ? 30 : days)) / 100;
    const pensionBase = Math.max(reportedWage, floor);
    return {
        month,
        start: period.start,
        end: period.end,
        days,
        reportedWage,
        floor,
        adjustment: pensionBase - reportedWage,
        pensionBase,
    };
}
