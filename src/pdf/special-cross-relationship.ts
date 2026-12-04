import type { SourceRow, EarningsRow } from './registry-layout.js';
import type { AssumptionScope } from './preparation-contracts.js';
import { DAY_MS, withinCalendarYear } from './preparation-evidence.js';

type Interval = Pick<SourceRow, 'start' | 'end'>;
const overlaps = (a: Interval, b: Interval) => a.start <= b.end && b.start <= a.end;

/** Geometry only. Callers must independently establish ordinary earnings,
 * recognition, absence evidence, and regime-specific eligibility. */
export function ordinaryEnvelopeOwners(
    year: number,
    period: Interval,
    ordinary: readonly SourceRow[],
): SourceRow[] | undefined {
    if (!withinCalendarYear(period, year)) return;
    const owners = ordinary.filter((i) => overlaps(i, period)).sort((a, b) => a.start.localeCompare(b.start));
    if (
        !owners.length ||
        owners.some((i) => i.category !== 'employee' || !withinCalendarYear(i, year)) ||
        owners[0]!.start > period.start ||
        owners.at(-1)!.end < period.end
    )
        return;
    if (owners.some((i, k) => k > 0 && Date.parse(i.start) !== Date.parse(owners[k - 1]!.end) + DAY_MS)) return;
    return owners;
}

/** Payment-only envelopes can span consecutive ordinary relationships. Do
 * not allocate amounts among owners, infer payment dates or create days.
 * Separate insured records continue through their exact-match path. */
export function specialCrossRelationshipScope(
    year: number,
    payments: readonly EarningsRow[],
    ordinary: readonly SourceRow[],
    specialInsurance: readonly SourceRow[],
    absences: readonly SourceRow[],
    absenceScope?: AssumptionScope,
): { payments: Set<EarningsRow>; scope?: AssumptionScope } | undefined {
    const crossing = new Set<EarningsRow>(),
        sources = new Map<string, AssumptionScope['sources'][number]>();
    const add = (table: 'insurance' | 'earnings', r: SourceRow) =>
        sources.set(`${table}/${r.page}/${r.serial}`, { table, page: r.page, serial: r.serial });
    for (const r of payments) {
        if (r.category !== 'contractor' && r.category !== 'ekho') continue;
        if (ordinary.some((i) => i.start <= r.start && r.end <= i.end)) continue;
        if (specialInsurance.some((i) => i.category === r.category && i.start === r.start && i.end === r.end)) continue;
        if (ordinary.filter((i) => overlaps(i, r)).length < 2) continue;
        if (year < 1997 || year > 2026 || specialInsurance.some((i) => overlaps(i, r))) return;
        const intersecting = absences.filter((a) => overlaps(a, r));
        // Crossing an absence requires the independently screened absence scope
        // for this exact payment and each intersecting absence.
        if (
            intersecting.length &&
            (absenceScope?.year !== year ||
                absenceScope.rule !== 'special-payment-absence-envelope' ||
                [r, ...intersecting].some(
                    (e) =>
                        !absenceScope.sources.some(
                            (s) => s.table === 'earnings' && s.page === e.page && s.serial === e.serial,
                        ),
                ))
        )
            return;
        const owners = ordinaryEnvelopeOwners(year, r, ordinary);
        if (!owners || owners.length < 2) return;
        crossing.add(r);
        add('earnings', r);
        for (const i of owners) add('insurance', i);
    }
    return {
        payments: crossing,
        ...(crossing.size
            ? { scope: { year, rule: 'special-payment-cross-relationship', sources: [...sources.values()] } }
            : {}),
    };
}
