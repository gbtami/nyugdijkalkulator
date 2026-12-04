import { roundProduct } from './rounding.js';

/** Contribution regime, not a registry label or a paid-contribution inference. */
export type OrdinaryIncomeKind =
    | 'primary-sole-proprietor'
    | 'primary-company-member'
    | 'standard-entrepreneur'
    | 'standard-unified-insured'
    | 'standard-insured-mandate';
export interface ReviewedOrdinaryIncome {
    kind: OrdinaryIncomeKind;
    /** Payment interval, not the insured relationship dates. */
    paymentFrom: string;
    paymentTo: string;
    /** Eligible taxable statutory gross, all applicable ceilings already resolved. */
    gross: number;
    /** Independently verified eligible base, applicable regime and contributions
     * on the same base, no exemptions, overlapping occupation, conditional
     * benefit, unresolved transitional or other special regime. */
    regimeConfirmed: true;
}
export interface RegimeWindow {
    kind: OrdinaryIncomeKind;
    from: string;
    to: string;
    /** Tenths of one percentage point; use exact integer arithmetic. */
    rateTenths: number;
}
// Documented standard cases only. See ORDINARY-INSURED-INCOME.md for sources,
// exclusions and why the second half of 2009 entrepreneurs remains unsupported.
const windows: readonly RegimeWindow[] = [
    { kind: 'primary-sole-proprietor', from: '1995-04-01', to: '1995-12-31', rateTenths: 100 },
    { kind: 'primary-company-member', from: '1996-01-01', to: '1996-12-31', rateTenths: 100 },
    // Pre-2005 standard nonemployee regimes: no employee or entrepreneur levy.
    // Only a verified common taxable base, without concurrent occupation or exemptions.
    ...[100, 100, 110, 110, 110, 110, 115, 125].flatMap((rateTenths, i): RegimeWindow[] =>
        (['standard-entrepreneur', 'standard-insured-mandate'] as const).map((kind) => ({
            kind,
            from: `${1997 + i}-01-01`,
            to: `${1997 + i}-12-31`,
            rateTenths,
        })),
    ),
    { kind: 'standard-entrepreneur', from: '2005-01-01', to: '2005-12-31', rateTenths: 165 },
    // Tny 22(7): pension-specific 4.6% health + 8.5% pension + 4% Flt levy.
    { kind: 'standard-entrepreneur', from: '2006-01-01', to: '2006-12-31', rateTenths: 171 },
    { kind: 'standard-entrepreneur', from: '2007-01-01', to: '2007-12-31', rateTenths: 195 },
    { kind: 'standard-entrepreneur', from: '2008-01-01', to: '2008-12-31', rateTenths: 195 },
    { kind: 'standard-entrepreneur', from: '2009-01-01', to: '2009-06-30', rateTenths: 195 },
    // Mandates are not subject to either employment or entrepreneur levy.
    // 2006 uses the pension-specific Tny 22(7) health deduction (4.6%),
    // not either historical payroll health rate.
    ...[125, 131, 155, 155, 155].map((rateTenths, i): RegimeWindow => ({
        kind: 'standard-insured-mandate',
        from: `${2005 + i}-01-01`,
        to: `${2005 + i}-12-31`,
        rateTenths,
    })),
    // Standard entrepreneur personal deductions after the separate levy ended.
    // Confirmation excludes old-law payments and differing contribution bases.
    ...Array.from({ length: 10 }, (_, i): RegimeWindow => ({
        kind: 'standard-entrepreneur',
        from: i === 0 ? '2010-01-11' : `${2010 + i}-01-01`,
        to: `${2010 + i}-12-31`,
        rateTenths: i === 0 ? 170 : i === 1 ? 175 : 185,
    })),
    // Tbj 25/A(a): insured mandates (5(1)(g)) do not pay the labour-market levy.
    ...Array.from({ length: 10 }, (_, i): RegimeWindow => ({
        kind: 'standard-insured-mandate',
        from: i === 0 ? '2010-01-11' : `${2010 + i}-01-01`,
        to: `${2010 + i}-12-31`,
        rateTenths: i === 0 ? 155 : i === 1 ? 160 : 170,
    })),
    ...Array.from({ length: 7 }, (_, i): RegimeWindow => ({
        kind: 'standard-unified-insured',
        from: i === 0 ? '2020-07-01' : `${2020 + i}-01-01`,
        to: `${2020 + i}-12-31`,
        rateTenths: 185,
    })),
];
/** Standard old-law mandate rate for the explicit 2020 H1 PDF scenario.
 * Not a verified payment window; the reviewed regime allowlist stays unchanged. */
export const assumed2020H1MandateRateTenths = 170;
/** Explicit independent primary-mandate preparation only, not a reviewed
 * regime or a finding of actual payment dates. See CONCURRENT-CONTRIBUTIONS,
 * phases 245–246. Before March 1992 the 10% is pension contribution alone;
 * thereafter it combines pension and health contributions. */
export function pre1997StandardMandateWindow(year: number): RegimeWindow | undefined {
    if (!Number.isInteger(year) || year < 1988 || year > 1996) return;
    return { kind: 'standard-insured-mandate', from: `${year}-01-01`, to: `${year}-12-31`, rateTenths: 100 };
}

/** All documented options for a year. Never choose between regimes by rate. */
export function ordinaryRegimesForYear(year: number): RegimeWindow[] {
    if (!Number.isInteger(year)) return [];
    return windows.filter((w) => w.from.slice(0, 4) === String(year)).map((w) => ({ ...w }));
}
/** Resolve only an explicit kind or a year with exactly one supported regime. */
export function ordinaryRegimeForYear(year: number, kind?: OrdinaryIncomeKind): RegimeWindow | undefined {
    const options = ordinaryRegimesForYear(year);
    return kind === undefined ? (options.length === 1 ? options[0] : undefined) : options.find((w) => w.kind === kind);
}
/** Common full-year standard rate for a sequential entrepreneur/mandate
 * scenario. Neither a partial window nor equal rates alone outside the
 * historical capped scope establish eligibility. */
export function sharedHistoricalNonemployeeRateTenths(year: number): number | undefined {
    if (year < 1997 || year > 2012) return;
    const entrepreneur = ordinaryRegimeForYear(year, 'standard-entrepreneur');
    const mandate = ordinaryRegimeForYear(year, 'standard-insured-mandate');
    if (
        !entrepreneur ||
        !mandate ||
        entrepreneur.rateTenths !== mandate.rateTenths ||
        [entrepreneur, mandate].some((w) => w.from !== `${year}-01-01` || w.to !== `${year}-12-31`)
    )
        return;
    return entrepreneur.rateTenths;
}
/** Different-rate full-year pair for the narrowly scoped sequential PDF
 * assumption. Source matching and common-base assumptions are separate. */
export function sequentialHistoricalDifferentRateRegimes(year: number) {
    if (!((year >= 2005 && year <= 2008) || year === 2011 || year === 2012)) return;
    const entrepreneur = ordinaryRegimeForYear(year, 'standard-entrepreneur');
    const mandate = ordinaryRegimeForYear(year, 'standard-insured-mandate');
    if (
        !entrepreneur ||
        !mandate ||
        entrepreneur.rateTenths === mandate.rateTenths ||
        [entrepreneur, mandate].some((w) => w.from !== `${year}-01-01` || w.to !== `${year}-12-31`)
    )
        return;
    return { entrepreneur, mandate };
}
function validDate(date: string): boolean {
    return (
        typeof date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        Number.isFinite(Date.parse(date)) &&
        new Date(date).toISOString().slice(0, 10) === date
    );
}

/** Documented experimental deductions, not independently validated pension
 * examples. No eligibility or contribution-base calculation is performed. */
export function ordinaryInsuredContribution(input: ReviewedOrdinaryIncome) {
    const { kind, paymentFrom, paymentTo, gross } = input;
    if (
        input.regimeConfirmed !== true ||
        !validDate(paymentFrom) ||
        !validDate(paymentTo) ||
        paymentFrom > paymentTo ||
        paymentFrom.slice(0, 4) !== paymentTo.slice(0, 4) ||
        !Number.isSafeInteger(gross) ||
        gross <= 0 ||
        gross > 1e12
    )
        throw new RangeError('Unconfirmed ordinary insured income');
    const year = Number(paymentFrom.slice(0, 4));
    const window = ordinaryRegimeForYear(year, kind);
    if (!window || window.kind !== kind || paymentFrom < window.from || paymentTo > window.to)
        throw new RangeError('Unsupported ordinary insured contribution regime');
    const rate = window.rateTenths / 10;
    const afterContributions = roundProduct(gross, 1000 - window.rateTenths, 1000);
    return { year, kind, gross, rate, afterContributions, contributions: gross - afterContributions };
}
