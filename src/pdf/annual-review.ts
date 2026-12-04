import { unresolvedExemptBonus, exemptGross, unresolvedProfitShare, bonusGross } from './ordinary-money.js';
import { supportedSickness, fullyRecognisedEmployeeSicknessEvidence } from './sickness-evidence.js';
import type { CategoryHint, EarningsRow, InsuranceRow, LayoutResult, ServiceStatement } from './registry-layout.js';
import { AWARD_YEAR, FIRST_YEAR, availableDays, validStart, type RowFields } from '../form-data.js';
import { dailyCeiling } from '../historical.js';
import { snapshotSourceRecords, type SourceRecords } from './source-records.js';

const DAY = 86_400_000;
const day = (s: string) => Date.parse(s) / DAY;
const yearOf = (s: string) => Number(s.slice(0, 4));
const span = (r: { start: string; end: string }) => day(r.end) - day(r.start) + 1;
const positive = (n: number | null) => n !== null && n > 0;
const overlaps = (a: { start: string; end: string }, b: { start: string; end: string }) =>
    a.start <= b.end && b.start <= a.end;
const moneyFields = (r: EarningsRow) => [
    r.regular,
    r.bonus,
    r.profitShare,
    r.exemptRegular,
    r.exemptBonus,
    r.contributionBase,
];
const hasMoney = (r: EarningsRow) => moneyFields(r).some(positive);
// These are recognition hints for potentially ordinary insured income, not
// evidence that employee deductions or even an insured regime apply.
const otherOrdinary = (category: CategoryHint | undefined) =>
    category === 'self-employed' ||
    category === 'company-member' ||
    category === 'primary-company-member' ||
    category === 'mixed-insured' ||
    category === 'contractor' ||
    category === 'long-term-mandate';
const ordinary = (category: CategoryHint | undefined) => category === 'employee' || otherOrdinary(category);

// Category families are recognition hints, not relationship identifiers.
// Compare only projected source fields: identical values are NOT proof of
// duplicate reporting, and different values are NOT proof of distinct payments.
function earningsOverlapIssues(records: readonly EarningsRow[]): ReviewCode[] {
    const latest = new Map<CategoryHint, string>(),
        seen = new Set<string>();
    let overlap = false,
        identical = false;
    for (const r of [...records].sort((a, b) => a.start.localeCompare(b.start))) {
        if (!ordinary(r.category) && r.category !== 'other-work') continue;
        if (!hasMoney(r) && !positive(r.paidPensionContribution)) continue;
        const family =
            r.category === 'primary-company-member'
                ? 'company-member'
                : r.category === 'other-work'
                  ? 'contractor'
                  : r.category!;
        const end = latest.get(family) ?? '';
        if (r.start <= end) overlap = true;
        if (r.end > end) latest.set(family, r.end);
        const signature = JSON.stringify([
            r.category,
            r.start,
            r.end,
            r.unpaidDays,
            ...moneyFields(r),
            r.paidPensionContribution,
            r.ekhoEvidence ?? false,
            r.kataEvidence ?? false,
            r.agriculturalProducerEvidence ?? false,
            r.casualEmploymentEvidence ?? false,
            r.benefitKind ?? null,
            r.sicknessBenefit ?? false,
            r.accidentSicknessBenefit ?? false,
            r.childCareSicknessBenefit ?? false,
            r.unpaidLeave ?? false,
            r.paidSickLeaveEvidence ?? false,
        ]);
        if (seen.has(signature)) identical = true;
        seen.add(signature);
    }
    return [
        ...(overlap ? ['overlapping-earnings' as const] : []),
        ...(identical ? ['identical-looking-earnings' as const] : []),
    ];
}

export type ReviewCode =
    | 'layout-issues'
    | 'coverage-unconfirmed'
    | 'outside-document'
    | 'partial-document-year'
    | 'no-earnings-record'
    | 'unrecognised-category'
    | 'ekho-unresolved'
    | 'kata-unresolved'
    | 'agricultural-producer-unresolved'
    | 'agricultural-cooperative-unresolved'
    | 'casual-employment-unresolved'
    | 'paid-sick-leave-unresolved'
    | 'passive-sickness-review'
    | 'self-employed'
    | 'sole-proprietor-regime-unresolved'
    | 'insured-income-regime'
    | 'conditional-benefit'
    | 'conditional-overlap'
    | 'contribution-base'
    | 'profit-share'
    | 'exempt-bonus'
    | 'exempt-after-1990'
    | 'missing-regular'
    | 'missing-earnings'
    | 'unpaid-ambiguous'
    | 'absence-recognition-unresolved'
    | 'unpaid-unmatched'
    | 'overlapping-earnings'
    | 'identical-looking-earnings'
    | 'insurance-coverage'
    | 'partially-recognised-insurance'
    | 'contractual-coverage-unconfirmed'
    | 'cross-year-record'
    | 'after-start'
    | 'early-ceiling'
    | 'mixed-ceiling'
    | 'invalid-aggregate'
    | 'unconfirmed-service'
    | 'service-mismatch'
    | 'overlapping-insurance'
    | 'service-after-start';
export interface AnnualCandidate {
    regular: number;
    bonus: number;
    exempt: number;
    days: number;
}
export interface AnnualReview {
    year: number;
    /** A proposal only; null means do not prefill this year. */
    candidate: AnnualCandidate | null;
    /** Complete aggregate of the reported part of a boundary year, not a full calendar year. */
    documentCandidate?: AnnualCandidate;
    /** Only for explicitly acknowledged incomplete calculations. */
    partialCandidate?: AnnualCandidate;
    partialSources?: { page: number; serial: number }[];
    issues: ReviewCode[];
    /** Page and serial only; do not copy employer names or free text. */
    sources: { page: number; serial: number }[];
    /** Coarse hints only, including insurance-only evidence of benefit periods. */
    conditionalSources: { page: number; serial: number; table: 'insurance' | 'earnings' }[];
    insuranceSources: { page: number; serial: number }[];
}
export interface RegistryReview {
    start: string;
    coverage: ServiceStatement | null;
    serviceIssues: ReviewCode[];
    layoutIssues: LayoutResult['issues'];
    /** Never substitutes for authority's amount-specific service time. */
    recognisedDays: number | null;
    insuranceDaySum: number;
    /** Fully recognised overlap groups plus disjoint recognised-day counts; diagnostic only. */
    concurrentService?: { uniqueDays: number; overlapYears: number[] };
    years: AnnualReview[];
    /** Minimal extracted fields for local source inspection, not additional legal inputs. */
    sourceRecords: SourceRecords;
    requiresReview: true;
}

function statement(layout: LayoutResult): ServiceStatement | null {
    const rows = [...layout.insurance, ...layout.earnings];
    if (!rows.length) return null;
    const choices = (layout.serviceStatements ?? []).filter((s) =>
        rows.every((r) => r.start >= s.start && r.end <= s.end),
    );
    const unique = choices.filter(
        (s, i) =>
            choices.findIndex(
                (t) => t.start === s.start && t.end === s.end && t.years === s.years && t.days === s.days,
            ) === i,
    );
    return unique.length === 1 ? unique[0]! : null;
}
function addDays(set: Set<number>, r: { start: string; end: string }) {
    for (let d = day(r.start); d <= day(r.end); d++) set.add(d);
}
function ambiguousEmployeeInsurance(
    insurance: readonly InsuranceRow[],
    range: { start: string; end: string },
): boolean {
    const rows = insurance
        .filter((r) => r.category === 'employee' && overlaps(r, range))
        .sort((a, b) => a.start.localeCompare(b.start));
    let last = '';
    for (const r of rows) {
        if (r.start <= last) return true;
        if (r.end > last) last = r.end;
    }
    return false;
}
function coveredByInsurance(
    wages: readonly EarningsRow[],
    insurance: readonly InsuranceRow[],
    range: { start: string; end: string },
    category: CategoryHint = 'employee',
): boolean {
    // Only fully recognised, matching-category insurance intervals may establish the
    // tentative coverage of an ordinary wage record. Not a legal service-time calculation.
    const days = new Set<number>();
    for (const r of insurance)
        if (r.category === category && r.recognisedDays === span(r))
            addDays(days, {
                start: r.start > range.start ? r.start : range.start,
                end: r.end < range.end ? r.end : range.end,
            });
    return wages.every((r) => {
        for (let d = day(r.start); d <= day(r.end); d++) if (!days.has(d)) return false;
        return true;
    });
}

/** A subset of independently usable employee rows. Never split gross amounts,
 * invent divisor days, or use actual contributions as gross earnings. The
 * result is NOT a legally complete annual income or favourable calculation. */
function partialOrdinary(
    year: number,
    range: { start: string; end: string },
    records: EarningsRow[],
    insurance: InsuranceRow[],
    issues: Set<ReviewCode>,
) {
    if (
        records.some((r) => r.childCareSicknessBenefit) ||
        [1992, 1993].includes(year) ||
        issues.has('overlapping-earnings') ||
        issues.has('ekho-unresolved') ||
        issues.has('kata-unresolved') ||
        issues.has('agricultural-producer-unresolved') ||
        issues.has('agricultural-cooperative-unresolved') ||
        issues.has('casual-employment-unresolved') ||
        issues.has('sole-proprietor-regime-unresolved') ||
        issues.has('paid-sick-leave-unresolved') ||
        issues.has('passive-sickness-review') ||
        issues.has('exempt-bonus') ||
        issues.has('profit-share') ||
        issues.has('partially-recognised-insurance') ||
        issues.has('layout-issues') ||
        issues.has('coverage-unconfirmed')
    )
        return;
    const benefits = [...insurance, ...records].filter((r) => r.category === 'conditional-benefit');
    const employees = records.filter((r) => r.category === 'employee');
    const unpaid = records.filter((r) => r.category === 'unpaid');
    const wages = employees.filter(
        (r) =>
            r.start >= range.start &&
            r.end <= range.end &&
            r.regular !== null &&
            hasMoney(r) &&
            !positive(r.contributionBase) &&
            !unresolvedProfitShare(year, r) &&
            !unresolvedExemptBonus(year, r) &&
            !(year > 1990 && positive(r.exemptRegular)) &&
            !positive(r.unpaidDays) &&
            !benefits.some((b) => overlaps(r, b)) &&
            !employees.some((w) => w !== r && overlaps(w, r)) &&
            ![...records, ...insurance].some((w) => (w.category === 'ambiguous' || !w.category) && overlaps(w, r)) &&
            // Before 1997 only the primary occupation counts; don't choose between overlapping occupations.
            !(
                year <= 1996 &&
                [...insurance, ...records].some(
                    (w) => w.category !== 'employee' && w.category !== 'unpaid' && overlaps(w, r),
                )
            ) &&
            coveredByInsurance([r], insurance, range) &&
            !ambiguousEmployeeInsurance(insurance, r) &&
            !unpaid.some((a) => overlaps(a, r) && (a.start < r.start || a.end > r.end)) &&
            fullyRecognisedEmployeeSicknessEvidence(
                year,
                unpaid.filter((a) => overlaps(a, r)),
                insurance,
            ),
    );
    if (!wages.length) return;
    const absences = unpaid.filter((a) => wages.some((r) => a.start >= r.start && a.end <= r.end));
    const days = new Set<number>(),
        excludedDays = new Set<number>();
    for (const r of wages) addDays(days, r);
    for (const a of absences) addDays(excludedDays, a);
    for (const d of excludedDays) days.delete(d);
    const candidate = {
        regular: wages.reduce((n, r) => n + r.regular!, 0),
        bonus: wages.reduce((n, r) => n + bonusGross(year, r), 0),
        exempt: wages.reduce((n, r) => n + exemptGross(year, r), 0),
        days: days.size,
    };
    const cap = dailyCeiling(year);
    if (
        !candidate.days ||
        !(candidate.regular || candidate.bonus || candidate.exempt) ||
        [candidate.regular, candidate.bonus, candidate.exempt].some(
            (n) => !Number.isSafeInteger(n) || n < 0 || n > 1e12,
        ) ||
        (cap !== null && candidate.regular + candidate.bonus + candidate.exempt > cap * candidate.days)
    )
        return;
    return {
        partialCandidate: candidate,
        partialSources: [...wages, ...absences].map(({ page, serial }) => ({ page, serial })),
    };
}

/** Reconcile the authority's total without double-counting overlapping dates.
 * Do not infer the placement of partially recognised days. Preserve the old
 * manual review warnings; automatic preparation must still validate each overlap. */
function concurrentServiceEvidence(rows: readonly InsuranceRow[]): RegistryReview['concurrentService'] {
    const sorted = [...rows].sort((a, b) => a.start.localeCompare(b.start));
    let end = -Infinity,
        uniqueDays = 0,
        partialGroup = false;
    const overlapYears = new Set<number>();
    for (const r of sorted) {
        const a = day(r.start),
            b = day(r.end);
        const count = r.recognisedDays;
        if (
            !Number.isSafeInteger(a) ||
            !Number.isSafeInteger(b) ||
            b < a ||
            !Number.isSafeInteger(count) ||
            count <= 0 ||
            count > b - a + 1
        )
            return;
        const partial = count !== b - a + 1;
        if (a <= end) {
            // Any overlap involving a partially recognised interval is ambiguous.
            // Track the maximum end of the entire connected group, not just the
            // preceding record, so nested intervals cannot hide an overlap.
            if (partialGroup || partial) return;
            const last = new Date(Math.min(b, end) * DAY).getUTCFullYear();
            for (let y = yearOf(r.start); y <= last; y++) overlapYears.add(y);
            uniqueDays += Math.max(0, b - end);
        } else {
            // Disjoint intervals contribute their reported count exactly once;
            // no need to locate their unrecognised days.
            uniqueDays += count;
            partialGroup = partial;
        }
        end = Math.max(end, b);
    }
    if (overlapYears.size) return { uniqueDays, overlapYears: [...overlapYears].sort((a, b) => a - b) };
}

/** Conservative review model for a single supported registry layout. Never calculates a pension. */
export function reviewRegistry(layout: LayoutResult, start: string): RegistryReview {
    if (!validStart(start)) throw new RangeError('Only 2026 commencement dates are supported');
    if (layout.insurance.length + layout.earnings.length > 5000) throw new RangeError('Registry row limit');
    const coverage = statement(layout);
    const serviceIssues: ReviewCode[] = [];
    if (layout.issues.length) serviceIssues.push('layout-issues');
    if (!coverage) serviceIssues.push('unconfirmed-service');
    const insuranceDaySum = layout.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    const recognisedDays = coverage ? coverage.years * 365 + coverage.days : null;
    if (recognisedDays !== null && insuranceDaySum !== recognisedDays) serviceIssues.push('service-mismatch');
    if (coverage && coverage.end >= start) serviceIssues.push('service-after-start');
    const ordered = [...layout.insurance]
        .filter((r) => r.recognisedDays > 0)
        .sort((a, b) => a.start.localeCompare(b.start));
    let latest = '';
    for (const r of ordered) {
        if (r.start <= latest) {
            serviceIssues.push('overlapping-insurance');
            break;
        }
        if (r.end > latest) latest = r.end;
    }

    const years: AnnualReview[] = [];
    for (let year = FIRST_YEAR; year <= AWARD_YEAR; year++) {
        if (!availableDays(year, start)) continue;
        const from = `${year}-01-01`,
            to = `${year}-12-31`;
        const last = new Date(Math.min(Date.parse(start) - DAY, Date.parse(to))).toISOString().slice(0, 10);
        const range = { start: from, end: last };
        const records = layout.earnings.filter((r) => overlaps(r, range));
        const insurance = layout.insurance.filter((r) => overlaps(r, range));
        const issues = new Set<ReviewCode>();
        if (layout.issues.length) issues.add('layout-issues');
        if (!coverage) issues.add('coverage-unconfirmed');
        else if (last < coverage.start || from > coverage.end) issues.add('outside-document');
        else if (from < coverage.start || last > coverage.end) issues.add('partial-document-year');
        if (!records.length) issues.add('no-earnings-record');
        if (insurance.some((r) => r.recognisedDays !== span(r))) issues.add('partially-recognised-insurance');
        if ([...insurance, ...records].some((r) => r.category === 'passive-sickness' || r.passiveSicknessBenefit))
            issues.add('passive-sickness-review');
        if ([...insurance, ...records].some((r) => r.paidSickLeaveEvidence)) issues.add('paid-sick-leave-unresolved');
        if ([...insurance, ...records].some((r) => r.category === 'ekho' || r.ekhoEvidence))
            issues.add('ekho-unresolved');
        if ([...insurance, ...records].some((r) => r.kataEvidence)) issues.add('kata-unresolved');
        if (
            [...insurance, ...records].some(
                (r) => r.agriculturalProducerEvidence || r.category === 'agricultural-producer',
            )
        )
            issues.add('agricultural-producer-unresolved');
        if (
            [...insurance, ...records].some(
                (r) =>
                    r.agriculturalCooperativeEvidence ||
                    r.cooperativeEvidence ||
                    r.category === 'agricultural-cooperative',
            ) ||
            insurance.some((r) => (r.tenHourWorkdays ?? 0) > 0)
        )
            issues.add('agricultural-cooperative-unresolved');
        if ([...insurance, ...records].some((r) => r.casualEmploymentEvidence || r.category === 'casual-employment'))
            issues.add('casual-employment-unresolved');
        if ([...insurance, ...records].some((r) => r.category === 'self-employed')) {
            issues.add('self-employed');
            if (year >= 2013) issues.add('sole-proprietor-regime-unresolved');
        }
        if ([...insurance, ...records].some((r) => otherOrdinary(r.category) && r.category !== 'self-employed'))
            issues.add('insured-income-regime');
        if (
            insurance.some(
                (r) =>
                    !ordinary(r.category) && r.category !== 'conditional-benefit' && r.category !== 'passive-sickness',
            )
        )
            issues.add('unrecognised-category');
        const benefitInsurance = insurance.filter((r) => r.category === 'conditional-benefit');
        const benefitEarnings = records.filter((r) => r.category === 'conditional-benefit');
        const benefitPeriods = [...benefitInsurance, ...benefitEarnings];
        if (benefitPeriods.length) issues.add('conditional-benefit');
        // Tny 22(2)(h): concurrent insured earnings may be conditional too.
        // Dates alone cannot establish payment periods or their legal grouping.
        if (records.some((r) => ordinary(r.category) && benefitPeriods.some((b) => overlaps(r, b))))
            issues.add('conditional-overlap');
        const conditionalSources = [
            ...benefitInsurance.map(({ page, serial }) => ({ page, serial, table: 'insurance' as const })),
            ...benefitEarnings.map(({ page, serial }) => ({ page, serial, table: 'earnings' as const })),
        ];
        const wages: EarningsRow[] = [],
            absences: EarningsRow[] = [];
        for (const r of records) {
            if (r.childCareSicknessBenefit && !supportedSickness(r)) issues.add('unrecognised-category');
            if (unresolvedProfitShare(year, r)) issues.add('profit-share');
            if (yearOf(r.start) !== year || yearOf(r.end) !== year) {
                issues.add('cross-year-record');
                continue;
            }
            if (r.end >= start) {
                issues.add('after-start');
                continue;
            }
            if (r.category === 'conditional-benefit') issues.add('conditional-benefit');
            else if (r.category === 'passive-sickness') continue;
            else if (r.category === 'unpaid') {
                if (hasMoney(r) || positive(r.paidPensionContribution) || r.unpaidDays !== span(r))
                    issues.add('unpaid-ambiguous');
                else absences.push(r);
                continue;
            } else if (!ordinary(r.category)) issues.add('unrecognised-category');
            if (positive(r.contributionBase)) issues.add('contribution-base');
            if (unresolvedExemptBonus(year, r)) issues.add('exempt-bonus');
            if (year > 1990 && positive(r.exemptRegular)) issues.add('exempt-after-1990');
            if (r.regular === null && !(otherOrdinary(r.category) && positive(r.contributionBase)))
                issues.add('missing-regular');
            if (!hasMoney(r)) issues.add('missing-earnings');
            if (positive(r.unpaidDays)) issues.add('unpaid-ambiguous');
            if (r.category === 'employee' && hasMoney(r)) wages.push(r);
        }
        // Distinct category families may still pass the independent concurrent
        // preparer. Same-family overlap cannot establish payment identity.
        for (const issue of earningsOverlapIssues(records)) issues.add(issue);
        if (ambiguousEmployeeInsurance(insurance, range)) issues.add('overlapping-insurance');
        if (wages.length && !coveredByInsurance(wages, insurance, range)) issues.add('insurance-coverage');
        // Date/category evidence is necessary, not sufficient to establish identity
        // or insurance eligibility. Neither ordinary wages nor a paid-contribution
        // field can establish insurance for a distinct contractual relationship.
        for (const category of ['contractor', 'other-work', 'long-term-mandate'] as const) {
            const contractual = records.filter((r) => r.category === category);
            if (contractual.length && !coveredByInsurance(contractual, insurance, range, category))
                issues.add('contractual-coverage-unconfirmed');
        }
        // For the new GYÁP scenario require a single recognised ordinary
        // relationship and disjoint, unambiguous absence records. Do not let
        // the generic divisor union hide contradictory source evidence.
        if (records.some((r) => r.childCareSicknessBenefit)) {
            const salary = records.filter((r) => r.category === 'employee');
            const i = insurance[0];
            if (
                insurance.length !== 1 ||
                i?.category !== 'employee' ||
                salary.length > 1 ||
                salary.length + absences.length !== records.length ||
                salary.some((w) => w.start !== i.start || w.end !== i.end) ||
                span(i) - i.recognisedDays !== absences.filter((a) => a.unpaidLeave).reduce((n, a) => n + span(a), 0) ||
                absences.some(
                    (a, j) =>
                        a.start < i.start ||
                        a.end > i.end ||
                        [...moneyFields(a), a.paidPensionContribution].some((v) => v !== null && v !== 0) ||
                        !(
                            supportedSickness(a) ||
                            (a.unpaidLeave &&
                                !a.sicknessBenefit &&
                                !a.accidentSicknessBenefit &&
                                !a.childCareSicknessBenefit &&
                                !a.passiveSicknessBenefit)
                        ) ||
                        absences.some((b, k) => k !== j && overlaps(a, b)),
                )
            )
                issues.add('unpaid-ambiguous');
        }
        const earningDays = new Set<number>(),
            unpaidDays = new Set<number>();
        for (const r of wages) addDays(earningDays, r);
        for (const r of absences) {
            const owners = wages.filter((w) => overlaps(w, r));
            if (owners.length !== 1 || owners[0]!.start > r.start || owners[0]!.end < r.end) {
                issues.add('unpaid-unmatched');
                continue;
            }
            addDays(unpaidDays, r);
        }
        for (const d of unpaidDays) earningDays.delete(d);
        // Insurance periods with no matching earnings may be legitimately excluded
        // or absent from the registry; do not silently treat them as zero.
        for (const r of insurance) {
            if (r.recognisedDays === 0) continue;
            const a = Math.max(day(r.start), day(from)),
                b = Math.min(day(r.end), day(last));
            for (let d = a; d <= b; d++)
                if (!earningDays.has(d) && !unpaidDays.has(d)) {
                    issues.add('missing-earnings');
                    break;
                }
        }
        if ((year === 1992 || year === 1993) && records.length) issues.add('early-ceiling');
        const regular = wages.reduce((n, r) => n + (r.regular ?? 0), 0),
            bonus = wages.reduce((n, r) => n + bonusGross(year, r), 0),
            exempt = wages.reduce((n, r) => n + exemptGross(year, r), 0),
            days = earningDays.size;
        const ceiling = dailyCeiling(year);
        // Even regular-only over-cap rows need a separate review of cap days.
        if (ceiling !== null && year > 1993 && regular + bonus + exempt > ceiling * days) issues.add('mixed-ceiling');
        if (
            wages.length &&
            (!days ||
                days > availableDays(year, start) ||
                !(regular || bonus || exempt) ||
                [regular, bonus, exempt].some((n) => !Number.isSafeInteger(n) || n < 0 || n > 1e12))
        )
            issues.add('invalid-aggregate');
        if (!wages.length && !issues.size) issues.add('no-earnings-record');
        // Only the generic complete/boundary-year proposal needs this guard.
        // Do not change the issue contracts of dedicated legacy or composed paths.
        if (
            wages.length &&
            (!issues.size || (issues.size === 1 && issues.has('partial-document-year'))) &&
            !fullyRecognisedEmployeeSicknessEvidence(year, absences, insurance)
        )
            issues.add('absence-recognition-unresolved');
        const aggregate = { regular, bonus, exempt, days };
        years.push({
            year,
            candidate: issues.size ? null : aggregate,
            ...(wages.length && issues.size === 1 && issues.has('partial-document-year')
                ? { documentCandidate: aggregate }
                : {}),
            ...(issues.size ? partialOrdinary(year, range, records, insurance, issues) : undefined),
            issues: [...issues],
            sources: records.map(({ page, serial }) => ({ page, serial })),
            conditionalSources,
            insuranceSources: insurance.map(({ page, serial }) => ({ page, serial })),
        });
    }
    return {
        start,
        coverage,
        serviceIssues,
        layoutIssues: layout.issues.map((i) => ({ ...i })),
        recognisedDays,
        insuranceDaySum,
        concurrentService: concurrentServiceEvidence(layout.insurance),
        years,
        sourceRecords: snapshotSourceRecords(layout, years),
        requiresReview: true,
    };
}

/** Explicitly accept selected clean proposals, or partial ones in simplified mode. Never creates zero rows,
 * confirms the full history, changes service time, or overwrites manual fields. */
export function acceptedRows(review: RegistryReview, selected: readonly number[], simplified = false): RowFields[] {
    if (new Set(selected).size !== selected.length) throw Error('Duplicate reviewed year');
    return selected.map((year) => {
        const r = review.years.find((r) => r.year === year);
        const candidate = r?.candidate ?? (simplified ? r?.partialCandidate : undefined);
        if (!candidate || !r || (r.issues.length && !simplified)) throw Error('Year requires manual review');
        const { regular, bonus, exempt, days } = candidate;
        return {
            year,
            regular: String(regular),
            bonus: String(bonus),
            exempt: String(exempt),
            days: String(days),
            capConfirmed: false,
        };
    });
}
