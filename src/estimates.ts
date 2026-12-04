import { calculatePension, type PensionInput, type PensionRow } from './pension.js';

type Calculation = ReturnType<typeof calculatePension>;

/** Preparation status, not legal evidence level. Reasons are fixed explanatory
 * text supplied by the preparation layer, never personal data. */
export type DetailedYearPlan = { year: number; reason: string } & (
    | { status: 'pdf-data' | 'estimated'; row: PensionRow }
    | { status: 'simplified' | 'unavailable'; row?: never }
);
export type DetailedEstimate =
    | { status: 'not-prepared' }
    | { status: 'unavailable'; years: readonly DetailedYearPlan[] }
    | { status: 'calculated'; years: readonly DetailedYearPlan[]; calculation: Calculation; difference: number };

/** Compare independently prepared annual baseline inputs with explicit detailed
 * refinements using the same engine and award/service assumptions. Not a PDF
 * normaliser: no missing earnings are inferred or dropped. */
export function calculateEstimates(
    baseline: PensionInput,
    plan?: readonly DetailedYearPlan[],
): {
    simplified: Calculation;
    detailed: DetailedEstimate;
} {
    // Explicit EKHO and historical EFO research inputs are shared by both
    // modes; they are not MÁK parity. The engine validates the EFO subset and
    // distinct ordinary cap days; other differing cap-day inputs stay guarded.
    for (const row of baseline.earnings) {
        if (
            row.assumedSequentialHistoricalMandateBase !== undefined ||
            row.assumedHistoricalRegime !== undefined ||
            row.assumedHistoricalPartialWindow !== undefined ||
            row.assumedEarlyEntrepreneurBase !== undefined ||
            row.assumedMandateBase !== undefined ||
            row.assumedMandatePeriod !== undefined ||
            row.ordinaryInsuredIncome !== undefined ||
            row.ordinaryInsuredIncomes !== undefined ||
            row.ordinaryAggregationConfirmed !== undefined ||
            (row.capDays !== undefined && row.capDays !== row.days && row.assumedEfoOutsideCap === undefined)
        ) {
            throw new RangeError('Simplified baseline requires ordinary annual inputs');
        }
    }
    const simplified = calculatePension(baseline);
    if (plan === undefined) return { simplified, detailed: { status: 'not-prepared' } };

    const years = new Map(baseline.earnings.map((row) => [row.year, row]));
    const decisions = new Map<number, DetailedYearPlan>();
    for (const entry of plan) {
        if (!years.has(entry.year) || decisions.has(entry.year) || !entry.reason.trim()) {
            throw new RangeError('Invalid or duplicate detailed year decision');
        }
        switch (entry.status) {
            case 'pdf-data':
            case 'estimated':
                if (!entry.row || entry.row.year !== entry.year)
                    throw new RangeError('Detailed replacement must match year');
                break;
            case 'simplified':
            case 'unavailable':
                if (entry.row !== undefined) throw new RangeError('Unexpected detailed replacement');
                break;
            default:
                throw new RangeError('Unknown detailed year status');
        }
        decisions.set(entry.year, entry);
    }
    if (decisions.size !== years.size) throw new RangeError('Every baseline earnings year needs a detailed decision');
    const ordered = [...decisions.values()].sort((a, b) => a.year - b.year);
    if (ordered.some((entry) => entry.status === 'unavailable')) {
        return { simplified, detailed: { status: 'unavailable', years: ordered } };
    }
    const earnings = baseline.earnings.map((row) => decisions.get(row.year)!.row ?? row);
    // Rerun annual tax, coverage and final stages, not just the denominator.
    // Invalid refinements throw; never silently catch and fall back.
    const calculation = calculatePension({ ...baseline, earnings });
    return {
        simplified,
        detailed: {
            status: 'calculated',
            years: ordered,
            calculation,
            difference: calculation.final - simplified.final,
        },
    };
}
