import { disjointYearServiceAvailable } from './service-reconciliation.js';
import { roundProduct } from '../rounding.js';
import type { CalendarInterval } from '../divisor-days.js';
import type { AnnualReview, RegistryReview } from './annual-review.js';
import type { SourceRow, EarningsRow, InsuranceRow } from './registry-layout.js';
import {
    emptyOrZero,
    inclusiveSpan,
    positiveMoney,
    withinCalendarYear,
    validDay,
    DAY_MS,
} from './preparation-evidence.js';
import {
    annualSourceRefs,
    preparationScopeValid,
    accountMonetaryCells,
    monetaryFields,
    type AccountedMonetaryCell,
    type AssumptionScope,
} from './preparation-contracts.js';
import {
    ordinaryDailyCeiling,
    ordinaryGrossAccounting,
    ordinaryTransitionCeiling,
    ordinaryTransitionComposition,
    ordinaryModernFloor,
    type TransitionCeilingComponent,
    type TransitionAllocationBucket,
} from './ordinary-money.js';
import { proportionalPeriodService, type ProportionalServiceTrace } from './proportional-service.js';
import { supportedSickness } from './sickness-evidence.js';
import { sourceRecordsForYear } from './source-records.js';
import type { PensionRow } from '../pension.js';

export interface OrdinaryAbsence extends CalendarInterval {
    kind: 'leave' | 'sickness';
    days: number;
}
export type AbsenceFailure =
    | 'ambiguous-owner'
    | 'invalid-interval-or-count'
    | 'overlapping-absences'
    | 'service-deficit'
    | 'missing-date-for-minimum'
    | 'bonus-service-base-unresolved'
    | 'unsupported-source'
    | 'above-daily-ceiling'
    | 'historical-low-pay'
    | 'early-ceiling-allocation'
    | 'early-ceiling-period-unresolved'
    | 'monthly-floor-unresolved'
    | 'multiple-service-unresolved';
export type AbsenceReconciliation =
    | { status: 'unresolved'; reason: AbsenceFailure }
    | {
          status: 'reconciled';
          calendarDays: number;
          recognisedDays: number;
          unpaidLeaveDays: number;
          sicknessDays: number;
          divisorDays: number;
          countOnlyAbsenceDays: number;
          unexplainedExcludedDays: number;
          recognitionPreservedLeaveDays?: number;
          exactLeave: CalendarInterval[];
          exactSickness: CalendarInterval[];
      };
const fail = (reason: AbsenceFailure) => ({ status: 'unresolved' as const, reason });

/** Calendar evidence, not a legal regime selector. A count-only row describes
 * a reporting envelope, not an interval of absence. One such row with no
 * other absences avoids guessing overlap or ownership within that envelope. */
export function reconcileOrdinaryAbsences(
    period: CalendarInterval,
    recognisedDays: number,
    absences: readonly OrdinaryAbsence[],
    allowRecognitionDeficit = false,
    allowRecognitionPreservation = false,
): AbsenceReconciliation {
    const year = Number(period.start.slice(0, 4)),
        calendarDays = inclusiveSpan(period);
    if (
        !withinCalendarYear(period, year) ||
        !Number.isSafeInteger(recognisedDays) ||
        recognisedDays <= 0 ||
        recognisedDays > calendarDays
    )
        return fail('invalid-interval-or-count');
    const ordered = [...absences].sort((a, b) => a.start.localeCompare(b.start));
    let unpaidLeaveDays = 0,
        sicknessDays = 0,
        countOnlyAbsenceDays = 0,
        last = '';
    const exactLeave: CalendarInterval[] = [],
        exactSickness: CalendarInterval[] = [];
    for (const a of ordered) {
        if (
            !withinCalendarYear(a, year) ||
            a.start < period.start ||
            a.end > period.end ||
            !Number.isSafeInteger(a.days) ||
            a.days <= 0 ||
            a.days > inclusiveSpan(a)
        )
            return fail('invalid-interval-or-count');
        if (a.start <= last) return fail('overlapping-absences');
        last = a.end;
        if (a.days !== inclusiveSpan(a)) {
            if (ordered.length !== 1) return fail('overlapping-absences');
            if (a.start !== period.start || a.end !== period.end) return fail('invalid-interval-or-count');
            countOnlyAbsenceDays = a.days;
        } else (a.kind === 'leave' ? exactLeave : exactSickness).push({ start: a.start, end: a.end });
        if (a.kind === 'leave') unpaidLeaveDays += a.days;
        else sicknessDays += a.days;
    }
    const recognitionPreservedLeaveDays =
        allowRecognitionPreservation &&
        recognisedDays === calendarDays &&
        unpaidLeaveDays > 0 &&
        !sicknessDays &&
        !countOnlyAbsenceDays
            ? unpaidLeaveDays
            : 0;
    const unexplainedExcludedDays = calendarDays - unpaidLeaveDays - recognisedDays + recognitionPreservedLeaveDays;
    // A residual count is not a dated absence. Only the opted-in, exact-leave
    // hypothesis may treat it as additional non-earning days.
    if (
        unexplainedExcludedDays !== 0 &&
        (!allowRecognitionDeficit ||
            unexplainedExcludedDays < 0 ||
            !exactLeave.length ||
            sicknessDays ||
            countOnlyAbsenceDays)
    )
        return fail('service-deficit');
    const divisorDays = recognisedDays - sicknessDays - recognitionPreservedLeaveDays;
    if (divisorDays <= 0) return fail('invalid-interval-or-count');
    return {
        status: 'reconciled',
        calendarDays,
        recognisedDays,
        unpaidLeaveDays,
        sicknessDays,
        divisorDays,
        countOnlyAbsenceDays,
        unexplainedExcludedDays,
        ...(recognitionPreservedLeaveDays ? { recognitionPreservedLeaveDays } : {}),
        exactLeave,
        exactSickness,
    };
}

export interface OrdinaryAbsenceTrace {
    calendarDays: number;
    recognisedDays: number;
    unpaidLeaveDays: number;
    sicknessDays: number;
    paidPeriodMinimum?: number;
    historicalProfitShareGross?: number;
    historicalCeiling?: number;
    ceilingDays?: number;
    transitionCeiling?: {
        ceiling: number | null;
        cappedPeriodMonths: number;
        dailyPeriodDays: number;
        allocationSafeCeiling: number | null;
        allocationBuckets?: readonly TransitionAllocationBucket[];
    };
    countOnlyAbsenceDays?: number;
    minimumIsUpperBound?: true;
    modernFloor?: NonNullable<ReturnType<typeof ordinaryModernFloor>> | { mode: 'composed-no-uplift' };
    monetaryCells: readonly AccountedMonetaryCell[];
    relationships?: readonly {
        insurance: { page: number; serial: number };
        wage: { page: number; serial: number };
        absences: readonly { page: number; serial: number }[];
        calendarDays: number;
        recognisedDays: number;
        divisorDays: number;
        paidPeriodMinimum?: number;
        minimumIsUpperBound?: true;
        modernFloor?: NonNullable<ReturnType<typeof ordinaryModernFloor>>;
    }[];
    combinedMinimumUpperBound?: number;
    assumedUnidentifiedAbsenceDays?: number;
    unexplainedExcludedDays?: number;
    recognitionPreservedLeaveDays?: number;
    bonusService?: ProportionalServiceTrace;
}
export type OrdinaryAbsencePreparation =
    | { status: 'not-applicable' }
    | { status: 'unresolved'; reason: AbsenceFailure }
    | {
          status: 'prepared';
          row: PensionRow;
          trace: OrdinaryAbsenceTrace;
          proportionalService?: ProportionalServiceTrace;
      };
/** Special-income callers need independent monetary evidence for full ordinary
 * service, not merely a day count rounded up to the full interval. Respect
 * the pre-1997 boundary and the explicitly corroborated bonus hypothesis.
 * paidPeriodMinimum already includes the conservative full-period reference
 * for recognition-preserving leave and upper bounds for count-only absences. */
export function ordinaryRelationshipMeetsMinimum(
    component: Extract<OrdinaryAbsencePreparation, { status: 'prepared' }>,
): boolean {
    const { row, trace } = component;
    return (
        row.year < 1997 ||
        (trace.paidPeriodMinimum !== undefined && (trace.bonusService?.gross ?? row.regular) >= trace.paidPeriodMinimum)
    );
}
const special = (r: SourceRow) =>
    r.benefitKind ||
    r.ekhoEvidence ||
    r.kataEvidence ||
    r.agriculturalProducerEvidence ||
    r.agriculturalCooperativeEvidence ||
    r.cooperativeEvidence ||
    r.casualEmploymentEvidence ||
    r.paidSickLeaveEvidence ||
    r.passiveSicknessBenefit;
const absenceHint = (r: SourceRow) =>
    r.unpaidLeave || r.sicknessBenefit || r.accidentSicknessBenefit || r.childCareSicknessBenefit;
export const ordinaryAbsenceKind = (r: EarningsRow): OrdinaryAbsence['kind'] | undefined =>
    special(r) || r.category !== 'unpaid'
        ? undefined
        : supportedSickness(r)
          ? 'sickness'
          : r.unpaidLeave && !r.sicknessBenefit && !r.accidentSicknessBenefit && !r.childCareSicknessBenefit
            ? 'leave'
            : undefined;

/** A narrow hypothesis about an exact, explicitly reported non-earning
 * interval, not a parser classification. Neither a missing row nor a
 * service deficit alone establishes its dates or cause. */
export const unidentifiedAbsenceRule = 'unidentified-non-earning-absence';
export function unidentifiedAbsenceCandidate(year: number, r: EarningsRow): boolean {
    return (
        year >= 1997 &&
        year <= 2012 &&
        (r.category === 'other' || r.category === 'unpaid') &&
        !special(r) &&
        !absenceHint(r) &&
        !r.cooperativeSubtype &&
        withinCalendarYear(r, year) &&
        Number.isSafeInteger(r.unpaidDays) &&
        r.unpaidDays! > 0 &&
        r.unpaidDays === inclusiveSpan(r) &&
        monetaryFields.every((f) => emptyOrZero(r[f]))
    );
}
export function ordinaryAbsenceRows(year: number, earnings: readonly EarningsRow[]) {
    const unidentified = earnings.filter((r) => unidentifiedAbsenceCandidate(year, r));
    const absences = earnings.filter((r) => r.category === 'unpaid' || unidentified.includes(r));
    return { absences, unidentified };
}
export function unidentifiedAbsenceScope(review: RegistryReview, year: number): AssumptionScope {
    return { year, rule: unidentifiedAbsenceRule, sources: annualSourceRefs(review, year) };
}
// Extra diagnostics are permitted only on the explicit unidentified path;
// callers still account for every source and validate all other categories.
export const unidentifiedAbsenceIssues = [
    'unrecognised-category',
    'missing-regular',
    'missing-earnings',
    'unpaid-unmatched',
];

/** Ordinary regimes (1988–91, 1992–2012 conditional, 2013–19, 2020–26 conditional), 2026 award.
 * These are implementation intervals, not statutory absence cutoffs.
 * Pre-1997 service is preserved; later exact paid dates use Vhr 56;
 * count-only dates can establish full amount service when regular pay alone
 * exceeds the full-interval minimum (a sufficient upper bound). */
export function ordinaryAbsencePreparation(review: RegistryReview, entry: AnnualReview): OrdinaryAbsencePreparation {
    const { year, issues } = entry;
    const early = year >= 1988 && year <= 1991,
        capped = year >= 1994 && year <= 2012,
        transition = year === 1992 || year === 1993;
    if (
        (!early && !transition && !capped && (year < 2013 || year > 2026)) ||
        !review.start.startsWith('2026-') ||
        !issues.some(
            (i) =>
                i === 'partially-recognised-insurance' ||
                i === 'unpaid-ambiguous' ||
                (transition && i === 'early-ceiling'),
        )
    )
        return { status: 'not-applicable' };
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const { absences, unidentified } = ordinaryAbsenceRows(year, earnings),
        wages = earnings.filter((r) => r.category === 'employee');
    if (unidentified.length > 1) return fail('unsupported-source');
    if (!unidentified.length && !absences.some((a) => absenceHint(a))) return { status: 'not-applicable' };
    if (insurance.length !== 1 || wages.length !== 1) {
        return composeDisjointOrdinary(review, entry, insurance, wages, absences, earnings, unidentified.length > 0);
    }
    const i = insurance[0]!,
        w = wages[0]!;
    if (
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, year) ||
        entry.conditionalSources.length ||
        issues.some(
            (code) =>
                ![
                    'partially-recognised-insurance',
                    'insurance-coverage',
                    'partial-document-year',
                    'unpaid-ambiguous',
                    ...(capped ? ['mixed-ceiling'] : []),
                    ...(transition ? ['early-ceiling'] : []),
                    ...(unidentified.length ? unidentifiedAbsenceIssues : []),
                ].includes(code),
        ) ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        wages.length + absences.length !== earnings.length ||
        i.category !== 'employee' ||
        (i.tenHourWorkdays !== undefined && !emptyOrZero(i.tenHourWorkdays)) ||
        w.start < review.coverage.start ||
        w.end > review.coverage.end ||
        w.end >= review.start ||
        [i, w, ...absences].some(special) ||
        [i, w].some(absenceHint) ||
        !positiveMoney(w.regular) ||
        !emptyOrZero(w.unpaidDays) ||
        ((capped || transition) && !positiveMoney(w.paidPensionContribution)) ||
        absences.some((a) => !ordinaryAbsenceKind(a) && !unidentified.includes(a))
    )
        return fail('unsupported-source');
    return prepareOrdinaryRelationship(year, i, w, absences, false, unidentified.length > 0);
}

/** A matched relationship, independent of how many other relationships the
 * annual caller has established. Never annualise tax at this level. */
export function prepareOrdinaryRelationship(
    year: number,
    i: InsuranceRow,
    w: EarningsRow,
    absences: readonly EarningsRow[],
    deferAnnualCeiling = false,
    allowUnidentified = false,
    sameWindowPayments: readonly EarningsRow[] = [],
    allowRecognitionDeficit = false,
    allowRecognitionPreservation = false,
    useOwnerEnvelope = false,
    allowBonusService = false,
): OrdinaryAbsencePreparation {
    const early = year >= 1988 && year <= 1991,
        capped = year >= 1994 && year <= 2012,
        transition = year === 1992 || year === 1993,
        modern = year >= 2020 && year <= 2026;
    // A fully recognised multi-year insurance row can establish the exact
    // annual recognised days by clipping. Never distribute a service deficit
    // across years; require same-year source dates when recognition is partial.
    // An independently screened cross-owner reporting envelope supplies only
    // money. Use the actual insurance interval for all day/minimum decisions,
    // but retain the original earnings record in the monetary ledger.
    if (
        useOwnerEnvelope &&
        (year < 1997 ||
            year > 2019 ||
            !withinCalendarYear(i, year) ||
            !withinCalendarYear(w, year) ||
            w.start > i.start ||
            w.end < i.end ||
            !deferAnnualCeiling ||
            sameWindowPayments.length ||
            allowRecognitionDeficit ||
            absences.some((a) => !ordinaryAbsenceKind(a) || a.unpaidDays !== inclusiveSpan(a)))
    )
        return fail('unsupported-source');
    const period = useOwnerEnvelope ? i : w;
    let recognised = i.recognisedDays;
    if (!useOwnerEnvelope && (i.start !== w.start || i.end !== w.end)) {
        if (
            !validDay(i.start) ||
            !validDay(i.end) ||
            i.start > i.end ||
            i.recognisedDays !== inclusiveSpan(i) ||
            w.start !== (i.start < `${year}-01-01` ? `${year}-01-01` : i.start) ||
            w.end !== (i.end > `${year}-12-31` ? `${year}-12-31` : i.end)
        )
            return fail('unsupported-source');
        recognised = inclusiveSpan(w);
    }
    const unidentified = allowUnidentified ? absences.filter((a) => unidentifiedAbsenceCandidate(year, a)) : [];
    if (absences.some((a) => !ordinaryAbsenceKind(a) && !unidentified.includes(a))) return fail('unsupported-source');
    // Require exact ownership and a real recognised-service deficit; never
    // mix an unidentified interval with a count-only envelope.
    if (
        unidentified.length &&
        (unidentified.length !== 1 ||
            i.start !== w.start ||
            i.end !== w.end ||
            recognised >= inclusiveSpan(w) ||
            absences.some((a) => a.unpaidDays !== inclusiveSpan(a)))
    )
        return fail('unsupported-source');
    const d = reconcileOrdinaryAbsences(
        period,
        recognised,
        absences.map((a) => ({
            start: a.start,
            end: a.end,
            kind: unidentified.includes(a) ? 'leave' : ordinaryAbsenceKind(a)!,
            days: a.unpaidDays ?? 0,
        })),
        allowRecognitionDeficit &&
            capped &&
            year >= 1997 &&
            !unidentified.length &&
            !sameWindowPayments.length &&
            i.start === w.start &&
            i.end === w.end,
        allowRecognitionPreservation &&
            year >= 2006 &&
            year <= 2019 &&
            !unidentified.length &&
            (useOwnerEnvelope || (i.start === w.start && i.end === w.end)),
    );
    if (d.status === 'unresolved') return d;
    // Same-window payments share one reconciled relationship. The first row
    // supplies only the common interval; account every original monetary cell
    // (including the absence rows) once before checking the group minimum.
    // Never use count-only absence envelopes for a multi-payment group.
    if (
        sameWindowPayments.length &&
        (year < 1997 ||
            d.countOnlyAbsenceDays ||
            i.start !== w.start ||
            i.end !== w.end ||
            sameWindowPayments.some((r) => r.start !== w.start || r.end !== w.end))
    )
        return fail('unsupported-source');
    const firstLedger = ordinaryGrossAccounting(year, w, absences);
    if (!firstLedger) return fail('unsupported-source');
    const otherLedgers = sameWindowPayments.map((r) => ordinaryGrossAccounting(year, r, []));
    if (otherLedgers.some((l) => !l)) return fail('unsupported-source');
    const ledger = sameWindowPayments.length
        ? accountMonetaryCells(
              [w, ...sameWindowPayments, ...absences],
              [...firstLedger.cells, ...otherLedgers.flatMap((l) => l!.cells)],
          )
        : firstLedger;
    if (ledger.status !== 'complete') return fail('unsupported-source');
    const { regular, bonus, exempt } = ledger.totals;
    // Cap days are not recognised service days. Under the ordinary assumption
    // every reconciled absence is non-contributory; all remaining days have
    // contribution-liable earnings. With multiple disjoint components the
    // annual caller MUST check the combined cap before emitting a pension row.
    // No above-cap allocation is inferred.
    const cap =
        capped && !deferAnnualCeiling
            ? ordinaryDailyCeiling(
                  year,
                  d.calendarDays,
                  d.unpaidLeaveDays + d.sicknessDays + d.unexplainedExcludedDays,
                  regular + bonus + exempt,
              )
            : undefined;
    if (capped && !deferAnnualCeiling && (!cap || !cap.withinCeiling)) return fail('above-daily-ceiling');
    const hybrid =
        transition && !deferAnnualCeiling
            ? ordinaryTransitionCeiling(
                  year,
                  w,
                  [...d.exactLeave, ...d.exactSickness],
                  d.countOnlyAbsenceDays,
                  regular + bonus + exempt,
              )
            : undefined;
    if (transition && !deferAnnualCeiling && !hybrid) return fail('early-ceiling-period-unresolved');
    if (hybrid && !hybrid.withinCeiling) return fail('early-ceiling-allocation');
    const trace = {
        calendarDays: d.calendarDays,
        recognisedDays: d.recognisedDays,
        unpaidLeaveDays: d.unpaidLeaveDays,
        sicknessDays: d.sicknessDays,
        monetaryCells: ledger.cells,
        ...(unidentified.length ? { assumedUnidentifiedAbsenceDays: inclusiveSpan(unidentified[0]!) } : {}),
        ...(hybrid ? { transitionCeiling: hybrid } : {}),
        ...(cap ? { historicalCeiling: cap.ceiling, ceilingDays: cap.ceilingDays } : {}),
        ...(d.countOnlyAbsenceDays ? { countOnlyAbsenceDays: d.countOnlyAbsenceDays } : {}),
        ...(d.unexplainedExcludedDays ? { unexplainedExcludedDays: d.unexplainedExcludedDays } : {}),
        ...(d.recognitionPreservedLeaveDays ? { recognitionPreservedLeaveDays: d.recognitionPreservedLeaveDays } : {}),
        ...(early && w.profitShare ? { historicalProfitShareGross: w.profitShare } : {}),
    };
    // Tny 39(1) amount-specific proportional service starts after 1996.
    // The existing 1988–91 ordinary monetary policy has no ceiling; exact
    // placement of reconciled sickness/leave days is immaterial to netting.
    if (early || year < 1997)
        return {
            status: 'prepared',
            row: {
                year,
                regular,
                bonus,
                exempt,
                days: d.divisorDays,
                ...(cap
                    ? { capAlreadyApplied: true, capDays: cap.ceilingDays }
                    : hybrid
                      ? { capAlreadyApplied: true }
                      : {}),
            },
            trace,
        };
    const regularService = proportionalPeriodService(period.start, period.end, regular, d.exactSickness, d.exactLeave);
    // Narrow pre-floor, uncapped hypothesis: only a fully recognised exact
    // ordinary anchor, no leave or additional payments, and a reported 10%
    // contribution consistent with regular + bonus. This is corroboration,
    // not proof of actual payroll, payment dates or historical exemptions.
    const bonusCandidate =
        allowBonusService &&
        year >= 2013 &&
        year <= 2019 &&
        !useOwnerEnvelope &&
        !sameWindowPayments.length &&
        !absences.length &&
        i.start === w.start &&
        i.end === w.end &&
        withinCalendarYear(i, year) &&
        i.recognisedDays === d.calendarDays &&
        !exempt &&
        positiveMoney(bonus) &&
        positiveMoney(regular + bonus) &&
        positiveMoney(w.paidPensionContribution) &&
        w.paidPensionContribution === roundProduct(regular + bonus, 1, 10) &&
        w.paidPensionContribution !== roundProduct(regular, 1, 10) &&
        regularService &&
        regular < regularService.minimumWageTotal
            ? proportionalPeriodService(period.start, period.end, regular + bonus)
            : undefined;
    // A rounded full day count alone is not sufficient. Do not select any
    // reduced-service numerator or EKHO pooling in this extension.
    const bonusService =
        bonusCandidate && bonusCandidate.gross >= bonusCandidate.minimumWageTotal ? bonusCandidate : undefined;
    const service = bonusService ?? regularService;
    if (!service) return fail('unsupported-source');
    // Removing paid days cannot increase the monthly minimum reference: a full
    // 31-day month is 30 thirtieths, and removing any day leaves at most 30.
    // Do not fabricate dates or calculate a low-pay ratio from an upper bound.
    // Recognition-preserving estimation does not establish a leave exception.
    // Require full-envelope regular pay to screen full amount-specific service,
    // independently of the shorter non-earning divisor.
    const fullService = d.recognitionPreservedLeaveDays
        ? proportionalPeriodService(period.start, period.end, regular)
        : undefined;
    if (d.recognitionPreservedLeaveDays && (!fullService || regular < fullService.minimumWageTotal))
        return fail('historical-low-pay');
    const reachesMinimum = service.gross >= service.minimumWageTotal;
    if ((d.countOnlyAbsenceDays || d.unexplainedExcludedDays) && !reachesMinimum)
        return fail('missing-date-for-minimum');
    if (
        !d.countOnlyAbsenceDays &&
        (service.insuredDays !==
            d.recognisedDays + d.unexplainedExcludedDays - (d.recognitionPreservedLeaveDays ?? 0) ||
            (service.paidPeriod?.days ?? service.insuredDays) !== d.divisorDays + d.unexplainedExcludedDays)
    )
        return fail('service-deficit');
    // A bonus may itself contribute to the minimum comparison. Do not ignore it
    // in a low-pay case; absent the explicit corroborated bonus hypothesis,
    // regular pay alone must establish full amount service.
    if (bonus && !reachesMinimum) return fail('bonus-service-base-unresolved');
    // Retain the historical conservative no-low-pay inference policy even for
    // exact dates until the wage-as-base and proportional-service exceptions
    // have been audited for the capped regimes.
    if (capped && !reachesMinimum) return fail('historical-low-pay');
    const modernFloor = modern ? ordinaryModernFloor(w, d.divisorDays, regular, reachesMinimum) : undefined;
    if (modern && !modernFloor) return fail('monthly-floor-unresolved');
    return {
        status: 'prepared',
        row: {
            year,
            regular,
            bonus,
            exempt,
            days: d.divisorDays,
            ...(cap ? { capAlreadyApplied: true, capDays: cap.ceilingDays } : {}),
        },
        trace: {
            ...trace,
            paidPeriodMinimum: fullService?.minimumWageTotal ?? service.minimumWageTotal,
            ...(modernFloor ? { modernFloor } : {}),
            ...(bonusService ? { bonusService } : {}),
            ...(d.countOnlyAbsenceDays || d.unexplainedExcludedDays ? { minimumIsUpperBound: true as const } : {}),
        },
        ...(!d.countOnlyAbsenceDays && service.amountDays < service.insuredDays
            ? { proportionalService: service }
            : {}),
    };
}

/** Full-service screen when disjoint relationships share a month. The union
 * of complete employment envelopes is a minimum-reference upper bound; no
 * count-only absence dates are invented. Caller establishes disjointness. */
export function combinedOrdinaryMinimum(
    year: number,
    ordered: readonly CalendarInterval[],
    regular: number,
): { upperBound?: number } | undefined {
    if (year < 1997 || !ordered.some((i, k) => k > 0 && i.start.slice(0, 7) === ordered[k - 1]!.end.slice(0, 7)))
        return {};
    const iso = (d: number) => new Date(d).toISOString().slice(0, 10);
    const gaps = ordered.flatMap((i, k) =>
        k > 0 && Date.parse(i.start) > Date.parse(ordered[k - 1]!.end) + DAY_MS
            ? [{ start: iso(Date.parse(ordered[k - 1]!.end) + DAY_MS), end: iso(Date.parse(i.start) - DAY_MS) }]
            : [],
    );
    const union = proportionalPeriodService(ordered[0]!.start, ordered.at(-1)!.end, regular, [], gaps);
    if (!union || regular < union.minimumWageTotal) return;
    return { upperBound: union.minimumWageTotal };
}

/** First composition migration: disjoint, exactly matched employee periods
 * in the existing uncapped, early transition, daily-ceiling and modern floor regimes. Dates establish
 * unambiguous ownership, not employer identity. For capped years defer the
 * cap until all nonoverlapping periods and monetary cells are accounted for.
 * Concurrent service and above-cap allocation remain unresolved. */
function composeDisjointOrdinary(
    review: RegistryReview,
    entry: AnnualReview,
    insurance: readonly InsuranceRow[],
    wages: readonly EarningsRow[],
    absences: readonly EarningsRow[],
    earnings: readonly EarningsRow[],
    allowUnidentified = false,
): OrdinaryAbsencePreparation {
    const { year, issues } = entry,
        capped = year >= 1994 && year <= 2012,
        transition = year === 1992 || year === 1993,
        modern = year >= 2020 && year <= 2026;
    if (insurance.length < 2 || insurance.length !== wages.length) return fail('ambiguous-owner');
    const ordered = [...insurance].sort((a, b) => a.start.localeCompare(b.start));
    if (ordered.some((i, k) => k > 0 && i.start <= ordered[k - 1]!.end)) return fail('ambiguous-owner');
    if (
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, year) ||
        entry.conditionalSources.length ||
        !preparationScopeValid(review, {
            year,
            rule: 'ordinary-component-evidence',
            sources: annualSourceRefs(review, year),
        }) ||
        issues.some(
            (code) =>
                ![
                    'partially-recognised-insurance',
                    'insurance-coverage',
                    'partial-document-year',
                    'unpaid-ambiguous',
                    ...(capped ? ['mixed-ceiling'] : []),
                    ...(transition ? ['early-ceiling'] : []),
                    ...(allowUnidentified ? unidentifiedAbsenceIssues : []),
                ].includes(code),
        ) ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        wages.length + absences.length !== earnings.length ||
        [...insurance, ...earnings].some(
            (r) =>
                !withinCalendarYear(r, year) ||
                r.start < review.coverage!.start ||
                r.end > review.coverage!.end ||
                r.end >= review.start ||
                special(r),
        ) ||
        insurance.some((i) => i.category !== 'employee' || !emptyOrZero(i.tenHourWorkdays ?? null)) ||
        [...insurance, ...wages].some(absenceHint) ||
        wages.some(
            (w) =>
                !positiveMoney(w.regular) ||
                !emptyOrZero(w.unpaidDays) ||
                ((capped || transition) && !positiveMoney(w.paidPensionContribution)),
        ) ||
        absences.some((a) => !ordinaryAbsenceKind(a) && !(allowUnidentified && unidentifiedAbsenceCandidate(year, a)))
    )
        return fail('unsupported-source');
    const components: Extract<OrdinaryAbsencePreparation, { status: 'prepared' }>[] = [];
    const relationships: NonNullable<OrdinaryAbsenceTrace['relationships']>[number][] = [];
    const used = new Set<EarningsRow>(),
        transitionComponents: TransitionCeilingComponent[] = [];
    for (const i of ordered) {
        const matching = wages.filter((w) => i.start === w.start && i.end === w.end);
        if (matching.length !== 1) return fail('ambiguous-owner');
        const w = matching[0]!,
            owned = absences.filter((a) => a.start >= i.start && a.end <= i.end);
        if ([w, ...owned].some((r) => used.has(r))) return fail('ambiguous-owner');
        [w, ...owned].forEach((r) => used.add(r));
        const component = prepareOrdinaryRelationship(year, i, w, owned, capped || transition, allowUnidentified);
        if (component.status !== 'prepared') return component;
        // Annual amount-service aggregation for multiple low-pay relationships
        // is not yet established. Each regular-pay component must independently
        // establish full service; never sum independently rounded reductions.
        if (component.proportionalService) return fail('multiple-service-unresolved');
        if (transition)
            transitionComponents.push({
                period: w,
                exactAbsences: owned
                    .filter((a) => a.unpaidDays === inclusiveSpan(a))
                    .map(({ start, end }) => ({ start, end })),
                countOnlyDays: component.trace.countOnlyAbsenceDays ?? 0,
                gross: component.row.regular + component.row.bonus + component.row.exempt,
            });
        components.push(component);
        relationships.push({
            insurance: { page: i.page, serial: i.serial },
            wage: { page: w.page, serial: w.serial },
            calendarDays: component.trace.calendarDays,
            recognisedDays: component.trace.recognisedDays,
            divisorDays: component.row.days,
            absences: owned.map(({ page, serial }) => ({ page, serial })),
            ...(component.trace.paidPeriodMinimum !== undefined
                ? { paidPeriodMinimum: component.trace.paidPeriodMinimum }
                : {}),
            ...(component.trace.minimumIsUpperBound ? { minimumIsUpperBound: true as const } : {}),
            ...(component.trace.modernFloor && component.trace.modernFloor.mode !== 'composed-no-uplift'
                ? { modernFloor: component.trace.modernFloor }
                : {}),
        });
    }
    if (used.size !== earnings.length) return fail('ambiguous-owner');
    // Revalidate the combined ledger against ALL annual monetary cells, not
    // just the union of successful components. Tax/netting is applied once.
    const ledger = accountMonetaryCells(
        earnings,
        components.flatMap((c) => c.trace.monetaryCells),
    );
    if (ledger.status !== 'complete' || Object.values(ledger.totals).some((n) => n > 1e12))
        return fail('unsupported-source');
    const sum = (
        field:
            | 'calendarDays'
            | 'recognisedDays'
            | 'unpaidLeaveDays'
            | 'sicknessDays'
            | 'countOnlyAbsenceDays'
            | 'historicalProfitShareGross'
            | 'assumedUnidentifiedAbsenceDays',
    ) => components.reduce((n, c) => n + (c.trace[field] ?? 0), 0);
    const { regular, bonus, exempt } = ledger.totals,
        countOnly = sum('countOnlyAbsenceDays'),
        profitShare = sum('historicalProfitShareGross');
    // Disjoint periods make the summed contributing days unique. Do not clip
    // or enforce an independent per-employer sub-cap; the conditional annual
    // reference covers the entire year's ordinary contributions.
    const cap = capped
        ? ordinaryDailyCeiling(
              year,
              sum('calendarDays'),
              sum('unpaidLeaveDays') + sum('sicknessDays'),
              regular + bonus + exempt,
          )
        : undefined;
    if (capped && (!cap || !cap.withinCeiling)) return fail('above-daily-ceiling');
    const hybrid = transition ? ordinaryTransitionComposition(year, transitionComponents) : undefined;
    if (transition && !hybrid) return fail('early-ceiling-period-unresolved');
    if (hybrid && !hybrid.withinCeiling) return fail('early-ceiling-allocation');
    // When two disjoint contracts touch the same month, per-period partial
    // minima alone might understate a complete February's monthly reference.
    // Also establish full service under the union's full-coverage upper bound,
    // ignoring all absences (not placing count-only days). Gaps are known dates.
    const combinedMinimum = combinedOrdinaryMinimum(year, ordered, regular);
    if (!combinedMinimum) return fail('multiple-service-unresolved');
    const combinedMinimumUpperBound = combinedMinimum.upperBound;
    // The monthly floor is relationship-specific. Never let a high wage in
    // another contract cure an unresolved floor. Retain each local screen,
    // and mark the annual fallback if ANY component depends on it.
    const floors = relationships.map((r) => r.modernFloor);
    if (modern && floors.some((f) => !f)) return fail('monthly-floor-unresolved');
    const modernFloor: OrdinaryAbsenceTrace['modernFloor'] = !modern
        ? undefined
        : floors.some((f) => f?.mode === 'assumed-no-monthly-uplift')
          ? { mode: 'assumed-no-monthly-uplift' }
          : floors.every((f) => f?.mode === 'pre-floor')
            ? { mode: 'pre-floor' }
            : { mode: 'composed-no-uplift' };
    return {
        status: 'prepared',
        row: {
            year,
            regular,
            bonus,
            exempt,
            days: components.reduce((n, c) => n + c.row.days, 0),
            ...(cap
                ? { capAlreadyApplied: true, capDays: cap.ceilingDays }
                : hybrid
                  ? { capAlreadyApplied: true }
                  : {}),
        },
        trace: {
            calendarDays: sum('calendarDays'),
            recognisedDays: sum('recognisedDays'),
            unpaidLeaveDays: sum('unpaidLeaveDays'),
            sicknessDays: sum('sicknessDays'),
            ...(countOnly ? { countOnlyAbsenceDays: countOnly } : {}),
            ...(profitShare ? { historicalProfitShareGross: profitShare } : {}),
            monetaryCells: ledger.cells,
            relationships,
            ...(sum('assumedUnidentifiedAbsenceDays')
                ? { assumedUnidentifiedAbsenceDays: sum('assumedUnidentifiedAbsenceDays') }
                : {}),
            ...(hybrid ? { transitionCeiling: hybrid } : {}),
            ...(modernFloor ? { modernFloor } : {}),
            ...(cap ? { historicalCeiling: cap.ceiling, ceilingDays: cap.ceilingDays } : {}),
            ...(combinedMinimumUpperBound !== undefined ? { combinedMinimumUpperBound } : {}),
        },
    };
}

/** Derive the existing conditional scope from an already prepared result.
 * The result must belong to this exact review and annual entry. This avoids
 * re-running ordinary absence preparation during annual discovery. */
export function ordinaryAbsencePreparedScope(
    review: RegistryReview,
    entry: AnnualReview,
    prepared: OrdinaryAbsencePreparation,
): AssumptionScope | undefined {
    if (prepared.status !== 'prepared') return;
    if (
        entry.year >= 1992 &&
        entry.year <= 2012 &&
        (prepared.trace.ceilingDays !== undefined || prepared.trace.transitionCeiling)
    ) {
        const scope = prepared.trace.assumedUnidentifiedAbsenceDays
            ? unidentifiedAbsenceScope(review, entry.year)
            : {
                  year: entry.year,
                  rule: prepared.trace.transitionCeiling ? 'transition-ordinary-absence' : 'capped-ordinary-absence',
                  sources: annualSourceRefs(review, entry.year),
              };
        if (preparationScopeValid(review, scope)) return scope;
    }
    if (entry.year >= 2020 && prepared.trace.modernFloor) {
        const scope = {
            year: entry.year,
            rule: 'modern-ordinary-absence',
            sources: annualSourceRefs(review, entry.year),
        };
        if (preparationScopeValid(review, scope)) return scope;
    }
}

/** Issueable scope for the capped component only. */
export function cappedOrdinaryAbsenceScope(review: RegistryReview, entry: AnnualReview): AssumptionScope | undefined {
    if (entry.year < 1992 || entry.year > 2012) return;
    return ordinaryAbsencePreparedScope(review, entry, ordinaryAbsencePreparation(review, entry));
}

/** Modern cases require a separate confirmation; no year-wide acceptance. */
export function ordinaryAbsenceScope(review: RegistryReview, entry: AnnualReview): AssumptionScope | undefined {
    if (entry.year < 2020) return cappedOrdinaryAbsenceScope(review, entry);
    return ordinaryAbsencePreparedScope(review, entry, ordinaryAbsencePreparation(review, entry));
}
