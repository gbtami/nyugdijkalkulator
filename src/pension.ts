import { award2026, awardRules } from './award-rules.js';
import { minimumWage, yearDays } from './historical.js';
import { netEarningsForAward, reviewedOrdinaryComponents, type AnnualEarnings } from './net-earnings.js';
import { roundProduct, roundRatio } from './rounding.js';

const DAY = 86400000;
const FIRST = Date.UTC(1988, 0, 1) / DAY;
function day(date: string): number {
    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date
    )
        throw new RangeError('Invalid calendar date');
    return Date.parse(date) / DAY;
}
function dateString(d: number): string {
    return new Date(d * DAY).toISOString().slice(0, 10);
}
function integer(n: number, min: number, max: number) {
    if (!Number.isSafeInteger(n) || n < min || n > max) throw new RangeError('Invalid integer input');
}
export interface Gap {
    start: string;
    end: string;
} // inclusive
/** Classified actual earning days: distinct days within recognised unscaled
 * service, before statutory supplementation. Unsupported exceptions require
 * separate evidence and preparation, not a larger divisor here. */
export type PensionRow = Omit<AnnualEarnings, 'minimumWageSupplement'> & { gaps?: readonly Gap[] };
export interface Pre1988Earnings {
    year: number;
    days: number;
    gross: number;
}
export interface PensionInput {
    start: string;
    /** Explicit confirmation of complete, classified history; omitted years have no earnings. */
    historyConfirmed: true;
    earnings: readonly PensionRow[];
    /** Recognised unscaled service days for half-coverage and entitlement. */
    serviceDays: number;
    /** Amount-specific service days, possibly reduced under Tny 39. */
    amountServiceDays: number;
    pensionType: 'full' | 'partial';
    /** Verified qualifying service days after pension age, not elapsed days. */
    delayDays: number;
    /** Exact selected closest earnings, not entire years to be automatically prorated. */
    pre1988?: readonly Pre1988Earnings[];
    /** Explicit confirmation that no more usable pre-1988 earnings are available. */
    pre1988Exhausted?: true;
}
export function pensionAmount(
    total: number,
    days: number,
    amountServiceDays: number,
    pensionType: 'full' | 'partial',
    delayDays: number,
    serviceDays = amountServiceDays,
) {
    return pensionAmountForAward(award2026.year, total, days, amountServiceDays, pensionType, delayDays, serviceDays);
}

export function pensionAmountForAward(
    awardYear: number,
    total: number,
    days: number,
    amountServiceDays: number,
    pensionType: 'full' | 'partial',
    delayDays: number,
    serviceDays = amountServiceDays,
) {
    const rules = awardRules(awardYear);
    integer(total, 0, Number.MAX_SAFE_INTEGER);
    integer(days, 1, 30000);
    integer(serviceDays, 15 * 365, 30000);
    integer(amountServiceDays, 1, serviceDays);
    integer(delayDays, 0, serviceDays);
    if (pensionType !== 'full' && pensionType !== 'partial') throw new RangeError('Unknown pension type');
    if ((pensionType === 'full') !== serviceDays >= 20 * 365)
        throw new RangeError('Inconsistent domestic pension type');
    if (delayDays && serviceDays < 20 * 365) throw new RangeError('Delay increase requires 20 service years');
    const serviceYears = Math.floor(amountServiceDays / 365),
        percent = rules.servicePercent(serviceYears);
    // MÁK examples 8A–C round the monthly average and degressed average to whole HUF.
    const daily = total / days;
    const monthly = roundProduct(total, 365, days * 12);
    const [lower, upper] = rules.degression;
    const [middleRate, upperRate] = rules.degressionTenths;
    const degressed =
        Math.min(monthly, lower) +
        roundRatio(
            BigInt(Math.min(Math.max(monthly - lower, 0), upper - lower)) * BigInt(middleRate) +
                BigInt(Math.max(monthly - upper, 0)) * BigInt(upperRate),
            10n,
        );
    const scaled = (degressed * percent) / 100;
    const minimumEligible = pensionType === 'full' && serviceYears >= rules.minimumAmountYears;
    const scaledRounded = roundProduct(degressed, Math.round(percent * 2), 200);
    const base = minimumEligible ? Math.min(degressed, Math.max(scaledRounded, rules.minimum)) : scaledRounded;
    const delayPeriods = Math.floor(delayDays / rules.delayPeriodDays);
    const increase = (base * delayPeriods) / 200;
    // Act IV of 2008 §1: upward to a multiple of five. Fractional intermediate
    // handling for delayed increases still needs an independent official example.
    const final = Number(((BigInt(base) * BigInt(200 + delayPeriods) + 999n) / 1000n) * 5n);
    integer(final, 0, Number.MAX_SAFE_INTEGER);
    return {
        daily,
        monthly,
        degressed,
        serviceYears,
        percent,
        scaled,
        minimumEligible,
        base,
        delayPeriods,
        increase,
        final,
    };
}

/** Shared validation of classified actual annual rows, before any supplementation.
 * This is not a coverage or eligibility decision on a partial alternative. */
function validateActualHistory(input: PensionInput) {
    if (input.historyConfirmed !== true) throw new RangeError('Unconfirmed earnings history');
    const end = day(input.start);
    const rules = awardRules(Number(input.start.slice(0, 4)));
    if (input.start < rules.firstDate || input.start > rules.lastDate) throw new RangeError('Unsupported award date');
    integer(input.serviceDays, 15 * 365, 30000);
    const requiredDays = Math.ceil(Math.min(end - FIRST, input.serviceDays) / 2);
    const rows = new Map<number, PensionRow>();
    const available = (year: number) => Math.min(end, day(`${year + 1}-01-01`)) - day(`${year}-01-01`);
    for (const row of input.earnings) {
        yearDays(row.year);
        if (rows.has(row.year)) throw new RangeError('Duplicate annual row');
        integer(row.days, 1, available(row.year));
        if (row.capDays !== undefined)
            integer(row.capDays, row.assumedEfoOutsideCap === undefined ? 1 : 0, available(row.year));
        const components = reviewedOrdinaryComponents(row);
        if (components.some((c) => c.paymentTo >= input.start))
            throw new RangeError('Reviewed ordinary payment period must end before award');
        if ((row as AnnualEarnings).minimumWageSupplement !== undefined)
            throw new RangeError('Synthetic earnings must be generated by calculator');
        if (!row.regular && !row.bonus && !row.exempt && !components.some((c) => c.gross))
            throw new RangeError('Earning days without earnings');
        rows.set(row.year, row);
    }
    const actualDays = [...rows.values()].reduce((n, r) => n + r.days, 0);
    // Actual insured earnings must fit within the recognised unscaled service.
    // Neither proportional amount-service nor later statutory supplements are
    // the measure for this consistency check.
    if (actualDays > input.serviceDays) throw new RangeError('Actual earning days exceed recognised service days');
    return { rows, available, requiredDays, actualDays, rules };
}

/** Validate and net common actual earnings without requiring them, on their
 * own, to satisfy half coverage. Complete alternatives must separately check
 * their actual days and eligibility before calculating a pension. */
export function prepareActualPensionHistory(input: Omit<PensionInput, 'pre1988' | 'pre1988Exhausted'>) {
    if ('pre1988' in input || 'pre1988Exhausted' in input)
        throw new RangeError('Supplementation not supported in actual history preparation');
    const { rows, requiredDays, actualDays, rules } = validateActualHistory(input);
    const annual = [...rows.values()]
        .sort((a, b) => a.year - b.year)
        .map((row) => ({ ...netEarningsForAward(row, rules.year), supplementDates: [] }));
    return { annual, requiredDays, actualDays };
}

/** Development-only 2026 calculation; not eligibility or record adjudication. */
export function calculatePension(input: PensionInput) {
    const { rows, available, requiredDays, actualDays, rules } = validateActualHistory(input);
    let missing = Math.max(0, requiredDays - actualDays);
    const pre1988 = [];
    const seen = new Set<number>();
    for (const row of input.pre1988 ?? []) {
        integer(row.year, 1950, 1987);
        integer(row.days, 1, row.year % 4 === 0 ? 366 : 365);
        integer(row.gross, 1, 1e12);
        if (seen.has(row.year) || row.days > missing)
            throw new RangeError('Pre-1988 rows must be selected to match the actual shortfall');
        seen.add(row.year);
        missing -= row.days;
        const net = roundProduct(row.gross, 9, 10),
            factor = rules.factorThousandths(row.year);
        pre1988.push({ ...row, net, factorThousandths: factor, valorised: roundProduct(net, factor, 1000) });
    }
    const supplements = new Map<number, { days: number; gross: number; dates: string[] }>();
    if (missing && input.pre1988Exhausted !== true)
        throw new RangeError('Confirm pre-1988 earnings exhausted before minimum-wage supplementation');
    for (let year = rules.year; missing && year >= 1988; year--) {
        const row = rows.get(year),
            count = available(year) - (row?.days ?? 0);
        if (!count) continue;
        if (year < 2013) throw new RangeError('Minimum-wage supplementation in capped years not yet verified');
        const start = day(`${year}-01-01`),
            stop = start + available(year);
        const gaps = new Set<number>();
        if (!row) {
            for (let d = start; d < stop; d++) gaps.add(d);
        } else {
            // Exact dates necessary for wage changes and backwards selection.
            for (const range of row.gaps ?? []) {
                const a = day(range.start),
                    b = day(range.end);
                if (a < start || b >= stop || a > b) throw new RangeError('Invalid gap range');
                for (let d = a; d <= b; d++) {
                    if (gaps.has(d)) throw new RangeError('Overlapping gaps');
                    gaps.add(d);
                }
            }
            if (gaps.size !== count) throw new RangeError('Complete no-earnings dates required for supplementation');
        }
        const dates = [...gaps]
            .sort((a, b) => b - a)
            .slice(0, missing)
            .map(dateString);
        const gross = roundProduct(
            dates.reduce((n, d) => n + minimumWage(d), 0),
            1,
            30,
        );
        supplements.set(year, { days: dates.length, gross, dates });
        missing -= dates.length;
    }
    if (missing) throw new RangeError('Insufficient earnings coverage');
    const annual = [...new Set([...rows.keys(), ...supplements.keys()])]
        .sort((a, b) => a - b)
        .map((year) => {
            const row = rows.get(year) ?? { year, days: 0, regular: 0, bonus: 0, exempt: 0 };
            const synthetic = supplements.get(year);
            return {
                ...netEarningsForAward({ ...row, minimumWageSupplement: synthetic }, rules.year),
                supplementDates: synthetic?.dates ?? [],
            };
        });
    const total = annual.reduce((n, r) => n + r.valorised, 0) + pre1988.reduce((n, r) => n + r.valorised, 0);
    const days = annual.reduce((n, r) => n + r.days, 0) + pre1988.reduce((n, r) => n + r.days, 0);
    return {
        requiredDays,
        actualDays,
        annual,
        pre1988,
        total,
        days,
        ...pensionAmountForAward(
            rules.year,
            total,
            days,
            input.amountServiceDays,
            input.pensionType,
            input.delayDays,
            input.serviceDays,
        ),
    };
}
