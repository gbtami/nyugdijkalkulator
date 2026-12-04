import { yearDays } from './historical.js';
import { factorThousandths } from './valorisation-2026.js';
import { roundProduct } from './rounding.js';
import { progressiveTax } from './net-earnings.js';
import type { calculatePension } from './pension.js';

type Calculation = ReturnType<typeof calculatePension>;
export interface BenefitUpperBoundYear {
    year: number;
    /** Complete included annual eligible gross upper bound, INCLUDING wages.
     * Null means no defensible bound. Never substitute a partial reported base. */
    grossUpper: number | null;
    /** Optional independently supported whole-year contribution-reduced upper
     * bound, with zero PIT. Never supply for incomplete gross or uncertain deductions. */
    afterContributionsUpper?: number;
    /** Additional, disjoint divisor days in the hypothetical included year. */
    additionalDays: number;
}

/** Largest whole-HUF amount whose rounded valorisation is at most target. */
export function inverseValorisedThreshold(year: number, target: number | bigint): number {
    const t = BigInt(target);
    if (t < 0n) throw new RangeError('Negative valorised threshold');
    const result = Number(((2n * t + 1n) * 1000n - 1n) / (2n * BigInt(factorThousandths(year))));
    if (!Number.isSafeInteger(result)) throw new RangeError('Unsafe gross threshold');
    return result;
}

/** Largest common whole-HUF daily gross ceiling fitting a combined
 * valorised budget, with zero deductions. This is purely hypothetical:
 * each year's entire included gross must be <= days * ceiling. */
export function inverseDailyGrossThreshold(
    rows: readonly { year: number; additionalDays: number }[],
    budget: number,
): number {
    if (!rows.length || !Number.isSafeInteger(budget) || budget < 0)
        throw new RangeError('Invalid daily threshold budget');
    const seen = new Set<number>();
    let hi = Number.MAX_SAFE_INTEGER;
    for (const { year, additionalDays } of rows) {
        if (
            seen.has(year) ||
            !Number.isSafeInteger(additionalDays) ||
            additionalDays < 1 ||
            additionalDays > yearDays(year)
        )
            throw new RangeError('Invalid daily threshold days');
        seen.add(year);
        hi = Math.min(hi, Math.floor(inverseValorisedThreshold(year, budget) / additionalDays));
    }
    const fits = (daily: number) =>
        rows.reduce((sum, { year, additionalDays }) => {
            const n = BigInt(daily) * BigInt(additionalDays) * BigInt(factorThousandths(year));
            return sum + (2n * n + 1000n) / 2000n;
        }, 0n) <= BigInt(budget);
    let lo = 0;
    while (lo < hi) {
        const mid = lo + Math.ceil((hi - lo) / 2);
        if (fits(mid)) lo = mid;
        else hi = mid - 1;
    }
    return lo;
}

/** Common ceiling for only the unreported part of isolated annual amounts.
 * Valorise the entire annual sum once; never round the known and missing
 * pieces separately. Null means even zero additional gross exceeds budget. */
export function inverseRemainingDailyGrossThreshold(
    rows: readonly { year: number; missingDays: number; knownGross: number }[],
    budget: number,
    conditionalTaxable1991Days?: number,
    conditionalTaxable1992Days?: number,
): number | null {
    // Optional independent research sensitivities; other years use gross.
    // Neither assumes contribution deductions.
    if (
        conditionalTaxable1991Days !== undefined &&
        (!Number.isSafeInteger(conditionalTaxable1991Days) ||
            conditionalTaxable1991Days < 1 ||
            conditionalTaxable1991Days > 365 ||
            !rows.some((r) => r.year === 1991 && r.missingDays <= conditionalTaxable1991Days))
    )
        throw new RangeError('Invalid conditional 1991 tax days');
    if (
        conditionalTaxable1992Days !== undefined &&
        (!Number.isSafeInteger(conditionalTaxable1992Days) ||
            conditionalTaxable1992Days < 1 ||
            conditionalTaxable1992Days > 366 ||
            !rows.some((r) => r.year === 1992 && r.missingDays <= conditionalTaxable1992Days))
    )
        throw new RangeError('Invalid conditional 1992 tax days');
    if (!rows.length || !Number.isSafeInteger(budget) || budget < 0) throw new RangeError('Invalid remaining budget');
    const seen = new Set<number>();
    let hi = Number.MAX_SAFE_INTEGER;
    for (const { year, missingDays, knownGross } of rows) {
        if (
            seen.has(year) ||
            !Number.isSafeInteger(missingDays) ||
            missingDays < 1 ||
            missingDays > yearDays(year) ||
            !Number.isSafeInteger(knownGross) ||
            knownGross < 0
        )
            throw new RangeError('Invalid remaining gross input');
        seen.add(year);
        const netLimit = inverseValorisedThreshold(year, budget);
        // PIT never exceeds half the gross (plus rounding). Use a generous
        // search ceiling for the taxable year instead of the gross-only limit.
        const taxed =
            (year === 1991 && conditionalTaxable1991Days !== undefined) ||
            (year === 1992 && conditionalTaxable1992Days !== undefined);
        const grossLimit = taxed ? Math.min(1e12, 2 * netLimit + 2) : netLimit;
        if (taxed && knownGross > 1e12) throw new RangeError('Unsafe conditional gross');
        hi = Math.min(hi, Math.floor(Math.max(0, grossLimit - knownGross) / missingDays));
    }
    const fits = (daily: number) =>
        rows.reduce((sum, { year, missingDays, knownGross }) => {
            const gross = BigInt(knownGross) + BigInt(daily) * BigInt(missingDays);
            const net =
                year === 1991 && conditionalTaxable1991Days !== undefined
                    ? BigInt(taxable1991NetUpper(Number(gross), conditionalTaxable1991Days))
                    : year === 1992 && conditionalTaxable1992Days !== undefined
                      ? BigInt(taxable1992NetUpper(Number(gross), conditionalTaxable1992Days))
                      : gross;
            const n = net * BigInt(factorThousandths(year));
            return sum + (2n * n + 1000n) / 2000n;
        }, 0n) <= BigInt(budget);
    if (!fits(0)) return null;
    let lo = 0;
    while (lo < hi) {
        const mid = lo + Math.ceil((hi - lo) / 2);
        if (fits(mid)) lo = mid;
        else hi = mid - 1;
    }
    return lo;
}

/** Conditional conservative net upper bound, isolated wholly taxable 1991
 * regular benefit income. Ignore contributions; compute tax on unannualised
 * gross (no greater than the annualised base), allow the full 3,000 HUF
 * annual credit, and prorate tax to the assumed eligible days. This is a
 * deliberately weaker deduction than full notional netting. It is monotone
 * under the existing rounding convention and is not an actual payment estimate. */
export function taxable1991NetUpper(gross: number, days: number): number {
    if (!Number.isSafeInteger(days) || days < 1 || days > 365) throw new RangeError('Invalid 1991 tax days');
    return gross - roundProduct(Math.max(0, progressiveTax(1991, gross) - 3000), days, 365);
}

/** Conditional upper bound for isolated, wholly taxable 1992 regular income.
 * No contributions or personal credits; Vhr 15 uses leap-year annualisation.
 * Cap the annualised tax input at the engine limit only for extreme synthetic
 * inputs: this can only weaken the deduction. For any D=1..366, increasing
 * gross by 1 increases rounded annualised income by at most ceil(366/D).
 * Rounded tax increases by at most ceil(0.4*ceil(366/D)), which is <= 366/D;
 * prorated rounded tax therefore increases by at most 1. Net is monotone.
 * This also bounds net computed on a smaller contribution-reduced gross. */
export function taxable1992NetUpper(gross: number, days: number): number {
    if (!Number.isSafeInteger(days) || days < 1 || days > 366) throw new RangeError('Invalid 1992 tax days');
    if (!Number.isSafeInteger(gross) || gross < 0 || gross > 1e12) throw new RangeError('Unsafe conditional gross');
    const annualised = Math.min(1e12, roundProduct(gross, 366, days));
    return gross - roundProduct(progressiveTax(1992, annualised), days, 366);
}

/** Conditional upper bound for a wholly taxable, isolated full-year 1997
 * amount: zero contributions, maximum permitted notional credit. The caller
 * must establish the tax classification and a complete gross ceiling; this
 * function does neither. The rounded net function is nondecreasing because
 * every marginal rate is below 100%. See HISTORICAL-BENEFITS phase 120. */
export function taxable1997NetUpper(gross: number): number {
    return gross - Math.max(0, progressiveTax(1997, gross) - 43200);
}

/** Invert the conditional net bound exactly under the existing whole-HUF
 * rounding convention. No inferred payment or statutory gross ceiling. */
export function inverse1997TaxableGrossThreshold(netTarget: number): number | null {
    if (!Number.isSafeInteger(netTarget) || netTarget < 0) throw new RangeError('Invalid net threshold');
    let lo = 0,
        hi = 1e12;
    if (taxable1997NetUpper(hi) <= netTarget) return null;
    while (hi - lo > 1) {
        const mid = lo + Math.floor((hi - lo) / 2);
        if (taxable1997NetUpper(mid) <= netTarget) lo = mid;
        else hi = mid;
    }
    return lo;
}

/** Research diagnostic, not legal grouping or an included net estimate.
 * Assumes no other annual income/day changes, no supplementation, fixed
 * service, payment-year mapping and complete gross/day upper-bound evidence. */
export function benefitUpperBounds(base: Calculation, years: readonly BenefitUpperBoundYear[]) {
    if (
        !years.length ||
        base.actualDays !== base.days ||
        base.days < base.requiredDays ||
        base.pre1988.length ||
        !Number.isSafeInteger(base.total) ||
        base.total < 0 ||
        !Number.isSafeInteger(base.days) ||
        base.days < 1
    )
        throw new RangeError('Unsupported benefit upper-bound baseline');
    const seen = new Set<number>();
    function compare(increment: number, days: number) {
        const total = base.total + increment,
            divisor = base.days + days;
        if (!Number.isSafeInteger(total) || total < 0 || !Number.isSafeInteger(divisor))
            throw new RangeError('Unsafe benefit bound');
        const left = BigInt(increment) * BigInt(base.days),
            right = BigInt(base.total) * BigInt(days);
        return {
            increment,
            additionalDays: days,
            monthlyUpper: roundProduct(total, 365, divisor * 12),
            status: left <= right ? ('cannot-improve' as const) : ('inconclusive' as const),
        };
    }
    const annual = years
        .map((row) => {
            const { year, grossUpper, additionalDays, afterContributionsUpper } = row;
            const excluded = base.annual.find((a) => a.year === year);
            if (
                seen.has(year) ||
                year > 2025 ||
                !Number.isSafeInteger(additionalDays) ||
                additionalDays < 1 ||
                additionalDays + (excluded?.days ?? 0) > yearDays(year) ||
                (grossUpper !== null &&
                    (!Number.isSafeInteger(grossUpper) ||
                        grossUpper <= 0 ||
                        grossUpper > 2e12 ||
                        grossUpper < (excluded?.eligibleGross ?? 0)))
            )
                throw new RangeError('Invalid annual benefit upper bound');
            if (
                afterContributionsUpper !== undefined &&
                (grossUpper === null ||
                    !Number.isSafeInteger(afterContributionsUpper) ||
                    afterContributionsUpper < 0 ||
                    afterContributionsUpper > grossUpper)
            )
                throw new RangeError('Invalid contribution-reduced upper bound');
            seen.add(year);
            // Invert the exact half-up valorisation rounding. This is a sufficient
            // research threshold for the entire annual eligible gross, not a legal cap.
            const excludedValorised = excluded?.valorised ?? 0;
            const target =
                BigInt(excludedValorised) + (BigInt(base.total) * BigInt(additionalDays)) / BigInt(base.days);
            const grossThreshold = inverseValorisedThreshold(year, target);
            if (grossUpper === null) return { ...row, excludedValorised, grossThreshold, bound: null };
            const valorisedUpper = roundProduct(afterContributionsUpper ?? grossUpper, factorThousandths(year), 1000);
            const increment = valorisedUpper - (excluded?.valorised ?? 0);
            if (increment < 0) throw new RangeError('Upper bound below excluded earnings');
            return {
                ...row,
                excludedValorised,
                grossThreshold,
                bound: { valorisedUpper, ...compare(increment, additionalDays) },
            };
        })
        .sort((a, b) => a.year - b.year);
    // The known-years result is not a legal group or an optimisation. The
    // unknown amounts are not zero: retain their days and solve the inequality
    // for their combined included annual valorised net instead.
    const known = annual.filter((a) => a.bound !== null);
    const missing = annual.filter((a) => a.bound === null);
    const knownIncrement = known.reduce((n, a) => n + a.bound!.increment, 0);
    const knownDays = known.reduce((n, a) => n + a.additionalDays, 0);
    const knownOnly = known.length ? compare(knownIncrement, knownDays) : null;
    const all = missing.length ? null : knownOnly;
    const missingDays = missing.reduce((n, a) => n + a.additionalDays, 0);
    const missingExcluded = missing.reduce((n, a) => n + a.excludedValorised, 0);
    // Floor the allowable total increment before subtracting integer terms.
    const budget =
        (BigInt(base.total) * BigInt(knownDays + missingDays)) / BigInt(base.days) -
        BigInt(knownIncrement) +
        BigInt(missingExcluded);
    const maxMissingValorised = Number(budget);
    if (!Number.isSafeInteger(maxMissingValorised)) throw new RangeError('Unsafe missing benefit budget');
    const unresolved = missing.length
        ? {
              years: missing.map((a) => a.year),
              additionalDays: missingDays,
              maxCombinedIncludedValorised: maxMissingValorised >= 0 ? maxMissingValorised : null,
          }
        : null;
    return { baselineMonthly: base.monthly, annual, all, knownOnly, unresolved };
}
