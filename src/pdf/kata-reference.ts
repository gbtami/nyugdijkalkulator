import { netEarnings } from '../net-earnings.js';
import { proportionalPeriodService } from './proportional-service.js';

// Research reference only. Never infer a tax regime, tier or paid month from
// a generic entrepreneur record or the amount alone. See docs/KATA.md.
const monthlyBases = [
    ['2013-01', 81300, null],
    ['2014-01', 81300, 136250],
    ['2017-01', 90000, 150000],
    ['2018-01', 94400, 158400],
    ['2019-07', 98100, 164000],
    ['2020-07', 102000, 170000],
    ['2022-01', 108000, 179000],
    ['2022-09', 108000, null],
] as const;

/** A published monthly benefit-base reference, not a payroll calculation. */
export function kataMonthlyReference(year: number, month: number, tier: 'standard' | 'higher'): number | undefined {
    if (
        !Number.isInteger(year) ||
        year < 2013 ||
        year > 2026 ||
        !Number.isInteger(month) ||
        month < 1 ||
        month > 12 ||
        !['standard', 'higher'].includes(tier)
    )
        return;
    const key = `${year}-${String(month).padStart(2, '0')}`;
    const row = [...monthlyBases].reverse().find(([start]) => start <= key);
    return row?.[tier === 'standard' ? 1 : 2] ?? undefined;
}

/** Diagnostic only: a full calendar year with a known, unchanged tier and
 * every month recognised. No inference of eligibility or actual payments.
 * Do not use for the 2022 higher-tier transition or partial years. */
export function kataFullYearReference(year: number, tier: 'standard' | 'higher') {
    let gross = 0;
    for (let m = 1; m <= 12; m++) {
        const base = kataMonthlyReference(year, m, tier);
        if (base === undefined) return;
        gross += base;
    }
    return proportionalPeriodService(`${year}-01-01`, `${year}-12-31`, gross);
}

/** Research-only MÁK-method netting for a complete, explicitly supplied
 * synthetic KATA year. The guide enters the statutory benefit base as regular
 * gross. This does not resolve detailed KATA contribution treatment or PDF
 * field semantics. Never call from automatic preparation. */
export function kataFullYearBaselineNetting(year: number, tier: 'standard' | 'higher') {
    const service = kataFullYearReference(year, tier);
    if (!service) return;
    const earnings = netEarnings({ year, regular: service.gross, bonus: 0, exempt: 0, days: service.insuredDays });
    return { service, earnings };
}

interface KataEarningPeriod {
    start: string;
    end: string;
}
interface KataReportedMonth {
    month: number;
    tier: 'standard' | 'higher';
    base: number;
}

/** Research-only comparison for a single KATA-only calendar year (or part).
 * Caller supplies independently confirmed, fully recognised earning intervals
 * and reported benefit bases per month. No other service or earnings, no
 * sickness/benefit-only days, no overlapping relationships. Gaps contribute
 * neither earnings nor service. A full reference base in a partial month is
 * accepted only as an explicit input, never inferred from paid tax or dates.
 * Does not establish legal treatment of partial bases or disputed groupings. */
export function kataReportedYearReference(
    year: number,
    periods: readonly KataEarningPeriod[],
    months: readonly KataReportedMonth[],
) {
    if (
        !Number.isInteger(year) ||
        year < 2013 ||
        year > 2026 ||
        !periods.length ||
        !months.length ||
        months.length > 12
    )
        return;
    const DAY = 86400000,
        first = Date.UTC(year, 0, 1),
        next = Date.UTC(year + 1, 0, 1);
    const days = new Set<number>(),
        activeMonths = new Set<number>();
    const date = (d: string) => {
        const n = Date.parse(d);
        return Number.isFinite(n) && n >= first && n < next && new Date(n).toISOString().slice(0, 10) === d
            ? n
            : undefined;
    };
    for (const period of periods) {
        const a = date(period.start),
            b = date(period.end);
        if (a === undefined || b === undefined || a > b) return;
        for (let d = a; d <= b; d += DAY) {
            if (days.has(d)) return;
            days.add(d);
            activeMonths.add(new Date(d).getUTCMonth() + 1);
        }
    }
    const seen = new Set<number>();
    let gross = 0;
    for (const { month, tier, base } of months) {
        const reference = kataMonthlyReference(year, month, tier);
        if (reference === undefined || base !== reference || seen.has(month) || !activeMonths.has(month)) return;
        seen.add(month);
        gross += base;
    }
    if (seen.size !== activeMonths.size) return;
    // Use one annual reference and round once. Non-earning gaps are excluded
    // arithmetically via the existing non-recognised-day parameter; this does
    // not classify those gaps as employee unpaid leave.
    const start = Math.min(...days),
        end = Math.max(...days),
        gaps: KataEarningPeriod[] = [];
    const iso = (d: number) => new Date(d).toISOString().slice(0, 10);
    for (let d = start; d <= end; d += DAY) {
        if (days.has(d)) continue;
        const a = d;
        while (d + DAY <= end && !days.has(d + DAY)) d += DAY;
        gaps.push({ start: iso(a), end: iso(d) });
    }
    const service = proportionalPeriodService(iso(start), iso(end), gross, [], gaps);
    if (!service || service.insuredDays !== days.size) return;
    return { service, divisorDays: days.size, reportedMonths: seen.size };
}
