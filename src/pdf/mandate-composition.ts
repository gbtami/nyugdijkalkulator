import { monthlyFloorForSpecialPayments, type MonthlyFloorTrace } from './monthly-floor.js';
import { ordinaryEnvelopeOwners, specialCrossRelationshipScope } from './special-cross-relationship.js';
import { assumedOtherWorkPayments, followingYearOtherWorkPayments } from './other-work-composition.js';
import { conservativePaidEnvelopeDays, specialAbsenceEnvelopeScope } from './special-absence-envelope.js';
import { distinctOverlappingWages, type DistinctWageAbsenceTrace } from './overlapping-wage-composition.js';
import {
    assumed2020H1MandateRateTenths,
    ordinaryRegimeForYear,
    pre1997StandardMandateWindow,
} from '../ordinary-insured-contributions.js';
import { dailyCeiling } from '../historical.js';
import {
    ordinaryDailyCeiling,
    ordinaryGrossAccounting,
    ordinaryTransitionComposition,
    type TransitionCeilingComponent,
} from './ordinary-money.js';
import type { PensionRow } from '../pension.js';
import type { AnnualReview, RegistryReview } from './annual-review.js';
import type { SourceRow, EarningsRow } from './registry-layout.js';
import { disjointYearServiceAvailable, overlapYearServiceAvailable } from './service-reconciliation.js';
import { sourceRecordsForYear } from './source-records.js';
import {
    ordinaryRelationshipMeetsMinimum,
    combinedOrdinaryMinimum,
    ordinaryAbsenceKind,
    prepareOrdinaryRelationship,
    ordinaryAbsenceRows,
    unidentifiedAbsenceScope,
    unidentifiedAbsenceIssues,
} from './ordinary-absence.js';
import { emptyOrZero, positiveMoney, withinCalendarYear, inclusiveSpan } from './preparation-evidence.js';
import { proportionalPeriodService, type ProportionalServiceTrace } from './proportional-service.js';
import {
    accountMonetaryCells,
    annualSourceRefs,
    monetaryFields,
    preparationScopeValid,
    type AssumptionScope,
    type MonetaryDecision,
    type AccountedMonetaryCell,
} from './preparation-contracts.js';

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
const mandateCategory = (r: SourceRow) => r.category === 'contractor' || r.category === 'long-term-mandate';
const overlaps = (a: SourceRow, b: SourceRow) => a.start <= b.end && b.start <= a.end;

/** A reported contribution base, not an actual gross fee or a reconstructed
 * monthly eligibility test. The paid contribution corroborates the record. */
export function mandateMonetaryComponent(r: EarningsRow, excludedSecondary = false): MonetaryDecision[] | undefined {
    if (
        !mandateCategory(r) ||
        special(r) ||
        absenceHint(r) ||
        ![r.regular, r.bonus, r.profitShare, r.exemptRegular, r.exemptBonus, r.unpaidDays].every(emptyOrZero) ||
        !positiveMoney(r.contributionBase) ||
        (!positiveMoney(r.paidPensionContribution) && !(excludedSecondary && emptyOrZero(r.paidPensionContribution)))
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
                    ? excludedSecondary
                        ? 'excluded'
                        : 'regular'
                    : 'corroborating',
        reason:
            field === 'contributionBase'
                ? excludedSecondary
                    ? 'Assumed ineligible secondary occupation under pre-1997 primary-occupation rules'
                    : 'Reported mandate base, assumed eligible and distinct'
                : field === 'paidPensionContribution'
                  ? 'Reported contribution corroborates the record, not proof of eligibility or a deduction'
                  : 'Empty or zero mandate source field',
    }));
}
/** Aggregate plausibility screen only, not a reconstruction of monthly
 * compliance or an ordinary mandate proportional-service calculation. */
export function longTermMandateReportedFloor(r: EarningsRow): number | undefined {
    if (r.category !== 'long-term-mandate' || !withinCalendarYear(r, 2026) || !positiveMoney(r.contributionBase))
        return;
    const reference = proportionalPeriodService(r.start, r.end, r.contributionBase!);
    if (!reference) return;
    const floor = Math.round(reference.minimumWageTotal * 0.3);
    return r.contributionBase! >= floor ? floor : undefined;
}
export interface IndependentMandateService
    extends
        Pick<ProportionalServiceTrace, 'gross' | 'insuredDays' | 'amountDays'>,
        Partial<Pick<ProportionalServiceTrace, 'minimumWageTotal' | 'months' | 'paidPeriod'>> {
    start: string;
    end: string;
    insurance: { page: number; serial: number };
    earnings: { page: number; serial: number };
}
export interface LongTermMandateTrace {
    base: number;
    floor: number;
    days: number;
    additionalDays: number;
    insurance: { page: number; serial: number };
    earnings: { page: number; serial: number };
}
export interface PooledMandateServiceTrace extends ProportionalServiceTrace {
    salary: number;
    mandateBase: number;
}
export interface ComposedMandateTrace {
    monthlyFloor?: MonthlyFloorTrace;
    pooledService?: PooledMandateServiceTrace;
    assumedOtherWorkRegime?: true;
    specialCrossRelationship?: true;
    specialAbsenceEnvelope?: true;
    overlappingMandatePayments?: number;
    sameWindowMandateGroups?: number;
    crossOwnerEnvelopes?: number;
    partitionGroups?: number;
    sameWindowGroups?: number;
    wageAbsences?: DistinctWageAbsenceTrace;
    assumedUnidentifiedAbsenceDays?: number;
    unexplainedExcludedDays?: number;
    wageOverlapDays?: number;
    salary: number;
    bonus: number;
    mandateBase: number;
    days: number;
    records: number;
    rateTenths: number;
    oldLawBase?: number;
    oldLawRateTenths?: number;
    assumedOrdinaryFloor?: boolean;
    historicalCeiling?: number;
    mandateWindowExcesses?: readonly MandateWindowExcess[];
    longTerm?: readonly LongTermMandateTrace[];
    pre1997Primary?: true;
    excludedSecondaryBase?: number;
    independentService?: readonly IndependentMandateService[];
    monetaryCells: readonly AccountedMonetaryCell[];
}

/** Pooled and independent periods are mutually exclusive by construction.
 * Reduce amount-specific service only; the reported entitlement and divisor
 * days remain intact. Shared by preparation and its UI audit. */
export function composedMandateServiceReduction(trace: ComposedMandateTrace): number {
    const pooled = trace.pooledService;
    return (
        (pooled ? pooled.insuredDays - pooled.amountDays : 0) +
        (trace.independentService?.reduce((sum, t) => sum + t.insuredDays - t.amountDays, 0) ?? 0)
    );
}

/** A reporting-window reference is not a verified relationship-specific
 * payroll ceiling. Only the already supported post-1996 capped regime is
 * considered; never clip a payment, invent days or waive the annual cap. */
export interface MandateWindowExcess {
    page: number;
    serial: number;
    base: number;
    windowReference: number;
}
export function mandateWindowExcesses(year: number, rows: readonly EarningsRow[]): MandateWindowExcess[] {
    if (year < 1997 || year > 2012) return [];
    const daily = dailyCeiling(year);
    if (daily === null) return [];
    return rows.flatMap((r) => {
        if (r.category !== 'contractor' || !withinCalendarYear(r, year) || !positiveMoney(r.contributionBase))
            return [];
        const windowReference = daily * inclusiveSpan(r);
        return r.contributionBase > windowReference
            ? [{ page: r.page, serial: r.serial, base: r.contributionBase, windowReference }]
            : [];
    });
}
export function mandateWindowScope(
    year: number,
    excesses: readonly MandateWindowExcess[],
): AssumptionScope | undefined {
    return excesses.length
        ? {
              year,
              rule: 'mandate-reporting-window-ceiling',
              sources: excesses.map(({ page, serial }) => ({ table: 'earnings', page, serial })),
          }
        : undefined;
}

/** Overlap of payment reporting windows is not overlap of insured periods.
 * Only different-window ordinary mandate payments within contiguous wage relationships
 * qualify here; exact-window groups require the separate scope below. Independent
 * insurance and long-term mandate overlaps remain unsupported. No additional days or cap capacity. */
export function overlappingMandatePaymentScope(
    year: number,
    rows: readonly EarningsRow[],
    ordinary: readonly SourceRow[],
    mandateInsurance: readonly SourceRow[],
): AssumptionScope | undefined | null {
    const sources = new Map<string, AssumptionScope['sources'][number]>();
    const add = (table: 'insurance' | 'earnings', r: SourceRow) =>
        sources.set(`${table}/${r.page}/${r.serial}`, { table, page: r.page, serial: r.serial });
    for (let a = 0; a < rows.length; a++)
        for (let b = a + 1; b < rows.length; b++) {
            const x = rows[a]!,
                y = rows[b]!;
            if (!overlaps(x, y)) continue;
            if (year < 1997 || year > 2026 || x.category !== 'contractor' || y.category !== 'contractor') return null;
            if (x.start === y.start && x.end === y.end) continue; // checked by sameWindowMandatePaymentScope
            const owners = ordinaryEnvelopeOwners(
                year,
                { start: x.start < y.start ? x.start : y.start, end: x.end > y.end ? x.end : y.end },
                ordinary,
            );
            if (!owners || [x, y].some((r) => mandateInsurance.some((i) => overlaps(r, i)))) return null;
            for (const i of owners) add('insurance', i);
            add('earnings', x);
            add('earnings', y);
        }
    return sources.size
        ? { year, rule: 'distinct-overlapping-mandate-payments', sources: [...sources.values()] }
        : undefined;
}

/** Same dates do not establish either duplication or independent payments.
 * Require different reported bases, a separate local confirmation and a
 * shared conservative window reference in capped years. No added days,
 * no separate ceiling capacity and no above-window exception for a group. */
export function sameWindowMandatePaymentScope(
    year: number,
    rows: readonly EarningsRow[],
    ordinary: readonly SourceRow[],
    mandateInsurance: readonly SourceRow[],
    absences: readonly EarningsRow[],
    unexplainedDays = 0,
): { scope: AssumptionScope; groups: number } | undefined | null {
    const groups = new Map<string, EarningsRow[]>();
    for (const r of rows) {
        const key = `${r.start}/${r.end}`;
        const group = groups.get(key) ?? [];
        group.push(r);
        groups.set(key, group);
    }
    const sources = new Map<string, AssumptionScope['sources'][number]>();
    const add = (table: 'insurance' | 'earnings', r: SourceRow) =>
        sources.set(`${table}/${r.page}/${r.serial}`, { table, page: r.page, serial: r.serial });
    let count = 0;
    for (const group of groups.values()) {
        if (group.length < 2) continue;
        const period = group[0]!;
        if (
            year < 1997 ||
            year > 2026 ||
            group.some((r) => r.category !== 'contractor' || !mandateMonetaryComponent(r)) ||
            new Set(group.map((r) => r.contributionBase)).size !== group.length ||
            mandateInsurance.some((i) => overlaps(i, period))
        )
            return null;
        const owners = ordinaryEnvelopeOwners(year, period, ordinary);
        if (!owners) return null;
        // Count-only absence dates are not suitable for this exact-window check.
        const sorted = [...absences].sort((a, b) => a.start.localeCompare(b.start));
        if (sorted.some((a, k) => a.unpaidDays !== inclusiveSpan(a) || (k > 0 && overlaps(a, sorted[k - 1]!))))
            return null;
        const paid = conservativePaidEnvelopeDays(period, sorted, unexplainedDays);
        if (paid <= 0) return null;
        const total = group.reduce((sum, r) => sum + r.contributionBase!, 0);
        if (!Number.isSafeInteger(total)) return null;
        if (year <= 2012) {
            const limit = dailyCeiling(year);
            if (limit === null || total > limit * paid) return null;
        }
        count++;
        for (const i of owners) add('insurance', i);
        for (const r of group) add('earnings', r);
        for (const a of sorted.filter((a) => overlaps(a, period))) add('earnings', a);
    }
    return count
        ? { groups: count, scope: { year, rule: 'distinct-mandate-same-window', sources: [...sources.values()] } }
        : undefined;
}

/** Standard mandate windows; capped years require a shared annual check, with separately dated 2020 subsets.
 * Independent periods require an exactly matching fully recognised mandate record.
 * No threshold inference, payer identity or additional recognised service from earnings alone. Separately dated 2020
 * envelopes support only an explicitly assumed attribution, not proof of payment dates. */
export function composedMandatePreparation(
    review: RegistryReview,
    entry: AnnualReview,
): { row: PensionRow; trace: ComposedMandateTrace; scopes: AssumptionScope[] } | undefined {
    return mandatePreparation(review, entry, false);
}

/** Separate research route; never called by the active proposal inventory.
 * Preserve all annual composition, ledger, source and ceiling guards. */
export function followingYearOtherWorkCompositionDraft(review: RegistryReview, entry: AnnualReview) {
    return mandatePreparation(review, entry, true);
}

function mandatePreparation(
    review: RegistryReview,
    entry: AnnualReview,
    followingYearResearch: boolean,
): { row: PensionRow; trace: ComposedMandateTrace; scopes: AssumptionScope[] } | undefined {
    const { year, issues } = entry,
        pre1997 = year >= 1988 && year <= 1996,
        transition = year === 1992 || year === 1993,
        modern = year >= 2020,
        capped = year >= 1994 && year <= 2012;
    const original = sourceRecordsForYear(review, year),
        { insurance } = original,
        otherWork = followingYearResearch
            ? followingYearOtherWorkPayments(year, original)
            : assumedOtherWorkPayments(year, original);
    if (!otherWork) return;
    const { earnings } = otherWork;
    const { absences, unidentified } = ordinaryAbsenceRows(year, earnings);
    if (unidentified.length > 1) return;
    const hasLongTerm = [...insurance, ...earnings].some((r) => r.category === 'long-term-mandate');
    if (hasLongTerm && year !== 2026) return;
    const regime = pre1997
        ? pre1997StandardMandateWindow(year)
        : ordinaryRegimeForYear(year, modern ? 'standard-unified-insured' : 'standard-insured-mandate');
    if (
        year < 1988 ||
        year > 2026 ||
        regime?.from !== (year === 2020 ? '2020-07-01' : year === 2010 ? '2010-01-11' : `${year}-01-01`) ||
        regime.to !== `${year}-12-31` ||
        (!pre1997 && !capped && regime.rateTenths !== (modern ? 185 : 170)) ||
        !review.start.startsWith('2026-') ||
        !review.coverage ||
        review.layoutIssues.length ||
        entry.conditionalSources.length ||
        issues.some(
            (i) =>
                ![
                    'contractual-coverage-unconfirmed',
                    'insured-income-regime',
                    'contribution-base',
                    'partially-recognised-insurance',
                    'insurance-coverage',
                    'unpaid-ambiguous',
                    'partial-document-year',
                    'missing-earnings',
                    'overlapping-earnings',
                    ...(absences.length ? ['unpaid-unmatched'] : []),
                    ...(capped ? ['mixed-ceiling'] : []),
                    ...(transition ? ['early-ceiling'] : []),
                    ...(unidentified.length ? unidentifiedAbsenceIssues : []),
                    ...(otherWork.scope ? ['unrecognised-category', 'missing-regular'] : []),
                ].includes(i),
        )
    )
        return;
    const wages = earnings.filter((r) => r.category === 'employee'),
        mandates = earnings.filter(mandateCategory);
    const ordinaryInsurance = insurance.filter((i) => i.category === 'employee'),
        mandateInsurance = insurance.filter(mandateCategory);
    if (
        !mandates.length ||
        ordinaryInsurance.length > wages.length ||
        ordinaryInsurance.length + mandateInsurance.length !== insurance.length ||
        (!mandateInsurance.length && !issues.includes('contractual-coverage-unconfirmed')) ||
        wages.length + absences.length + mandates.length !== earnings.length ||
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
                (mandateCategory(i) && i.recognisedDays !== inclusiveSpan(i)),
        ) ||
        wages.some(
            (w) =>
                absenceHint(w) ||
                !emptyOrZero(w.unpaidDays) ||
                ((capped || transition) && !positiveMoney(w.paidPensionContribution)),
        ) ||
        absences.some((a) => !ordinaryAbsenceKind(a) && !unidentified.includes(a))
    )
        return;
    const monthlyFloor = monthlyFloorForSpecialPayments(review, year, insurance, wages, absences);
    // Disjoint years may coexist with reconciled overlaps elsewhere. Preserve
    // the existing pre-1997 and long-term mandate own-year overlap path.
    if (
        !disjointYearServiceAvailable(review, year) &&
        !((pre1997 || hasLongTerm) && overlapYearServiceAvailable(review, year))
    )
        return;
    const wageGroup =
        !monthlyFloor && wages.length >= ordinaryInsurance.length
            ? distinctOverlappingWages(
                  year,
                  ordinaryInsurance,
                  wages,
                  absences,
                  capped && year >= 1997 && !mandateInsurance.length && ordinaryInsurance.length === 1,
              )
            : undefined;
    const unexplainedExcludedDays = wageGroup?.unexplainedExcludedDays ?? 0;
    if (unexplainedExcludedDays) {
        // Only money-only payments with one owner. No window-ceiling exception
        // when the missing days could consume the payment window.
        const owner = ordinaryInsurance[0]!,
            limit = dailyCeiling(year);
        if (
            limit === null ||
            mandates.some(
                (m) =>
                    m.category !== 'contractor' ||
                    m.start < owner.start ||
                    m.end > owner.end ||
                    !positiveMoney(m.contributionBase) ||
                    m.contributionBase! > limit * conservativePaidEnvelopeDays(m, absences, unexplainedExcludedDays),
            )
        )
            return;
    }
    if (wages.length !== ordinaryInsurance.length && !wageGroup && !monthlyFloor) return;
    // The parser cannot assign an absence to one earnings row when a distinct
    // extra covers it. Require the reconciled relationship-level wage group.
    if (issues.includes('unpaid-unmatched') && !unidentified.length && !wageGroup) return;
    const allOrdered = [...insurance].sort((a, b) => a.start.localeCompare(b.start));
    if (!pre1997 && !hasLongTerm && allOrdered.some((i, k) => k > 0 && i.start <= allOrdered[k - 1]!.end)) return;
    // The new overlap path only accepts fully recognised, absence-free records.
    // An ordinary mandate may not acquire eligibility from a long-term mandate.
    if (
        hasLongTerm &&
        (absences.length ||
            insurance.some((i) => i.recognisedDays !== inclusiveSpan(i)) ||
            mandateInsurance.some(
                (i) => i.category === 'contractor' && insurance.some((j) => j !== i && overlaps(i, j)),
            ))
    )
        return;
    // Pre-1997: no partial recognition, absences or competing wage records.
    // A wholly covered secondary mandate may be excluded only under a distinct
    // primary/full statutory working-time hypothesis, never inferred from dates.
    if (pre1997 && (absences.length || insurance.some((i) => i.recognisedDays !== inclusiveSpan(i)))) return;
    const transitionComponents: TransitionCeilingComponent[] = [];
    const ordered = allOrdered.filter((i) => i.category === 'employee');
    if (ordered.some((i, k) => k > 0 && i.start <= ordered[k - 1]!.end)) return;
    const longTerm: LongTermMandateTrace[] = [],
        longTermSources: AssumptionScope['sources'][number][] = [];
    const secondarySources: AssumptionScope['sources'][number][] = [];
    const independentService: IndependentMandateService[] = [],
        independentSources: AssumptionScope['sources'][number][] = [],
        usedMandateInsurance = new Set<SourceRow>();
    const used = new Set<EarningsRow>(),
        decisions: MonetaryDecision[] = [];
    const floorSources: AssumptionScope['sources'][number][] = [],
        timingSources: AssumptionScope['sources'][number][] = [];
    let salary = 0,
        days = 0,
        calendarDays = 0,
        mandateBase = 0,
        oldLawBase = 0,
        excludedSecondaryBase = 0;
    let pooledService: PooledMandateServiceTrace | undefined;
    let pooledWage: ProportionalServiceTrace | undefined;
    for (const i of ordered) {
        if (monthlyFloor) {
            wages.forEach((w) => used.add(w));
            decisions.push(...monthlyFloor.monetaryCells);
            salary += monthlyFloor.reportedWage;
            days += monthlyFloor.service.insuredDays;
            calendarDays += monthlyFloor.service.insuredDays;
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
                prepareOrdinaryRelationship(year, i, w, owned, capped || transition, unidentified.length > 0);
        if (component.status === 'unresolved') {
            // Narrow conditional SRV-04 slice: one exact, full-year, fully recognised
            // wage anchor and contained ordinary mandate payments, no absences or
            // bonus/floor/independent-insurance inference. Only defer the low-pay
            // rejection; eligibility, payment distinctness and caps are still checked.
            if (
                component.reason !== 'historical-low-pay' ||
                year < 1997 ||
                !capped ||
                wageGroup ||
                ordered.length !== 1 ||
                wages.length !== 1 ||
                mandateInsurance.length ||
                absences.length ||
                otherWork.scope ||
                i.start !== `${year}-01-01` ||
                i.end !== `${year}-12-31` ||
                i.recognisedDays !== inclusiveSpan(i) ||
                mandates.some((m) => m.category !== 'contractor' || m.start < i.start || m.end > i.end) ||
                mandateWindowExcesses(year, mandates).length
            )
                return;
            const ledger = ordinaryGrossAccounting(year, w, []);
            if (!ledger || ledger.totals.bonus || ledger.totals.exempt) return;
            pooledWage = proportionalPeriodService(i.start, i.end, ledger.totals.regular);
            if (!pooledWage || ledger.totals.regular >= pooledWage.minimumWageTotal) return;
            used.add(w);
            decisions.push(...ledger.cells);
            salary += ledger.totals.regular;
            days += i.recognisedDays;
            calendarDays += i.recognisedDays;
            continue;
        }
        if (
            component.status !== 'prepared' ||
            component.proportionalService ||
            !ordinaryRelationshipMeetsMinimum(component) ||
            (pre1997 && component.row.exempt !== 0)
        )
            return;
        [...matching, ...owned].forEach((r) => used.add(r));
        decisions.push(...component.trace.monetaryCells);
        if (pre1997) {
            const gross = component.row.regular + component.row.bonus + component.row.exempt;
            if (capped && !ordinaryDailyCeiling(year, component.trace.calendarDays, 0, gross)?.withinCeiling) return;
            if (transition) {
                const candidate = { period: w, exactAbsences: [], countOnlyDays: 0, gross };
                if (!ordinaryTransitionComposition(year as 1992 | 1993, [candidate])?.withinCeiling) return;
                transitionComponents.push(candidate);
            }
        }
        salary += component.row.regular;
        days += component.row.days;
        calendarDays += component.trace.calendarDays;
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
    const absenceEnvelope = specialAbsenceEnvelopeScope(year, mandates, ordered, mandateInsurance, absences);
    if (absenceEnvelope === null) return;
    const crossPayment = specialCrossRelationshipScope(
        year,
        mandates,
        ordered,
        mandateInsurance,
        absences,
        absenceEnvelope,
    );
    if (!crossPayment) return;
    const overlapScope = overlappingMandatePaymentScope(year, mandates, ordered, mandateInsurance);
    if (overlapScope === null) return;
    const sameWindow = sameWindowMandatePaymentScope(
        year,
        mandates,
        ordered,
        mandateInsurance,
        absences,
        unexplainedExcludedDays,
    );
    if (sameWindow === null) return;
    for (const m of [...mandates].sort((a, b) => a.start.localeCompare(b.start))) {
        const owner = pre1997 ? ordered.find((i) => m.start >= i.start && m.end <= i.end) : undefined;
        const component = mandateMonetaryComponent(m, !!owner);
        // Do not attribute an included payment envelope across the March 1992
        // change in contribution base and ceiling rules. Excluded money is not allocated.
        if (
            !component ||
            ((capped || pre1997) && m.start < regime.from) ||
            (!owner && year === 1992 && m.start < '1992-03-01' && m.end >= '1992-03-01')
        )
            return;
        if (m.category === 'long-term-mandate') {
            const matching = mandateInsurance.filter(
                (i) => i.category === m.category && i.start === m.start && i.end === m.end,
            );
            if (matching.length !== 1 || usedMandateInsurance.has(matching[0]!)) return;
            const i = matching[0]!;
            // Reported statutory base only: never reconstruct monthly uplift from a
            // fee or assume that a multi-month aggregate proves monthly compliance.
            const floor = longTermMandateReportedFloor(m);
            if (floor === undefined) return;
            // Employee periods are disjoint, fully recognised and absence-free;
            // sum their intersections with this mandate, not their whole spans.
            // Mandate envelopes themselves remain nonoverlapping.
            const overlapDays = ordered
                .filter((w) => overlaps(w, m))
                .reduce(
                    (n, w) =>
                        n +
                        inclusiveSpan({
                            start: w.start > m.start ? w.start : m.start,
                            end: w.end < m.end ? w.end : m.end,
                        }),
                    0,
                );
            const additionalDays = i.recognisedDays - overlapDays;
            usedMandateInsurance.add(i);
            days += additionalDays;
            calendarDays += additionalDays;
            const ir = { page: i.page, serial: i.serial },
                er = { page: m.page, serial: m.serial };
            longTerm.push({
                base: m.contributionBase!,
                floor,
                days: i.recognisedDays,
                additionalDays,
                insurance: ir,
                earnings: er,
            });
            longTermSources.push({ table: 'insurance', ...ir }, { table: 'earnings', ...er });
            decisions.push(...component);
            mandateBase += m.contributionBase!;
            continue;
        }
        if (owner) {
            const matching = mandateInsurance.filter((i) => overlaps(i, m));
            if (
                matching.length > 1 ||
                matching.some((i) => i.start !== m.start || i.end !== m.end || usedMandateInsurance.has(i))
            )
                return;
            if (matching[0]) usedMandateInsurance.add(matching[0]);
            const wage = wages.find((w) => w.start === owner.start && w.end === owner.end)!;
            for (const ref of [
                { table: 'insurance' as const, page: owner.page, serial: owner.serial },
                { table: 'earnings' as const, page: wage.page, serial: wage.serial },
                { table: 'earnings' as const, page: m.page, serial: m.serial },
                ...matching.map(({ page, serial }) => ({ table: 'insurance' as const, page, serial })),
            ]) {
                if (
                    !secondarySources.some(
                        (s) => s.table === ref.table && s.page === ref.page && s.serial === ref.serial,
                    )
                )
                    secondarySources.push(ref);
            }
            decisions.push(...component);
            excludedSecondaryBase += m.contributionBase!;
            continue;
        }
        if (!ordered.some((i) => m.start >= i.start && m.end <= i.end) && !crossPayment.payments.has(m)) {
            if (ordered.some((i) => overlaps(i, m))) return;
            const matching = mandateInsurance.filter(
                (i) => i.category === m.category && i.start === m.start && i.end === m.end,
            );
            if (matching.length !== 1 || usedMandateInsurance.has(matching[0]!)) return;
            const i = matching[0]!;
            const proportional = pre1997 ? undefined : proportionalPeriodService(m.start, m.end, m.contributionBase!);
            if (
                !pre1997 &&
                (!proportional ||
                    proportional.insuredDays !== i.recognisedDays ||
                    m.contributionBase! * 100 < Math.round(proportional.minimumWageTotal * 30))
            )
                return;
            const service = pre1997
                ? { gross: m.contributionBase!, insuredDays: i.recognisedDays, amountDays: i.recognisedDays }
                : proportional!;
            if (
                pre1997 &&
                capped &&
                !ordinaryDailyCeiling(year, service.insuredDays, 0, m.contributionBase!)?.withinCeiling
            )
                return;
            if (transition) {
                const candidate = { period: m, exactAbsences: [], countOnlyDays: 0, gross: m.contributionBase! };
                if (!ordinaryTransitionComposition(year as 1992 | 1993, [candidate])?.withinCeiling) return;
                transitionComponents.push(candidate);
            }
            usedMandateInsurance.add(i);
            independentService.push({
                ...service,
                start: m.start,
                end: m.end,
                insurance: { page: i.page, serial: i.serial },
                earnings: { page: m.page, serial: m.serial },
            });
            independentSources.push(
                { table: 'insurance', page: i.page, serial: i.serial },
                { table: 'earnings', page: m.page, serial: m.serial },
            );
            days += service.insuredDays;
            calendarDays += service.insuredDays;
        }
        if (year === 2020) {
            if (m.start < '2020-07-01' && m.end >= '2020-07-01') return;
            timingSources.push({ table: 'earnings', page: m.page, serial: m.serial });
            if (m.end < '2020-07-01') oldLawBase += m.contributionBase!;
        }
        decisions.push(...component);
        mandateBase += m.contributionBase!;
    }
    // Multiple low-pay periods could be fragments of the same legal relationship;
    // do not infer independently rounded reductions from ambiguous identity.
    if (
        usedMandateInsurance.size !== mandateInsurance.length ||
        independentService.filter((s) => s.amountDays < s.insuredDays).length > 1
    )
        return;
    // Shared-month allocation remains unresolved for independent mandates;
    // never use pooled earnings to cure an individually low mandate.
    const eligibleOrdered = pre1997
        ? allOrdered.filter(
              (i) =>
                  !mandateInsurance.includes(i) ||
                  independentService.some((s) => s.insurance.page === i.page && s.insurance.serial === i.serial),
          )
        : allOrdered;
    if (
        independentService.length &&
        eligibleOrdered.some((i, k) => k > 0 && i.start.slice(0, 7) === eligibleOrdered[k - 1]!.end.slice(0, 7))
    )
        return;
    const ledger = accountMonetaryCells(original.earnings, decisions);
    if (
        ledger.status !== 'complete' ||
        (monthlyFloor &&
            ledger.totals.regular + ledger.totals.bonus + ledger.totals.exempt + monthlyFloor.adjustment > 1e12) ||
        ledger.totals.regular + ledger.totals.bonus > 1e12 ||
        !Number.isSafeInteger(excludedSecondaryBase) ||
        excludedSecondaryBase > 1e12
    )
        return;
    if (pooledWage) {
        // Use only the fully accounted eligible bases, not reported contributions,
        // and calculate the reduction once over the full-year union. A rounded
        // full day count need not imply that the monetary threshold was reached.
        const service = proportionalPeriodService(ordered[0]!.start, ordered[0]!.end, ledger.totals.regular);
        if (
            !service ||
            ledger.totals.regular !== salary + mandateBase ||
            ledger.totals.bonus ||
            ledger.totals.exempt ||
            service.insuredDays !== days ||
            service.amountDays < 1 ||
            service.amountDays > days
        )
            return;
        pooledService = { ...service, salary, mandateBase };
    }
    const cap = capped
        ? ordinaryDailyCeiling(year, calendarDays, calendarDays - days, ledger.totals.regular + ledger.totals.bonus)
        : undefined;
    if (capped && !cap?.withinCeiling) return;
    const hybrid = transition ? ordinaryTransitionComposition(year as 1992 | 1993, transitionComponents) : undefined;
    if (transition && !hybrid?.withinCeiling) return;
    const scopes: AssumptionScope[] = [
        { year, rule: 'composed-mandate-eligibility', sources: annualSourceRefs(review, year) },
    ];
    if (otherWork.scope) scopes.push(otherWork.scope);
    if (longTermSources.length)
        scopes.push({ year, rule: 'composed-mandate-long-term-reported-base', sources: longTermSources });
    if (independentSources.length)
        scopes.push({ year, rule: 'composed-mandate-independent-service', sources: independentSources });
    if (secondarySources.length)
        scopes.push({ year, rule: 'composed-mandate-pre1997-secondary-exclusion', sources: secondarySources });
    if (pre1997)
        scopes.push({ year, rule: 'composed-mandate-pre1997-primary', sources: annualSourceRefs(review, year) });
    if (capped || hybrid?.ceiling != null)
        scopes.push({ year, rule: 'composed-mandate-historical-ceiling', sources: annualSourceRefs(review, year) });
    const windowExcesses = mandateWindowExcesses(year, mandates),
        windowScope = mandateWindowScope(year, windowExcesses);
    if (followingYearResearch && windowExcesses.length) return;
    if (windowScope) scopes.push(windowScope);
    if (overlapScope) scopes.push(overlapScope);
    if (sameWindow) scopes.push(sameWindow.scope);
    if (absenceEnvelope) scopes.push(absenceEnvelope);
    if (crossPayment.scope) scopes.push(crossPayment.scope);
    if (pre1997 || capped || transition)
        scopes.push({
            year,
            rule: followingYearResearch
                ? 'composed-mandate-reported-year-netting-research'
                : 'composed-mandate-historical-standard',
            sources: annualSourceRefs(review, year),
        });
    if (timingSources.length) scopes.push({ year, rule: 'composed-mandate-2020-timing', sources: timingSources });
    if (monthlyFloor)
        scopes.push({ year, rule: 'ordinary-monthly-contribution-floor', sources: annualSourceRefs(review, year) });
    if (floorSources.length) scopes.push({ year, rule: 'composed-mandate-ordinary-floor', sources: floorSources });
    if (wageGroup) {
        scopes.push(wageGroup.scope);
        if (wageGroup.crossOwnerScope) scopes.push(wageGroup.crossOwnerScope);
        if (wageGroup.partitionScope) scopes.push(wageGroup.partitionScope);
        if (wageGroup.sameWindowScope) scopes.push(wageGroup.sameWindowScope);
        if (wageGroup.absenceScope) scopes.push(wageGroup.absenceScope);
        if (wageGroup.absenceEnvelopeScope) scopes.push(wageGroup.absenceEnvelopeScope);
    }
    if (unidentified.length) scopes.push(unidentifiedAbsenceScope(review, year));
    if (pooledService)
        scopes.push({ year, rule: 'composed-mandate-pooled-service', sources: annualSourceRefs(review, year) });
    if (unexplainedExcludedDays)
        scopes.push({ year, rule: 'unexplained-recognition-deficit', sources: annualSourceRefs(review, year) });
    if (scopes.some((s) => !preparationScopeValid(review, s))) return;
    return {
        row: {
            year,
            regular: ledger.totals.regular + (monthlyFloor?.adjustment ?? 0),
            bonus: ledger.totals.bonus,
            exempt: ledger.totals.exempt,
            days,
            ...(cap
                ? { capAlreadyApplied: true, capDays: cap.ceilingDays }
                : hybrid
                  ? { capAlreadyApplied: true }
                  : {}),
        },
        trace: {
            salary,
            ...(monthlyFloor ? { monthlyFloor } : {}),
            ...(sameWindow ? { sameWindowMandateGroups: sameWindow.groups } : {}),
            ...(pooledService ? { pooledService } : {}),
            ...(unexplainedExcludedDays ? { unexplainedExcludedDays } : {}),
            ...(otherWork.scope ? { assumedOtherWorkRegime: true as const } : {}),
            ...(absenceEnvelope ? { specialAbsenceEnvelope: true as const } : {}),
            ...(crossPayment.scope ? { specialCrossRelationship: true as const } : {}),
            ...(overlapScope
                ? { overlappingMandatePayments: overlapScope.sources.filter((s) => s.table === 'earnings').length }
                : {}),
            ...(unidentified.length ? { assumedUnidentifiedAbsenceDays: unidentified[0]!.unpaidDays! } : {}),
            ...(wageGroup
                ? {
                      ...(wageGroup.crossOwnerEnvelopes ? { crossOwnerEnvelopes: wageGroup.crossOwnerEnvelopes } : {}),
                      ...(wageGroup.partitionGroups ? { partitionGroups: wageGroup.partitionGroups } : {}),
                      ...(wageGroup.sameWindowGroups ? { sameWindowGroups: wageGroup.sameWindowGroups } : {}),
                      wageOverlapDays: wageGroup.overlapDays,
                      ...(wageGroup.absenceTrace ? { wageAbsences: wageGroup.absenceTrace } : {}),
                  }
                : {}),
            bonus: ledger.totals.bonus,
            mandateBase,
            days,
            ...(windowExcesses.length ? { mandateWindowExcesses: windowExcesses } : {}),
            records: mandates.length,
            rateTenths: regime.rateTenths,
            ...(longTerm.length ? { longTerm } : {}),
            ...(cap
                ? { historicalCeiling: cap.ceiling }
                : hybrid?.ceiling != null
                  ? { historicalCeiling: hybrid.ceiling }
                  : {}),
            ...(pre1997 ? { pre1997Primary: true as const } : {}),
            ...(secondarySources.length ? { excludedSecondaryBase } : {}),
            ...(year === 2020 ? { oldLawBase, oldLawRateTenths: assumed2020H1MandateRateTenths } : {}),
            ...(modern ? { assumedOrdinaryFloor: floorSources.length > 0 } : {}),
            ...(independentService.length ? { independentService } : {}),
            monetaryCells: ledger.cells,
        },
        scopes,
    };
}
