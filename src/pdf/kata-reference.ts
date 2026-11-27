import {proportionalPeriodService} from './proportional-service.js';

// Research reference only. Never infer a tax regime, tier or paid month from
// a generic entrepreneur record or the amount alone. See docs/KATA.md.
const monthlyBases = [
  ['2013-01',81300,null],
  ['2014-01',81300,136250],
  ['2017-01',90000,150000],
  ['2018-01',94400,158400],
  ['2019-07',98100,164000],
  ['2020-07',102000,170000],
  ['2022-01',108000,179000],
  ['2022-09',108000,null],
] as const;

/** A published monthly benefit-base reference, not a payroll calculation. */
export function kataMonthlyReference(year:number,month:number,tier:'standard'|'higher'):number|undefined {
  if(!Number.isInteger(year)||year<2013||year>2026||!Number.isInteger(month)||month<1||month>12||!['standard','higher'].includes(tier))return;
  const key=`${year}-${String(month).padStart(2,'0')}`;
  const row=[...monthlyBases].reverse().find(([start])=>start<=key);
  return row?.[tier==='standard'?1:2]??undefined;
}

/** Diagnostic only: a full calendar year with a known, unchanged tier and
 * every month recognised. No inference of eligibility or actual payments.
 * Do not use for the 2022 higher-tier transition or partial years. */
export function kataFullYearReference(year:number,tier:'standard'|'higher') {
  let gross=0;
  for(let m=1;m<=12;m++) {
    const base=kataMonthlyReference(year,m,tier);
    if(base===undefined)return;
    gross+=base;
  }
  return proportionalPeriodService(`${year}-01-01`,`${year}-12-31`,gross);
}
