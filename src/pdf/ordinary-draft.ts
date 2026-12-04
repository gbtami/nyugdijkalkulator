import { ordinaryRegimesForYear } from '../ordinary-insured-contributions.js';
import { rowHasOrdinaryIncome, type RowFields } from '../form-data.js';
import type { RegistryReview } from './annual-review.js';
import { sourceRecordsForYear } from './source-records.js';

/** Copy one unambiguous source BASE as a draft, not as legally eligible gross.
 * Never infer payment dates, occupation, cap days, or divisor days from the PDF.
 * Other ordinary rows in the same year still require independent review. */
export function ordinaryBaseDraft(review: RegistryReview, year: number) {
    const regimes = ordinaryRegimesForYear(year),
        entry = review.years.find((y) => y.year === year);
    if (
        !regimes.length ||
        !entry ||
        entry.issues.some((i) =>
            [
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
                'conditional-benefit',
                'conditional-overlap',
                'outside-document',
                'partial-document-year',
            ].includes(i),
        )
    )
        return;
    const { earnings, insurance } = sourceRecordsForYear(review, year);
    const matches = regimes.flatMap((regime) => {
        const categories =
            regime.kind === 'primary-sole-proprietor'
                ? ['self-employed']
                : regime.kind === 'primary-company-member'
                  ? ['primary-company-member']
                  : regime.kind === 'standard-entrepreneur'
                    ? ['self-employed', 'primary-company-member']
                    : regime.kind === 'standard-insured-mandate'
                      ? ['contractor']
                      : ['self-employed', 'primary-company-member', 'contractor'];
        return earnings
            .filter((r) => r.category !== undefined && categories.includes(r.category))
            .map((r) => ({ r, regime }));
    });
    if (matches.length !== 1) return;
    const { r, regime } = matches[0]!;
    if (
        r.start < regime.from ||
        r.end > regime.to ||
        r.contributionBase === null ||
        !Number.isSafeInteger(r.contributionBase) ||
        r.contributionBase <= 0 ||
        r.contributionBase > 1e12 ||
        [r.regular, r.bonus, r.profitShare, r.exemptRegular, r.exemptBonus, r.unpaidDays].some(
            (n) => n !== null && n !== 0,
        )
    )
        return;
    const overlaps = (o: { start: string; end: string }) => o.start <= r.end && o.end >= r.start;
    if (
        earnings.some((o) => o !== r && overlaps(o)) ||
        insurance.some(
            (o) =>
                overlaps(o) &&
                o.category !== r.category &&
                !(r.category === 'primary-company-member' && o.category === 'company-member'),
        )
    )
        return;
    // Generic company-member insurance is compatible with a more specific JEL
    // earnings label, but does not prove its regime. This is a draft only.
    return {
        gross: r.contributionBase,
        page: r.page,
        serial: r.serial,
        ...(regimes.length > 1 ? { kind: regime.kind } : {}),
    };
}
export function planOrdinaryDraft(review: RegistryReview, start: string, row: RowFields): RowFields {
    const draft = ordinaryBaseDraft(review, row.year);
    if (start !== review.start || !draft || rowHasOrdinaryIncome(row))
        throw Error('Cannot stage ordinary income draft');
    return {
        ...row,
        ordinaryIncome: {
            ...(draft.kind ? { kind: draft.kind } : {}),
            gross: String(draft.gross),
            paymentFrom: '',
            paymentTo: '',
            capDays: '',
            confirmed: false,
        },
    };
}

/** JENYI identifies a historical reporting form, not an employee regime.
 * Stage only the salary-shaped cells of a single unambiguous source row.
 * No dates, divisor days, cap or review confirmation are inferred. */
export function jenyiSalaryDraft(review: RegistryReview, year: number) {
    const entry = review.years.find((y) => y.year === year);
    if (
        year < 1994 ||
        year > 1996 ||
        !entry ||
        entry.issues.some((i) =>
            [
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
                'conditional-benefit',
                'conditional-overlap',
                'outside-document',
                'partial-document-year',
            ].includes(i),
        )
    )
        return;
    const { earnings } = sourceRecordsForYear(review, year);
    const matches = earnings.filter((r) => r.category === 'mixed-insured');
    if (matches.length !== 1 || earnings.some((r) => r.category === 'employee')) return;
    const r = matches[0]!;
    const amount = (n: number | null) => n !== null && Number.isSafeInteger(n) && n >= 0 && n <= 1e12;
    if (
        r.start < `${year}-01-01` ||
        r.end > `${year}-12-31` ||
        r.regular === null ||
        !amount(r.regular) ||
        (r.bonus !== null && !amount(r.bonus)) ||
        !(r.regular + (r.bonus ?? 0)) ||
        [r.contributionBase, r.profitShare, r.exemptRegular, r.exemptBonus, r.unpaidDays].some(
            (n) => n !== null && n !== 0,
        ) ||
        earnings.some((o) => o !== r && o.start <= r.end && o.end >= r.start)
    )
        return;
    return { regular: r.regular, bonus: r.bonus, page: r.page, serial: r.serial };
}
export function planJenyiSalaryDraft(review: RegistryReview, start: string, row: RowFields): RowFields {
    const draft = jenyiSalaryDraft(review, row.year);
    if (start !== review.start || !draft || [row.regular, row.bonus, row.exempt].some((v) => v.trim() !== ''))
        throw Error('Cannot stage JENYI salary draft');
    // Keep already entered dates/days and business base, but invalidate the
    // combined-base confirmation when another income component is introduced.
    return {
        ...row,
        regular: String(draft.regular),
        bonus: draft.bonus === null ? '' : String(draft.bonus),
        capConfirmed: false,
        ...(row.ordinaryIncome ? { ordinaryIncome: { ...row.ordinaryIncome, confirmed: false } } : {}),
        ...(row.additionalOrdinaryIncome
            ? { additionalOrdinaryIncome: { ...row.additionalOrdinaryIncome, confirmed: false } }
            : {}),
    };
}
