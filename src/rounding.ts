/** Exact nonnegative rational rounding; whole-HUF stages remain a provisional
 * convention inferred from MÁK examples, not a universal statutory rule. */
export function roundRatio(numerator: bigint, denominator: bigint): number {
    if (numerator < 0n || denominator <= 0n) throw new RangeError('Invalid ratio');
    const result = Number((2n * numerator + denominator) / (2n * denominator));
    if (!Number.isSafeInteger(result)) throw new RangeError('Unsafe rounded amount');
    return result;
}
export function roundProduct(value: number, numerator: number, denominator: number): number {
    if (![value, numerator, denominator].every(Number.isSafeInteger)) throw new RangeError('Unsafe integer ratio');
    return roundRatio(BigInt(value) * BigInt(numerator), BigInt(denominator));
}
