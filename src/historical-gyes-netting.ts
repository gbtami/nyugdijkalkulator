import { historicalBenefitContribution } from './historical-benefit-contributions.js';
import { annualCredit, netEarnings, progressiveTax, type AnnualEarnings } from './net-earnings.js';
import { dailyCeiling, yearDays } from './historical.js';
import { roundProduct } from './rounding.js';
import { factorThousandths } from './valorisation-2026.js';

/** Research reference only: a complete annual alternative for GYES and
 * disjoint regular earnings. Assumes the reported benefit base is gross, the
 * payment year matches, the ordinary contribution regime and aggregate caps
 * apply, and the general Vhr 15(5) credit convention covers the entire taxable
 * amount. The caller must establish complete disjoint dates and no other
 * income. No independent confirmation of the credit treatment or grouping. */
export function historicalGyesNettingReference(input: {
    year: number;
    gross: number;
    days: number;
    assumptionsConfirmed: true;
    wage?: AnnualEarnings;
}) {
    const { year, gross, days, wage } = input;
    if (
        input.assumptionsConfirmed !== true ||
        !Number.isInteger(year) ||
        year < 1998 ||
        year > 2000 ||
        !Number.isSafeInteger(days) ||
        days < 1 ||
        days > yearDays(year)
    )
        throw new RangeError('Unsupported historical GYES research scenario');
    const Y = yearDays(year),
        cap = dailyCeiling(year)!;
    const benefit = historicalBenefitContribution({
        kind: 'gyes',
        paymentFrom: `${year}-01-01`,
        paymentTo: `${year}-12-31`,
        gross,
        regimeConfirmed: true,
    });
    if (gross > cap * days) throw new RangeError('Unresolved GYES ceiling');
    if (
        wage &&
        (wage.year !== year ||
            wage.capAlreadyApplied !== true ||
            wage.regular <= 0 ||
            wage.bonus ||
            wage.exempt ||
            Object.keys(wage).some(
                (k) =>
                    ![
                        'year',
                        'regular',
                        'bonus',
                        'exempt',
                        'days',
                        'capAlreadyApplied',
                        'assumedMandateBase',
                        'assumedMandatePeriod',
                    ].includes(k),
            ) ||
            wage.regular > cap * wage.days ||
            days + wage.days > Y)
    )
        throw new RangeError('Unsupported disjoint wage alternative');
    const excluded = wage ? netEarnings(wage) : null;
    const includedDays = days + (excluded?.days ?? 0);
    const eligibleGross = gross + (excluded?.eligibleGross ?? 0);
    if (eligibleGross > cap * includedDays) throw new RangeError('Unresolved combined ceiling');
    // Historical GYES was subject to a special reduction of calculated tax,
    // not a tax-base exemption. Candidate: disregard that reduction under
    // Vhr 15(2); retain the existing, still provisional 15(5) credit convention.
    const taxable = benefit.afterContributions + (excluded?.regularAfterContributions ?? 0);
    const annualised = roundProduct(taxable, Y, includedDays);
    const taxBeforeCredit = progressiveTax(year, annualised),
        credit = annualCredit(year, annualised);
    const annualTax = Math.max(0, taxBeforeCredit - credit),
        tax = roundProduct(annualTax, includedDays, Y);
    const net = taxable - tax;
    if (net < 0) throw new RangeError('Unsupported negative net earnings');
    return {
        year,
        benefit,
        excluded: excluded ? { net: excluded.net, days: excluded.days, valorised: excluded.valorised } : null,
        included: {
            eligibleGross,
            days: includedDays,
            afterContributions: taxable,
            annualised,
            taxBeforeCredit,
            credit,
            annualTax,
            tax,
            net,
            valorised: roundProduct(net, factorThousandths(year), 1000),
        },
    };
}
