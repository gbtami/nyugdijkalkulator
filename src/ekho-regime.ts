/** Full-rate EKHO income-year regimes for the conditional PDF scenario.
 * Gross and ceiling fractions are statutory; deduction on converted gross
 * is a research hypothesis, NOT verified pension-specific netting. */
export function ekhoRegime(year: number) {
    if (!Number.isInteger(year) || year < 2006 || year > 2026) return;
    return year <= 2007
        ? { grossPercent: 50, capDivisor: 2, pensionTenths: 40, deductionTenths: 40 }
        : { grossPercent: 61, capDivisor: 1, pensionTenths: 39, deductionTenths: 55 };
}
