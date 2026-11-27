import {yearDays} from './historical.js';
import {factorThousandths} from './valorisation-2026.js';
import {roundProduct} from './rounding.js';
import type {calculatePension} from './pension.js';

type Calculation=ReturnType<typeof calculatePension>;
export interface BenefitUpperBoundYear {
  year:number;
  /** Complete included annual eligible gross upper bound, INCLUDING wages.
   * Null means no defensible bound. Never substitute a partial reported base. */
  grossUpper:number|null;
  /** Additional, disjoint divisor days in the hypothetical included year. */
  additionalDays:number;
}

/** Research diagnostic, not legal grouping or an included net estimate.
 * Assumes no other annual income/day changes, no supplementation, fixed
 * service, payment-year mapping and complete gross/day upper-bound evidence. */
export function benefitUpperBounds(base:Calculation,years:readonly BenefitUpperBoundYear[]) {
  if(!years.length||base.actualDays!==base.days||base.days<base.requiredDays||base.pre1988.length||!Number.isSafeInteger(base.total)||base.total<0||!Number.isSafeInteger(base.days)||base.days<1)
    throw new RangeError('Unsupported benefit upper-bound baseline');
  const seen=new Set<number>();
  function compare(increment:number,days:number) {
    const total=base.total+increment,divisor=base.days+days;
    if(!Number.isSafeInteger(total)||total<0||!Number.isSafeInteger(divisor))throw new RangeError('Unsafe benefit bound');
    const left=BigInt(increment)*BigInt(base.days),right=BigInt(base.total)*BigInt(days);
    return {increment,additionalDays:days,monthlyUpper:roundProduct(total,365,divisor*12),
      status:left<=right?'cannot-improve' as const:'inconclusive' as const};
  }
  const annual=years.map(row=>{
    const {year,grossUpper,additionalDays}=row;
    const excluded=base.annual.find(a=>a.year===year);
    if(seen.has(year)||year>2025||!Number.isSafeInteger(additionalDays)||additionalDays<1||additionalDays+(excluded?.days??0)>yearDays(year)||
      (grossUpper!==null&&(!Number.isSafeInteger(grossUpper)||grossUpper<=0||grossUpper>2e12||grossUpper<(excluded?.eligibleGross??0))))throw new RangeError('Invalid annual benefit upper bound');
    seen.add(year);
    if(grossUpper===null)return {...row,bound:null};
    const valorisedUpper=roundProduct(grossUpper,factorThousandths(year),1000);
    const increment=valorisedUpper-(excluded?.valorised??0);
    if(increment<0)throw new RangeError('Upper bound below excluded earnings');
    return {...row,bound:{valorisedUpper,...compare(increment,additionalDays)}};
  }).sort((a,b)=>a.year-b.year);
  // All years together, not a search for the best subset. Unknown years
  // prevent an aggregate conclusion even if every known year fails the test.
  const all=annual.every(a=>a.bound!==null)?compare(annual.reduce((n,a)=>n+a.bound!.increment,0),annual.reduce((n,a)=>n+a.additionalDays,0)):null;
  return {baselineMonthly:base.monthly,annual,all};
}
