import { pensionAmount } from '../pension.js';
import { roundProduct } from '../rounding.js';

export interface ForecastScenario {
    start: string;
    /** Hypothetical growth in tenths of a percentage point (100 = 10%). */
    growthTenths: number;
    /** Assumed fully recognised days in 2027; no income included. */
    extraServiceDays: number;
}
export const MIN_FORECAST_GROWTH_TENTHS = -500;
export const MAX_FORECAST_GROWTH_TENTHS = 1000;
const SENSITIVITY_STEP_TENTHS = 20;

/** Illustrative ±2 percentage points, clipped to the supported input domain. */
export function forecastSensitivityRates(growthTenths: number) {
    if (
        !Number.isInteger(growthTenths) ||
        growthTenths < MIN_FORECAST_GROWTH_TENTHS ||
        growthTenths > MAX_FORECAST_GROWTH_TENTHS
    )
        throw new RangeError('A feltételezett keresetnövekedés −50% és +100% közötti lehet, egy tizedesjeggyel.');
    return {
        lower: Math.max(MIN_FORECAST_GROWTH_TENTHS, growthTenths - SENSITIVITY_STEP_TENTHS),
        central: growthTenths,
        upper: Math.min(MAX_FORECAST_GROWTH_TENTHS, growthTenths + SENSITIVITY_STEP_TENTHS),
    };
}

export interface ForecastAnnual {
    year: number;
    net: number;
    days: number;
    factorThousandths: number;
}

/** Sensitivity calculation only. Retains the 2026 final-stage mechanics,
 * not a new award-year pack. No synthetic earnings, delay or eligibility test. */
export function forecast2027(
    annual: readonly ForecastAnnual[],
    serviceDays: number,
    amountServiceDays: number,
    scenario: ForecastScenario,
) {
    const { start, growthTenths, extraServiceDays } = scenario;
    if (
        !/^2027-\d{2}-\d{2}$/.test(start) ||
        !Number.isFinite(Date.parse(start)) ||
        new Date(start).toISOString().slice(0, 10) !== start
    )
        throw new RangeError('2027. évi érvényes tervezett kezdőnap szükséges.');
    const available = (Date.parse(start) - Date.UTC(2027, 0, 1)) / 86400000;
    if (!Number.isInteger(extraServiceDays) || extraServiceDays < 0 || extraServiceDays > available)
        throw new RangeError('A 2027. évi feltételezett szolgálati napok száma nem érvényes.');
    forecastSensitivityRates(growthTenths);
    const recognised = serviceDays + extraServiceDays,
        amount = amountServiceDays + extraServiceDays;
    const seen = new Set<number>();
    const rows = annual.map((row) => {
        const { year, net, days, factorThousandths } = row;
        if (
            !Number.isInteger(year) ||
            year < 1988 ||
            year > 2026 ||
            seen.has(year) ||
            !Number.isSafeInteger(net) ||
            net < 0 ||
            !Number.isInteger(days) ||
            days < 1 ||
            days > (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000 ||
            !Number.isSafeInteger(factorThousandths) ||
            factorThousandths < 1
        )
            throw new RangeError('Érvénytelen éves előrejelzési alap.');
        seen.add(year);
        // 2025 was unity in the 2026 pack; it is now also uplifted. 2026 stays unity.
        const factor = year === 2026 ? 1000 : roundProduct(factorThousandths, 1000 + growthTenths, 1000);
        return { ...row, forecastFactorThousandths: factor, valorised: roundProduct(net, factor, 1000) };
    });
    const total = rows.reduce((n, r) => n + r.valorised, 0),
        days = rows.reduce((n, r) => n + r.days, 0);
    const required = Math.ceil(Math.min((Date.parse(start) - Date.UTC(1988, 0, 1)) / 86400000, recognised) / 2);
    if (days < required)
        throw new RangeError('A tervezett kezdőnaphoz nem elegendő a kereseti lefedettség; a pótlás nincs modellezve.');
    return {
        annual: rows,
        total,
        days,
        serviceDays: recognised,
        amountServiceDays: amount,
        extraServiceDays,
        ...pensionAmount(total, days, amount, recognised >= 20 * 365 ? 'full' : 'partial', 0, recognised),
    };
}
