import { disjointYearServiceAvailable } from './service-reconciliation.js';
import type { PensionRow } from '../pension.js';
import type { IsolatedBenefitKind } from '../benefit-netting.js';
import { dailyCeiling, yearDays } from '../historical.js';
import type { AnnualReview, RegistryReview, ReviewCode } from './annual-review.js';
import { sourceRecordsForYear } from './source-records.js';

export interface MissingBenefitInterval {
    start: string;
    end: string;
    days: number;
    reason: 'no-financial-row' | 'empty-base' | 'zero-base';
}

/** Same-row observations only; never a statutory contribution rate. */
export interface BenefitContributionObservation {
    start: string;
    end: string;
    kind: IsolatedBenefitKind;
    base: number;
    contribution: number;
    ratio: number;
}

export interface BenefitBaselineTrace {
    kind: IsolatedBenefitKind;
    year: number;
    gross: number;
    days: number;
    /** Historical exclusion-only scenario; no supported included netting. */
    exclusionOnly?: true;
    /** Historical exclusion may rely on service records, not complete benefit amounts. */
    reportedBaseIncomplete?: true;
    kinds?: readonly IsolatedBenefitKind[];
    /** Observed financial coverage, not proof of actual payment dates or deductions. */
    financialCoverage?: {
        recordDays: number;
        baseDays: number;
        contributionDays: number;
        recordedContribution: number | null;
        missingIntervals: MissingBenefitInterval[];
        contributionObservations: BenefitContributionObservation[];
    };
    /** Present only for a complete, nonoverlapping ordinary wage part. */
    wage?: PensionRow;
}
const allowed: readonly ReviewCode[] = [
    'conditional-benefit',
    'contribution-base',
    'missing-regular',
    'missing-earnings',
];

/** MÁK guide: omit income and divisor days in an isolated supported benefit year.
 * Require exact category evidence in both tables and the reported base for a
 * subsequent hypothetical comparison. Mixed years permit only exact, disjoint
 * ordinary wage pairs. No inferred payment dates or partial recognition. */
export function benefitBaseline(review: RegistryReview, entry: AnnualReview): BenefitBaselineTrace | undefined {
    const { year, issues } = entry;
    const historical = year >= 1998 && year <= 2000;
    if (
        (!historical && (year < 2021 || year > 2025)) ||
        !issues.includes('conditional-benefit') ||
        issues.some((i) => !allowed.includes(i)) ||
        !review.coverage ||
        review.layoutIssues.length
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    if (
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        insurance.length !== earnings.length
    )
        return;
    const bi = insurance.filter((r) => r.category === 'conditional-benefit'),
        be = earnings.filter((r) => r.category === 'conditional-benefit');
    if (bi.length !== 1 || be.length !== 1) return;
    const [i] = bi,
        [e] = be;
    if (
        !i ||
        !e ||
        !i.benefitKind ||
        i.benefitKind !== e.benefitKind ||
        [i, e].some((r) => r.category !== 'conditional-benefit') ||
        i.start !== e.start ||
        i.end !== e.end ||
        !i.start.startsWith(`${year}-`) ||
        !i.end.startsWith(`${year}-`)
    )
        return;
    const kind = i.benefitKind;
    if (historical && (kind !== 'gyes' || insurance.length < 2)) return;
    if (
        kind === 'unemploymentAllowance' ||
        kind === 'historicalUnemploymentBenefit' ||
        kind === 'unemploymentAllowanceOrEarningsReplacement' ||
        kind === 'taxableUnemploymentBenefit' ||
        (kind === 'gyed' && year >= 2025)
    )
        return;
    const days = (Date.parse(i.end) - Date.parse(i.start)) / 86400000 + 1;
    if (
        !Number.isSafeInteger(days) ||
        days < 1 ||
        (kind === 'jobseekerAllowance' ? days > 90 : insurance.length === 1 && days !== yearDays(year))
    )
        return;
    if (
        i.recognisedDays !== days ||
        e.end >= review.start ||
        e.contributionBase === null ||
        !Number.isSafeInteger(e.contributionBase) ||
        e.contributionBase <= 0 ||
        e.contributionBase > 1e12 ||
        [e.regular, e.bonus, e.profitShare, e.exemptRegular, e.exemptBonus, e.unpaidDays].some(
            (v) => v !== null && v !== 0,
        )
    )
        return;
    const trace = { kind, year, gross: e.contributionBase, days };
    if (insurance.length === 1) return trace;
    const wages = earnings.filter((r) => r !== e),
        insured = insurance.filter((r) => r !== i);
    const used = new Set([i]);
    let regular = 0,
        wageDays = 0;
    for (const w of wages) {
        if (
            w.category !== 'employee' ||
            w.benefitKind ||
            !w.start.startsWith(`${year}-`) ||
            !w.end.startsWith(`${year}-`) ||
            w.end >= review.start ||
            w.regular === null ||
            !Number.isSafeInteger(w.regular) ||
            w.regular <= 0 ||
            [w.bonus, w.profitShare, w.exemptRegular, w.exemptBonus, w.contributionBase, w.unpaidDays].some(
                (v) => v !== null && v !== 0,
            )
        )
            return;
        const n = (Date.parse(w.end) - Date.parse(w.start)) / 86400000 + 1;
        if (!Number.isSafeInteger(n) || n < 1) return;
        const matches = insured.filter(
            (r) =>
                r.category === 'employee' &&
                !r.benefitKind &&
                r.start === w.start &&
                r.end === w.end &&
                r.recognisedDays === n,
        );
        if (matches.length !== 1 || used.has(matches[0]!)) return;
        const match = matches[0]!;
        if ([...used].some((r) => r.start <= match.end && match.start <= r.end)) return;
        used.add(match);
        regular += w.regular;
        wageDays += n;
    }
    if (used.size !== insurance.length || regular > 1e12 || wageDays + days > yearDays(year)) return;
    // Historical baseline only: retain disjoint wages if below the aggregate
    // daily ceiling, without allocating a cap between wages and benefit.
    if (historical) {
        const cap = dailyCeiling(year);
        if (cap === null || regular > cap * wageDays) return;
        return {
            ...trace,
            exclusionOnly: true,
            wage: { year, regular, bonus: 0, exempt: 0, days: wageDays, capAlreadyApplied: true },
        };
    }
    return { ...trace, wage: { year, regular, bonus: 0, exempt: 0, days: wageDays } };
}

const DAY = 86400000;
/** Exclusion-only historical scenario, with every recognised day explained by
 * an exact benefit classification. No wages are discarded. A missing benefit
 * amount is not a zero payment and is never passed to included netting. */
export function historicalBenefitOnly(review: RegistryReview, entry: AnnualReview): BenefitBaselineTrace | undefined {
    const { year, issues } = entry;
    const supported = (kind: IsolatedBenefitKind | undefined) =>
        year >= 1990 && year <= 1992
            ? kind === 'unemploymentAllowance'
            : year >= 1997 && year <= 2000 && (kind === 'gyes' || kind === 'gyed');
    // A broad unemployment service label supports exclusion only, not a
    // finding that the actual benefit was the specific statutory allowance.
    const supportedInsurance = (kind: IsolatedBenefitKind | undefined) =>
        supported(kind) || (year >= 1990 && year <= 1992 && kind === 'historicalUnemploymentBenefit');
    const compatible = (owner: IsolatedBenefitKind | undefined, kind: IsolatedBenefitKind) =>
        owner === kind ||
        (year >= 1990 && year <= 1992 && owner === 'historicalUnemploymentBenefit' && kind === 'unemploymentAllowance');
    if (
        !issues.includes('conditional-benefit') ||
        issues.some(
            (i) =>
                !allowed.includes(i) &&
                i !== 'no-earnings-record' &&
                i !== 'early-ceiling' &&
                i !== 'partial-document-year',
        ) ||
        !review.coverage ||
        review.layoutIssues.length ||
        !disjointYearServiceAvailable(review, year)
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    if (
        !insurance.length ||
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length
    )
        return;
    const from = Date.UTC(year, 0, 1),
        until = Math.min(Date.UTC(year + 1, 0, 1), Date.parse(review.start));
    const insured = new Map<number, IsolatedBenefitKind | 'employee'>(),
        paid = new Set<number>(),
        kinds = new Set<IsolatedBenefitKind>();
    for (const i of insurance) {
        const a = Date.parse(i.start),
            b = Date.parse(i.end);
        if (!Number.isFinite(a) || !Number.isFinite(b) || b < a || i.recognisedDays !== (b - a) / DAY + 1) return;
        const kind =
            i.category === 'conditional-benefit' && supportedInsurance(i.benefitKind)
                ? i.benefitKind
                : i.category === 'employee' && !i.benefitKind
                  ? 'employee'
                  : undefined;
        if (!kind) return;
        if (kind !== 'employee') kinds.add(kind);
        for (let d = Math.max(a, from); d <= Math.min(b, until - DAY); d += DAY) {
            if (insured.has(d)) return;
            insured.set(d, kind);
        }
    }
    let gross = 0,
        baseMissing = false,
        baseDays = 0,
        contributionDays = 0,
        recordedContribution = 0;
    const missingBases = new Map<number, MissingBenefitInterval['reason']>();
    const contributionObservations: BenefitContributionObservation[] = [];
    for (const e of earnings) {
        const kind = e.benefitKind,
            a = Date.parse(e.start),
            b = Date.parse(e.end);
        if (
            e.category !== 'conditional-benefit' ||
            !kind ||
            !supported(kind) ||
            !Number.isFinite(a) ||
            !Number.isFinite(b) ||
            a < from ||
            b >= until ||
            b < a ||
            [e.regular, e.bonus, e.profitShare, e.exemptRegular, e.exemptBonus, e.unpaidDays].some(
                (v) => v !== null && v !== 0,
            ) ||
            (e.contributionBase !== null &&
                (!Number.isSafeInteger(e.contributionBase) || e.contributionBase < 0 || e.contributionBase > 1e12))
        )
            return;
        // One containing insurance row is required: do not infer ownership of
        // a payment crossing different insurance records.
        const owners = insurance.filter(
            (i) =>
                i.start <= e.start && i.end >= e.end && (i.category === 'employee' || compatible(i.benefitKind, kind)),
        );
        if (owners.length !== 1) return;
        kinds.add(kind);
        if (!e.contributionBase) baseMissing = true;
        gross += e.contributionBase ?? 0;
        const n = (b - a) / DAY + 1;
        if (e.contributionBase) baseDays += n;
        if (
            e.paidPensionContribution !== null &&
            Number.isSafeInteger(e.paidPensionContribution) &&
            e.paidPensionContribution >= 0 &&
            e.paidPensionContribution <= 1e12
        ) {
            contributionDays += n;
            recordedContribution += e.paidPensionContribution;
            if (e.contributionBase)
                contributionObservations.push({
                    start: e.start,
                    end: e.end,
                    kind,
                    base: e.contributionBase,
                    contribution: e.paidPensionContribution,
                    ratio: e.paidPensionContribution / e.contributionBase,
                });
        }
        for (let d = a; d <= b; d += DAY) {
            const owner = insured.get(d);
            if (!owner || (owner !== 'employee' && !compatible(owner, kind)) || paid.has(d)) return;
            paid.add(d);
            if (e.contributionBase === null) missingBases.set(d, 'empty-base');
            else if (e.contributionBase === 0) missingBases.set(d, 'zero-base');
        }
    }
    // Employment with no wages is not automatically a benefit period. Only
    // exact dated benefit rows exhausting its recognised days can explain it.
    for (const [d, kind] of insured) {
        if (kind === 'employee' && !paid.has(d)) return;
        if (!paid.has(d)) baseMissing = true;
    }
    // Group only consecutive recognised dates with the same missing-data reason.
    // This is calendar evidence, not an assertion of payment or zero income.
    const missingIntervals: MissingBenefitInterval[] = [];
    for (const d of [...insured.keys()].sort((a, b) => a - b)) {
        const reason = paid.has(d) ? missingBases.get(d) : 'no-financial-row';
        if (!reason) continue;
        const date = new Date(d).toISOString().slice(0, 10),
            last = missingIntervals.at(-1);
        if (last && last.reason === reason && Date.parse(last.end) + DAY === d) {
            last.end = date;
            last.days++;
        } else missingIntervals.push({ start: date, end: date, days: 1, reason });
    }
    const kind = [...kinds][0];
    if (!kind || !insured.size || gross > 1e12) return;
    return {
        kind,
        year,
        gross,
        days: insured.size,
        exclusionOnly: true,
        kinds: [...kinds],
        financialCoverage: {
            recordDays: paid.size,
            baseDays,
            contributionDays,
            recordedContribution:
                contributionDays && Number.isSafeInteger(recordedContribution) ? recordedContribution : null,
            missingIntervals,
            contributionObservations: contributionObservations.sort((a, b) => a.start.localeCompare(b.start)),
        },
        ...(baseMissing ? { reportedBaseIncomplete: true } : {}),
    };
}
