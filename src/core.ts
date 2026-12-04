/** Isolated final-stage helpers, NOT a complete pension calculator. */
export function servicePercent(years: number): number {
    if (!Number.isSafeInteger(years) || years < 0) throw new RangeError('Unsupported service years');
    // Tny annex 2 also reduces the 43% rate by two points per missing
    // completed year below 15. Entitlement is checked separately by pensionAmount.
    if (years <= 25) return 43 + (years - 15) * 2;
    if (years <= 36) return 63 + years - 25;
    if (years <= 40) return 74 + (years - 36) * 1.5;
    return Math.min(100, 80 + (years - 40) * 2);
}
export function degress(monthly: number): number {
    if (!Number.isFinite(monthly) || monthly < 0) throw new RangeError('Invalid monthly average');
    return (
        Math.min(monthly, 372000) +
        Math.min(Math.max(monthly - 372000, 0), 49000) * 0.9 +
        Math.max(monthly - 421000, 0) * 0.8
    );
}
export function monthlyAverage(total: number, days: number): number {
    if (!Number.isFinite(total) || total < 0 || !Number.isSafeInteger(days) || days <= 0)
        throw new RangeError('Invalid earnings or days');
    return ((total / days) * 365) / 12;
}
