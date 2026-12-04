import type { RegistryReview } from './annual-review.js';
import type { SourceRow, EarningsRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';
import {
    annualSourceRefs,
    preparationScopeValid,
    monetaryFields,
    accountMonetaryCells,
    type MonetaryDecision,
    type AssumptionScope,
} from './preparation-contracts.js';
import {
    emptyOrZero,
    nonnegativeMoney,
    positiveMoney,
    withinCalendarYear,
    inclusiveSpan,
} from './preparation-evidence.js';
import { efoIntervalBaseCandidates } from './casual-employment-reference.js';
import { efoMonetaryComponent } from './efo-composition.js';
import {
    ordinaryAbsenceRows,
    ordinaryAbsenceKind,
    prepareOrdinaryRelationship,
    ordinaryRelationshipMeetsMinimum,
    combinedOrdinaryMinimum,
} from './ordinary-absence.js';
import { distinctOverlappingWages } from './overlapping-wage-composition.js';
import { disjointYearServiceAvailable } from './service-reconciliation.js';

const overlaps = (a: SourceRow, b: SourceRow) => a.start <= b.end && b.start <= a.end;
const contains = (a: SourceRow, b: SourceRow) => a.start <= b.start && a.end >= b.end;
const special = (r: SourceRow) =>
    r.ekhoEvidence ||
    r.kataEvidence ||
    r.agriculturalProducerEvidence ||
    r.agriculturalCooperativeEvidence ||
    r.cooperativeEvidence ||
    r.cooperativeSubtype ||
    r.passiveSicknessBenefit ||
    r.paidSickLeaveEvidence;
const absenceHint = (r: SourceRow) =>
    r.unpaidLeave || r.sicknessBenefit || r.accidentSicknessBenefit || r.childCareSicknessBenefit;
const modernBenefit = (kind: SourceRow['benefitKind']) =>
    kind === 'jobseekerAllowance' || kind === 'gyes' || kind === 'gyet' || kind === 'gyed';

/** An amount-free local screen of the 2020 wage / EFO / benefit combination.
 * Do not turn calendar containment into an insurance owner for non-insured
 * EFO, choose a favourable alternative or issue an assumption confirmation. */
export function efoBenefitResidualChecks(review: RegistryReview, year: number) {
    if (year !== 2020 || !review.years.some((y) => y.year === year)) return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const efo = earnings.filter((r) => r.category === 'casual-employment'),
        benefits = insurance.filter((r) => r.category === 'conditional-benefit');
    if (!efo.length || !benefits.length) return;
    const wages = earnings.filter((r) => r.category === 'employee'),
        employees = insurance.filter((r) => r.category === 'employee'),
        payments = earnings.filter((r) => r.category === 'conditional-benefit');
    const { absences, unidentified } = ordinaryAbsenceRows(year, earnings);
    const entry = review.years.find((y) => y.year === year)!;
    if (
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, year) ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        !preparationScopeValid(review, {
            year,
            rule: 'efo-benefit-diagnostic',
            sources: annualSourceRefs(review, year),
        }) ||
        [...insurance, ...earnings].some(
            (r) =>
                !withinCalendarYear(r, year) ||
                r.start < review.coverage!.start ||
                r.end > review.coverage!.end ||
                r.end >= review.start ||
                special(r),
        ) ||
        insurance.some(
            (i) =>
                absenceHint(i) ||
                i.casualEmploymentEvidence ||
                !emptyOrZero(i.tenHourWorkdays ?? null) ||
                i.recognisedDays !== inclusiveSpan(i),
        ) ||
        earnings.some((r) =>
            [...monetaryFields, 'unpaidDays' as const].some((f) => r[f] !== null && !nonnegativeMoney(r[f])),
        )
    )
        return { status: 'source-unresolved' };
    if (
        !employees.length ||
        employees.length + benefits.length !== insurance.length ||
        new Set([...wages, ...payments, ...efo, ...absences]).size !== earnings.length ||
        wages.some((w) => w.benefitKind || w.casualEmploymentEvidence || absenceHint(w)) ||
        payments.some((b) => b.casualEmploymentEvidence || absenceHint(b)) ||
        employees.some((i) => i.benefitKind) ||
        unidentified.length ||
        absences.some((a) => a.benefitKind || a.casualEmploymentEvidence || !ordinaryAbsenceKind(a))
    )
        return { status: 'unsupported-source-shape' };
    if (insurance.some((i, k) => insurance.slice(0, k).some((j) => overlaps(i, j))))
        return { status: 'insurance-overlap' };
    const owner = (r: EarningsRow) => insurance.find((i) => contains(i, r));
    const allRowsContained = earnings.every((r) => !!owner(r));
    const compatibleOwners =
        wages.every((r) => owner(r)?.category === 'employee') &&
        absences.every((r) => owner(r)?.category === 'employee') &&
        payments.every((r) => owner(r)?.category === 'conditional-benefit');
    const group = compatibleOwners ? distinctOverlappingWages(year, employees, wages, absences) : undefined;
    const wageChecks = employees.map((i) => {
        const matching = wages.filter((w) => contains(i, w)),
            owned = absences.filter((a) => contains(i, a));
        const exact = matching.filter((w) => w.start === i.start && w.end === i.end);
        const component =
            matching.length === 1 && exact.length === 1
                ? prepareOrdinaryRelationship(year, i, exact[0]!, owned, true)
                : undefined;
        if (component?.status === 'unresolved') return { status: 'unresolved', reason: component.reason };
        if (component?.status === 'prepared')
            return {
                status: 'prepared',
                fullAmountService: !component.proportionalService && ordinaryRelationshipMeetsMinimum(component),
                exactAbsenceDates: !component.trace.countOnlyAbsenceDays,
                monthlyFloorAssumed: component.trace.modernFloor?.mode === 'assumed-no-monthly-uplift',
            };
        const local = distinctOverlappingWages(year, [i], matching, owned);
        return { status: local ? 'overlapping-or-partition-group-available' : 'unresolved' };
    });
    const efoChecks = efo.map((r) => {
        const component = efoMonetaryComponent(r);
        const i = owner(r);
        return {
            calendarLocation:
                i?.category === 'employee'
                    ? 'ordinary'
                    : i?.category === 'conditional-benefit'
                      ? 'benefit'
                      : insurance.some((j) => overlaps(j, r))
                        ? 'cross-boundary'
                        : 'outside',
            baseReferenceMatch:
                positiveMoney(r.contributionBase) &&
                efoIntervalBaseCandidates(r.start, r.end).includes(r.contributionBase),
            theoreticalContributionMatch:
                positiveMoney(r.contributionBase) && r.paidPensionContribution === r.contributionBase / 10,
            monetaryComponentAvailable: !!component && accountMonetaryCells([r], component).status === 'complete',
            overlapsReportedAbsence: absences.some((a) => overlaps(a, r)),
        };
    });
    const benefitChecks = benefits.map((i) => {
        const rows = payments.filter((r) => contains(i, r)).sort((a, b) => a.start.localeCompare(b.start));
        const exactCoverage =
            rows.length > 0 &&
            rows[0]!.start === i.start &&
            rows.at(-1)!.end === i.end &&
            rows.every((r, k) => k === 0 || Date.parse(r.start) === Date.parse(rows[k - 1]!.end) + 86400000);
        return {
            insuranceLabel: i.benefitKind ?? 'unidentified',
            earningsLabels: rows.map((r) => r.benefitKind ?? 'unidentified'),
            matchingSupportedLabels:
                modernBenefit(i.benefitKind) && rows.length > 0 && rows.every((r) => r.benefitKind === i.benefitKind),
            exactCoverage,
            baseOnlyFields:
                rows.length > 0 &&
                rows.every((r) =>
                    [r.regular, r.bonus, r.profitShare, r.exemptRegular, r.exemptBonus, r.unpaidDays].every(
                        emptyOrZero,
                    ),
                ),
            positiveBases: rows.length > 0 && rows.every((r) => positiveMoney(r.contributionBase)),
            tenPercentContributionReference:
                rows.length > 0 &&
                rows.every(
                    (r) =>
                        positiveMoney(r.contributionBase) &&
                        r.paidPensionContribution === Math.round(r.contributionBase / 10),
                ),
            containsEfo: efo.some((r) => contains(i, r)),
        };
    });
    // The standalone group intentionally requires overlap or partition evidence.
    // The per-owner checks above also describe a single ordinary wage pair.
    return {
        status: 'compared',
        allRowsContained,
        compatibleOwners,
        wageAbsenceGroup: group ? 'available' : 'unresolved',
        wageChecks,
        combinedWageMinimum: group
            ? !!combinedOrdinaryMinimum(
                  year,
                  [...employees].sort((a, b) => a.start.localeCompare(b.start)),
                  [...group.components.values()].reduce((n, c) => n + c.row.regular, 0),
              )
            : null,
        efoChecks,
        efoIntervalsDisjoint: efo.every((r, k) => !efo.slice(0, k).some((s) => overlaps(r, s))),
        benefitChecks,
        benefitEfoDayRule: 'not-established',
    };
}

/** Research only: account for the narrow 2020 taxable-unemployment case with
 * both ordinary and benefit-contained EFO. The benefit classification is a
 * reporting-family hypothesis; neither divisor reference is authorized. */
export function taxableUnemploymentEfoDraft(review: RegistryReview, year: number) {
    const checks = efoBenefitResidualChecks(review, year);
    if (
        !checks ||
        checks.status !== 'compared' ||
        !checks.allRowsContained ||
        !checks.compatibleOwners ||
        checks.wageAbsenceGroup !== 'available' ||
        !checks.combinedWageMinimum ||
        !checks.efoIntervalsDisjoint ||
        !checks.efoChecks?.every(
            (c) =>
                c.baseReferenceMatch &&
                c.theoreticalContributionMatch &&
                c.monetaryComponentAvailable &&
                !c.overlapsReportedAbsence &&
                (c.calendarLocation === 'ordinary' || c.calendarLocation === 'benefit'),
        ) ||
        !checks.efoChecks.some((c) => c.calendarLocation === 'benefit') ||
        !checks.benefitChecks ||
        checks.benefitChecks.length !== 1 ||
        !checks.benefitChecks.every(
            (c) =>
                c.insuranceLabel === 'taxableUnemploymentBenefit' &&
                c.earningsLabels.every((k) => k === 'taxableUnemploymentBenefit') &&
                c.exactCoverage &&
                c.baseOnlyFields &&
                c.positiveBases &&
                c.tenPercentContributionReference,
        )
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    const employees = insurance.filter((i) => i.category === 'employee'),
        benefits = insurance.filter((i) => i.category === 'conditional-benefit');
    const wages = earnings.filter((r) => r.category === 'employee'),
        payments = earnings.filter((r) => r.category === 'conditional-benefit'),
        efo = earnings.filter((r) => r.category === 'casual-employment');
    const { absences } = ordinaryAbsenceRows(year, earnings),
        group = distinctOverlappingWages(year, employees, wages, absences);
    if (!group || group.unexplainedExcludedDays || group.crossOwnerEnvelopes) return;
    const decisions: MonetaryDecision[] = [...group.decisions];
    let ordinaryDays = 0,
        ordinaryGross = 0,
        monthlyFloorAssumed = false;
    const floorSources: AssumptionScope['sources'][number][] = [];
    for (const [owner, component] of group.components) {
        if (
            component.proportionalService ||
            component.trace.countOnlyAbsenceDays ||
            component.trace.unexplainedExcludedDays
        )
            return;
        ordinaryDays += component.row.days;
        ordinaryGross += component.row.regular + component.row.bonus + component.row.exempt;
        if (component.trace.modernFloor?.mode === 'assumed-no-monthly-uplift') {
            monthlyFloorAssumed = true;
            floorSources.push(
                { table: 'insurance', page: owner.page, serial: owner.serial },
                ...[...group.anchorOwners.get(owner)!, ...absences.filter((a) => contains(owner, a))].map(
                    ({ page, serial }) => ({ table: 'earnings' as const, page, serial }),
                ),
            );
        }
        decisions.push(...component.trace.monetaryCells);
    }
    ordinaryGross += group.extraRegular + group.extraBonus;
    let efoBase = 0,
        benefitEfoDays = 0,
        benefitEfoBase = 0;
    for (const r of efo) {
        const component = efoMonetaryComponent(r);
        if (!component) return;
        decisions.push(...component);
        efoBase += r.contributionBase!;
        if (benefits.some((i) => contains(i, r))) {
            benefitEfoDays += inclusiveSpan(r);
            benefitEfoBase += r.contributionBase!;
        }
    }
    for (const r of payments)
        for (const field of monetaryFields)
            decisions.push({
                source: { table: 'earnings', page: r.page, serial: r.serial, field },
                role:
                    r[field] === null
                        ? 'absent'
                        : r[field] === 0
                          ? 'zero'
                          : field === 'contributionBase'
                            ? 'excluded'
                            : 'corroborating',
                reason:
                    field === 'contributionBase'
                        ? 'Taxable unemployment reporting-family exclusion hypothesis, not a verified subtype'
                        : 'Benefit source evidence, not an additional earning or statutory deduction',
            });
    const ledger = accountMonetaryCells(earnings, decisions);
    const recognisedDays = insurance.reduce((n, i) => n + i.recognisedDays, 0),
        benefitDays = benefits.reduce((n, i) => n + i.recognisedDays, 0);
    if (
        ledger.status !== 'complete' ||
        ledger.totals.regular + ledger.totals.bonus + ledger.totals.exempt !== ordinaryGross + efoBase ||
        ordinaryGross + efoBase > 1e12 ||
        ordinaryDays <= 0 ||
        benefitEfoDays <= 0 ||
        benefitEfoDays > benefitDays ||
        ordinaryDays + benefitDays > recognisedDays
    )
        return;
    // Preserve the wage group's independent assumptions for eventual integration.
    // These are prospective scope requirements, not issued confirmations.
    const scopes: AssumptionScope[] = [
        { year, rule: 'taxable-unemployment-efo-research', sources: annualSourceRefs(review, year) },
        group.scope,
    ];
    for (const scope of [group.partitionScope, group.sameWindowScope, group.absenceScope, group.absenceEnvelopeScope])
        if (scope) scopes.push(scope);
    if (floorSources.length) scopes.push({ year, rule: 'composed-efo-ordinary-floor', sources: floorSources });
    if (scopes.some((s) => !preparationScopeValid(review, s))) return;
    return {
        status: 'research-only' as const,
        ledger,
        scopes,
        recognisedDays,
        ordinaryDays,
        ordinaryGross,
        efoBase,
        benefitEfoBase,
        benefitEfoDays,
        benefitDays,
        monthlyFloorAssumed,
        // These are reference geometries, not legally approved divisor choices.
        divisorReferences: { ordinaryOnly: ordinaryDays, ordinaryPlusBenefitEfo: ordinaryDays + benefitEfoDays },
        excludedBenefitBase: payments.reduce((n, r) => n + r.contributionBase!, 0),
    };
}
