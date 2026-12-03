import {yearDays} from './historical.js';
import {annualCredit,progressiveTax} from './net-earnings.js';
import {roundProduct} from './rounding.js';
import {factorThousandths} from './valorisation-2026.js';

/** Research-only interpretation of Vhr 17(2), not an AnnualEarnings row.
 * Assume already contribution-reduced, entirely taxable regular income, no
 * other income, and twelve 30-day months for the annual tax reference.
 * Scale back over the same recognised service period (including fractional
 * months). Exact treatment of a full calendar year and rounding remain
 * unverified. Neither membership days nor divisor days set the tax period.
 * Do not use for deemed/exempt income, bonus or mixed relationship years. */
export function historicalCooperativeTaxReference(input:{
  year:number;membershipDays:number;recognisedDays:number;divisorDays:number;
  taxableAfterContributions:number;taxPeriodModel:'thirty-day-proportional';
}) {
  const {year,membershipDays,recognisedDays,divisorDays,taxableAfterContributions:taxable}=input;
  if(!Number.isInteger(year)||year<1988||year>1992||input.taxPeriodModel!=='thirty-day-proportional')
    throw new RangeError('Unsupported cooperative tax research model');
  const Y=yearDays(year);
  // Deliberately restricted to divisor days within recognised service;
  // this is not a universal rule for all cooperative relationship shapes.
  if(![membershipDays,recognisedDays,divisorDays].every(Number.isSafeInteger)||
    membershipDays<1||membershipDays>Y||recognisedDays<1||recognisedDays>membershipDays||
    divisorDays<1||divisorDays>recognisedDays)throw new RangeError('Invalid cooperative day evidence');
  if(!Number.isSafeInteger(taxable)||taxable<0||taxable>1e12)throw new RangeError('Invalid taxable amount');
  const annualised=roundProduct(taxable,360,recognisedDays);
  const taxBase=Math.max(0,annualised-(year<=1990?12000:0));
  const taxBeforeCredit=progressiveTax(year,taxBase),credit=annualCredit(year,annualised);
  const annualTax=Math.max(0,taxBeforeCredit-credit);
  const tax=roundProduct(annualTax,recognisedDays,360),net=taxable-tax;
  if(net<0)throw new RangeError('Unsupported negative cooperative net');
  return {year,membershipDays,recognisedDays,divisorDays,taxPeriodDays:recognisedDays,
    taxReferenceDays:360,annualised,taxBase,taxBeforeCredit,credit,annualTax,tax,net,
    valorised:roundProduct(net,factorThousandths(year),1000)};
}
