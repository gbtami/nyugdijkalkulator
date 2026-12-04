import { reviewedDivisorDays, type CalendarInterval } from '../divisor-days.js';
import { availableDays, type RowFields } from '../form-data.js';
import type { RegistryReview } from './annual-review.js';
import type { CategoryHint, EarningsRow } from './registry-layout.js';
import { sourceRecordsForYear } from './source-records.js';
import { withinCalendarYear } from './preparation-evidence.js';
import { fullyRecognisedEmployeeSicknessEvidence } from './sickness-evidence.js';

const DAY = 86_400_000;
const span = (r: CalendarInterval) => (Date.parse(r.end) - Date.parse(r.start)) / DAY + 1;
const contains = (a: CalendarInterval, b: CalendarInterval) => a.start <= b.start && a.end >= b.end;
const overlaps = (a: CalendarInterval, b: CalendarInterval) => a.start <= b.end && a.end >= b.start;
const ordinary = (c: CategoryHint | undefined) =>
    c === 'employee' ||
    c === 'self-employed' ||
    c === 'company-member' ||
    c === 'primary-company-member' ||
    c === 'contractor';
const family = (c: CategoryHint | undefined) => (c === 'primary-company-member' ? 'company-member' : c);
const zero = (n: number | null) => n === null || n === 0;
const positive = (n: number | null) => n !== null && Number.isSafeInteger(n) && n > 0 && n <= 1e12;
const fields = (r: EarningsRow) => [
    r.regular,
    r.bonus,
    r.profitShare,
    r.exemptRegular,
    r.exemptBonus,
    r.contributionBase,
];
const index = (date: string, from: string) => (Date.parse(date) - Date.parse(from)) / DAY;

/** A separate, unconfirmed divisor draft, NOT a complete income proposal.
 * Require unique source association and explicit evidence for every insured day.
 * Do not infer missing pay, allocate an absence to concurrent relationships,
 * or infer payment periods, contribution regimes or ceiling days. */
export function divisorDraft(review: RegistryReview, year: number) {
    const entry = review.years.find((y) => y.year === year);
    if (
        year < 1997 ||
        !entry ||
        entry.candidate ||
        entry.issues.some((i) =>
            [
                'absence-recognition-unresolved',
                'overlapping-earnings',
                'ekho-unresolved',
                'kata-unresolved',
                'agricultural-producer-unresolved',
                'agricultural-cooperative-unresolved',
                'casual-employment-unresolved',
                'paid-sick-leave-unresolved',
                'passive-sickness-review',
                'partially-recognised-insurance',
                'layout-issues',
                'coverage-unconfirmed',
                'outside-document',
                'partial-document-year',
                'conditional-benefit',
                'conditional-overlap',
                'unrecognised-category',
                'contractual-coverage-unconfirmed',
                'cross-year-record',
                'after-start',
            ].includes(i),
        )
    )
        return;
    const { insurance, earnings } = sourceRecordsForYear(review, year);
    if (!insurance.length || !earnings.length || insurance.length + earnings.length > 500) return;
    // Review references are table-local; reject duplicate or missing records
    // rather than let the set-based source lookup hide them.
    const unique = (rows: readonly { page: number; serial: number }[]) =>
        new Set(rows.map((r) => `${r.page}/${r.serial}`)).size === rows.length;
    if (
        insurance.length !== entry.insuranceSources.length ||
        earnings.length !== entry.sources.length ||
        !unique(insurance) ||
        !unique(earnings) ||
        ![...insurance, ...earnings].every((r) => withinCalendarYear(r, year))
    )
        return;
    if (
        !fullyRecognisedEmployeeSicknessEvidence(
            year,
            earnings.filter((r) => r.category === 'unpaid'),
            insurance,
        )
    )
        return;
    const length = availableDays(year, review.start);
    if (!length) return;
    const period = { start: `${year}-01-01`, end: new Date(Date.UTC(year, 0, length)).toISOString().slice(0, 10) };
    if (insurance.some((r) => !ordinary(r.category) || !contains(period, r) || r.recognisedDays !== span(r))) return;
    // Same-family overlaps cannot be distinguished without relationship identity.
    if (
        insurance.some((r, i) =>
            insurance.some((s, j) => j < i && family(r.category) === family(s.category) && overlaps(r, s)),
        )
    )
        return;
    const states = insurance.map((r) => ({
        insurance: r,
        paid: new Uint8Array(length),
        unpaid: new Uint8Array(length),
    }));
    for (const r of earnings) {
        if (!contains(period, r) || fields(r).some((n) => !zero(n) && !positive(n))) return;
        const absent = r.category === 'unpaid';
        if (!absent) {
            if (
                !ordinary(r.category) ||
                !zero(r.unpaidDays) ||
                ![r.profitShare, r.exemptRegular, r.exemptBonus].every(zero)
            )
                return;
            // No bonus-only or ambiguous alternative base. This is a timing draft,
            // not a finding that a contribution base is eligible taxable income.
            if (
                r.category === 'employee'
                    ? !positive(r.regular) || !zero(r.contributionBase)
                    : !positive(r.contributionBase) || !zero(r.regular) || !zero(r.bonus)
            )
                return;
        }
        const owners = states.filter(
            (s) => contains(s.insurance, r) && (absent || family(s.insurance.category) === family(r.category)),
        );
        if (owners.length !== 1) return;
        if (absent && states.some((s) => s !== owners[0] && overlaps(s.insurance, r))) return;
        const s = owners[0]!;
        for (let i = index(r.start, period.start); i <= index(r.end, period.start); i++) {
            if (!absent && s.paid[i]) return; // overlapping income rows, potential duplicate
            (absent ? s.unpaid : s.paid)[i] = 1;
        }
    }
    const relationships = states.map((s) => {
        const intervals: CalendarInterval[] = [];
        let incomplete = false;
        for (let i = index(s.insurance.start, period.start); i <= index(s.insurance.end, period.start); i++) {
            if (!s.paid[i] && !s.unpaid[i]) incomplete = true;
            if (s.paid[i] && !s.unpaid[i]) {
                const date = new Date(Date.parse(period.start) + i * DAY).toISOString().slice(0, 10);
                const last = intervals.at(-1);
                if (last && Date.parse(date) - Date.parse(last.end) === DAY) last.end = date;
                else intervals.push({ start: date, end: date });
            }
        }
        return { insurance: s.insurance, earnings: intervals, incomplete };
    });
    if (relationships.some((r) => r.incomplete)) return;
    const draft = reviewedDivisorDays(year, period, relationships);
    return draft.days > 0 ? draft : undefined;
}

export function planDivisorDraft(review: RegistryReview, start: string, row: RowFields): RowFields {
    const draft = divisorDraft(review, row.year);
    if (start !== review.start || !draft || row.days.trim() !== '') throw Error('Cannot stage divisor draft');
    return {
        ...row,
        days: String(draft.days),
        capConfirmed: false,
        ...(row.ordinaryIncome ? { ordinaryIncome: { ...row.ordinaryIncome, confirmed: false } } : {}),
        ...(row.additionalOrdinaryIncome
            ? { additionalOrdinaryIncome: { ...row.additionalOrdinaryIncome, confirmed: false } }
            : {}),
    };
}
