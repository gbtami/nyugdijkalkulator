import { disjointYearServiceAvailable } from './service-reconciliation.js';
import type { CalendarInterval } from '../divisor-days.js';
import type { AnnualReview, RegistryReview } from './annual-review.js';
import { sourceRecordsForYear, type SourceRecords } from './source-records.js';

export const DAY_MS = 86_400_000;
export const emptyOrZero = (v: number | null) => v === null || v === 0;
export const nonnegativeMoney = (v: number | null): v is number =>
    v !== null && Number.isSafeInteger(v) && v >= 0 && v <= 1e12;
export const positiveMoney = (v: number | null): v is number => nonnegativeMoney(v) && v > 0;
export const inclusiveSpan = (r: CalendarInterval) => (Date.parse(r.end) - Date.parse(r.start)) / DAY_MS + 1;

export function validDay(date: string): boolean {
    return (
        /^\d{4}-\d{2}-\d{2}$/u.test(date) &&
        Number.isFinite(Date.parse(date)) &&
        new Date(Date.parse(date)).toISOString().slice(0, 10) === date
    );
}
export function withinCalendarYear(r: CalendarInterval, year: number): boolean {
    return (
        Number.isInteger(year) &&
        [r.start, r.end].every((d) => d.startsWith(`${year}-`) && validDay(d)) &&
        r.start <= r.end
    );
}

/** Structural precondition for legacy scenarios requiring a complete calendar
 * year. Not proof that the authority's report contains all earnings, nor a
 * legal eligibility test. Partial years use other preparation paths. */
export function completeYearSources(
    review: RegistryReview,
    entry: AnnualReview,
    options: { clipFullyRecognisedEmployeeInsurance?: boolean } = {},
): SourceRecords | undefined {
    const { year } = entry,
        from = `${year}-01-01`,
        to = `${year}-12-31`;
    if (
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, year) ||
        entry.conditionalSources.length ||
        review.coverage.start > from ||
        review.coverage.end < to ||
        review.start <= to
    )
        return;
    const sources = sourceRecordsForYear(review, year);
    if (
        sources.insurance.length !== entry.insuranceSources.length ||
        sources.earnings.length !== entry.sources.length ||
        sources.earnings.some((r) => !withinCalendarYear(r, year))
    )
        return;
    // Opt-in research geometry only: a fully recognised ordinary relationship
    // establishes service on every day of its original interval. Never clip
    // money, partial recognition or cooperative workday units.
    const insurance = [];
    for (const r of sources.insurance) {
        if (withinCalendarYear(r, year)) {
            insurance.push(r);
            continue;
        }
        if (
            !options.clipFullyRecognisedEmployeeInsurance ||
            r.category !== 'employee' ||
            !validDay(r.start) ||
            !validDay(r.end) ||
            r.start > r.end ||
            r.start > to ||
            r.end < from ||
            r.start < review.coverage.start ||
            r.end > review.coverage.end ||
            r.end >= review.start ||
            r.recognisedDays !== inclusiveSpan(r) ||
            !emptyOrZero(r.tenHourWorkdays ?? null)
        )
            return;
        const period = { start: r.start < from ? from : r.start, end: r.end > to ? to : r.end };
        insurance.push({ ...r, ...period, recognisedDays: inclusiveSpan(period) });
    }
    return { ...sources, insurance };
}

export interface CalendarCoverage {
    insuranceDays: number;
    earningsDays: number;
    overlappingInsuranceDays: number;
    overlappingEarningsDays: number;
    uncoveredInsuranceDays: number;
    uncoveredEarningsDays: number;
}

/** Pure interval geometry, intentionally independent of employment regime,
 * money and legislation. Never equate these counts with service, ceiling or
 * divisor days. In particular Vhr 16(3) needs relationship-level evidence,
 * not merely the union of aggregate earnings dates. */
export function calendarCoverage(
    year: number,
    insurance: readonly CalendarInterval[],
    earnings: readonly CalendarInterval[],
): CalendarCoverage | undefined {
    if (!Number.isInteger(year) || year < 1000 || year > 9999 || insurance.length + earnings.length > 10_000) return;
    const from = Date.parse(`${year}-01-01`),
        n = inclusiveSpan({ start: `${year}-01-01`, end: `${year}-12-31` });
    const counts = (intervals: readonly CalendarInterval[]) => {
        const result = new Uint16Array(n);
        for (const interval of intervals) {
            if (!withinCalendarYear(interval, year)) return;
            for (
                let d = (Date.parse(interval.start) - from) / DAY_MS;
                d <= (Date.parse(interval.end) - from) / DAY_MS;
                d++
            )
                result[d]!++;
        }
        return result;
    };
    const i = counts(insurance),
        e = counts(earnings);
    if (!i || !e) return;
    const result: CalendarCoverage = {
        insuranceDays: 0,
        earningsDays: 0,
        overlappingInsuranceDays: 0,
        overlappingEarningsDays: 0,
        uncoveredInsuranceDays: 0,
        uncoveredEarningsDays: 0,
    };
    for (let d = 0; d < n; d++) {
        if (i[d]) result.insuranceDays++;
        if (e[d]) result.earningsDays++;
        if (i[d]! > 1) result.overlappingInsuranceDays++;
        if (e[d]! > 1) result.overlappingEarningsDays++;
        if (i[d] && !e[d]) result.uncoveredInsuranceDays++;
        if (e[d] && !i[d]) result.uncoveredEarningsDays++;
    }
    return result;
}
