import type { AnnualReview, RegistryReview } from './annual-review.js';
import type { PensionRow } from '../pension.js';
import { sourceRecordsForYear } from './source-records.js';

const DAY = 86400000;
export interface EarlyBaselineTrace {
    reportedRegular: number;
    reportedBonus: number;
    ceiling: number | null;
    cappedPeriodMonths: number;
    dailyPeriodDays: number;
    unsplit1992: boolean;
}

/** Shared aggregate ceiling for already validated paid calendar days. */
export function earlyAggregateCeiling(year: 1992 | 1993, paid: ReadonlySet<number>) {
    const march = Date.UTC(year, 2, 1);
    let cappedPeriodMonths = 0,
        dailyPeriodDays = 0;
    for (let m = year === 1992 ? 2 : 0; m < (year === 1992 ? 12 : 2); m++) {
        const a = Date.UTC(year, m, 1),
            b = Date.UTC(year, m + 1, 1);
        let count = 0;
        for (let d = a; d < b; d += DAY) if (paid.has(d)) count++;
        if (count && count !== (b - a) / DAY) return;
        if (count) cappedPeriodMonths++;
    }
    if (year === 1993) for (const d of paid) if (d >= march) dailyPeriodDays++;
    const ceiling = year === 1992 && !cappedPeriodMonths ? null : 75000 * cappedPeriodMonths + 2500 * dailyPeriodDays;
    return { ceiling, cappedPeriodMonths, dailyPeriodDays };
}

/** Aggregate ceiling scenario for the simplified estimate ONLY. Not a
 * reconstruction of historical monthly payments or a manual verified base.
 * No partial capped months, unpaid periods, concurrent or mixed over-cap rows.
 * All other annual review restrictions remain in force. */
export function earlyBaseline(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: EarlyBaselineTrace } | undefined {
    const year = entry.year;
    if (
        (year !== 1992 && year !== 1993) ||
        !entry.issues.includes('early-ceiling') ||
        entry.issues.some((i) => i !== 'early-ceiling' && i !== 'partial-document-year')
    )
        return;
    const { earnings } = sourceRecordsForYear(review, year);
    if (!earnings.length || earnings.length !== entry.sources.length || !entry.insuranceSources.length) return;
    const first = Date.UTC(year, 0, 1),
        march = Date.UTC(year, 2, 1);
    const paid = new Set<number>();
    let regular = 0,
        bonus = 0,
        uncappedRegular = 0,
        uncappedBonus = 0,
        unsplit1992 = false;
    for (const r of earnings) {
        if (
            r.category !== 'employee' ||
            r.regular === null ||
            ![r.regular, r.bonus ?? 0].every((v) => Number.isSafeInteger(v) && v >= 0 && v <= 1e12) ||
            [r.unpaidDays, r.contributionBase, r.profitShare, r.exemptRegular, r.exemptBonus].some(
                (v) => v !== null && v !== 0,
            )
        )
            return;
        const a = Date.parse(r.start),
            b = Date.parse(r.end);
        if (!Number.isFinite(a) || !Number.isFinite(b) || a < first || b >= Date.UTC(year + 1, 0, 1) || b < a) return;
        for (let d = a; d <= b; d += DAY) {
            if (paid.has(d)) return;
            paid.add(d);
        }
        regular += r.regular;
        bonus += r.bonus ?? 0;
        if (year === 1992 && b < march) {
            uncappedRegular += r.regular;
            uncappedBonus += r.bonus ?? 0;
        }
        if (year === 1992 && a < march && b >= march) unsplit1992 = true;
    }
    if (!paid.size || regular > 1e12 || bonus > 1e12 || regular + bonus === 0) return;
    const limit = earlyAggregateCeiling(year, paid);
    if (!limit) return;
    const { ceiling, cappedPeriodMonths, dailyPeriodDays } = limit;
    const cappedRegular = regular - uncappedRegular,
        cappedBonus = bonus - uncappedBonus;
    // For a crossing row, treating all its income as potentially capped gives
    // an upper bound. If even that fits, splitting cannot change this scenario.
    // Otherwise its unknown uncapped amount makes clipping indeterminate.
    if (ceiling !== null && cappedRegular + cappedBonus > ceiling && (unsplit1992 || cappedBonus > 0)) return;
    const eligible = uncappedRegular + (ceiling === null ? cappedRegular : Math.min(cappedRegular, ceiling));
    return {
        row: { year, regular: eligible, bonus, exempt: 0, days: paid.size, capAlreadyApplied: true },
        trace: {
            reportedRegular: regular,
            reportedBonus: bonus,
            ceiling,
            cappedPeriodMonths,
            dailyPeriodDays,
            unsplit1992,
        },
    };
}
