import { yearDays } from './historical.js';
import { annualCredit, annualNotionalTax, progressiveTax } from './net-earnings.js';
import { roundProduct } from './rounding.js';
import { factorThousandths } from './valorisation-2026.js';

/** Research-only interpretation of Vhr 17(2), not an AnnualEarnings row.
 * Assume already contribution-reduced, entirely taxable regular income, no
 * other income, and twelve 30-day months for the annual tax reference.
 * Scale back over the same recognised service period (including fractional
 * months). Exact treatment of a full calendar year and rounding remain
 * unverified. Neither membership days nor divisor days set the tax period.
 * Do not use for deemed/exempt income, bonus or mixed relationship years. */
export function historicalCooperativeTaxReference(input: {
    year: number;
    membershipDays: number;
    recognisedDays: number;
    divisorDays: number;
    taxableAfterContributions: number;
    taxPeriodModel: 'thirty-day-proportional';
}) {
    const { year, membershipDays, recognisedDays, divisorDays, taxableAfterContributions: taxable } = input;
    if (!Number.isInteger(year) || year < 1988 || year > 1992 || input.taxPeriodModel !== 'thirty-day-proportional')
        throw new RangeError('Unsupported cooperative tax research model');
    const Y = yearDays(year);
    // Deliberately restricted to divisor days within recognised service;
    // this is not a universal rule for all cooperative relationship shapes.
    if (
        ![membershipDays, recognisedDays, divisorDays].every(Number.isSafeInteger) ||
        membershipDays < 1 ||
        membershipDays > Y ||
        recognisedDays < 1 ||
        recognisedDays > membershipDays ||
        divisorDays < 1 ||
        divisorDays > recognisedDays
    )
        throw new RangeError('Invalid cooperative day evidence');
    if (!Number.isSafeInteger(taxable) || taxable < 0 || taxable > 1e12) throw new RangeError('Invalid taxable amount');
    const annualised = roundProduct(taxable, 360, recognisedDays);
    const taxBase = Math.max(0, annualised - (year <= 1990 ? 12000 : 0));
    const taxBeforeCredit = progressiveTax(year, taxBase),
        credit = annualCredit(year, annualised);
    const annualTax = Math.max(0, taxBeforeCredit - credit);
    const tax = roundProduct(annualTax, recognisedDays, 360),
        net = taxable - tax;
    if (net < 0) throw new RangeError('Unsupported negative cooperative net');
    return {
        year,
        membershipDays,
        recognisedDays,
        divisorDays,
        taxPeriodDays: recognisedDays,
        taxReferenceDays: 360,
        annualised,
        taxBase,
        taxBeforeCredit,
        credit,
        annualTax,
        tax,
        net,
        valorised: roundProduct(net, factorThousandths(year), 1000),
    };
}

/** Compare the candidate special tax period with ordinary partial-period
 * arithmetic. The 1991 R. 99(2) expressly referred to R. 97(2)-(3) where
 * divisor exclusions applied. Modern Vhr 17 has different wording: this
 * comparison does NOT select a legal formula for a current award or prove
 * that any excluded days occurred. Both inputs assume wholly taxable income
 * after contributions. Do not select the larger net or call this a bound. */
export function historicalCooperativeTaxPeriodComparison(
    input: Parameters<typeof historicalCooperativeTaxReference>[0],
) {
    const thirtyDayReference = historicalCooperativeTaxReference(input);
    const { year, divisorDays, recognisedDays, taxableAfterContributions: taxable } = input;
    const ordinary = annualNotionalTax(year, divisorDays, taxable, 0);
    const net = taxable - ordinary.tax;
    if (net < 0) throw new RangeError('Unsupported negative ordinary reference net');
    return {
        status: 'research-only' as const,
        divisorDiffersFromService: divisorDays !== recognisedDays,
        thirtyDayReference,
        ordinaryCalendarReference: { ...ordinary, net, valorised: roundProduct(net, factorThousandths(year), 1000) },
    };
}

/** Numerical alternatives for disjoint pre-1991 regular cooperative income
 * and ordinary wages. Apply one annual progressive tax and one allowance.
 * Special candidate uses a fraction of a tax year S/360 + W/Y; ordinary
 * candidate uses (D+W)/Y. Neither is an interpretation selected as law.
 * The fraction can exceed one for a complete calendar year, consistently
 * with the isolated fractional-month reference. Days are not tax fractions. */
export function mixedEarlyCooperativeTaxReferences(input: {
    year: number;
    cooperativeGross: number;
    cooperativeRecognisedDays: number;
    cooperativeDivisorDays: number;
    ordinaryRegular: number;
    ordinaryBonus: number;
    ordinaryExempt: number;
    ordinaryDays: number;
}) {
    const {
        year,
        cooperativeGross,
        cooperativeRecognisedDays: S,
        cooperativeDivisorDays: D,
        ordinaryRegular,
        ordinaryBonus,
        ordinaryExempt,
        ordinaryDays: W,
    } = input;
    if (!Number.isInteger(year) || year < 1988 || year > 1990)
        throw new RangeError('Unsupported mixed cooperative reference year');
    const Y = yearDays(year);
    if (![S, D, W].every(Number.isSafeInteger) || D < 1 || D > S || W < 1 || S + W > Y)
        throw new RangeError('Invalid disjoint cooperative day evidence');
    const amounts = [cooperativeGross, ordinaryRegular, ordinaryBonus, ordinaryExempt];
    if (
        !amounts.every((v) => Number.isSafeInteger(v) && v >= 0 && v <= 1e12) ||
        cooperativeGross === 0 ||
        ordinaryRegular === 0 ||
        amounts.reduce((a, b) => a + b, 0) > 1e12
    )
        throw new RangeError('Invalid mixed cooperative gross');
    // 10% is an explicit cooperative hypothesis; ordinary components reuse
    // the existing pre-1991 10% contribution-reduced rounding convention.
    const cooperativeReduced = cooperativeGross - roundProduct(cooperativeGross, 100, 1000);
    const reduced = (v: number) => roundProduct(v, 900, 1000);
    const R = cooperativeReduced + reduced(ordinaryRegular),
        B = reduced(ordinaryBonus),
        E = reduced(ordinaryExempt);
    const days = D + W;
    const numerator = S * Y + W * 360,
        denominator = 360 * Y;
    const annualised = roundProduct(R, denominator, numerator) + B;
    const taxBase = Math.max(0, annualised - 12000),
        taxBeforeCredit = progressiveTax(year, taxBase);
    const annualTax = taxBeforeCredit,
        tax = roundProduct(annualTax, numerator, denominator);
    const finish = <T extends { tax: number }>(reference: T) => {
        const net = R + B + E - reference.tax;
        if (net < 0) throw new RangeError('Unsupported negative mixed reference net');
        return { ...reference, net, valorised: roundProduct(net, factorThousandths(year), 1000) };
    };
    return {
        status: 'research-only' as const,
        days,
        cooperativeReduced,
        regularAfterContributions: R,
        bonusAfterContributions: B,
        exemptAfterContributions: E,
        mixedTaxPeriodReference: finish({
            numerator,
            denominator,
            annualised,
            taxBase,
            taxBeforeCredit,
            annualTax,
            tax,
        }),
        ordinaryCalendarReference: finish(annualNotionalTax(year, days, R, B)),
    };
}

/** 1992 transition sensitivity: the pre-March 10% pension reference and
 * March-onward 6% pension + 4% health reference have the same total rate.
 * Compare with the standard employee 11% aggregate reference (including
 * levy) for the entire year; generic membership does not establish it.
 * Input postGross is an assumed eligible already-capped amount, never an
 * inferred monthly allocation. Tax is annual, not split at March. */
export function cooperative1992TaxReferences(input: {
    preGross: number;
    postGross: number;
    membershipDays: number;
    preDays: number;
    postDays: number;
    assumedExcludedDays: number;
}) {
    const { preGross, postGross, membershipDays, preDays, postDays, assumedExcludedDays } = input;
    const S = preDays + postDays,
        D = S - assumedExcludedDays;
    if (
        ![preGross, postGross, membershipDays, preDays, postDays, assumedExcludedDays].every(Number.isSafeInteger) ||
        preGross < 0 ||
        postGross <= 0 ||
        preGross + postGross > 1e12 ||
        preDays < 0 ||
        preDays > 60 ||
        postDays < 1 ||
        postDays > 306 ||
        (preDays === 0) !== (preGross === 0) ||
        assumedExcludedDays < 0 ||
        D < 1 ||
        S > membershipDays ||
        membershipDays > 366
    )
        throw new RangeError('Invalid 1992 cooperative reference');
    const compare = (rate: number) => {
        const gross = preGross + postGross,
            deduction = roundProduct(gross, rate, 1000);
        return {
            deductionRateTenths: rate,
            deduction,
            ...historicalCooperativeTaxPeriodComparison({
                year: 1992,
                membershipDays,
                recognisedDays: S,
                divisorDays: D,
                taxableAfterContributions: gross - deduction,
                taxPeriodModel: 'thirty-day-proportional',
            }),
        };
    };
    return {
        status: 'research-only' as const,
        days: D,
        recognisedDays: S,
        preDays,
        postDays,
        pensionHealth: compare(100),
        pensionHealthAndWorker: compare(110),
    };
}

/** 1993 calendar-year references only: the special pre-1993 tax period
 * has ended. Compare the cooperative levy hypothesis, while ordinary
 * employment uses the existing 11% aggregate employee reference.
 * Gross is assumed eligible and already capped, not reconstructed pay. */
export function cooperative1993TaxReferences(input: {
    cooperativeRegular: number;
    cooperativeBonus: number;
    ordinaryRegular: number;
    ordinaryBonus: number;
    cooperativeDays: number;
    ordinaryDays: number;
    assumedExcludedDays: number;
}) {
    const {
        cooperativeRegular,
        cooperativeBonus,
        ordinaryRegular,
        ordinaryBonus,
        cooperativeDays,
        ordinaryDays,
        assumedExcludedDays,
    } = input;
    const amounts = [cooperativeRegular, cooperativeBonus, ordinaryRegular, ordinaryBonus];
    if (
        !amounts.every((v) => Number.isSafeInteger(v) && v >= 0 && v <= 1e12) ||
        cooperativeRegular <= 0 ||
        amounts.reduce((a, b) => a + b, 0) > 1e12 ||
        ![cooperativeDays, ordinaryDays, assumedExcludedDays].every(Number.isSafeInteger) ||
        cooperativeDays < 1 ||
        ordinaryDays < 0 ||
        cooperativeDays + ordinaryDays > 365 ||
        assumedExcludedDays < 0 ||
        assumedExcludedDays >= cooperativeDays ||
        (ordinaryDays === 0) !== (ordinaryRegular + ordinaryBonus === 0)
    )
        throw new RangeError('Invalid 1993 cooperative reference');
    const days = cooperativeDays + ordinaryDays - assumedExcludedDays;
    const compare = (rate: number) => {
        const R = roundProduct(cooperativeRegular, 1000 - rate, 1000) + roundProduct(ordinaryRegular, 890, 1000);
        const B = roundProduct(cooperativeBonus, 1000 - rate, 1000) + roundProduct(ordinaryBonus, 890, 1000);
        const tax = annualNotionalTax(1993, days, R, B),
            net = R + B - tax.tax;
        if (net < 0) throw new RangeError('Unsupported negative 1993 cooperative net');
        return {
            deductionRateTenths: rate,
            regularAfterContributions: R,
            bonusAfterContributions: B,
            ...tax,
            net,
            valorised: roundProduct(net, factorThousandths(1993), 1000),
        };
    };
    return {
        status: 'research-only' as const,
        days,
        cooperativeDays,
        ordinaryDays,
        pensionHealth: compare(100),
        pensionHealthAndWorker: compare(110),
    };
}

/** A single regular-remuneration aggregate spanning disjoint 1993 regimes.
 * C is unknown, not a reconstructed payroll allocation. Under the assumed
 * eligible/capped gross and aggregate rounding convention, test the two
 * feasible C endpoints with no cooperative worker levy, plus uniform 11%.
 * The ceiling constraints are aggregate screens, not payment-date evidence. */
export function aggregate1993JenyiTaxReferences(input: {
    gross: number;
    cooperativeDays: number;
    ordinaryDays: number;
    cooperativeCeiling: number;
    ordinaryCeiling: number;
    assumedExcludedDays: number;
}) {
    const { gross, cooperativeDays, ordinaryDays, cooperativeCeiling, ordinaryCeiling, assumedExcludedDays } = input;
    if (
        ![gross, cooperativeDays, ordinaryDays, cooperativeCeiling, ordinaryCeiling, assumedExcludedDays].every(
            Number.isSafeInteger,
        ) ||
        gross <= 0 ||
        cooperativeDays < 1 ||
        ordinaryDays < 1 ||
        cooperativeDays + ordinaryDays > 365 ||
        assumedExcludedDays < 0 ||
        assumedExcludedDays >= cooperativeDays ||
        cooperativeCeiling <= 0 ||
        ordinaryCeiling <= 0 ||
        cooperativeCeiling + ordinaryCeiling > 915000 ||
        gross > cooperativeCeiling + ordinaryCeiling
    )
        throw new RangeError('Invalid aggregate JENYI reference');
    const days = cooperativeDays + ordinaryDays - assumedExcludedDays;
    const minimumCooperativeGross = Math.max(0, gross - ordinaryCeiling),
        maximumCooperativeGross = Math.min(gross, cooperativeCeiling);
    const compare = (levyExemptGross: number) => {
        // One aggregate rounding, no invented component-level rounding or wages.
        const regularAfterContributions = roundProduct(89 * gross + levyExemptGross, 1, 100);
        const tax = annualNotionalTax(1993, days, regularAfterContributions, 0),
            net = regularAfterContributions - tax.tax;
        if (net < 0) throw new RangeError('Unsupported negative aggregate JENYI net');
        return { regularAfterContributions, ...tax, net, valorised: roundProduct(net, factorThousandths(1993), 1000) };
    };
    return {
        status: 'research-only' as const,
        days,
        minimumCooperativeGross,
        maximumCooperativeGross,
        uniformWorkerLevy: compare(0),
        cooperativeLevyExemptMinimumAllocation: compare(minimumCooperativeGross),
        cooperativeLevyExemptMaximumAllocation: compare(maximumCooperativeGross),
    };
}

/** Research-only monthly conversion with zero assumed cooperative exclusions.
 * Hold actual earning days and valorised earnings fixed. The candidate sums
 * ordinary months (12*O/365) and special months (C/30); this is a possible
 * mixed-career weighting, NOT an established interpretation of Vhr 17(2).
 * Never use equivalent months as coverage days or service days. */
export function cooperativeMonthlyAverageReferences(total: number, days: number, specialDays: number) {
    if (
        ![total, days, specialDays].every(Number.isSafeInteger) ||
        total < 0 ||
        days < 1 ||
        days > 30000 ||
        specialDays < 0 ||
        specialDays > days
    )
        throw new RangeError('Invalid cooperative monthly average reference');
    const ordinaryDays = days - specialDays;
    const calendarMonthly = roundProduct(total, 365, 12 * days);
    const weightedMonthly = roundProduct(total, 10950, 360 * ordinaryDays + 365 * specialDays);
    return { calendarMonthly, weightedMonthly, difference: weightedMonthly - calendarMonthly };
}
