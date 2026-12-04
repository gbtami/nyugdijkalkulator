import { yearDays } from './historical.js';
import { roundProduct } from './rounding.js';

export type HistoricalBenefitKind =
    | 'gyes'
    | 'gyet'
    | 'gyed'
    | 'unemploymentAllowance'
    | 'oldUnemploymentAid'
    | 'transitionalUnemploymentAllowance';
export interface HistoricalBenefitContributionInput {
    kind: HistoricalBenefitKind;
    /** Actual payment dates, not the dates of insurance or benefit entitlement. */
    paymentFrom: string;
    paymentTo: string;
    /** Independently verified contribution-eligible gross, with any cap resolved. */
    gross: number;
    /** Ordinary statutory regime, no exemption, private-fund membership or
     * unresolved ceiling. For 1996–97 GYES, the amended Cst 13/E regime applies.
     * For the 1990 categories, confirm the specific 114/1988 or 7/1990 MT
     * regime; a generic unemployment registry label does not suffice. */
    regimeConfirmed: true;
    /** For the 1991/early-1992 research windows only: independently confirm
     * that all amounts belong to the cited pre-March-1992 contribution regime,
     * including the April 1, 1991 due-date transition for Flt allowance.
     * Payment or entitlement dates alone do not establish this. */
    earlyUnemploymentRegimeConfirmed?: true;
}
function paymentYear(date: string) {
    if (
        typeof date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date
    )
        throw new RangeError('Invalid payment date');
    const year = Number(date.slice(0, 4));
    yearDays(year);
    return year;
}

/** Contribution-stage research prototype only. No tax, divisor, grouping or
 * PDF classification. Dated primary sources: docs/HISTORICAL-BENEFITS.md. */
export function historicalBenefitContribution(input: HistoricalBenefitContributionInput) {
    const { kind, paymentFrom, paymentTo, gross } = input;
    const year = paymentYear(paymentFrom);
    if (
        paymentYear(paymentTo) !== year ||
        paymentTo < paymentFrom ||
        input.regimeConfirmed !== true ||
        !Number.isSafeInteger(gross) ||
        gross <= 0 ||
        gross > 1e12
    )
        throw new RangeError('Unsupported or unconfirmed historical benefit payment');
    let rate: number | undefined;
    // 89/1990 MT §§302,487 and 7/1990 MT §§6,8. Keep the two
    // pre-Flt categories distinct; later old-aid cases need extra confirmation.
    if (kind === 'oldUnemploymentAid' && year === 1990 && paymentFrom >= '1990-05-01') rate = 5;
    if (kind === 'transitionalUnemploymentAllowance' && year === 1990) rate = 5;
    // R. 302(4), 51/1991 §§9,19(3), dated NJT-04/05 checkpoints.
    // Deliberately exclude March 1991 payments and mixed transition windows.
    // The extra confirmation concerns the actual applicable liability regime.
    if (
        input.earlyUnemploymentRegimeConfirmed === true &&
        kind === 'unemploymentAllowance' &&
        ((year === 1991 && paymentFrom >= '1991-04-01') || (year === 1992 && paymentTo <= '1992-02-29'))
    )
        rate = 5;
    // R. 302(1) retains the separate old aid category in the dated texts.
    if (
        input.earlyUnemploymentRegimeConfirmed === true &&
        kind === 'oldUnemploymentAid' &&
        (year === 1991 || (year === 1992 && paymentTo <= '1992-02-29'))
    )
        rate = 5;
    if (kind === 'unemploymentAllowance' && year === 1992 && paymentFrom >= '1992-03-01') rate = 6;
    if (kind === 'gyes' && ((year === 1996 && paymentFrom >= '1996-04-15') || year === 1997)) rate = 6;
    if (
        year >= 1998 &&
        year <= 2000 &&
        (kind === 'gyes' || kind === 'gyet' || kind === 'unemploymentAllowance' || (kind === 'gyed' && year === 2000))
    )
        rate = year === 1998 ? 7 : 8;
    if (rate === undefined) throw new RangeError('Historical benefit contribution rule not established');
    const afterContributions = roundProduct(gross, 100 - rate, 100);
    return {
        kind,
        year,
        gross,
        pensionContributionRate: rate,
        pensionContribution: gross - afterContributions,
        afterContributions,
    };
}
