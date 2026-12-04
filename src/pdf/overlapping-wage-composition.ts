import { disjointYearServiceAvailable } from './service-reconciliation.js';
import { conservativePaidEnvelopeDays } from './special-absence-envelope.js';
import { dailyCeiling } from '../historical.js';
import type { PensionRow } from '../pension.js';
import type { AnnualReview, RegistryReview } from './annual-review.js';
import type { EarningsRow, InsuranceRow, SourceRow } from './registry-layout.js';
import {
    calendarCoverage,
    DAY_MS,
    emptyOrZero,
    inclusiveSpan,
    nonnegativeMoney,
    positiveMoney,
    withinCalendarYear,
} from './preparation-evidence.js';
import { ordinaryGrossAccounting, ordinaryDailyCeiling, ordinaryModernFloor } from './ordinary-money.js';
import {
    combinedOrdinaryMinimum,
    prepareOrdinaryRelationship,
    ordinaryAbsenceRows,
    ordinaryAbsenceKind,
    unidentifiedAbsenceCandidate,
    unidentifiedAbsenceScope,
    unidentifiedAbsenceIssues,
} from './ordinary-absence.js';
import {
    accountMonetaryCells,
    annualSourceRefs,
    preparationScopeValid,
    type AssumptionScope,
    type AccountedMonetaryCell,
} from './preparation-contracts.js';
import { proportionalPeriodService } from './proportional-service.js';
import { sourceRecordsForYear } from './source-records.js';

const overlaps = (a: SourceRow, b: SourceRow) => a.start <= b.end && b.start <= a.end;
const special = (r: SourceRow) =>
    r.benefitKind ||
    r.sicknessBenefit ||
    r.accidentSicknessBenefit ||
    r.childCareSicknessBenefit ||
    r.passiveSicknessBenefit ||
    r.unpaidLeave ||
    r.ekhoEvidence ||
    r.kataEvidence ||
    r.agriculturalProducerEvidence ||
    r.agriculturalCooperativeEvidence ||
    r.cooperativeEvidence ||
    r.casualEmploymentEvidence ||
    r.paidSickLeaveEvidence;
export const distinctWageRule = 'distinct-overlapping-wage-payments';
export const crossOwnerWageRule = 'distinct-wage-cross-owner-envelope';
export const partitionWageRule = 'distinct-wage-partition-coverage';
export const sameWindowWageRule = 'distinct-wage-same-window';
export const distinctWageAbsenceRule = 'distinct-wage-exact-absences';
export const distinctWageAbsenceEnvelopeRule = 'distinct-wage-absence-envelope';
export interface DistinctWageAbsenceTrace {
    leaveDays: number;
    sicknessDays: number;
    spanningPayments?: number;
}
export interface OverlappingWageTrace {
    crossOwnerEnvelopes?: number;
    partitionGroups?: number;
    sameWindowGroups?: number;
    wageAbsences?: DistinctWageAbsenceTrace;
    assumedUnidentifiedAbsenceDays?: number;
    monetaryCells: readonly AccountedMonetaryCell[];
    assumedOrdinaryFloor: boolean;
    regular: number;
    bonus: number;
    records: number;
    days: number;
    overlapDays: number;
    dailyLimit: number | null;
    annualLimit: number | null;
}

type PreparedRelationship = Extract<ReturnType<typeof prepareOrdinaryRelationship>, { status: 'prepared' }>;

/** A complete, disjoint, month-aligned partition of one fully recognised
 * relationship. Each segment must independently meet its monetary minimum.
 * Do not allocate money across records or invent a full-window wage source. */
function partitionedWageRelationship(
    year: number,
    i: InsuranceRow,
    records: readonly EarningsRow[],
): PreparedRelationship | undefined {
    const ordered = [...records].sort((a, b) => a.start.localeCompare(b.start));
    if (
        ordered.length < 2 ||
        i.recognisedDays !== inclusiveSpan(i) ||
        ordered[0]!.start !== i.start ||
        ordered.at(-1)!.end !== i.end ||
        ordered.some(
            (w, k) =>
                w.start < i.start ||
                w.end > i.end ||
                (k > 0 &&
                    (Date.parse(w.start) !== Date.parse(ordered[k - 1]!.end) + DAY_MS || !w.start.endsWith('-01'))),
        )
    )
        return;
    let minimum = 0,
        assumedFloor = false;
    const decisions: AccountedMonetaryCell[] = [];
    for (const w of ordered) {
        const service = proportionalPeriodService(w.start, w.end, w.regular!);
        if (!service || w.regular! < service.minimumWageTotal) return;
        minimum += service.minimumWageTotal;
        if (year >= 2020) {
            const floor = ordinaryModernFloor(w, inclusiveSpan(w), w.regular!, true);
            if (!floor) return;
            if (floor.mode === 'assumed-no-monthly-uplift') assumedFloor = true;
        }
        const ledger = ordinaryGrossAccounting(year, w, []);
        if (!ledger) return;
        decisions.push(...ledger.cells);
    }
    const ledger = accountMonetaryCells(ordered, decisions),
        days = inclusiveSpan(i);
    if (ledger.status !== 'complete' || !positiveMoney(ledger.totals.regular)) return;
    return {
        status: 'prepared',
        row: { year, regular: ledger.totals.regular, bonus: ledger.totals.bonus, exempt: 0, days },
        trace: {
            calendarDays: days,
            recognisedDays: days,
            unpaidLeaveDays: 0,
            sicknessDays: 0,
            paidPeriodMinimum: minimum,
            monetaryCells: ledger.cells,
            ...(assumedFloor ? { modernFloor: { mode: 'assumed-no-monthly-uplift' as const } } : {}),
        },
    };
}

/** One otherwise unmatched, fully recognised owner may be supported by a
 * single report enclosing it and spilling into exactly one adjacent owner.
 * That other owner must have a unique exact report of its own. The entire
 * monetary cell is assumed to belong to the unmatched owner; no prorating,
 * synthetic source record or days from the spill are permitted. */
function crossOwnerWageRelationship(year: number, i: InsuranceRow, w: EarningsRow): PreparedRelationship | undefined {
    const days = inclusiveSpan(i),
        service = proportionalPeriodService(i.start, i.end, w.regular!);
    if (i.recognisedDays !== days || !service || w.regular! < service.minimumWageTotal) return;
    const floor = year >= 2020 ? ordinaryModernFloor(i, days, w.regular!, true) : undefined;
    if (year >= 2020 && !floor) return;
    const ledger = ordinaryGrossAccounting(year, w, []);
    if (!ledger) return;
    return {
        status: 'prepared',
        row: { year, regular: ledger.totals.regular, bonus: ledger.totals.bonus, exempt: 0, days },
        trace: {
            calendarDays: days,
            recognisedDays: days,
            unpaidLeaveDays: 0,
            sicknessDays: 0,
            paidPeriodMinimum: service.minimumWageTotal,
            monetaryCells: ledger.cells,
            ...(floor ? { modernFloor: floor } : {}),
        },
    };
}

/** Exact matched wage group for each disjoint ordinary relationship
 * or a complete disjoint month-aligned partition establishes day evidence;
 * multiple exact matches require explicit group acceptance and
 * independently reconciled exact absences, if any. A single cross-owner
 * envelope can establish an unmatched owner under its own scoped hypothesis.
 * Extra reports may span adjacent anchors but never
 * create days. The caller must confirm the distinct-payment hypothesis and
 * check the combined annual ceiling, including any other income families. */
export function distinctOverlappingWages(
    year: number,
    insurance: readonly InsuranceRow[],
    wages: readonly EarningsRow[],
    absences: readonly EarningsRow[] = [],
    allowRecognitionDeficit = false,
    allowRecognitionPreservation = false,
) {
    if (
        year < 1997 ||
        year > 2026 ||
        !insurance.length ||
        wages.length < insurance.length ||
        [...insurance, ...wages].some((r) => r.category !== 'employee' || special(r) || !withinCalendarYear(r, year)) ||
        insurance.some((i) => !emptyOrZero(i.tenHourWorkdays ?? null)) ||
        absences.some(
            (a) =>
                !withinCalendarYear(a, year) ||
                a.unpaidDays !== inclusiveSpan(a) ||
                (!ordinaryAbsenceKind(a) && !unidentifiedAbsenceCandidate(year, a)),
        ) ||
        absences.filter((a) => unidentifiedAbsenceCandidate(year, a)).length > 1
    )
        return;
    const coverage = calendarCoverage(year, insurance, wages);
    if (
        !coverage ||
        coverage.overlappingInsuranceDays ||
        coverage.uncoveredInsuranceDays ||
        coverage.uncoveredEarningsDays
    )
        return;
    const dailyLimit = dailyCeiling(year),
        keys = new Set<string>();
    for (const w of wages) {
        // A changed bonus does not disambiguate duplicate-looking regular wages.
        const key = [w.start, w.end, w.regular].join('/');
        if (
            keys.has(key) ||
            !positiveMoney(w.regular) ||
            !positiveMoney(w.paidPensionContribution) ||
            (w.bonus !== null && !nonnegativeMoney(w.bonus)) ||
            ![w.profitShare, w.exemptRegular, w.exemptBonus, w.contributionBase, w.unpaidDays].every(emptyOrZero) ||
            (dailyLimit !== null && w.regular + (w.bonus ?? 0) > dailyLimit * inclusiveSpan(w))
        )
            return;
        keys.add(key);
    }
    const anchors: EarningsRow[] = [],
        ordered = [...insurance].sort((a, b) => a.start.localeCompare(b.start));
    const usedAbsences = new Set<EarningsRow>(),
        components = new Map<InsuranceRow, PreparedRelationship>(),
        anchorOwners = new Map<InsuranceRow, EarningsRow[]>();
    const sameWindowSources: AssumptionScope['sources'][number][] = [];
    const partitionSources: AssumptionScope['sources'][number][] = [];
    let sameWindowGroups = 0,
        partitionGroups = 0,
        crossOwnerEnvelopes = 0;
    let leaveDays = 0,
        sicknessDays = 0,
        unexplainedExcludedDays = 0;
    for (const i of ordered) {
        let matched = wages.filter((w) => w.start === i.start && w.end === i.end);
        let partition = !matched.length,
            crossOwner = false;
        if (partition) {
            // All wages touching an unmatched owner must form a full partition
            // or meet the narrow single-envelope hypothesis below. No payment may
            // be used to fill an unexplained gap.
            matched = wages.filter((w) => overlaps(w, i));
            if (matched.length === 1) {
                const candidate = matched[0]!;
                const touched = ordered.filter((j) => overlaps(j, candidate));
                const neighbour = touched.find((j) => j !== i);
                if (
                    touched.length === 2 &&
                    neighbour &&
                    candidate.start <= i.start &&
                    candidate.end >= i.end &&
                    !(candidate.start <= neighbour.start && candidate.end >= neighbour.end) &&
                    (absences.length
                        ? year <= 2019 && !allowRecognitionDeficit && absences.every((a) => !!ordinaryAbsenceKind(a))
                        : ordered.every((j) => j.recognisedDays === inclusiveSpan(j))) &&
                    wages.filter((w) => w.start === neighbour.start && w.end === neighbour.end).length === 1
                ) {
                    crossOwner = true;
                    partition = false;
                    crossOwnerEnvelopes++;
                }
            }
        }
        if (!matched.length || (partition && absences.length)) return;
        const w = matched[0]!,
            owned = absences.filter((a) => a.start >= i.start && a.end <= i.end);
        if (owned.some((a) => usedAbsences.has(a))) return;
        const component = crossOwner
            ? absences.length
                ? prepareOrdinaryRelationship(
                      year,
                      i,
                      w,
                      owned,
                      true,
                      false,
                      [],
                      false,
                      allowRecognitionPreservation,
                      true,
                  )
                : crossOwnerWageRelationship(year, i, w)
            : partition
              ? partitionedWageRelationship(year, i, matched)
              : prepareOrdinaryRelationship(
                    year,
                    i,
                    w,
                    owned,
                    true,
                    true,
                    matched.slice(1),
                    allowRecognitionDeficit && insurance.length === 1,
                    allowRecognitionPreservation,
                );
        // Compare MONEY, not rounded proportional days. Only the exact-window
        // group, complete screened partition or scoped cross-owner envelope
        // establishes the minimum/floor, using regular wages alone. Bonuses and
        // money-only extras never establish either.
        if (
            !component ||
            component.status !== 'prepared' ||
            component.proportionalService ||
            component.trace.paidPeriodMinimum === undefined ||
            component.row.regular < component.trace.paidPeriodMinimum
        )
            return;
        if (dailyLimit !== null && component.row.regular + component.row.bonus > dailyLimit * component.row.days)
            return;
        owned.forEach((a) => usedAbsences.add(a));
        unexplainedExcludedDays += component.trace.unexplainedExcludedDays ?? 0;
        leaveDays += component.trace.unpaidLeaveDays;
        sicknessDays += component.trace.sicknessDays;
        anchors.push(...matched);
        components.set(i, component);
        anchorOwners.set(i, matched);
        if (partition) {
            partitionGroups++;
            partitionSources.push(
                { table: 'insurance', page: i.page, serial: i.serial },
                ...matched.map(({ page, serial }) => ({ table: 'earnings' as const, page, serial })),
            );
        } else if (matched.length > 1) {
            sameWindowGroups++;
            sameWindowSources.push(
                { table: 'insurance', page: i.page, serial: i.serial },
                ...[...matched, ...owned].map(({ page, serial }) => ({ table: 'earnings' as const, page, serial })),
            );
        }
    }
    if (
        (!coverage.overlappingEarningsDays && !partitionGroups) ||
        usedAbsences.size !== absences.length ||
        !combinedOrdinaryMinimum(
            year,
            ordered,
            anchors.reduce((n, w) => n + w.regular!, 0),
        )
    )
        return;
    const extras = wages.filter((w) => !anchors.includes(w)),
        decisions: AccountedMonetaryCell[] = [];
    // The anchor, not a money-only extra, establishes paid days. An extra
    // spanning an exact absence can be additive money only under a separate
    // hypothesis, with one owner and a nonempty paid part of its envelope.
    // Do not infer a payment date or allocate any amount to particular days.
    const spanning = extras.filter((w) => absences.some((a) => overlaps(w, a)));
    for (const w of spanning) {
        const owners = ordered.filter((i) => i.start <= w.start && i.end >= w.end);
        if (owners.length !== 1) return;
        // Absences have already been exactly reconciled and are disjoint.
        const excluded = absences
            .filter((a) => overlaps(w, a))
            .reduce(
                (n, a) =>
                    n +
                    inclusiveSpan({ start: a.start > w.start ? a.start : w.start, end: a.end < w.end ? a.end : w.end }),
                0,
            );
        const paidWindowDays = inclusiveSpan(w) - excluded;
        if (paidWindowDays <= 0 || (dailyLimit !== null && w.regular! + (w.bonus ?? 0) > dailyLimit * paidWindowDays))
            return;
    }
    for (const w of extras) {
        if (unexplainedExcludedDays) {
            const paid = conservativePaidEnvelopeDays(w, absences, unexplainedExcludedDays);
            if (paid <= 0 || dailyLimit === null || w.regular! + (w.bonus ?? 0) > dailyLimit * paid) return;
        }
        const ledger = ordinaryGrossAccounting(year, w, []);
        if (!ledger) return;
        decisions.push(...ledger.cells);
    }
    const scope: AssumptionScope = {
        year,
        rule: coverage.overlappingEarningsDays ? distinctWageRule : partitionWageRule,
        sources: [
            ...insurance.map(({ page, serial }) => ({ table: 'insurance' as const, page, serial })),
            ...wages.map(({ page, serial }) => ({ table: 'earnings' as const, page, serial })),
        ],
    };
    const absenceScope: AssumptionScope | undefined = absences.length
        ? {
              year,
              rule: distinctWageAbsenceRule,
              sources: [
                  ...scope.sources,
                  ...absences.map(({ page, serial }) => ({ table: 'earnings' as const, page, serial })),
              ],
          }
        : undefined;
    // The hypothesis depends on the matched anchors, all relevant absence
    // records and the extra payment ledger; retain the complete wage scope.
    const absenceEnvelopeScope: AssumptionScope | undefined = spanning.length
        ? { year, rule: distinctWageAbsenceEnvelopeRule, sources: absenceScope!.sources }
        : undefined;
    const sameWindowScope: AssumptionScope | undefined = sameWindowGroups
        ? { year, rule: sameWindowWageRule, sources: sameWindowSources }
        : undefined;
    const crossOwnerScope: AssumptionScope | undefined = crossOwnerEnvelopes
        ? { year, rule: crossOwnerWageRule, sources: absenceScope?.sources ?? scope.sources }
        : undefined;
    const partitionScope: AssumptionScope | undefined =
        partitionGroups && coverage.overlappingEarningsDays
            ? { year, rule: partitionWageRule, sources: partitionSources }
            : undefined;
    return {
        anchors,
        anchorOwners,
        components,
        extras,
        decisions,
        unexplainedExcludedDays,
        crossOwnerScope,
        crossOwnerEnvelopes,
        partitionScope,
        partitionGroups,
        sameWindowScope,
        sameWindowGroups,
        absenceScope,
        absenceEnvelopeScope,
        absenceTrace: absences.length
            ? { leaveDays, sicknessDays, ...(spanning.length ? { spanningPayments: spanning.length } : {}) }
            : undefined,
        extraRegular: extras.reduce((n, w) => n + w.regular!, 0),
        extraBonus: extras.reduce((n, w) => n + (w.bonus ?? 0), 0),
        overlapDays: coverage.overlappingEarningsDays,
        scope,
    };
}

export function composedOverlappingWagePreparation(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: OverlappingWageTrace; scopes: AssumptionScope[] } | undefined {
    const { year, issues } = entry;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const { absences, unidentified } = ordinaryAbsenceRows(year, earnings),
        wages = earnings.filter((r) => r.category === 'employee');
    if (
        !review.start.startsWith('2026-') ||
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, year) ||
        entry.conditionalSources.length ||
        !issues.includes('overlapping-earnings') ||
        issues.some(
            (i) =>
                ![
                    'overlapping-earnings',
                    'partial-document-year',
                    'missing-earnings',
                    'insurance-coverage',
                    ...(absences.length
                        ? [
                              'partially-recognised-insurance',
                              'unpaid-ambiguous',
                              'unpaid-unmatched',
                              ...(year <= 2012 ? ['mixed-ceiling'] : []),
                          ]
                        : []),
                    ...(unidentified.length ? unidentifiedAbsenceIssues : []),
                ].includes(i),
        )
    )
        return;
    if (
        wages.length + absences.length !== earnings.length ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        [...insurance, ...earnings].some(
            (r) => r.start < review.coverage!.start || r.end > review.coverage!.end || r.end >= review.start,
        )
    )
        return;
    const group = distinctOverlappingWages(year, insurance, wages, absences);
    if (!group) return;
    const decisions = [...group.decisions],
        floorSources: AssumptionScope['sources'][number][] = [];
    let days = 0;
    for (const i of insurance) {
        const matching = group.anchorOwners.get(i)!;
        const owned = absences.filter((a) => a.start >= i.start && a.end <= i.end);
        const component = group.components.get(i)!;
        if (component.status !== 'prepared') return;
        days += component.row.days;
        decisions.push(...component.trace.monetaryCells);
        if (component.trace.modernFloor?.mode === 'assumed-no-monthly-uplift')
            floorSources.push(
                { table: 'insurance', page: i.page, serial: i.serial },
                ...[...matching, ...owned].map(({ page, serial }) => ({ table: 'earnings' as const, page, serial })),
            );
    }
    const ledger = accountMonetaryCells(earnings, decisions);
    if (ledger.status !== 'complete' || !positiveMoney(ledger.totals.regular)) return;
    const { regular, bonus } = ledger.totals,
        cap = year <= 2012 ? ordinaryDailyCeiling(year, days, 0, regular + bonus) : undefined;
    if (year <= 2012 && !cap?.withinCeiling) return;
    const scopes = [group.scope];
    if (group.crossOwnerScope) scopes.push(group.crossOwnerScope);
    if (group.partitionScope) scopes.push(group.partitionScope);
    if (group.sameWindowScope) scopes.push(group.sameWindowScope);
    if (group.absenceScope) scopes.push(group.absenceScope);
    if (group.absenceEnvelopeScope) scopes.push(group.absenceEnvelopeScope);
    if (unidentified.length) scopes.push(unidentifiedAbsenceScope(review, year));
    if (cap) scopes.push({ year, rule: 'distinct-wage-historical-ceiling', sources: annualSourceRefs(review, year) });
    if (floorSources.length) scopes.push({ year, rule: 'distinct-wage-ordinary-floor', sources: floorSources });
    if (scopes.some((s) => !preparationScopeValid(review, s))) return;
    return {
        row: { year, regular, bonus, exempt: 0, days },
        trace: {
            regular,
            bonus,
            ...(group.crossOwnerEnvelopes ? { crossOwnerEnvelopes: group.crossOwnerEnvelopes } : {}),
            ...(group.partitionGroups ? { partitionGroups: group.partitionGroups } : {}),
            ...(group.sameWindowGroups ? { sameWindowGroups: group.sameWindowGroups } : {}),
            records: wages.length,
            days,
            ...(group.absenceTrace ? { wageAbsences: group.absenceTrace } : {}),
            ...(unidentified.length ? { assumedUnidentifiedAbsenceDays: unidentified[0]!.unpaidDays! } : {}),
            overlapDays: group.overlapDays,
            dailyLimit: cap?.dailyLimit ?? null,
            annualLimit: cap?.ceiling ?? null,
            monetaryCells: ledger.cells,
            assumedOrdinaryFloor: floorSources.length > 0,
        },
        scopes,
    };
}
