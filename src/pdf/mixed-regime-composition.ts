import { monthlyFloorForSpecialPayments, type MonthlyFloorTrace } from './monthly-floor.js';
import { specialCrossRelationshipScope } from './special-cross-relationship.js';
import { assumedOtherWorkPayments } from './other-work-composition.js';
import { specialAbsenceEnvelopeScope } from './special-absence-envelope.js';
import { reviewedDivisorDays } from '../divisor-days.js';
import { reconciledConcurrentService, overlapYearServiceAvailable } from './service-reconciliation.js';
import { ekhoRegime } from '../ekho-regime.js';
import { ordinaryRegimeForYear } from '../ordinary-insured-contributions.js';
import { ordinaryDailyCeiling } from './ordinary-money.js';
import { proportionalPeriodService } from './proportional-service.js';
import { roundProduct } from '../rounding.js';
import type { PensionRow } from '../pension.js';
import type { AnnualReview, RegistryReview } from './annual-review.js';
import type { SourceRow, EarningsRow, InsuranceRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';
import {
    DAY_MS,
    calendarCoverage,
    emptyOrZero,
    positiveMoney,
    inclusiveSpan,
    withinCalendarYear,
} from './preparation-evidence.js';
import {
    ordinaryRelationshipMeetsMinimum,
    combinedOrdinaryMinimum,
    prepareOrdinaryRelationship,
    ordinaryAbsenceRows,
    ordinaryAbsenceKind,
    unidentifiedAbsenceScope,
} from './ordinary-absence.js';
import {
    mandateMonetaryComponent,
    longTermMandateReportedFloor,
    mandateWindowExcesses,
    mandateWindowScope,
    overlappingMandatePaymentScope,
    sameWindowMandatePaymentScope,
    type MandateWindowExcess,
    type LongTermMandateTrace,
} from './mandate-composition.js';
import { efoMonetaryComponent } from './efo-composition.js';
import { ambiguousCappedEkhoRatio } from './ekho-reference.js';
import { ekhoMonetaryComponent, historicalEkhoCeiling } from './ekho-composition.js';
import {
    accountMonetaryCells,
    annualSourceRefs,
    preparationScopeValid,
    type AssumptionScope,
    type MonetaryDecision,
    type AccountedMonetaryCell,
} from './preparation-contracts.js';

import {
    distinctOverlappingWages,
    distinctWageAbsenceRule,
    type DistinctWageAbsenceTrace,
} from './overlapping-wage-composition.js';

const families = ['contractor', 'long-term-mandate', 'casual-employment', 'ekho'] as const;
type Family = (typeof families)[number];
const components = {
    contractor: mandateMonetaryComponent,
    'long-term-mandate': mandateMonetaryComponent,
    'casual-employment': efoMonetaryComponent,
    ekho: ekhoMonetaryComponent,
};
const special = (r: SourceRow) =>
    r.benefitKind ||
    r.kataEvidence ||
    r.agriculturalProducerEvidence ||
    r.agriculturalCooperativeEvidence ||
    r.cooperativeEvidence ||
    r.paidSickLeaveEvidence ||
    r.passiveSicknessBenefit;
const absence = (r: SourceRow) =>
    r.unpaidLeave || r.sicknessBenefit || r.accidentSicknessBenefit || r.childCareSicknessBenefit;
const overlaps = (a: SourceRow, b: SourceRow) => a.start <= b.end && b.start <= a.end;
// additionalDays is incremental after wages and earlier family records;
// attribution is trace-only, never an allocation of legal service or cap.
export interface MixedIndependentPeriod {
    category: Family;
    start: string;
    end: string;
    days: number;
    amountDays: number;
    additionalDays: number;
    insurance: { page: number; serial: number };
    earnings: { page: number; serial: number };
}
export interface MixedRegimeTrace {
    monthlyFloor?: MonthlyFloorTrace;
    recognitionPreservedLeaveDays?: number;
    assumedOtherWorkRegime?: true;
    specialCrossRelationship?: true;
    specialAbsenceEnvelope?: true;
    overlappingMandatePayments?: number;
    sameWindowMandateGroups?: number;
    wageOverlapDays?: number;
    crossOwnerEnvelopes?: number;
    partitionGroups?: number;
    sameWindowGroups?: number;
    wageAbsences?: DistinctWageAbsenceTrace;
    assumedUnidentifiedAbsenceDays?: number;
    salary: number;
    bonus: number;
    mandateBase: number;
    longTerm?: readonly LongTermMandateTrace[];
    oldLawBase?: number;
    efoBase: number;
    ekhoOriginalBase: number;
    ekhoGross: number;
    days: number;
    overlapDays?: number;
    independentPeriods?: readonly MixedIndependentPeriod[];
    historicalCeiling?: number;
    mandateWindowExcesses?: readonly MandateWindowExcess[];
    mandateRateTenths?: number;
    assumedOrdinaryFloor: boolean;
    monetaryCells: readonly AccountedMonetaryCell[];
}

/** Capped and uncapped cross-family composition. Payment-only special records require independently established ordinary coverage.
 * Separately recognised, distinct-category periods may add unique days under scoped hypotheses.
 * Reuse existing family-specific service and deduction screens.
 * Do not infer identity or additional service from the payment envelopes. */
export function composedMixedRegimePreparation(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: MixedRegimeTrace; scopes: AssumptionScope[] } | undefined {
    const { year, issues } = entry,
        regime = ekhoRegime(year),
        capped = year <= 2012;
    if (
        year < 2006 ||
        year > 2026 ||
        !regime ||
        !review.start.startsWith('2026-') ||
        !review.coverage ||
        review.layoutIssues.length ||
        (review.serviceIssues.length && !reconciledConcurrentService(review, true, true, true)) ||
        entry.conditionalSources.length ||
        issues.some(
            (i) =>
                ![
                    'contractual-coverage-unconfirmed',
                    'insured-income-regime',
                    'casual-employment-unresolved',
                    'ekho-unresolved',
                    'unrecognised-category',
                    'contribution-base',
                    'missing-regular',
                    'overlapping-earnings',
                    'insurance-coverage',
                    'partial-document-year',
                    'missing-earnings',
                    'partially-recognised-insurance',
                    'unpaid-ambiguous',
                    'unpaid-unmatched',
                    ...(capped ? ['mixed-ceiling'] : []),
                ].includes(i),
        )
    )
        return;
    const original = sourceRecordsForYear(review, year),
        { insurance } = original,
        otherWork = assumedOtherWorkPayments(year, original);
    if (!otherWork) return;
    const { earnings } = otherWork,
        wages = earnings.filter((r) => r.category === 'employee');
    const { absences, unidentified } = ordinaryAbsenceRows(year, earnings);
    const ordinaryInsurance = insurance.filter((i) => i.category === 'employee');
    const monthlyFloor = monthlyFloorForSpecialPayments(review, year, insurance, wages, absences);
    const wageGroup =
        !monthlyFloor && wages.length >= ordinaryInsurance.length
            ? distinctOverlappingWages(
                  year,
                  ordinaryInsurance,
                  wages,
                  absences,
                  false,
                  insurance.length === ordinaryInsurance.length && earnings.some((r) => r.category === 'ekho'),
              )
            : undefined;
    // Exact disjoint anchors do not require a fictitious overlapping-payment
    // hypothesis. Keep the same evidence screens as the distinct wage group;
    // the new path is confined to ordinary insurance owners before the modern
    // contribution floor. No count-only dates or independent special service.
    const exactAbsences = absences.length > 0 && !wageGroup;
    if (
        exactAbsences &&
        (year > 2019 ||
            insurance.length !== ordinaryInsurance.length ||
            unidentified.length > 1 ||
            absences.some(
                (a) => a.unpaidDays !== inclusiveSpan(a) || (!ordinaryAbsenceKind(a) && !unidentified.includes(a)),
            ))
    )
        return;
    if (
        (wages.length !== ordinaryInsurance.length && !wageGroup && !monthlyFloor) ||
        (!absences.length &&
            issues.some((i) => ['partially-recognised-insurance', 'unpaid-ambiguous', 'unpaid-unmatched'].includes(i)))
    )
        return;
    const groups = new Map(families.map((f) => [f, earnings.filter((r) => r.category === f)]));
    const active = families.filter((f) => groups.get(f)!.length > 0);
    const activeIncomeFamilies = new Set(active.map((f) => (f === 'long-term-mandate' ? 'contractor' : f)));
    if (
        activeIncomeFamilies.size < 2 ||
        (year !== 2026 && active.includes('long-term-mandate')) ||
        !wages.length ||
        wages.length + absences.length + active.reduce((n, f) => n + groups.get(f)!.length, 0) !== earnings.length ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        [...insurance, ...earnings].some(
            (r) =>
                special(r) ||
                (!absences.includes(r as EarningsRow) && absence(r)) ||
                !withinCalendarYear(r, year) ||
                r.start < review.coverage!.start ||
                r.end > review.coverage!.end ||
                r.end >= review.start,
        ) ||
        insurance.some(
            (i) =>
                !(i.category === 'employee' || active.some((f) => f === i.category)) ||
                !!i.ekhoEvidence !== (i.category === 'ekho') ||
                !!i.casualEmploymentEvidence !== (i.category === 'casual-employment') ||
                !emptyOrZero(i.tenHourWorkdays ?? null) ||
                ((i.category !== 'employee' || !absences.length) && i.recognisedDays !== inclusiveSpan(i)),
        ) ||
        wages.some(
            (w) =>
                w.ekhoEvidence ||
                w.casualEmploymentEvidence ||
                !emptyOrZero(w.unpaidDays) ||
                !positiveMoney(w.paidPensionContribution),
        )
    )
        return;
    let mandateRateTenths: number | undefined;
    const mandateFrom = year === 2020 ? '2020-07-01' : year === 2010 ? '2010-01-11' : `${year}-01-01`;
    if (active.includes('contractor')) {
        if (!issues.includes('contractual-coverage-unconfirmed') && !insurance.some((i) => i.category === 'contractor'))
            return;
        const m = ordinaryRegimeForYear(year, year < 2020 ? 'standard-insured-mandate' : 'standard-unified-insured');
        if (
            m?.from !== mandateFrom ||
            m.to !== `${year}-12-31` ||
            (!capped && m.rateTenths !== (year < 2020 ? 170 : 185))
        )
            return;
        mandateRateTenths = m.rateTenths;
    }
    if (
        (active.includes('ekho') && !issues.includes('ekho-unresolved')) ||
        (active.includes('casual-employment') && !issues.includes('casual-employment-unresolved'))
    )
        return;
    const allOrdered = [...insurance].sort((a, b) => a.start.localeCompare(b.start));
    // Distinct categories may overlap, but dates cannot identify two
    // relationships with the same category. All rows must be fully recognised.
    for (const category of ['employee', ...families]) {
        const rs = allOrdered.filter((i) => i.category === category);
        if (rs.some((i, k) => k > 0 && i.start <= rs[k - 1]!.end)) return;
    }
    const geometry = calendarCoverage(year, insurance, earnings);
    if (!geometry) return;
    const crossOverlap = geometry.overlappingInsuranceDays > 0;
    // Exact absence composition is confined to disjoint insurance relationships.
    if (absences.length && crossOverlap) return;
    if (crossOverlap && !overlapYearServiceAvailable(review, year)) return;
    const ordered = allOrdered.filter((i) => i.category === 'employee'),
        specialInsurance = allOrdered.filter((i) => i.category !== 'employee');
    // Retain the standalone mandate restriction on disjoint shared-month
    // periods: monthly allocation is not established by the PDF. For an
    // actual overlap the mandate must independently pass the full minimum.
    if (
        specialInsurance.some(
            (i) =>
                i.category === 'contractor' &&
                allOrdered.some(
                    (j) =>
                        j !== i &&
                        !overlaps(i, j) &&
                        i.start.slice(0, 7) <= j.end.slice(0, 7) &&
                        j.start.slice(0, 7) <= i.end.slice(0, 7),
                ),
        )
    )
        return;
    const decisions: MonetaryDecision[] = [],
        used = new Set<EarningsRow>(),
        floorSources: AssumptionScope['sources'][number][] = [];
    let salary = 0,
        ordinaryDays = 0,
        recognitionPreservedLeaveDays = 0,
        leaveDays = 0,
        sicknessDays = 0;
    const covered = new Set<number>(),
        owners = new Map<InsuranceRow, EarningsRow[]>();
    for (const i of ordered) {
        if (monthlyFloor) {
            wages.forEach((w) => used.add(w));
            decisions.push(...monthlyFloor.monetaryCells);
            salary += monthlyFloor.reportedWage;
            ordinaryDays += monthlyFloor.service.insuredDays;
            owners.set(i, wages);
            for (let d = Date.parse(i.start); d <= Date.parse(i.end); d += DAY_MS) covered.add(d);
            continue;
        }
        const matches = wageGroup?.anchorOwners.get(i) ?? wages.filter((w) => w.start === i.start && w.end === i.end);
        if (!matches.length || (!wageGroup && matches.length !== 1) || matches.some((r) => used.has(r))) return;
        const w = matches[0]!,
            owned = absences.filter((a) => a.start >= i.start && a.end <= i.end),
            c =
                wageGroup?.components.get(i) ??
                prepareOrdinaryRelationship(
                    year,
                    i,
                    w,
                    owned,
                    capped || !!wageGroup,
                    exactAbsences || !!wageGroup,
                    [],
                    false,
                    exactAbsences && active.includes('ekho'),
                );
        if (
            c.status !== 'prepared' ||
            c.proportionalService ||
            !ordinaryRelationshipMeetsMinimum(c) ||
            c.row.exempt ||
            (insurance.some((j) => j !== i && overlaps(i, j)) &&
                c.row.regular < (c.trace.paidPeriodMinimum ?? Infinity))
        )
            return;
        if (
            exactAbsences &&
            (owned.some((a) => used.has(a)) ||
                c.trace.paidPeriodMinimum === undefined ||
                c.row.regular < c.trace.paidPeriodMinimum ||
                (capped && !ordinaryDailyCeiling(year, c.row.days, 0, c.row.regular + c.row.bonus)?.withinCeiling))
        )
            return;
        leaveDays += c.trace.unpaidLeaveDays;
        sicknessDays += c.trace.sicknessDays;
        owners.set(i, matches);
        [...matches, ...owned].forEach((r) => used.add(r));
        decisions.push(...c.trace.monetaryCells);
        salary += c.row.regular;
        ordinaryDays += c.row.days;
        recognitionPreservedLeaveDays += c.trace.recognitionPreservedLeaveDays ?? 0;
        if (c.row.days !== i.recognisedDays - c.trace.sicknessDays - (c.trace.recognitionPreservedLeaveDays ?? 0))
            return;
        for (let d = Date.parse(i.start); d <= Date.parse(i.end); d += DAY_MS)
            if (!owned.some((a) => d >= Date.parse(a.start) && d <= Date.parse(a.end))) covered.add(d);
        if (c.trace.modernFloor?.mode === 'assumed-no-monthly-uplift')
            floorSources.push(
                { table: 'insurance', page: i.page, serial: i.serial },
                ...[...matches, ...owned].map(({ page, serial }) => ({ table: 'earnings' as const, page, serial })),
            );
    }
    if (!combinedOrdinaryMinimum(year, ordered, salary)) return;
    const anchorSalary = salary;
    if (wageGroup) {
        wageGroup.extras.forEach((w) => used.add(w));
        decisions.push(...wageGroup.decisions);
        salary += wageGroup.extraRegular;
    }
    if (used.size !== wages.length + absences.length) return;
    const totals: Record<Family, number> = { contractor: 0, 'long-term-mandate': 0, 'casual-employment': 0, ekho: 0 };
    const keys = new Set<string>(),
        usedSpecial = new Set<SourceRow>();
    const independentPeriods: MixedIndependentPeriod[] = [],
        independentSources = new Map<Family, AssumptionScope['sources'][number][]>();
    let independentEkhoGross = 0;
    const longTerm: LongTermMandateTrace[] = [];
    const timingSources: AssumptionScope['sources'][number][] = [];
    let oldLawBase = 0;
    const refs = annualSourceRefs(review, year),
        scopes: AssumptionScope[] = [{ year, rule: 'mixed-regime-distinct-payments', sources: refs }];
    if (otherWork.scope) scopes.push(otherWork.scope);
    if (recognitionPreservedLeaveDays) scopes.push({ year, rule: 'recognition-preserving-leave', sources: refs });
    if (wageGroup) {
        scopes.push(wageGroup.scope);
        if (wageGroup.crossOwnerScope) scopes.push(wageGroup.crossOwnerScope);
        if (wageGroup.partitionScope) scopes.push(wageGroup.partitionScope);
        if (wageGroup.sameWindowScope) scopes.push(wageGroup.sameWindowScope);
        if (wageGroup.absenceScope) scopes.push(wageGroup.absenceScope);
        if (wageGroup.absenceEnvelopeScope) scopes.push(wageGroup.absenceEnvelopeScope);
    }
    if (exactAbsences)
        scopes.push({
            year,
            rule: distinctWageAbsenceRule,
            sources: refs.filter(
                (s) =>
                    s.table === 'insurance' ||
                    [...wages, ...absences].some((r) => r.page === s.page && r.serial === s.serial),
            ),
        });
    if (unidentified.length) scopes.push(unidentifiedAbsenceScope(review, year));
    const absenceEnvelope = specialAbsenceEnvelopeScope(
        year,
        active.flatMap((f) => groups.get(f)!),
        ordered,
        specialInsurance,
        absences,
    );
    if (absenceEnvelope === null) return;
    if (absenceEnvelope) scopes.push(absenceEnvelope);
    const crossPayment = specialCrossRelationshipScope(
        year,
        active.flatMap((f) => groups.get(f)!),
        ordered,
        specialInsurance,
        absences,
        absenceEnvelope,
    );
    if (!crossPayment) return;
    if (crossPayment.scope) scopes.push(crossPayment.scope);
    const overlapScope = overlappingMandatePaymentScope(
        year,
        groups.get('contractor')!,
        ordered,
        specialInsurance.filter((i) => i.category === 'contractor' || i.category === 'long-term-mandate'),
    );
    if (overlapScope === null) return;
    if (overlapScope) scopes.push(overlapScope);
    const sameWindow = sameWindowMandatePaymentScope(
        year,
        groups.get('contractor')!,
        ordered,
        specialInsurance.filter((i) => i.category === 'contractor' || i.category === 'long-term-mandate'),
        absences,
    );
    if (sameWindow === null) return;
    if (sameWindow) scopes.push(sameWindow.scope);
    for (const f of active) {
        let last = '';
        const rows = [...groups.get(f)!].sort((a, b) => a.start.localeCompare(b.start));
        for (const r of rows) {
            const c = components[f](r),
                key = [r.start, r.end, r.contributionBase].join('/');
            // Same-family restrictions match the existing components; identical
            // envelopes and bases across labels may be duplicate reporting.
            if (!c || keys.has(key) || (f !== 'ekho' && f !== 'contractor' && r.start <= last)) return;
            const matching = specialInsurance.filter((i) => i.category === f && overlaps(i, r));
            if (matching.length) {
                // Exclusive exact same-category owner. Other categories have
                // their own evidence and cannot consume this payment.
                if (matching.length !== 1) return;
                const i = matching[0]!;
                if (
                    i.category !== f ||
                    i.start !== r.start ||
                    i.end !== r.end ||
                    usedSpecial.has(i) ||
                    earnings.some((e) => e !== r && e.category === f && overlaps(e, i))
                )
                    return;
                let amountDays = i.recognisedDays;
                let additionalDays = 0;
                for (let d = Date.parse(i.start); d <= Date.parse(i.end); d += DAY_MS)
                    if (!covered.has(d)) {
                        covered.add(d);
                        additionalDays++;
                    }
                if (f === 'long-term-mandate') {
                    const floor = longTermMandateReportedFloor(r);
                    if (floor === undefined) return;
                    // Tny 39 does not enumerate Tbj 6(1)(l). Do not apply the
                    // ordinary mandate's proportional amount-service calculation.
                    longTerm.push({
                        base: r.contributionBase!,
                        floor,
                        days: i.recognisedDays,
                        additionalDays,
                        insurance: { page: i.page, serial: i.serial },
                        earnings: { page: r.page, serial: r.serial },
                    });
                } else if (f !== 'casual-employment') {
                    const gross =
                        f === 'ekho'
                            ? Math.floor((r.contributionBase! * regime.grossPercent) / 100)
                            : r.contributionBase!;
                    const service = proportionalPeriodService(i.start, i.end, gross);
                    if (!service || service.insuredDays !== i.recognisedDays) return;
                    if (f === 'ekho') {
                        if (gross < service.minimumWageTotal || service.amountDays !== i.recognisedDays) return;
                        independentEkhoGross += gross;
                    } else if (gross * 100 < Math.round(service.minimumWageTotal * 30)) return;
                    // Tny 39/Vhr 56 do not resolve allocation of a reduced
                    // relationship across simultaneous and exclusive dates. Do not
                    // guess a reduction or pool a low mandate with another income.
                    if (
                        f === 'contractor' &&
                        insurance.some((j) => j !== i && overlaps(i, j)) &&
                        gross < service.minimumWageTotal
                    )
                        return;
                    amountDays = service.amountDays;
                }
                owners.set(i, [r]);
                usedSpecial.add(i);
                const ir = { page: i.page, serial: i.serial },
                    er = { page: r.page, serial: r.serial };
                independentPeriods.push({
                    category: f,
                    start: i.start,
                    end: i.end,
                    days: i.recognisedDays,
                    amountDays,
                    additionalDays,
                    insurance: ir,
                    earnings: er,
                });
                const sources = independentSources.get(f) ?? [];
                sources.push({ table: 'insurance', ...ir }, { table: 'earnings', ...er });
                independentSources.set(f, sources);
            } else if (
                f === 'long-term-mandate' ||
                (!ordered.some((i) => r.start >= i.start && r.end <= i.end) && !crossPayment.payments.has(r))
            )
                return;
            if (f === 'ekho' && ambiguousCappedEkhoRatio(year, r.contributionBase!, r.paidPensionContribution!)) return;
            if (capped && f === 'contractor' && r.start < mandateFrom) return;
            if (year === 2020 && f === 'contractor') {
                // Record periods are not verified payment dates. A crossing row
                // cannot establish either subtotal; require a distinct timing scope.
                if (r.start < '2020-07-01' && r.end >= '2020-07-01') return;
                timingSources.push({ table: 'earnings', page: r.page, serial: r.serial });
                if (r.end < '2020-07-01') oldLawBase += r.contributionBase!;
            }
            keys.add(key);
            last = r.end;
            decisions.push(...c);
            totals[f] += r.contributionBase!;
        }
        if (f === 'long-term-mandate') continue; // exact matched records scoped below
        scopes.push({
            year,
            rule: `mixed-regime-${f}`,
            sources: refs.filter(
                (s) =>
                    s.table === 'insurance' ||
                    wages.some((w) => w.page === s.page && w.serial === s.serial) ||
                    rows.some((r) => r.page === s.page && r.serial === s.serial),
            ),
        });
    }
    if (
        usedSpecial.size !== specialInsurance.length ||
        independentPeriods.filter((p) => p.amountDays < p.days).length > 1
    )
        return;
    if (independentEkhoGross) {
        // As in the standalone EKHO overlap path, screen the complete paid
        // wage/EKHO union, excluding gaps, rather than summing its envelopes.
        const union: { start: string; end: string }[] = [];
        for (const i of allOrdered.filter((i) => i.category === 'employee' || i.category === 'ekho')) {
            const last = union.at(-1);
            if (last && i.start <= last.end) {
                if (i.end > last.end) last.end = i.end;
            } else union.push({ start: i.start, end: i.end });
        }
        const gross = anchorSalary + independentEkhoGross;
        if (crossOverlap) {
            const iso = (d: number) => new Date(d).toISOString().slice(0, 10);
            const gaps = union.flatMap((i, k) =>
                k > 0 && Date.parse(i.start) > Date.parse(union[k - 1]!.end) + DAY_MS
                    ? [{ start: iso(Date.parse(union[k - 1]!.end) + DAY_MS), end: iso(Date.parse(i.start) - DAY_MS) }]
                    : [],
            );
            const service = proportionalPeriodService(union[0]!.start, union.at(-1)!.end, gross, [], gaps);
            if (!service || gross < service.minimumWageTotal) return;
        }
        const combined = combinedOrdinaryMinimum(year, union, gross);
        if (!combined || gross < (crossOverlap ? (combined.upperBound ?? 0) : 0)) return;
    }
    for (const [f, sources] of independentSources)
        scopes.push({
            year,
            rule: f === 'long-term-mandate' ? 'mixed-regime-long-term-reported-base' : `mixed-regime-independent-${f}`,
            sources,
        });
    // Every exact owner has been established and screened above. Apply the
    // existing reviewed divisor to the paid envelopes (EFO days are a separate
    // conditional interpretation). Cap capacity uses the non-EFO union, not
    // the sum of records or the divisor minus all EFO dates.
    const annual = { start: `${year}-01-01`, end: `${year}-12-31` };
    if (owners.size !== insurance.length) return;
    const paid = (rs: typeof insurance) =>
        rs.map((i) => {
            // The cross-owner hypothesis establishes paid days on the matched
            // insurance interval, not on the original spilling monetary envelope.
            if (i.category === 'employee' && wageGroup?.crossOwnerEnvelopes && !absences.length)
                return { insurance: i, earnings: [i] };
            if (i.category !== 'employee' || !absences.length) return { insurance: i, earnings: owners.get(i)! };
            const iso = (d: number) => new Date(d).toISOString().slice(0, 10);
            let from = Date.parse(i.start);
            const end = Date.parse(i.end),
                intervals: { start: string; end: string }[] = [];
            for (const a of absences
                .filter((a) => a.start >= i.start && a.end <= i.end)
                .sort((a, b) => a.start.localeCompare(b.start))) {
                const stop = Date.parse(a.start);
                if (from < stop) intervals.push({ start: iso(from), end: iso(stop - DAY_MS) });
                from = Date.parse(a.end) + DAY_MS;
            }
            if (from <= end) intervals.push({ start: iso(from), end: i.end });
            return { insurance: i, earnings: intervals };
        });
    const divisor = reviewedDivisorDays(year, annual, paid(insurance));
    const ceilingCoverage = reviewedDivisorDays(
        year,
        annual,
        paid(insurance.filter((i) => i.category !== 'casual-employment')),
    );
    const days = divisor.days,
        capDays = ceilingCoverage.days,
        independentEfoDays = days - capDays;
    const absenceDays = absences.reduce((n, a) => n + inclusiveSpan(a), 0);
    if (
        divisor.excludedDays !== absenceDays ||
        days !== geometry.insuranceDays - absenceDays ||
        days !== covered.size ||
        ordinaryDays + independentPeriods.reduce((n, p) => n + p.additionalDays, 0) !== days
    )
        return;
    if (crossOverlap) scopes.push({ year, rule: 'mixed-regime-overlap-paid', sources: refs });
    const ledger = accountMonetaryCells(original.earnings, decisions),
        mandateBase = totals.contractor + totals['long-term-mandate'],
        efoBase = totals['casual-employment'],
        ekhoOriginalBase = totals.ekho;
    if (
        ledger.status !== 'complete' ||
        (monthlyFloor &&
            ledger.totals.regular + ledger.totals.bonus + ledger.totals.exempt + monthlyFloor.adjustment > 1e12) ||
        ledger.totals.regular !== salary + mandateBase + efoBase + ekhoOriginalBase ||
        ledger.totals.exempt ||
        !positiveMoney(ledger.totals.regular + ledger.totals.bonus)
    )
        return;
    const ekhoGross = roundProduct(ekhoOriginalBase, regime.grossPercent, 100);
    if (ekhoOriginalBase && !positiveMoney(ekhoGross)) return;
    // Share the ordinary cap across wage, bonus and mandate; EFO does not
    // consume the pool. Reuse the EKHO envelope and original-base checks.
    const ordinaryGross = salary + ledger.totals.bonus + mandateBase;
    const historicalCeiling = capped
        ? ekhoOriginalBase
            ? historicalEkhoCeiling(
                  year,
                  capDays,
                  ordinaryGross,
                  ekhoOriginalBase,
                  groups.get('ekho')!,
                  absenceEnvelope ? absences : [],
              )
            : (() => {
                  const cap = ordinaryDailyCeiling(year, capDays, 0, ordinaryGross);
                  return cap?.withinCeiling ? cap.ceiling : undefined;
              })()
        : undefined;
    if (capped && historicalCeiling === undefined) return;
    if (capped) scopes.push({ year, rule: 'mixed-regime-historical-ceiling', sources: refs });
    const windowExcesses = mandateWindowExcesses(year, groups.get('contractor')!),
        windowScope = mandateWindowScope(year, windowExcesses);
    if (windowScope) scopes.push(windowScope);
    if (timingSources.length) scopes.push({ year, rule: 'mixed-regime-2020-timing', sources: timingSources });
    if (monthlyFloor)
        scopes.push({ year, rule: 'ordinary-monthly-contribution-floor', sources: annualSourceRefs(review, year) });
    if (floorSources.length) scopes.push({ year, rule: 'mixed-regime-ordinary-floor', sources: floorSources });
    if (scopes.some((s) => !preparationScopeValid(review, s))) return;
    return {
        row: {
            year,
            regular: salary + (monthlyFloor?.adjustment ?? 0) + mandateBase + efoBase + ekhoGross,
            bonus: ledger.totals.bonus,
            exempt: 0,
            days,
            ...(capped
                ? {
                      capAlreadyApplied: true,
                      capDays,
                      assumedCappedMixedRegime: true as const,
                      ...(independentEfoDays ? { assumedMixedIndependentEfoDays: independentEfoDays } : {}),
                      ...(efoBase ? { assumedEfoOutsideCap: efoBase } : {}),
                  }
                : {}),
            ...(ekhoOriginalBase ? { assumedEkhoBase: ekhoOriginalBase } : {}),
        },
        trace: {
            salary,
            ...(monthlyFloor ? { monthlyFloor } : {}),
            ...(recognitionPreservedLeaveDays ? { recognitionPreservedLeaveDays } : {}),
            ...(sameWindow ? { sameWindowMandateGroups: sameWindow.groups } : {}),
            ...(otherWork.scope ? { assumedOtherWorkRegime: true as const } : {}),
            ...(absenceEnvelope ? { specialAbsenceEnvelope: true as const } : {}),
            ...(crossPayment.scope ? { specialCrossRelationship: true as const } : {}),
            ...(overlapScope
                ? { overlappingMandatePayments: overlapScope.sources.filter((s) => s.table === 'earnings').length }
                : {}),
            ...(wageGroup
                ? {
                      ...(wageGroup.crossOwnerEnvelopes ? { crossOwnerEnvelopes: wageGroup.crossOwnerEnvelopes } : {}),
                      ...(wageGroup.partitionGroups ? { partitionGroups: wageGroup.partitionGroups } : {}),
                      ...(wageGroup.sameWindowGroups ? { sameWindowGroups: wageGroup.sameWindowGroups } : {}),
                      wageOverlapDays: wageGroup.overlapDays,
                      ...(wageGroup.absenceTrace ? { wageAbsences: wageGroup.absenceTrace } : {}),
                  }
                : {}),
            ...(exactAbsences ? { wageAbsences: { leaveDays, sicknessDays } } : {}),
            ...(unidentified.length ? { assumedUnidentifiedAbsenceDays: unidentified[0]!.unpaidDays! } : {}),
            bonus: ledger.totals.bonus,
            mandateBase,
            ...(windowExcesses.length ? { mandateWindowExcesses: windowExcesses } : {}),
            ...(longTerm.length ? { longTerm } : {}),
            ...(timingSources.length ? { oldLawBase } : {}),
            efoBase,
            ekhoOriginalBase,
            ekhoGross,
            days,
            ...(crossOverlap ? { overlapDays: divisor.concurrentDays } : {}),
            ...(independentPeriods.length ? { independentPeriods } : {}),
            ...(capped ? { historicalCeiling, mandateRateTenths } : {}),
            assumedOrdinaryFloor: floorSources.length > 0,
            monetaryCells: ledger.cells,
        },
        scopes,
    };
}
