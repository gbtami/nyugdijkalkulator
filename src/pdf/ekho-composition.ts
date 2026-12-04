import { monthlyFloorForSpecialPayments } from './monthly-floor.js';
import { specialCrossRelationshipScope } from './special-cross-relationship.js';
import { specialAbsenceEnvelopeScope, paidEnvelopeDays } from './special-absence-envelope.js';
import { distinctOverlappingWages } from './overlapping-wage-composition.js';
import { ekhoRegime } from '../ekho-regime.js';
import type { AnnualReview, RegistryReview } from './annual-review.js';
import type { SourceRow, EarningsRow } from './registry-layout.js';
import type { PensionRow } from '../pension.js';
import { sourceRecordsForYear } from './source-records.js';
import { DAY_MS, emptyOrZero, inclusiveSpan, positiveMoney, withinCalendarYear } from './preparation-evidence.js';
import {
    ordinaryRelationshipMeetsMinimum,
    combinedOrdinaryMinimum,
    ordinaryAbsenceKind,
    prepareOrdinaryRelationship,
    ordinaryAbsenceRows,
    unidentifiedAbsenceScope,
} from './ordinary-absence.js';
import {
    accountMonetaryCells,
    annualSourceRefs,
    monetaryFields,
    preparationScopeValid,
    type AssumptionScope,
    type MonetaryDecision,
} from './preparation-contracts.js';
import { plausibleFullRate, ambiguousCappedEkhoRatio } from './ekho-reference.js';
import type { MonthlyFloorTrace } from './monthly-floor.js';
import type { ProportionalServiceTrace } from './proportional-service.js';
import type { DistinctWageAbsenceTrace } from './overlapping-wage-composition.js';
import type { AccountedMonetaryCell } from './preparation-contracts.js';

import { roundProduct } from '../rounding.js';
import { ordinaryDailyCeiling } from './ordinary-money.js';
import { dailyCeiling } from '../historical.js';
import { disjointYearServiceAvailable, overlapYearServiceAvailable } from './service-reconciliation.js';
import { proportionalPeriodService } from './proportional-service.js';

export interface ComposedEkhoTrace {
    monthlyFloor?: MonthlyFloorTrace;
    bonusService?: ProportionalServiceTrace;
    recognitionPreservedLeaveDays?: number;
    specialCrossRelationship?: true;
    specialAbsenceEnvelope?: true;
    crossOwnerEnvelopes?: number;
    partitionGroups?: number;
    sameWindowGroups?: number;
    wageAbsences?: DistinctWageAbsenceTrace;
    assumedUnidentifiedAbsenceDays?: number;
    independentService?: {
        screenGross: number;
        minimumWageTotal: number;
        days: number;
        additionalDays: number;
        overlapDays: number;
    }[];
    monetaryCells: readonly AccountedMonetaryCell[];
    assumedOrdinaryFloor?: boolean;
    salary: number;
    bonus: number;
    originalBase: number;
    gross: number;
    afterContributions: number;
    records: number;
    days: number;
    overlapDays?: number;
    historicalCeiling?: number;
}

const special = (r: SourceRow) =>
    r.benefitKind ||
    r.kataEvidence ||
    r.agriculturalProducerEvidence ||
    r.agriculturalCooperativeEvidence ||
    r.cooperativeEvidence ||
    r.casualEmploymentEvidence ||
    r.paidSickLeaveEvidence ||
    r.passiveSicknessBenefit;
const absenceHint = (r: SourceRow) =>
    r.unpaidLeave || r.sicknessBenefit || r.accidentSicknessBenefit || r.childCareSicknessBenefit;
const overlaps = (a: SourceRow, b: SourceRow) => a.start <= b.end && b.start <= a.end;

/** Account for the original reported base, NOT the converted pension gross.
 * The annual caller converts the aggregate exactly once. The reported
 * contribution only corroborates the provisional original-base hypothesis. */
export function ekhoMonetaryComponent(r: EarningsRow): MonetaryDecision[] | undefined {
    const regime = ekhoRegime(Number(r.start.slice(0, 4)));
    if (
        !regime ||
        r.category !== 'ekho' ||
        !r.ekhoEvidence ||
        special(r) ||
        absenceHint(r) ||
        ![r.regular, r.bonus, r.profitShare, r.exemptRegular, r.exemptBonus, r.unpaidDays].every(emptyOrZero) ||
        !positiveMoney(r.contributionBase) ||
        !positiveMoney(r.paidPensionContribution) ||
        !plausibleFullRate(r.contributionBase, r.paidPensionContribution, regime.pensionTenths)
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
                ? 'Original EKHO base before pension-gross conversion (conditional)'
                : field === 'paidPensionContribution'
                  ? 'Reported EKHO amount corroborates original base, not a pension deduction'
                  : 'Empty or zero EKHO source field',
    }));
}

/** Conservative historical cap screen. In 2006–07 use half the original
 * base; from 2008 use the full base. Each source envelope must fit,
 * and every group constrained to the same date window must fit even if all
 * payments belong to one relationship. The union check handles disjoint gaps.
 * This is not a reconstruction of payment dates or legal relationship IDs. */
export function historicalEkhoCeiling(
    year: number,
    days: number,
    ordinaryGross: number,
    originalBase: number,
    rows: readonly EarningsRow[],
    exactAbsences: readonly SourceRow[] = [],
) {
    const regime = ekhoRegime(year);
    if (!regime) return;
    // Ceil the aggregate fraction for the integer annual threshold.
    const cap = ordinaryDailyCeiling(year, days, 0, ordinaryGross + Math.ceil(originalBase / regime.capDivisor)),
        limit = dailyCeiling(year);
    if (!cap?.withinCeiling || limit === null) return;
    const union = new Set<number>();
    for (const r of rows)
        for (let d = Date.parse(r.start); d <= Date.parse(r.end); d += DAY_MS)
            if (!exactAbsences.some((a) => d >= Date.parse(a.start) && d <= Date.parse(a.end))) union.add(d);
    if (originalBase > regime.capDivisor * limit * union.size) return;
    const ordered = [...rows].sort((a, b) => a.end.localeCompare(b.end));
    for (const start of new Set(rows.map((r) => r.start))) {
        let total = 0;
        for (const r of ordered)
            if (r.start >= start) {
                total += r.contributionBase!;
                if (total > regime.capDivisor * limit * paidEnvelopeDays({ start, end: r.end }, exactAbsences)) return;
            }
    }
    return cap.ceiling;
}

/** Composition (2006–2026): ordinary paid days plus separately recognised,
 * EKHO periods under an explicit paid/full amount-service hypothesis.
 * Use the income-year conversion and provisional deduction. The
 * capped period requires a distinct historical full-rate/ceiling assumption. */
export function composedEkhoPreparation(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: ComposedEkhoTrace; scopes: AssumptionScope[] } | undefined {
    const { year, issues } = entry,
        capped = year <= 2012,
        regime = ekhoRegime(year);
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const { absences, unidentified } = ordinaryAbsenceRows(year, earnings);
    if (unidentified.length > 1) return;
    if (
        !regime ||
        !review.start.startsWith('2026-') ||
        !review.coverage ||
        review.layoutIssues.length ||
        entry.conditionalSources.length ||
        !issues.includes('ekho-unresolved') ||
        issues.some(
            (i) =>
                ![
                    'ekho-unresolved',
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
    const wages = earnings.filter((r) => r.category === 'employee'),
        ekho = earnings.filter((r) => r.category === 'ekho');
    const ordinaryInsurance = insurance.filter((i) => i.category === 'employee'),
        ekhoInsurance = insurance.filter((i) => i.category === 'ekho');
    if (
        !wages.length ||
        ordinaryInsurance.length > wages.length ||
        !ekho.length ||
        wages.length + absences.length + ekho.length !== earnings.length ||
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
                !((i.category === 'employee' && !i.ekhoEvidence) || (i.category === 'ekho' && i.ekhoEvidence)) ||
                absenceHint(i) ||
                !emptyOrZero(i.tenHourWorkdays ?? null),
        ) ||
        wages.some(
            (w) =>
                w.ekhoEvidence ||
                absenceHint(w) ||
                !emptyOrZero(w.unpaidDays) ||
                !positiveMoney(w.paidPensionContribution),
        ) ||
        absences.some((a) => a.ekhoEvidence || (!ordinaryAbsenceKind(a) && !unidentified.includes(a)))
    )
        return;
    const monthlyFloor = monthlyFloorForSpecialPayments(review, year, insurance, wages, absences);
    // Disjoint annual proposals may rely on the final career service proof.
    // Own-year EKHO overlaps retain their narrower eligibility checks.
    if (!disjointYearServiceAvailable(review, year) && !overlapYearServiceAvailable(review, year)) return;
    const wageGroup =
        !monthlyFloor && wages.length >= ordinaryInsurance.length
            ? distinctOverlappingWages(year, ordinaryInsurance, wages, absences, false, ekhoInsurance.length === 0)
            : undefined;
    if (wages.length !== ordinaryInsurance.length && !wageGroup && !monthlyFloor) return;
    const allOrdered = [...insurance].sort((a, b) => a.start.localeCompare(b.start));
    const ordered = allOrdered.filter((i) => i.category === 'employee');
    const ekhoOrdered = allOrdered.filter((i) => i.category === 'ekho');
    // Distinct categories may overlap; never infer identity within one family.
    if ([ordered, ekhoOrdered].some((rs) => rs.some((i, k) => k > 0 && i.start <= rs[k - 1]!.end))) return;
    const crossOverlap = ekhoOrdered.some((i) => ordered.some((w) => overlaps(i, w)));
    if (
        crossOverlap &&
        (!overlapYearServiceAvailable(review, year) ||
            absences.length ||
            insurance.some((i) => i.recognisedDays !== inclusiveSpan(i)))
    )
        return;
    const used = new Set<EarningsRow>(),
        decisions: MonetaryDecision[] = [],
        covered = new Set<number>(),
        floorSources: AssumptionScope['sources'][number][] = [];
    let salary = 0,
        days = 0,
        originalBase = 0,
        recognitionPreservedLeaveDays = 0;
    let bonusService: ComposedEkhoTrace['bonusService'];
    for (const i of ordered) {
        if (monthlyFloor) {
            wages.forEach((w) => used.add(w));
            decisions.push(...monthlyFloor.monetaryCells);
            salary += monthlyFloor.reportedWage;
            days += monthlyFloor.service.insuredDays;
            for (let d = Date.parse(i.start); d <= Date.parse(i.end); d += DAY_MS) covered.add(d);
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
        const w = matching[0]!,
            component =
                wageGroup?.components.get(i) ??
                prepareOrdinaryRelationship(
                    year,
                    i,
                    w,
                    owned,
                    capped,
                    unidentified.length > 0,
                    [],
                    false,
                    ekhoInsurance.length === 0,
                    false,
                    insurance.length === 1 && wages.length === 1,
                );
        if (
            component.status !== 'prepared' ||
            component.proportionalService ||
            !ordinaryRelationshipMeetsMinimum(component) ||
            component.row.exempt
        )
            return;
        [...matching, ...owned].forEach((r) => used.add(r));
        decisions.push(...component.trace.monetaryCells);
        salary += component.row.regular;
        days += component.row.days;
        recognitionPreservedLeaveDays += component.trace.recognitionPreservedLeaveDays ?? 0;
        bonusService = component.trace.bonusService ?? bonusService;
        for (const period of wageGroup?.crossOwnerEnvelopes ? [i] : matching)
            for (let d = Date.parse(period.start); d <= Date.parse(period.end); d += DAY_MS) covered.add(d);
        if (component.trace.modernFloor?.mode === 'assumed-no-monthly-uplift')
            floorSources.push(
                { table: 'insurance', page: i.page, serial: i.serial },
                ...[...matching, ...owned].map(({ page, serial }) => ({ table: 'earnings' as const, page, serial })),
            );
    }
    if (wageGroup) {
        wageGroup.extras.forEach((w) => used.add(w));
        decisions.push(...wageGroup.decisions);
        salary += wageGroup.extraRegular;
    }
    if (used.size !== wages.length + absences.length || !combinedOrdinaryMinimum(year, ordered, salary)) return;
    const absenceEnvelope = specialAbsenceEnvelopeScope(year, ekho, ordered, ekhoInsurance, absences);
    if (absenceEnvelope === null) return;
    const crossPayment = specialCrossRelationshipScope(year, ekho, ordered, ekhoInsurance, absences, absenceEnvelope);
    if (!crossPayment) return;
    // An earnings envelope alone is not evidence of additional insurance or
    // paid days. Only exact, exclusive matches to separately recognised records
    // may add days. The converted gross minimum is a conservative no-reduction
    // screen, not an adjudication of the underlying employment category.
    const independent = new Set<EarningsRow>(),
        independentSources: AssumptionScope['sources'][number][] = [],
        independentService: NonNullable<ComposedEkhoTrace['independentService']> = [];
    for (const i of ekhoInsurance) {
        const matching = ekho.filter((e) => overlaps(e, i));
        if (i.recognisedDays !== inclusiveSpan(i) || matching.length !== 1 || absences.some((a) => overlaps(a, i)))
            return;
        const e = matching[0]!;
        if (e.start !== i.start || e.end !== i.end || !ekhoMonetaryComponent(e)) return;
        // Round down here to avoid using pension-gross rounding to pass the screen.
        const gross = Math.floor((e.contributionBase! * regime.grossPercent) / 100);
        const service = proportionalPeriodService(i.start, i.end, gross);
        if (!service || gross < service.minimumWageTotal || service.amountDays !== i.recognisedDays) return;
        let overlapDays = 0;
        for (let d = Date.parse(i.start); d <= Date.parse(i.end); d += DAY_MS) if (covered.has(d)) overlapDays++;
        const additionalDays = i.recognisedDays - overlapDays;
        independent.add(e);
        days += additionalDays;
        independentSources.push(
            { table: 'insurance', page: i.page, serial: i.serial },
            { table: 'earnings', page: e.page, serial: e.serial },
        );
        independentService.push({
            screenGross: gross,
            minimumWageTotal: service.minimumWageTotal,
            days: i.recognisedDays,
            additionalDays,
            overlapDays,
        });
    }
    if (independentService.length) {
        // When adjacent relationships split a month, their separate prorated
        // minimums may not reach a full monthly minimum (e.g. February).
        const combinedGross =
            salary - (wageGroup?.extraRegular ?? 0) + independentService.reduce((n, r) => n + r.screenGross, 0);
        // Merge overlapping envelopes (not merely adjacent ones) before using
        // the disjoint-interval minimum helper. For the overlap path also screen
        // the complete paid union, including split months and intervening gaps.
        const union: { start: string; end: string }[] = [];
        for (const i of allOrdered) {
            const last = union.at(-1);
            if (last && i.start <= last.end) {
                if (i.end > last.end) last.end = i.end;
            } else union.push({ start: i.start, end: i.end });
        }
        if (crossOverlap) {
            const iso = (d: number) => new Date(d).toISOString().slice(0, 10);
            const gaps = union.flatMap((i, k) =>
                k > 0 && Date.parse(i.start) > Date.parse(union[k - 1]!.end) + DAY_MS
                    ? [{ start: iso(Date.parse(union[k - 1]!.end) + DAY_MS), end: iso(Date.parse(i.start) - DAY_MS) }]
                    : [],
            );
            const service = proportionalPeriodService(union[0]!.start, union.at(-1)!.end, combinedGross, [], gaps);
            if (!service || service.insuredDays !== days || combinedGross < service.minimumWageTotal) return;
        }
        const combined = combinedOrdinaryMinimum(year, union, combinedGross);
        if (!combined || combinedGross < (combined.upperBound ?? 0)) return;
    }
    const keys = new Set<string>();
    for (const r of ekho) {
        const component = ekhoMonetaryComponent(r),
            key = [r.start, r.end, r.contributionBase].join('/');
        if (!component || keys.has(key)) return;
        if (ambiguousCappedEkhoRatio(year, r.contributionBase!, r.paidPensionContribution!)) return;
        if (!independent.has(r))
            for (let d = Date.parse(r.start); d <= Date.parse(r.end); d += DAY_MS) if (!covered.has(d)) return;
        keys.add(key);
        decisions.push(...component);
        originalBase += r.contributionBase!;
    }
    const ledger = accountMonetaryCells(earnings, decisions);
    if (
        ledger.status !== 'complete' ||
        (monthlyFloor &&
            ledger.totals.regular + ledger.totals.bonus + ledger.totals.exempt + monthlyFloor.adjustment > 1e12) ||
        ledger.totals.regular !== salary + originalBase ||
        !positiveMoney(originalBase) ||
        !positiveMoney(salary + originalBase + ledger.totals.bonus)
    )
        return;
    const historicalCeiling = capped
        ? historicalEkhoCeiling(
              year,
              days,
              salary + ledger.totals.bonus,
              originalBase,
              ekho,
              absenceEnvelope ? absences : [],
          )
        : undefined;
    if (capped && historicalCeiling === undefined) return;
    const gross = roundProduct(originalBase, regime.grossPercent, 100);
    if (!positiveMoney(gross)) return;
    const scopes: AssumptionScope[] = [
        { year, rule: 'composed-ekho-netting', sources: annualSourceRefs(review, year) },
    ];
    if (bonusService)
        scopes.push({ year, rule: 'ordinary-bonus-full-service', sources: annualSourceRefs(review, year) });
    if (recognitionPreservedLeaveDays)
        scopes.push({ year, rule: 'recognition-preserving-leave', sources: annualSourceRefs(review, year) });
    if (absenceEnvelope) scopes.push(absenceEnvelope);
    if (crossPayment.scope) scopes.push(crossPayment.scope);
    if (capped)
        scopes.push({ year, rule: 'composed-ekho-historical-ceiling', sources: annualSourceRefs(review, year) });
    if (independentSources.length)
        scopes.push({ year, rule: 'composed-ekho-independent-service', sources: independentSources });
    if (crossOverlap)
        scopes.push({ year, rule: 'composed-ekho-overlap-paid', sources: annualSourceRefs(review, year) });
    if (monthlyFloor)
        scopes.push({ year, rule: 'ordinary-monthly-contribution-floor', sources: annualSourceRefs(review, year) });
    if (floorSources.length) scopes.push({ year, rule: 'composed-ekho-ordinary-floor', sources: floorSources });
    if (wageGroup) {
        scopes.push(wageGroup.scope);
        if (wageGroup.crossOwnerScope) scopes.push(wageGroup.crossOwnerScope);
        if (wageGroup.partitionScope) scopes.push(wageGroup.partitionScope);
        if (wageGroup.sameWindowScope) scopes.push(wageGroup.sameWindowScope);
        if (wageGroup.absenceScope) scopes.push(wageGroup.absenceScope);
        if (wageGroup.absenceEnvelopeScope) scopes.push(wageGroup.absenceEnvelopeScope);
    }
    if (unidentified.length) scopes.push(unidentifiedAbsenceScope(review, year));
    if (scopes.some((s) => !preparationScopeValid(review, s))) return;
    return {
        row: {
            year,
            regular: salary + (monthlyFloor?.adjustment ?? 0) + gross,
            bonus: ledger.totals.bonus,
            exempt: 0,
            days,
            assumedEkhoBase: originalBase,
            ...(capped ? { capAlreadyApplied: true } : {}),
        },
        trace: {
            salary,
            ...(monthlyFloor ? { monthlyFloor } : {}),
            ...(bonusService ? { bonusService } : {}),
            ...(recognitionPreservedLeaveDays ? { recognitionPreservedLeaveDays } : {}),
            ...(absenceEnvelope ? { specialAbsenceEnvelope: true as const } : {}),
            ...(crossPayment.scope ? { specialCrossRelationship: true as const } : {}),
            ...(unidentified.length ? { assumedUnidentifiedAbsenceDays: unidentified[0]!.unpaidDays! } : {}),
            ...(wageGroup
                ? {
                      ...(wageGroup.crossOwnerEnvelopes ? { crossOwnerEnvelopes: wageGroup.crossOwnerEnvelopes } : {}),
                      ...(wageGroup.partitionGroups ? { partitionGroups: wageGroup.partitionGroups } : {}),
                      ...(wageGroup.sameWindowGroups ? { sameWindowGroups: wageGroup.sameWindowGroups } : {}),
                      overlapDays: wageGroup.overlapDays,
                      ...(wageGroup.absenceTrace ? { wageAbsences: wageGroup.absenceTrace } : {}),
                  }
                : {}),
            bonus: ledger.totals.bonus,
            originalBase,
            gross,
            afterContributions: roundProduct(gross, 1000 - regime.deductionTenths, 1000),
            records: ekho.length,
            days,
            monetaryCells: ledger.cells,
            ...(capped ? { historicalCeiling } : {}),
            assumedOrdinaryFloor: floorSources.length > 0,
            ...(independentService.length ? { independentService } : {}),
        },
        scopes,
    };
}
