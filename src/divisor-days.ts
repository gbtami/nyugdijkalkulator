/** Vhr 16(1),(3): calendar days with qualifying earnings in every active
 * insured relationship. Inputs must already be legally classified and complete.
 * This is neither service time nor contribution-ceiling days. */
export interface CalendarInterval {
    start: string;
    end: string;
}
export interface ReviewedEarningRelationship {
    insurance: CalendarInterval;
    earnings: readonly CalendarInterval[];
}
const DAY = 86_400_000;
function ordinal(date: string): number {
    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date
    )
        throw RangeError('Invalid calendar date');
    return Date.parse(date) / DAY;
}
export function reviewedDivisorDays(
    year: number,
    period: CalendarInterval,
    relationships: readonly ReviewedEarningRelationship[],
) {
    if (!Number.isInteger(year) || year < 1997 || year > 2026 || !relationships.length || relationships.length > 5000)
        throw RangeError('Unsupported divisor scope');
    const from = ordinal(period.start),
        to = ordinal(period.end);
    if (from > to || period.start < `${year}-01-01` || period.end > `${year}-12-31`)
        throw RangeError('Invalid annual interval');
    if (relationships.reduce((n, r) => n + r.earnings.length, 0) > 5000) throw RangeError('Earning interval limit');
    const active = new Uint16Array(to - from + 1),
        earning = new Uint16Array(to - from + 1);
    for (const r of relationships) {
        const a = ordinal(r.insurance.start),
            b = ordinal(r.insurance.end);
        if (a < from || b > to || a > b || r.earnings.length > 5000)
            throw RangeError('Insurance outside annual interval');
        const paid = new Uint8Array(to - from + 1);
        for (const e of r.earnings) {
            const c = ordinal(e.start),
                d = ordinal(e.end);
            if (c < a || d > b || c > d) throw RangeError('Earnings outside insurance');
            for (let i = c - from; i <= d - from; i++) paid[i] = 1;
        }
        for (let i = a - from; i <= b - from; i++) {
            active[i]!++;
            earning[i]! += paid[i]!;
        }
    }
    let days = 0,
        insuredDays = 0,
        concurrentDays = 0,
        excludedDays = 0;
    for (let i = 0; i < active.length; i++) {
        if (!active[i]) continue;
        insuredDays++;
        if (active[i]! > 1) concurrentDays++;
        if (active[i] === earning[i]) days++;
        else excludedDays++;
    }
    return { days, insuredDays, concurrentDays, excludedDays };
}
