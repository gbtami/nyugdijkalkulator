import { annualProposalInventory } from './preparation-proposals.js';
import { disjointYearServiceAvailable } from './service-reconciliation.js';
import { ekhoRegime } from '../ekho-regime.js';
import { efoReferenceRegime } from './casual-employment-reference.js';
import { ordinaryAbsenceKind, unidentifiedAbsenceCandidate } from './ordinary-absence.js';
import { hasStandardOtherWorkContribution } from './other-work-composition.js';
import type { RegistryReview } from './annual-review.js';
import type { SourceRow, EarningsRow, InsuranceRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';
import { prepareSimplifiedPdf, type BaselineYear } from './simplified-estimate.js';
import { dailyCeiling } from '../historical.js';
import { FIRST_YEAR } from '../form-data.js';
import { reconciledConcurrentService } from './concurrent-baseline.js';
import { emptyOrZero, inclusiveSpan, withinCalendarYear } from './preparation-evidence.js';

const DAY = 86400000;
const flags = [
    'sicknessBenefit',
    'accidentSicknessBenefit',
    'childCareSicknessBenefit',
    'passiveSicknessBenefit',
    'unpaidLeave',
    'ekhoEvidence',
    'kataEvidence',
    'agriculturalProducerEvidence',
    'agriculturalCooperativeEvidence',
    'cooperativeEvidence',
    'casualEmploymentEvidence',
    'paidSickLeaveEvidence',
] as const;
const fields = [
    'regular',
    'bonus',
    'profitShare',
    'exemptRegular',
    'exemptBonus',
    'contributionBase',
    'paidPensionContribution',
    'unpaidDays',
] as const satisfies readonly (keyof EarningsRow)[];
const presence = (value: number | null) =>
    value === null ? 'empty' : value === 0 ? 'zero' : value > 0 ? 'positive' : 'other';

// Source interval only: no apportionment of money or credited workdays, and
// no inference of legal status from the presence of the historical column.
function cooperativePeriods(r: SourceRow, workdays?: number | null) {
    if (
        r.category !== 'agricultural-cooperative' &&
        !r.agriculturalCooperativeEvidence &&
        !(typeof workdays === 'number' && workdays > 0)
    )
        return {};
    const periods = [];
    if (r.start < '1992-03-01') periods.push('before-march-1992');
    if (r.start < '1993-01-01' && r.end >= '1992-03-01') periods.push('march-december-1992');
    if (r.end >= '1993-01-01') periods.push('1993-onward');
    return { cooperativeSourcePeriods: periods };
}

function describe(r: SourceRow, year: number) {
    const first = `${year}-01-01`,
        last = `${year}-12-31`;
    return {
        category: r.category ?? 'unknown',
        benefitKind: r.benefitKind ?? null,
        span:
            r.start < first || r.end > last
                ? 'cross-year'
                : r.start === first && r.end === last
                  ? 'full-year'
                  : 'within-year',
        flags: flags.filter((flag) => r[flag] === true),
        ...(r.category === 'casual-employment' || r.casualEmploymentEvidence
            ? { efoReferenceRegime: efoReferenceRegime(r.start, r.end) }
            : {}),
        ...(r.cooperativeSubtype ? { cooperativeSubtype: r.cooperativeSubtype } : {}),
    };
}
function recognition(r: InsuranceRow) {
    const days = (Date.parse(r.end) - Date.parse(r.start)) / DAY + 1;
    return r.recognisedDays === days
        ? 'full'
        : r.recognisedDays === 0
          ? 'zero'
          : r.recognisedDays > 0 && r.recognisedDays < days
            ? 'partial'
            : 'other';
}
function relation(a: SourceRow, b: SourceRow) {
    if (a.end < b.start || b.end < a.start) return 'disjoint';
    if (a.start === b.start && a.end === b.end) return 'exact';
    if (a.start <= b.start && a.end >= b.end) return 'contains';
    if (b.start <= a.start && b.end >= a.end) return 'contained';
    return 'overlap';
}

// Diagnose the current pre-1997 sole-proprietor aggregate guard, not a
// legal finding or a reconstruction of actual monthly contribution bases.
function soleProprietorChecks(year: number, insurance: InsuranceRow[], earnings: EarningsRow[]) {
    if (year < 1994 || year > 1996 || insurance.length !== 1 || earnings.length !== 1) return;
    const [i] = insurance,
        [e] = earnings;
    if (
        !i ||
        !e ||
        i.category !== 'self-employed' ||
        e.category !== 'self-employed' ||
        relation(e, i) !== 'exact' ||
        !i.start.startsWith(`${year}-`) ||
        !i.end.startsWith(`${year}-`) ||
        recognition(i) !== 'full' ||
        e.contributionBase === null ||
        !Number.isSafeInteger(e.contributionBase) ||
        e.contributionBase <= 0
    )
        return;
    const from = Date.parse(i.start),
        until = Date.parse(i.end) + DAY;
    if (!Number.isFinite(from) || !Number.isFinite(until) || until <= from) return;
    const wholeMonths = new Date(from).getUTCDate() === 1 && new Date(until).getUTCDate() === 1;
    const months =
        (new Date(until).getUTCFullYear() - year) * 12 + new Date(until).getUTCMonth() - new Date(from).getUTCMonth();
    const limit = dailyCeiling(year);
    return {
        wholeMonths,
        monthlyAggregateWithinLimit: wholeMonths ? e.contributionBase <= 75000 * months : null,
        dailyAggregateWithinLimit: limit === null ? null : e.contributionBase <= (limit * (until - from)) / DAY,
    };
}

// A descriptive screen, never a scenario approval. A cooperative label does
// not identify the personal-work regime, even if the two bases agree.
function cooperativeChecks(review: RegistryReview, year: number, insurance: InsuranceRow[], earnings: EarningsRow[]) {
    if (year < 1993) return { status: 'historical-averaging' };
    if (review.layoutIssues.length || !review.coverage || !disjointYearServiceAvailable(review, year))
        return { status: 'review-issues' };
    const [i] = insurance,
        [e] = earnings;
    if (insurance.length !== 1 || earnings.length !== 1 || !i || !e) return { status: 'not-isolated' };
    if (i.category !== 'agricultural-cooperative' || e.category !== 'agricultural-cooperative')
        return { status: 'ambiguous-category' };
    const valid = (d: string) =>
        Number.isFinite(Date.parse(d)) && new Date(Date.parse(d)).toISOString().slice(0, 10) === d;
    if (
        ![i.start, i.end, e.start, e.end].every(valid) ||
        i.start > i.end ||
        relation(i, e) !== 'exact' ||
        !i.start.startsWith(`${year}-`) ||
        !i.end.startsWith(`${year}-`) ||
        i.start < review.coverage.start ||
        i.end > review.coverage.end ||
        i.end >= review.start ||
        recognition(i) !== 'full'
    )
        return { status: 'interval-or-recognition' };
    if (
        [i, e].some((r) => r.benefitKind || flags.some((f) => f !== 'agriculturalCooperativeEvidence' && r[f])) ||
        (i.tenHourWorkdays !== undefined && i.tenHourWorkdays !== null && i.tenHourWorkdays !== 0)
    )
        return { status: 'special-evidence' };
    const zero = (v: number | null) => v === null || v === 0;
    const amount = (v: number | null) => v === null || (Number.isSafeInteger(v) && v >= 0 && v <= 1e12);
    if (
        !fields.every((f) => amount(e[f])) ||
        ![e.profitShare, e.exemptRegular, e.exemptBonus, e.unpaidDays].every(zero)
    )
        return { status: 'special-fields' };
    const salary = (e.regular ?? 0) + (e.bonus ?? 0),
        base = e.contributionBase ?? 0;
    const shape =
        salary > 0 && base > 0
            ? salary === base
                ? 'matching-columns'
                : 'different-columns'
            : salary > 0
              ? 'salary-only'
              : base > 0
                ? 'base-only'
                : 'no-positive-income';
    // Separate comparisons: adding both columns would double-count if they
    // represent the same earnings. Jan–Feb 1993 needs separate ceiling logic.
    const cap = year === 1993 ? null : dailyCeiling(year);
    const screen = (n: number) => (cap === null || n <= 0 ? null : n <= cap * i.recognisedDays);
    return {
        status: 'isolated-source',
        incomeShape: shape,
        regularPresent: (e.regular ?? 0) > 0,
        paidContributionPresent: (e.paidPensionContribution ?? 0) > 0,
        salaryWithinDailyAggregate: screen(salary),
        baseWithinDailyAggregate: screen(base),
    };
}

// Descriptive comparison only, not a service, divisor or ceiling rule. A
// recognition deficit can have other causes, and an exact count match does
// not establish the legal treatment of an unidentified absence. Never
// expose dates, counts or source references from this local probe.
function absenceRecognitionCheck(year: number, insurance: readonly InsuranceRow[], earnings: readonly EarningsRow[]) {
    if (year < 1998) return;
    const absences = earnings.filter(
        (r) => r.category === 'unpaid' || r.unpaidLeave || unidentifiedAbsenceCandidate(year, r),
    );
    if (!absences.length || !absences.some((r) => ordinaryAbsenceKind(r) !== 'sickness')) return;
    const validInsurance = (i: InsuranceRow) =>
        withinCalendarYear(i, year) &&
        Number.isSafeInteger(i.recognisedDays) &&
        i.recognisedDays >= 0 &&
        i.recognisedDays <= inclusiveSpan(i);
    if (!insurance.every(validInsurance)) return { status: 'unresolved-insurance-interval-or-count' };
    const owned = new Map<InsuranceRow, { row: EarningsRow; kind: 'leave' | 'sickness' | 'unidentified' }[]>();
    for (const a of absences) {
        const kind = ordinaryAbsenceKind(a) ?? (unidentifiedAbsenceCandidate(year, a) ? 'unidentified' : undefined);
        if (
            !kind ||
            !withinCalendarYear(a, year) ||
            a.unpaidDays !== inclusiveSpan(a) ||
            !fields.filter((f) => f !== 'unpaidDays').every((f) => emptyOrZero(a[f]))
        )
            return { status: 'unresolved-absence-fields' };
        const owners = insurance.filter((i) => i.start <= a.end && a.start <= i.end);
        const owner = owners[0];
        if (
            owners.length !== 1 ||
            !owner ||
            owner.category !== 'employee' ||
            owner.start > a.start ||
            owner.end < a.end
        )
            return { status: 'unresolved-absence-owner' };
        const group = owned.get(owner) ?? [];
        if (group.some((b) => b.row.start <= a.end && a.start <= b.row.end))
            return { status: 'overlapping-absence-intervals' };
        group.push({ row: a, kind });
        owned.set(owner, group);
    }
    return {
        status: 'compared',
        relationships: insurance.map((i) => {
            const group = owned.get(i) ?? [];
            const leave = group.filter((a) => a.kind === 'leave').reduce((n, a) => n + inclusiveSpan(a.row), 0);
            const unidentified = group
                .filter((a) => a.kind === 'unidentified')
                .reduce((n, a) => n + inclusiveSpan(a.row), 0);
            if (!leave && !unidentified) return 'no-reported-leave';
            const deficit = inclusiveSpan(i) - i.recognisedDays;
            if (!deficit)
                return leave ? 'full-recognition-with-explicit-leave' : 'full-recognition-with-unidentified-absence';
            if (deficit < leave) return 'deficit-smaller-than-explicit-leave';
            if (deficit === leave)
                return unidentified ? 'deficit-matches-explicit-leave-only' : 'deficit-matches-explicit-leave';
            if (unidentified && deficit === leave + unidentified) return 'deficit-matches-with-unidentified';
            return deficit > leave + unidentified
                ? 'deficit-larger-than-reported-leave'
                : 'deficit-unidentified-allocation-unresolved';
        }),
    };
}

// Calendar coverage only, not a finding of insured earnings or payable days.
function intervalCoverage(row: SourceRow, counterparts: readonly SourceRow[], year: number) {
    const from = Math.max(Date.parse(row.start), Date.UTC(year, 0, 1));
    const until = Math.min(Date.parse(row.end) + DAY, Date.UTC(year + 1, 0, 1));
    if (!Number.isFinite(from) || !Number.isFinite(until) || until <= from) return 'unknown';
    let covered = 0;
    for (let d = from; d < until; d += DAY)
        if (counterparts.some((e) => Date.parse(e.start) <= d && d <= Date.parse(e.end))) covered++;
    return covered === 0 ? 'none' : covered === (until - from) / DAY ? 'full' : 'partial';
}

// Narrow research screen only: a later bonus-shaped row is not evidence
// of its payment date, legal title, distinctness or original relationship.
function lateBonusShape(review: RegistryReview, year: number, insurance: InsuranceRow[], earnings: EarningsRow[]) {
    if (
        year < 2021 ||
        year > 2025 ||
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, year) ||
        insurance.length !== 1 ||
        earnings.length !== 2
    )
        return;
    const [i] = insurance;
    if (!i) return;
    const valid = (r: SourceRow) =>
        [r.start, r.end].every(
            (d) =>
                d.startsWith(`${year}-`) &&
                Number.isFinite(Date.parse(d)) &&
                new Date(Date.parse(d)).toISOString().slice(0, 10) === d,
        ) &&
        r.start <= r.end &&
        r.start >= review.coverage!.start &&
        r.end <= review.coverage!.end &&
        r.end < review.start;
    if (
        ![i, ...earnings].every(
            (r) =>
                valid(r) &&
                r.category === 'employee' &&
                !r.benefitKind &&
                !r.cooperativeSubtype &&
                !flags.some((f) => r[f]),
        ) ||
        recognition(i) !== 'full' ||
        (i.tenHourWorkdays ?? 0) !== 0
    )
        return;
    const [w] = earnings.filter((e) => relation(e, i) === 'exact');
    const [b] = earnings.filter((e) => e.start > i.end);
    if (!w || !b) return;
    const zero = (v: number | null) => v === null || v === 0;
    const positive = (v: number | null) => v !== null && Number.isSafeInteger(v) && v > 0 && v <= 1e12;
    if (
        ![w, b].every(
            (e) =>
                fields.every((f) => zero(e[f]) || positive(e[f])) &&
                [e.profitShare, e.exemptRegular, e.exemptBonus, e.contributionBase, e.unpaidDays].every(zero),
        )
    )
        return;
    if (!positive(w.regular) || !zero(w.bonus) || !zero(b.regular) || !positive(b.bonus)) return;
    return 'isolated-later-bonus-shape-unverified';
}

// TBJAR96 records 25 and 27 distinguish remuneration, maximum base and
// combined payable contributions. A modern extract's column mapping is
// unverified. Compare modern column groups separately; never infer a rate.
function legacyReportingChecks(e: EarningsRow, year: number) {
    const form = e.category === 'mixed-insured' ? 'JENYI' : e.category === 'primary-company-member' ? 'JEL' : undefined;
    if (!form || year < 1989 || year > 1996) return;
    const first = form === 'JENYI' ? '1992-03-01' : '1989-07-01';
    if (e.start < first || e.end > '1996-12-31' || !e.start.startsWith(`${year}-`) || !e.end.startsWith(`${year}-`))
        return { form, status: 'interval-unverified' };
    const days = (Date.parse(e.end) - Date.parse(e.start)) / DAY + 1;
    const valid = (d: string) =>
        Number.isFinite(Date.parse(d)) && new Date(Date.parse(d)).toISOString().slice(0, 10) === d;
    const values = [
        e.regular,
        e.bonus,
        e.profitShare,
        e.contributionBase,
        e.paidPensionContribution,
        e.exemptRegular,
        e.exemptBonus,
    ];
    if (
        !valid(e.start) ||
        !valid(e.end) ||
        !Number.isSafeInteger(days) ||
        days <= 0 ||
        values.some((v) => v !== null && (!Number.isSafeInteger(v) || v < 0 || v > 1e12))
    )
        return { form, status: 'invalid-fields-or-interval' };
    const gross = (e.regular ?? 0) + (e.bonus ?? 0) + (e.profitShare ?? 0),
        base = e.contributionBase ?? 0;
    const shape =
        gross > 0 && base > 0
            ? gross === base
                ? 'matching-columns'
                : 'different-columns'
            : gross > 0
              ? 'remuneration-only'
              : base > 0
                ? 'base-only'
                : 'no-positive-income';
    // Earlier monthly/hybrid ceilings and exempt payments need distinct rules.
    const limit = year >= 1994 ? dailyCeiling(year) : null;
    const screen = (v: number) => (limit === null || v <= 0 ? null : v <= limit * days);
    return {
        form,
        status: 'modern-mapping-unverified',
        incomeShape: shape,
        remunerationWithinDailyAggregate: screen(gross),
        baseWithinDailyAggregate: screen(base),
        contributionPresent: (e.paidPensionContribution ?? 0) > 0,
        separateExemptFieldsPresent: (e.exemptRegular ?? 0) > 0 || (e.exemptBonus ?? 0) > 0,
    };
}

function dailyAggregateCheck(e: EarningsRow, year: number) {
    const limit = dailyCeiling(year);
    if (limit === null || !e.start.startsWith(`${year}-`) || !e.end.startsWith(`${year}-`)) return null;
    const values = [e.regular, e.bonus, e.profitShare, e.exemptRegular, e.exemptBonus, e.contributionBase];
    if (values.some((v) => v !== null && (!Number.isSafeInteger(v) || v < 0))) return null;
    // Legacy remuneration and base columns may describe the same earnings
    // or a historic maximum rather than another payment. A sum is misleading.
    if (
        (e.category === 'mixed-insured' || e.category === 'primary-company-member') &&
        year <= 1996 &&
        (e.contributionBase ?? 0) > 0 &&
        values.slice(0, 5).some((v) => (v ?? 0) > 0)
    )
        return null;
    const sum = values.reduce<number>((n, v) => n + (v ?? 0), 0),
        days = (Date.parse(e.end) - Date.parse(e.start)) / DAY + 1;
    if (!Number.isSafeInteger(sum) || sum <= 0 || !Number.isSafeInteger(days) || days <= 0) return null;
    // Purely descriptive check; mixed columns may not be additive and this is
    // not proof of actual historical cap allocation or eligibility.
    return sum <= limit * days;
}

// Arithmetic corroboration only, not a finding of eligibility, field meaning,
// payment dates or the pension-specific deduction rate. A reported aggregate
// may differ because individual payments were rounded separately.
function ekhoRatioCheck(e: EarningsRow, year: number, rate?: 150n) {
    if (e.category !== 'ekho' && !e.ekhoEvidence) return;
    const base = e.contributionBase,
        paid = e.paidPensionContribution;
    const regime = ekhoRegime(year);
    if (
        !regime ||
        !e.start.startsWith(`${year}-`) ||
        !e.end.startsWith(`${year}-`) ||
        base === null ||
        paid === null ||
        !Number.isSafeInteger(base) ||
        !Number.isSafeInteger(paid) ||
        base <= 0 ||
        paid <= 0
    )
        return 'unavailable';
    const expected = BigInt(base) * (rate ?? BigInt(regime.pensionTenths)),
        reported = BigInt(paid) * 1000n;
    if (BigInt(paid) === (expected + 500n) / 1000n) return 'rounded-match';
    const difference = reported - expected;
    return difference >= -1000n && difference <= 1000n ? 'within-one-forint' : 'different';
}

/** Opt-in local diagnostic. Never emit raw dates, day counts, financial values,
 * source identifiers or free text. Year/category information is still private. */
export function blockedYearProbe(review: RegistryReview) {
    const preparation = prepareSimplifiedPdf(review);
    const days = preparation.years.reduce((n, y) => n + ('row' in y ? y.row.days : 0), 0);
    const period = (Date.parse(review.start) - Date.UTC(FIRST_YEAR, 0, 1)) / DAY;
    const service = review.recognisedDays;
    const coverageKnown =
        review.coverage !== null &&
        !review.layoutIssues.length &&
        (!review.serviceIssues.length || reconciledConcurrentService(review, true, true, true)) &&
        service !== null &&
        Number.isSafeInteger(service) &&
        service > 0 &&
        Number.isSafeInteger(period) &&
        period > 0 &&
        !(preparation.status === 'unavailable' && preparation.blockers.includes('invalid-review'));
    return {
        preparationStatus: preparation.status,
        // Do not expose counts or assert a complete pension history. This answers
        // only whether the already prepared rows suffice for the coverage threshold.
        preparedRowsMeetHalfCoverage: coverageKnown ? days >= Math.ceil(Math.min(period, service!) / 2) : null,
        blockers: preparation.status === 'unavailable' ? preparation.blockers : [],
        years: unavailableYearDetails(review, preparation.years),
    };
}

/** Shared amount-free projection of the actual unavailable annual outcomes.
 * The caller determines which preparation run to describe; discovery here
 * never grants consent or chooses an alternative. */
export function unavailableYearDetails(review: RegistryReview, years: readonly BaselineYear[]) {
    return years
        .filter((y) => y.status === 'unavailable')
        .map((y) => {
            const { insurance, earnings } = sourceRecordsForYear(review, y.year);
            const checks = soleProprietorChecks(y.year, insurance, earnings);
            const absenceRecognition = absenceRecognitionCheck(y.year, insurance, earnings);
            const lateBonus = lateBonusShape(review, y.year, insurance, earnings);
            const entry = review.years.find((e) => e.year === y.year);
            const inventory = entry ? annualProposalInventory(review, entry) : undefined;
            const sequential = y.year === 1996 && entry ? !!inventory?.get('sequential') : undefined;
            const mixed = y.year === 1998 && entry ? inventory?.get('mixed1998') : undefined;
            const composedEkho = entry?.issues.includes('ekho-unresolved') ? inventory?.get('ekho') : undefined;
            const mixedEkho = entry?.issues.includes('ekho-unresolved') ? inventory?.get('mixed') : undefined;
            const ekhoCheck = composedEkho || mixedEkho ? 'available' : 'composed-evidence-unresolved';
            const jenyi = y.year === 1993 ? inventory?.get('jenyi') : undefined;
            const jenyiCheck = y.year === 1993 ? (inventory?.jenyiFailure() ?? 'available') : 'available';
            const cappedAbsence = entry && y.year >= 1992 && y.year <= 2012 ? inventory?.ordinaryAbsence() : undefined;
            const cappedAbsenceInfo =
                cappedAbsence && cappedAbsence.status !== 'not-applicable'
                    ? {
                          cappedOrdinaryAbsenceAvailable: !!(entry && inventory?.get('absence')),
                          cappedOrdinaryAbsenceCheck:
                              cappedAbsence.status === 'unresolved'
                                  ? cappedAbsence.reason
                                  : 'scoped-confirmation-required',
                      }
                    : {};
            const modernAbsence = entry && y.year >= 2020 ? inventory?.ordinaryAbsence() : undefined;
            const modernAbsenceInfo =
                modernAbsence && modernAbsence.status !== 'not-applicable'
                    ? {
                          modernOrdinaryAbsenceAvailable: !!(entry && inventory?.get('absence')),
                          modernOrdinaryAbsenceCheck:
                              modernAbsence.status === 'unresolved'
                                  ? modernAbsence.reason
                                  : 'scoped-confirmation-required',
                      }
                    : {};
            const composedMandate = entry ? inventory?.get('mandate') : undefined;
            const otherWork = earnings.filter((e) => e.category === 'other-work');
            // Report actual composed availability; do not claim a precise first failed
            // guard from the retired year-specific path. This screen is amount-free.
            const mandateCheck = composedMandate
                ? 'available'
                : otherWork.some((e) => !hasStandardOtherWorkContribution(y.year, e))
                  ? 'mandate-contribution-unresolved'
                  : 'unresolved';
            return {
                year: y.year,
                ...(inventory?.get('taxableUnemploymentEfo') ? { taxableUnemploymentEfoAvailable: true } : {}),
                ...(inventory?.get('historicalUnemployment') ? { historicalUnemploymentExclusionAvailable: true } : {}),
                ...(entry && inventory?.get('mixed') ? { mixedRegimeAvailable: true } : {}),
                ...cappedAbsenceInfo,
                ...modernAbsenceInfo,
                ...(entry && inventory?.get('monthly') ? { monthlyContributionFloorAvailable: true } : {}),
                ...(entry?.issues.includes('casual-employment-unresolved')
                    ? { concurrentEfoScenarioAvailable: !!inventory?.get('efo') }
                    : {}),
                ...(y.year === 1993 ? { jenyi1993ScenarioAvailable: !!jenyi, jenyi1993ScenarioCheck: jenyiCheck } : {}),
                ...(y.year === 2012 && entry?.issues.includes('ekho-unresolved')
                    ? { ekho2012ScenarioCheck: ekhoCheck }
                    : {}),
                ...(y.year === 2011 && entry?.issues.includes('ekho-unresolved')
                    ? { ekho2011ScenarioCheck: ekhoCheck }
                    : {}),
                ...(y.year === 2010 && earnings.some((e) => e.category === 'other-work')
                    ? {
                          mandate2010SourceAfterJan10: earnings
                              .filter((e) => e.category === 'other-work')
                              .every((e) => e.start >= '2010-01-11' && e.end <= '2010-12-31'),
                          ...(entry ? { composedMandateCheck: mandateCheck } : {}),
                      }
                    : {}),
                ...([2000, 2007, 2009].includes(y.year) && entry?.issues.includes('partially-recognised-insurance')
                    ? { historicalUnpaidLeaveScenarioAvailable: !!inventory?.get('absence') }
                    : {}),
                ...(entry &&
                (entry.issues.includes('contractual-coverage-unconfirmed') ||
                    earnings.some((e) => e.category === 'contractor' || e.category === 'long-term-mandate'))
                    ? { concurrentMandateScenarioAvailable: !!composedMandate }
                    : {}),
                ...(entry?.issues.includes('overlapping-earnings')
                    ? {
                          overlappingWageScenarioAvailable: !!inventory?.get('wage'),
                          composedOverlappingWageAvailable: !!inventory?.get('wage'),
                      }
                    : {}),
                ...(entry?.issues.includes('ekho-unresolved')
                    ? {
                          ekhoScenarioAvailable: !!(mixedEkho || composedEkho),
                          composedEkhoAvailable: !!composedEkho,
                          composedEkhoCheck: ekhoCheck,
                      }
                    : {}),
                ...(y.year === 1998
                    ? {
                          mixed1998ScenarioAvailable: !!mixed,
                          ...(mixed
                              ? { mixed1998CombinedWithinLimit: mixed.payload.trace.excludedByCeiling === 0 }
                              : {}),
                      }
                    : {}),
                insuranceCalendarCoverage: insurance.map((i) => intervalCoverage(i, earnings, y.year)),
                ...(absenceRecognition ? { absenceRecognitionCheck: absenceRecognition } : {}),
                // Reverse calendar coverage: historical payment-only rows may have no
                // insurance interval. This is not a decision on earnings eligibility.
                earningsInsuranceCalendarCoverage: earnings.map((e) => intervalCoverage(e, insurance, y.year)),
                ...(lateBonus ? { lateBonusSourceShape: lateBonus } : {}),
                earningsIntervalRelations: earnings.map((e) => earnings.map((other) => relation(e, other))),
                ...(sequential !== undefined
                    ? {
                          sequential1996ScenarioAvailable: sequential,
                          insuranceIntervalRelations: insurance.map((i) =>
                              insurance.map((other) => relation(i, other)),
                          ),
                      }
                    : {}),
                earningsDailyAggregateWithinLimit: earnings.map((e) => dailyAggregateCheck(e, y.year)),
                ...(checks ? { soleProprietorChecks: checks } : {}),
                ...(entry?.issues.includes('agricultural-cooperative-unresolved')
                    ? {
                          cooperativeChecks: cooperativeChecks(review, y.year, insurance, earnings),
                          cooperativeScenarioAvailable: !!inventory?.get('cooperative'),
                      }
                    : {}),
                issues: y.status === 'unavailable' ? y.issues : [],
                insurance: insurance.map((i) => ({
                    ...describe(i, y.year),
                    recognition: recognition(i),
                    ...cooperativePeriods(i, i.tenHourWorkdays),
                    ...(i.tenHourWorkdays !== undefined ? { tenHourWorkdays: presence(i.tenHourWorkdays) } : {}),
                })),
                earnings: earnings.map((e) => {
                    const legacy = legacyReportingChecks(e, y.year);
                    return {
                        ...describe(e, y.year),
                        ...cooperativePeriods(e),
                        ...(legacy ? { legacyReportingChecks: legacy } : {}),
                        fields: Object.fromEntries(fields.map((f) => [f, presence(e[f])])),
                        // Array order corresponds to the insurance array, not PDF serials.
                        relationToInsurance: insurance.map((i) => relation(e, i)),
                        ...(ekhoRatioCheck(e, y.year) !== undefined
                            ? {
                                  ekhoRatioCheck: ekhoRatioCheck(e, y.year),
                                  ekhoFullRateCheck: ekhoRatioCheck(e, y.year, 150n),
                              }
                            : {}),
                    };
                }),
            };
        });
}
