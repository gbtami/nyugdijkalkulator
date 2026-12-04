import { ordinaryEnvelopeOwners } from './special-cross-relationship.js';
import { dailyCeiling } from '../historical.js';
import type { SourceRow, EarningsRow } from './registry-layout.js';
import type { AssumptionScope } from './preparation-contracts.js';
import { inclusiveSpan, withinCalendarYear, positiveMoney } from './preparation-evidence.js';

type Interval = Pick<SourceRow, 'start' | 'end'>;
const overlaps = (a: Interval, b: Interval) => a.start <= b.end && b.start <= a.end;
const contains = (a: Interval, b: Interval) => a.start <= b.start && a.end >= b.end;

/** Only use with validated, disjoint exact absence intervals. This is a
 * conservative payment-window screen, not proof of actual earning dates. */
export function paidEnvelopeDays(period: Interval, absences: readonly Interval[]): number {
    return (
        inclusiveSpan(period) -
        absences
            .filter((a) => overlaps(a, period))
            .reduce(
                (n, a) =>
                    n +
                    inclusiveSpan({
                        start: a.start > period.start ? a.start : period.start,
                        end: a.end < period.end ? a.end : period.end,
                    }),
                0,
            )
    );
}

/** Lower bound: every residual non-earning day could lie in this payment
 * envelope, outside the already documented absences. No dates are assigned. */
export function conservativePaidEnvelopeDays(
    period: Interval,
    absences: readonly Interval[],
    unexplainedExcludedDays: number,
): number {
    return Math.max(0, paidEnvelopeDays(period, absences) - unexplainedExcludedDays);
}

/** The caller must independently reconcile ordinary absences and account for
 * every monetary cell. Only money-only ordinary mandates and EKHO envelopes
 * in contiguous ordinary relationships are eligible. Each absence must
 * have one actual insurance owner. No new insured/paid days. */
export function specialAbsenceEnvelopeScope(
    year: number,
    payments: readonly EarningsRow[],
    ordinary: readonly SourceRow[],
    specialInsurance: readonly SourceRow[],
    absences: readonly EarningsRow[],
): AssumptionScope | undefined | null {
    const affected = payments.filter((r) => absences.some((a) => overlaps(a, r)));
    if (!affected.length) return;
    if (year < 1997 || year > 2026 || specialInsurance.length) return null;
    const sorted = [...absences].sort((a, b) => a.start.localeCompare(b.start));
    if (
        sorted.some(
            (a, k) =>
                !withinCalendarYear(a, year) ||
                a.unpaidDays !== inclusiveSpan(a) ||
                (k > 0 && overlaps(a, sorted[k - 1]!)),
        )
    )
        return null;
    const sources = new Map<string, AssumptionScope['sources'][number]>();
    const add = (table: 'insurance' | 'earnings', r: SourceRow) =>
        sources.set(`${table}/${r.page}/${r.serial}`, { table, page: r.page, serial: r.serial });
    for (const r of affected) {
        if (
            (r.category !== 'contractor' && r.category !== 'ekho') ||
            !withinCalendarYear(r, year) ||
            !positiveMoney(r.contributionBase)
        )
            return null;
        const owners = ordinaryEnvelopeOwners(year, r, ordinary);
        const intersecting = sorted.filter((a) => overlaps(a, r));
        const paid = paidEnvelopeDays(r, intersecting);
        if (!owners || paid <= 0 || intersecting.some((a) => owners.filter((i) => contains(i, a)).length !== 1))
            return null;
        // Do not extend the phase-264 reporting-window excess hypothesis to
        // absence envelopes. Require the reduced reference for this new path.
        if (r.category === 'contractor' && year <= 2012) {
            const limit = dailyCeiling(year);
            if (limit === null || r.contributionBase! > limit * paid) return null;
        }
        for (const owner of owners) add('insurance', owner);
        add('earnings', r);
        for (const a of intersecting) add('earnings', a);
    }
    return { year, rule: 'special-payment-absence-envelope', sources: [...sources.values()] };
}
