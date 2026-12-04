import { monthlyFloorForSpecialPayments, type MonthlyFloorTrace } from './monthly-floor.js';
import type { AnnualReview, RegistryReview } from './annual-review.js';
import type { SourceRow, EarningsRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';
import { emptyOrZero, positiveMoney, inclusiveSpan, withinCalendarYear } from './preparation-evidence.js';
import {
    ordinaryRelationshipMeetsMinimum,
    combinedOrdinaryMinimum,
    ordinaryAbsenceKind,
    prepareOrdinaryRelationship,
    ordinaryAbsenceRows,
    unidentifiedAbsenceCandidate,
    unidentifiedAbsenceScope,
} from './ordinary-absence.js';
import { distinctOverlappingWages, type DistinctWageAbsenceTrace } from './overlapping-wage-composition.js';
import { ordinaryDailyCeiling } from './ordinary-money.js';
import { efoIntervalBaseCandidates } from './casual-employment-reference.js';
import {
    accountMonetaryCells,
    annualSourceRefs,
    monetaryFields,
    preparationScopeValid,
    type AssumptionScope,
    type MonetaryDecision,
    type AccountedMonetaryCell,
} from './preparation-contracts.js';
import { disjointYearServiceAvailable } from './service-reconciliation.js';
import type { PensionRow } from '../pension.js';

export interface ComposedEfoTrace {
    monthlyFloor?: MonthlyFloorTrace;
    wageOverlapDays?: number;
    crossOwnerEnvelopes?: number;
    partitionGroups?: number;
    sameWindowGroups?: number;
    wageAbsences?: DistinctWageAbsenceTrace;
    assumedUnidentifiedAbsenceDays?: number;
    salary: number;
    bonus: number;
    efoBase: number;
    efoDays: number;
    records: number;
    days: number;
    monetaryCells: readonly AccountedMonetaryCell[];
    assumedOrdinaryFloor: boolean;
    additionalEfoDays?: number;
    historicalCeiling?: { ordinaryGross: number; ordinaryDays: number; ordinaryLimit: number };
}

const special = (r: SourceRow) =>
    r.benefitKind ||
    r.ekhoEvidence ||
    r.kataEvidence ||
    r.agriculturalProducerEvidence ||
    r.agriculturalCooperativeEvidence ||
    r.cooperativeEvidence ||
    r.paidSickLeaveEvidence ||
    r.passiveSicknessBenefit;
const absenceHint = (r: SourceRow) =>
    r.unpaidLeave || r.sicknessBenefit || r.accidentSicknessBenefit || r.childCareSicknessBenefit;
const overlaps = (a: SourceRow, b: SourceRow) => a.start <= b.end && b.start <= a.end;

/** Independently account for a reported EFO base. The theoretical contribution
 * corroborates the base, not an actual or statutory deduction. */
export function efoMonetaryComponent(r: EarningsRow): MonetaryDecision[] | undefined {
    if (
        r.category !== 'casual-employment' ||
        !r.casualEmploymentEvidence ||
        special(r) ||
        absenceHint(r) ||
        ![r.regular, r.bonus, r.profitShare, r.exemptRegular, r.exemptBonus, r.unpaidDays].every(emptyOrZero) ||
        !positiveMoney(r.contributionBase) ||
        !efoIntervalBaseCandidates(r.start, r.end).includes(r.contributionBase) ||
        r.paidPensionContribution !== r.contributionBase / 10
    )
        return;
    return monetaryFields.map((field) => ({
        source: { table: 'earnings', page: r.page, serial: r.serial, field },
        role:
            r[field] === null
                ? 'absent'
                : r[field] === 0
                  ? 'zero'
                  : field === 'contributionBase'
                    ? 'regular'
                    : 'corroborating',
        reason:
            field === 'contributionBase'
                ? 'Reported EFO pension base matching a dated statutory reference (conditional)'
                : field === 'paidPensionContribution'
                  ? 'Theoretical contribution, not a deduction'
                  : 'Empty or zero EFO source field',
    }));
}

/** Ordinary employment and/or EFO from August 2010. Historical ordinary
 * ceiling evidence excludes the qualifying flat-levy EFO base conditionally.
 * Additional divisor days require an exact, fully recognised, disjoint EFO relationship record; never create
 * service from an earnings row or proportionally reduce the EFO base. Counting
 * such earning days despite non-insured EFO status is a separate provisional
 * interpretation, not a verified statutory divisor rule. */
export function composedEfoPreparation(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: ComposedEfoTrace; scopes: AssumptionScope[] } | undefined {
    const { year, issues } = entry;
    const capped = year >= 2010 && year <= 2012;
    if (
        year < 2010 ||
        year > 2026 ||
        !review.start.startsWith('2026-') ||
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, year) ||
        entry.conditionalSources.length ||
        !issues.includes('casual-employment-unresolved') ||
        issues.some(
            (i) =>
                ![
                    'casual-employment-unresolved',
                    'unrecognised-category',
                    'contribution-base',
                    'missing-regular',
                    'overlapping-earnings',
                    'partially-recognised-insurance',
                    'insurance-coverage',
                    'unpaid-ambiguous',
                    'unpaid-unmatched',
                    'partial-document-year',
                    'missing-earnings',
                    ...(capped ? ['mixed-ceiling'] : []),
                ].includes(i),
        )
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year),
        wages = earnings.filter((r) => r.category === 'employee'),
        efo = earnings.filter((r) => r.category === 'casual-employment');
    const { absences, unidentified } = ordinaryAbsenceRows(year, earnings);
    const ordinaryInsurance = insurance.filter((i) => i.category === 'employee'),
        efoInsurance = insurance.filter((i) => i.category === 'casual-employment');
    const monthlyFloor = monthlyFloorForSpecialPayments(review, year, insurance, wages, absences);
    const wageGroup =
        !monthlyFloor && wages.length >= ordinaryInsurance.length
            ? distinctOverlappingWages(year, ordinaryInsurance, wages, absences)
            : undefined;
    if (
        (ordinaryInsurance.length !== wages.length && !wageGroup && !monthlyFloor) ||
        ((unidentified.length || issues.includes('unpaid-unmatched')) && !wageGroup) ||
        ordinaryInsurance.length + efoInsurance.length !== insurance.length ||
        !efo.length ||
        wages.length + absences.length + efo.length !== earnings.length ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        [...insurance, ...earnings].some(
            (r) =>
                special(r) ||
                !withinCalendarYear(r, year) ||
                r.start < review.coverage!.start ||
                r.end > review.coverage!.end ||
                r.end >= review.start,
        ) ||
        insurance.some(
            (i) =>
                absenceHint(i) ||
                !emptyOrZero(i.tenHourWorkdays ?? null) ||
                (i.category === 'employee'
                    ? i.casualEmploymentEvidence
                    : !i.casualEmploymentEvidence || i.recognisedDays !== inclusiveSpan(i)),
        ) ||
        wages.some(
            (w) =>
                w.casualEmploymentEvidence ||
                absenceHint(w) ||
                !emptyOrZero(w.unpaidDays) ||
                (capped && !positiveMoney(w.paidPensionContribution)),
        ) ||
        absences.some((a) => !ordinaryAbsenceKind(a) && !unidentifiedAbsenceCandidate(year, a))
    )
        return;
    const allOrdered = [...insurance].sort((a, b) => a.start.localeCompare(b.start));
    if (allOrdered.some((i, k) => k > 0 && i.start <= allOrdered[k - 1]!.end)) return;
    const ordered = allOrdered.filter((i) => i.category === 'employee');
    const decisions: MonetaryDecision[] = [],
        used = new Set<EarningsRow>(),
        paidPeriods: SourceRow[] = [],
        floorSources: AssumptionScope['sources'][number][] = [];
    let salary = 0,
        days = 0,
        efoBase = 0,
        efoDays = 0,
        additionalEfoDays = 0,
        ordinaryBonus = 0,
        ordinaryCalendarDays = 0,
        ordinaryNonContributoryDays = 0;
    const usedEfoInsurance = new Set<SourceRow>(),
        additionalSources: AssumptionScope['sources'][number][] = [];
    for (const i of ordered) {
        if (monthlyFloor) {
            wages.forEach((w) => used.add(w));
            decisions.push(...monthlyFloor.monetaryCells);
            salary += monthlyFloor.reportedWage;
            days += monthlyFloor.service.insuredDays;
            ordinaryCalendarDays += monthlyFloor.service.insuredDays;
            paidPeriods.push(i);
            continue;
        }
        const matching = wageGroup?.anchorOwners.get(i) ?? wages.filter((w) => w.start === i.start && w.end === i.end),
            owned = absences.filter((a) => a.start >= i.start && a.end <= i.end);
        if (
            !matching.length ||
            (!wageGroup && matching.length !== 1) ||
            [...matching, ...owned].some((r) => used.has(r))
        )
            return;
        const w = matching[0]!;
        const component =
            wageGroup?.components.get(i) ??
            prepareOrdinaryRelationship(year, i, w, owned, capped || !!wageGroup, !!wageGroup);
        if (
            component.status !== 'prepared' ||
            component.proportionalService ||
            !ordinaryRelationshipMeetsMinimum(component)
        )
            return;
        [...matching, ...owned].forEach((r) => used.add(r));
        decisions.push(...component.trace.monetaryCells);
        salary += component.row.regular;
        days += component.row.days;
        ordinaryBonus += component.row.bonus;
        ordinaryCalendarDays += component.trace.calendarDays;
        ordinaryNonContributoryDays += component.trace.unpaidLeaveDays + component.trace.sicknessDays;
        // A count-only absence cannot establish that an EFO date inside its
        // reporting envelope was already an ordinary paid day.
        if (owned.some((a) => efo.some((e) => overlaps(a, e)))) return;
        paidPeriods.push(wageGroup ? i : w);
        if (component.trace.modernFloor?.mode === 'assumed-no-monthly-uplift')
            floorSources.push(
                { table: 'insurance', page: i.page, serial: i.serial },
                ...[...matching, ...owned].map(({ page, serial }) => ({ table: 'earnings' as const, page, serial })),
            );
    }
    if (!combinedOrdinaryMinimum(year, ordered, salary)) return;
    if (wageGroup) {
        wageGroup.extras.forEach((w) => used.add(w));
        decisions.push(...wageGroup.decisions);
        salary += wageGroup.extraRegular;
        ordinaryBonus += wageGroup.extraBonus;
    }
    if (used.size !== wages.length + absences.length) return;
    let last = '';
    for (const r of [...efo].sort((a, b) => a.start.localeCompare(b.start))) {
        const component = efoMonetaryComponent(r);
        if (!component || r.start <= last) return;
        if (!paidPeriods.some((w) => r.start >= w.start && r.end <= w.end)) {
            // A reported base does not prove that service was recognised. For now
            // require an exact counterpart wholly outside ordinary employment.
            // EFO crossing ordinary/absence boundaries needs a different day rule.
            if (ordered.some((i) => overlaps(i, r))) return;
            const matching = efoInsurance.filter((i) => i.start === r.start && i.end === r.end);
            if (matching.length !== 1 || usedEfoInsurance.has(matching[0]!)) return;
            const i = matching[0]!;
            usedEfoInsurance.add(i);
            additionalEfoDays += inclusiveSpan(r);
            additionalSources.push(
                { table: 'insurance', page: i.page, serial: i.serial },
                { table: 'earnings', page: r.page, serial: r.serial },
            );
        }
        decisions.push(...component);
        efoBase += r.contributionBase!;
        efoDays += inclusiveSpan(r);
        last = r.end;
    }
    if (usedEfoInsurance.size !== efoInsurance.length) return;
    // Do not let EFO money consume ordinary ceiling capacity or independent
    // EFO days create more capacity. With no ordinary income the pool is zero.
    const ordinaryCap =
        capped && ordered.length
            ? ordinaryDailyCeiling(year, ordinaryCalendarDays, ordinaryNonContributoryDays, salary + ordinaryBonus)
            : undefined;
    if (capped && ordered.length && (!ordinaryCap || !ordinaryCap.withinCeiling)) return;
    const historicalCeiling = capped
        ? {
              ordinaryGross: salary + ordinaryBonus,
              ordinaryDays: ordinaryCap?.ceilingDays ?? 0,
              ordinaryLimit: ordinaryCap?.ceiling ?? 0,
          }
        : undefined;
    days += additionalEfoDays;
    const ledger = accountMonetaryCells(earnings, decisions);
    if (
        ledger.status !== 'complete' ||
        (monthlyFloor &&
            ledger.totals.regular + ledger.totals.bonus + ledger.totals.exempt + monthlyFloor.adjustment > 1e12) ||
        ledger.totals.regular + ledger.totals.bonus + ledger.totals.exempt > 1e12
    )
        return;
    const scopes: AssumptionScope[] = [{ year, rule: 'composed-efo-netting', sources: annualSourceRefs(review, year) }];
    if (wageGroup) {
        scopes.push(wageGroup.scope);
        if (wageGroup.crossOwnerScope) scopes.push(wageGroup.crossOwnerScope);
        if (wageGroup.partitionScope) scopes.push(wageGroup.partitionScope);
        if (wageGroup.sameWindowScope) scopes.push(wageGroup.sameWindowScope);
        if (wageGroup.absenceScope) scopes.push(wageGroup.absenceScope);
        if (wageGroup.absenceEnvelopeScope) scopes.push(wageGroup.absenceEnvelopeScope);
    }
    if (unidentified.length) scopes.push(unidentifiedAbsenceScope(review, year));
    if (historicalCeiling)
        scopes.push({ year, rule: 'composed-efo-historical-ceiling', sources: annualSourceRefs(review, year) });
    if (additionalSources.length)
        scopes.push({ year, rule: 'composed-efo-independent-days', sources: additionalSources });
    if (monthlyFloor)
        scopes.push({ year, rule: 'ordinary-monthly-contribution-floor', sources: annualSourceRefs(review, year) });
    if (floorSources.length) scopes.push({ year, rule: 'composed-efo-ordinary-floor', sources: floorSources });
    if (scopes.some((s) => !preparationScopeValid(review, s))) return;
    return {
        row: {
            year,
            regular: ledger.totals.regular + (monthlyFloor?.adjustment ?? 0),
            bonus: ledger.totals.bonus,
            exempt: ledger.totals.exempt,
            days,
            ...(historicalCeiling
                ? { capAlreadyApplied: true, capDays: historicalCeiling.ordinaryDays, assumedEfoOutsideCap: efoBase }
                : {}),
        },
        trace: {
            salary,
            ...(monthlyFloor ? { monthlyFloor } : {}),
            ...(wageGroup
                ? {
                      ...(wageGroup.crossOwnerEnvelopes ? { crossOwnerEnvelopes: wageGroup.crossOwnerEnvelopes } : {}),
                      ...(wageGroup.partitionGroups ? { partitionGroups: wageGroup.partitionGroups } : {}),
                      ...(wageGroup.sameWindowGroups ? { sameWindowGroups: wageGroup.sameWindowGroups } : {}),
                      wageOverlapDays: wageGroup.overlapDays,
                      ...(wageGroup.absenceTrace ? { wageAbsences: wageGroup.absenceTrace } : {}),
                  }
                : {}),
            ...(unidentified.length ? { assumedUnidentifiedAbsenceDays: unidentified[0]!.unpaidDays! } : {}),
            bonus: ledger.totals.bonus,
            efoBase,
            efoDays,
            records: efo.length,
            days,
            monetaryCells: ledger.cells,
            assumedOrdinaryFloor: floorSources.length > 0,
            ...(historicalCeiling ? { historicalCeiling } : {}),
            ...(additionalEfoDays ? { additionalEfoDays } : {}),
        },
        scopes,
    };
}
