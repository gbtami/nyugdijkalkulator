import { yearDays } from './historical.js';
import type { AnnualEarnings } from './net-earnings.js';

/** 1992–93 ordinary employee records. Only complete paid months are supported
 * during the monthly-ceiling period. Incomplete or mixed capped records must
 * be independently normalised before reaching the annual engine. */
export interface EarlyCeilingPeriod {
    // 1–12: one calendar month; partial only if uncapped. 'march-december': 1993 only.
    period: number | 'march-december';
    days: number;
    regular: number;
    bonus: number;
}
export function aggregateEarlyCeilings(year: 1992 | 1993, periods: readonly EarlyCeilingPeriod[]) {
    if (year !== 1992 && year !== 1993) throw new RangeError('Expected 1992 or 1993');
    if (!periods.length) throw new RangeError('Missing periods');
    const seen = new Set<EarlyCeilingPeriod['period']>();
    let days = 0,
        regular = 0,
        bonus = 0;
    const trace = periods.map((p) => {
        const m = p.period;
        if (seen.has(m)) throw new RangeError('Duplicate ceiling period');
        seen.add(m);
        if (![p.regular, p.bonus].every((v) => Number.isSafeInteger(v) && v >= 0 && v <= 1e12))
            throw new RangeError('Invalid gross earnings');
        let ceiling: number | null;
        if (m === 'march-december') {
            if (year !== 1993 || !Number.isInteger(p.days) || p.days < 1 || p.days > 306)
                throw new RangeError('Invalid March–December period');
            ceiling = 2500 * p.days;
        } else {
            if (!Number.isInteger(m) || m < 1 || m > 12 || (year === 1993 && m > 2))
                throw new RangeError('Invalid monthly period');
            const length = new Date(Date.UTC(year, m, 0)).getUTCDate();
            ceiling = year === 1992 && m < 3 ? null : 75000;
            if (!Number.isInteger(p.days) || p.days < 1 || p.days > length)
                throw new RangeError('Invalid monthly divisor days');
            if (ceiling !== null && p.days !== length)
                throw new RangeError('Partial monthly ceiling requires verified capped earnings');
        }
        if (ceiling !== null && p.regular + p.bonus > ceiling && p.bonus)
            throw new RangeError('Mixed earnings above cap require verified allocation');
        const eligibleRegular = ceiling === null ? p.regular : Math.min(p.regular, ceiling);
        days += p.days;
        regular += eligibleRegular;
        bonus += p.bonus;
        return { ...p, ceiling, eligibleRegular };
    });
    if (days > yearDays(year)) throw new RangeError('Invalid annual day total');
    const earnings: AnnualEarnings = { year, days, regular, bonus, exempt: 0, capAlreadyApplied: true };
    return { earnings, trace };
}
