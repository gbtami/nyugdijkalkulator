import { taxBrackets, yearDays } from './historical.js';
import { netEarnings, progressiveTax, type AnnualEarnings } from './net-earnings.js';
import { roundProduct } from './rounding.js';

// Broad and combined unemployment source labels are never included-netting regimes.
export type IsolatedBenefitKind =
    | 'gyes'
    | 'gyet'
    | 'gyed'
    | 'jobseekerAllowance'
    | 'unemploymentAllowance'
    | 'historicalUnemploymentBenefit'
    | 'unemploymentAllowanceOrEarningsReplacement'
    | 'taxableUnemploymentBenefit';
export interface IsolatedBenefitInput {
    kind: IsolatedBenefitKind;
    /** Payment year, not simply the year of a registry row's start date. */
    year: number;
    /** Confirmed gross pension-contribution base, not the cash paid out. */
    gross: number;
    /** Reviewed eligible calendar days for this benefit. */
    days: number;
    /** No other income/benefits, no special contribution exemption or cap,
     * payment year and legal category independently confirmed. */
    isolatedConfirmed: true;
}

/** Experimental, narrow adapter. See docs/BENEFIT-NETTING.md for dated sources.
 * Old Tbj 19(2), 26(1–2); new Tbj 25(2), 37(1–2); Szja Annex 1 1.7,
 * Szja 3 point 21(b,d); Tny 22(6), Vhr 14(6), 15(3–5).
 * No inference from a PDF, no mixed-income years or historical extrapolation. */
export function netIsolatedBenefit(input: IsolatedBenefitInput) {
    if (input.isolatedConfirmed !== true) throw new RangeError('Unsupported or unconfirmed isolated benefit year');
    return netBenefit(input);
}

/** Hypothetical isolated modern benefit, not independently reviewed. A single
 * ordinary jobseeker award is limited to 90 days; childcare cases are full-year. */
export function netAssumedBenefit(input: Omit<IsolatedBenefitInput, 'isolatedConfirmed'>) {
    const { kind, year, days } = input;
    if (
        year < 2021 ||
        year > 2025 ||
        !Number.isInteger(year) ||
        (kind === 'jobseekerAllowance' ? days > 90 : days !== yearDays(year))
    )
        throw new RangeError('Unsupported assumed benefit year');
    return netBenefit(input);
}

function netBenefit(input: Omit<IsolatedBenefitInput, 'isolatedConfirmed'>) {
    const { kind, year, gross, days } = input;
    const Y = yearDays(year);
    if (
        year < 2013 ||
        !Number.isSafeInteger(gross) ||
        gross <= 0 ||
        gross > 1e12 ||
        !Number.isSafeInteger(days) ||
        days < 1 ||
        days > Y
    )
        throw new RangeError('Unsupported or unconfirmed isolated benefit year');
    let taxExempt: boolean;
    switch (kind) {
        case 'gyes':
        case 'gyet':
            taxExempt = true;
            break;
        case 'gyed':
            // The 2025 GYED tax-base deduction requires a specific pension-law review.
            if (year >= 2025) throw new RangeError('GYED from 2025 requires legal review');
            taxExempt = false;
            break;
        case 'jobseekerAllowance':
            taxExempt = false;
            break;
        default:
            throw new RangeError('Unsupported benefit category');
    }
    // Annual whole-HUF rounding is provisional, as for the ordinary engine.
    const afterContributions = roundProduct(gross, 9, 10);
    const pensionContribution = gross - afterContributions;
    const annualised = taxExempt ? 0 : roundProduct(afterContributions, Y, days);
    // Only flat-tax years without Vhr 15(4–5) deductions are supported here.
    const bands = taxBrackets(year);
    if (bands.length !== 1 || bands[0]![0] !== 0) throw new RangeError('Unsupported benefit tax year');
    const annualTax = taxExempt ? 0 : progressiveTax(year, annualised);
    const tax = roundProduct(annualTax, days, Y);
    return {
        kind,
        year,
        gross,
        days,
        pensionContributionRate: 10,
        taxExempt,
        afterContributions,
        pensionContribution,
        annualised,
        annualTax,
        tax,
        net: afterContributions - tax,
    };
}

/** Hypothetical complete mixed year: one disjoint benefit and standard regular
 * salary. No special regimes, bonuses, caps or supplements. The caller must
 * establish disjoint eligible dates; this helper checks only annual totals.
 * Taxable parts are annualised together, exempt benefit added after PIT.
 */
export function netAssumedMixedBenefit(input: Omit<IsolatedBenefitInput, 'isolatedConfirmed'>, wage: AnnualEarnings) {
    const { kind, year, days } = input,
        Y = yearDays(year);
    if (
        !Number.isInteger(year) ||
        year < 2021 ||
        year > 2025 ||
        wage.year !== year ||
        Object.keys(wage).some((k) => !['year', 'regular', 'bonus', 'exempt', 'days'].includes(k)) ||
        !Number.isSafeInteger(wage.days) ||
        wage.days < 1 ||
        days + wage.days > Y ||
        wage.regular <= 0 ||
        wage.bonus !== 0 ||
        wage.exempt !== 0 ||
        (kind === 'jobseekerAllowance' && days > 90)
    )
        throw new RangeError('Unsupported assumed mixed benefit year');
    const benefit = netBenefit(input),
        excluded = netEarnings(wage);
    const includedDays = wage.days + days;
    const taxable = excluded.regularAfterContributions + (benefit.taxExempt ? 0 : benefit.afterContributions);
    const exempt = benefit.taxExempt ? benefit.afterContributions : 0;
    const annualised = roundProduct(taxable, Y, includedDays);
    const annualTax = progressiveTax(year, annualised);
    const tax = roundProduct(annualTax, includedDays, Y);
    const included = { net: taxable + exempt - tax, days: includedDays, annualised, annualTax, tax };
    // The isolated benefit's tax/net are not an allocation of mixed annual PIT.
    const { tax: _tax, net: _net, annualised: _a, annualTax: _t, ...netting } = benefit;
    return { netting: { ...netting, tax: null }, mixedAnnual: { included, excluded } };
}
