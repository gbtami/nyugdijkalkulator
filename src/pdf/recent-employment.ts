import { minimumWage } from '../historical.js';
import type { PensionInput, PensionRow } from '../pension.js';
import { wholeMonthService } from './proportional-service.js';

/** One uninterrupted ordinary insurance relationship, split at wage/hour changes.
 * Inclusive complete calendar months, in years not covered by the PDF. */
export interface RecentEmploymentPeriod {
    from: string;
    to: string;
    monthlyGross: number;
    dailyHours: number;
}
const DAY = 86400000;
const validDate = (d: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const monthIndex = (m: string) => {
    if (!/^202[56]-(0[1-9]|1[0-2])$/.test(m)) throw new RangeError('Csak 2025–2026. évi, teljes hónapok adhatók meg.');
    return Number(m.slice(0, 4)) * 12 + Number(m.slice(5)) - 1;
};
const monthDate = (i: number) => new Date(Date.UTC(Math.floor(i / 12), i % 12, 1)).toISOString().slice(0, 10);
const monthEnd = (i: number) => new Date(Date.parse(monthDate(i + 1)) - DAY).toISOString().slice(0, 10);

/** No same-year merge with the document or partial month wage inference. */
export function recentEmploymentWindow(coverageEnd: string, start: string): { from: string; to: string } | undefined {
    if (!validDate(coverageEnd) || !validDate(start) || !start.startsWith('2026-') || coverageEnd >= start) return;
    const firstYear = Math.max(2025, Number(coverageEnd.slice(0, 4)) + 1);
    const lastMonth = Number(start.slice(0, 4)) * 12 + Number(start.slice(5, 7)) - 2;
    const firstMonth = firstYear * 12;
    if (firstMonth > lastMonth) return;
    return { from: monthDate(firstMonth).slice(0, 7), to: monthDate(lastMonth).slice(0, 7) };
}

/** Planning only: allow December 2026 without enabling a 2027 statutory award. */
export function forecastEmploymentWindow(coverageEnd: string) {
    if (!validDate(coverageEnd) || coverageEnd >= '2026-01-01') return;
    return { from: `${Math.max(2025, Number(coverageEnd.slice(0, 4)) + 1)}-01`, to: '2026-12' };
}
export function prepareRecentEmployment(
    input: PensionInput,
    coverageEnd: string,
    periods: readonly RecentEmploymentPeriod[],
) {
    return prepareEmployment(
        input,
        coverageEnd,
        periods,
        recentEmploymentWindow(coverageEnd, input.start),
        input.start,
    );
}
export function prepareForecastEmployment(
    input: PensionInput,
    coverageEnd: string,
    periods: readonly RecentEmploymentPeriod[],
) {
    const { input: prepared, ...trace } = prepareEmployment(
        input,
        coverageEnd,
        periods,
        forecastEmploymentWindow(coverageEnd),
        '2027-01-01',
    );
    return { ...trace, serviceDays: prepared.serviceDays, amountServiceDays: prepared.amountServiceDays };
}
function prepareEmployment(
    input: PensionInput,
    coverageEnd: string,
    periods: readonly RecentEmploymentPeriod[],
    window: { from: string; to: string } | undefined,
    end: string,
) {
    if (!window || !periods.length || periods.length > 24)
        throw new RangeError('Nincs megadható időszak vagy hiányzik a munkabér.');
    const ordered = periods
        .map((p) => ({ ...p, first: monthIndex(p.from), last: monthIndex(p.to) }))
        .sort((a, b) => a.first - b.first);
    const totals = new Map<number, { first: number; last: number; gross: number }>();
    const partTimeBelowMinimumMonths: string[] = [];
    for (const [index, p] of ordered.entries()) {
        if (p.first > p.last || p.first < monthIndex(window.from) || p.last > monthIndex(window.to))
            throw new RangeError('Az időszak a PDF utáni, kezdőnap előtti teljes hónapokra korlátozódik.');
        if (index && p.first !== ordered[index - 1]!.last + 1)
            throw new RangeError('Egyetlen folyamatos munkaviszony adható meg, átfedés és köztes hiány nélkül.');
        if (
            !Number.isSafeInteger(p.monthlyGross) ||
            p.monthlyGross <= 0 ||
            p.monthlyGross > 1e9 ||
            !Number.isInteger(p.dailyHours) ||
            p.dailyHours < 1 ||
            p.dailyHours > 8
        )
            throw new RangeError('Adjon meg pozitív egész forintösszeget és napi 1–8 munkaórát.');
        for (let i = p.first; i <= p.last; i++) {
            const year = Math.floor(i / 12),
                minimum = minimumWage(monthDate(i));
            // Do not infer the employer-paid contribution floor or special wage
            // exceptions. Gross is explicitly assumed to be the entire pension base.
            if (p.monthlyGross * 10 < minimum * 3)
                throw new RangeError(
                    'A havi bér a minimális járulékalap (a minimálbér 30%-a) alatt van; a tényleges járulékalap külön ellenőrzése szükséges.',
                );
            if (p.dailyHours === 8 && p.monthlyGross < minimum)
                throw new RangeError('A teljes munkaidős havi bér a minimálbér alatt van; külön ellenőrzés szükséges.');
            // A part-time wage below its hours-adjusted minimum is a plausibility
            // warning, not a reason to discard the explicitly assumed pension base.
            if (p.dailyHours < 8 && p.monthlyGross * 8 < minimum * p.dailyHours)
                partTimeBelowMinimumMonths.push(monthDate(i).slice(0, 7));
            if (input.earnings.some((r) => r.year === year))
                throw new RangeError('A PDF-fel azonos kereseti év nem egészíthető ki.');
            const t = totals.get(year) ?? { first: i, last: i, gross: 0 };
            t.last = i;
            t.gross += p.monthlyGross;
            totals.set(year, t);
        }
    }
    const annual = [...totals].map(([year, t]) => {
        const from = monthDate(t.first),
            to = monthEnd(t.last);
        const service = wholeMonthService(from, to, t.gross);
        if (!service) throw new RangeError('A kiegészített szolgálati idő nem számítható.');
        const row: PensionRow = { year, regular: t.gross, bonus: 0, exempt: 0, days: service.insuredDays };
        return { from, to, row, service };
    });
    const addedServiceDays = annual.reduce((n, a) => n + a.service.insuredDays, 0);
    const addedAmountDays = annual.reduce((n, a) => n + a.service.amountDays, 0);
    const serviceDays = input.serviceDays + addedServiceDays;
    const supplemented: PensionInput = {
        ...input,
        earnings: [...input.earnings, ...annual.map((a) => a.row)].sort((a, b) => a.year - b.year),
        serviceDays,
        amountServiceDays: input.amountServiceDays + addedAmountDays,
        pensionType: serviceDays >= 20 * 365 ? 'full' : 'partial',
    };
    // Everything outside the one explicit employment relationship stays outside
    // the scenario; not proof of no earnings/service, never zero-filled rows.
    const uncoveredDays = (Date.parse(end) - Date.parse(coverageEnd)) / DAY - 1 - addedServiceDays;
    return {
        input: supplemented,
        annual,
        addedServiceDays,
        addedAmountDays,
        uncoveredDays,
        ...(partTimeBelowMinimumMonths.length ? { partTimeBelowMinimumMonths } : {}),
    };
}
