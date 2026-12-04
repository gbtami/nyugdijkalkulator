import { roundProduct } from '../rounding.js';

/** Corroboration, not an eligibility test. The strict probe remains unchanged.
 * Accept exact nearest-forint rounding at either rate, even for small bases.
 * Otherwise allow up to 3 Ft AND 0.001 percentage points for separately
 * rounded payments. Reject matches to more than one rate. */
export function plausibleFullRate(base: number, paid: number, pensionTenths = 39): boolean {
    const b = BigInt(base),
        p = BigInt(paid);
    return (
        [BigInt(pensionTenths), 150n].filter((rate) => {
            const delta = p * 1000n - b * rate,
                abs = delta < 0n ? -delta : delta;
            return p === (b * rate + 500n) / 1000n || (abs <= 3000n && abs * 100n <= b);
        }).length === 1
    );
}

/** Historical capped full-rate evidence is ambiguous when the reported
 * amount also rounds exactly to an alternative contribution regime. This
 * is the existing conservative screen, not proof of any alternative rate. */
export function ambiguousCappedEkhoRatio(year: number, base: number, paid: number): boolean {
    return (
        year >= 2006 &&
        year <= 2012 &&
        (year <= 2007 ? [1, 39, 110, 111] : [1, 38, 95, 111]).some((rate) => roundProduct(base, rate, 1000) === paid)
    );
}
