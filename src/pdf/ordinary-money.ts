import {dailyCeiling,yearDays} from '../historical.js';
import type {EarningsRow} from './registry-layout.js';
import {emptyOrZero,positiveMoney} from './preparation-evidence.js';
import {accountMonetaryCells,monetaryFields,type MonetaryDecision} from './preparation-contracts.js';
const yearOf=(s:string)=>Number(s.slice(0,4));
// Phase 82: the two explicitly contribution-liable tax-exempt columns
// share one pension-netting component for ordinary 1988–90 wages. A
// standalone award is not evidence of additional paid calendar days.
export const supportedExemptBonus=(year:number,r:EarningsRow)=>year>=1988&&year<=1990&&r.category==='employee'&&
  r.regular!==null&&Number.isSafeInteger(r.regular)&&r.regular>0&&
  r.exemptBonus!==null&&Number.isSafeInteger(r.exemptBonus)&&r.exemptBonus>0;
export const unresolvedExemptBonus=(year:number,r:EarningsRow)=>r.exemptBonus!==null&&r.exemptBonus!==0&&!supportedExemptBonus(year,r);
export const exemptGross=(year:number,r:EarningsRow)=>(r.exemptRegular??0)+(supportedExemptBonus(year,r)?r.exemptBonus!:0);
// MÁK groups taxable year-end profit sharing with nonregular earnings.
// Restrict this source-column assumption to ordinary wages before the ceiling.
export const supportedProfitShare=(year:number,r:EarningsRow)=>year>=1988&&year<=1991&&yearOf(r.start)===year&&yearOf(r.end)===year&&r.category==='employee'&&
  r.regular!==null&&Number.isSafeInteger(r.regular)&&r.regular>0&&
  r.profitShare!==null&&Number.isSafeInteger(r.profitShare)&&r.profitShare>0;
export const unresolvedProfitShare=(year:number,r:EarningsRow)=>r.profitShare!==null&&r.profitShare!==0&&!supportedProfitShare(year,r);
export const bonusGross=(year:number,r:EarningsRow)=>(r.bonus??0)+(supportedProfitShare(year,r)?r.profitShare!:0);

/** Ordinary gross-cell accounting after the caller establishes record ownership
 * and eligible dates. The daily-ceiling regime consumes the same gross
 * components; the ceiling check is independent of the ledger. */
export function ordinaryGrossAccounting(year:number,wage:EarningsRow,absences:readonly EarningsRow[]) {
  const early=year>=1988&&year<=1991,ordinaryLater=year>=1994&&year<=2019;
  if((!early&&!ordinaryLater)||wage.category!=='employee'||!positiveMoney(wage.regular)||!emptyOrZero(wage.contributionBase)||
    unresolvedProfitShare(year,wage)||unresolvedExemptBonus(year,wage)||
    (year>1990&&!emptyOrZero(wage.exemptRegular))||absences.some(a=>monetaryFields.some(f=>!emptyOrZero(a[f]))))return;
  const rows=[wage,...absences];
  const decisions:MonetaryDecision[]=rows.flatMap(r=>monetaryFields.map(field=>({
    source:{table:'earnings',page:r.page,serial:r.serial,field},
    role:r[field]===null?'absent':r[field]===0?'zero':field==='regular'?'regular':field==='bonus'||field==='profitShare'?'bonus':
      field==='exemptRegular'||field==='exemptBonus'?'exempt':'corroborating',
    reason:r[field]===null?'Irrelevant blank field in matched ordinary source':r[field]===0?'Explicit zero':
      field==='paidPensionContribution'?'Reported contribution is not an additional earning or statutory deduction':
      field==='profitShare'?'Historical taxable nonregular source-column assumption':
      field==='exemptRegular'||field==='exemptBonus'?'Historical explicitly tax-exempt contribution-liable source column':'Reported ordinary earnings component'
  })));
  const ledger=accountMonetaryCells(rows,decisions);
  return ledger.status==='complete'?ledger:undefined;
}

/** Conditional ordinary annual ceiling check, not an allocation of gross above
 * a cap. The caller must establish one ordinary relationship, all earnings and
 * non-contributory days. Under that assumption, use the number of contributing
 * calendar days independently of divisor and service computations. */
export function ordinaryDailyCeiling(year:number,calendarDays:number,nonContributoryDays:number,gross:number) {
  if(!Number.isInteger(year)||year<1994||year>2012||!Number.isInteger(calendarDays)||calendarDays<1||calendarDays>yearDays(year)||
    !Number.isInteger(nonContributoryDays)||nonContributoryDays<0||nonContributoryDays>=calendarDays||!positiveMoney(gross))return;
  const dailyLimit=dailyCeiling(year);
  if(dailyLimit===null)return;
  const ceilingDays=calendarDays-nonContributoryDays,ceiling=dailyLimit*ceilingDays;
  return {dailyLimit,ceilingDays,ceiling,withinCeiling:gross<=ceiling};
}
