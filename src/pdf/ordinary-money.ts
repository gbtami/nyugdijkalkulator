import type {CalendarInterval} from '../divisor-days.js';
import {earlyAggregateCeiling} from './early-baseline.js';
import {dailyCeiling,minimumWage,yearDays} from '../historical.js';
import type {EarningsRow} from './registry-layout.js';
import {emptyOrZero,positiveMoney,withinCalendarYear} from './preparation-evidence.js';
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
  const early=year>=1988&&year<=1991,ordinaryLater=year>=1992&&year<=2026;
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
 * a cap. The caller must establish disjoint ordinary coverage, all earnings and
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

/** Conservative 1992–93 screen for one matched ordinary wage row. Reuse the
 * existing complete-month/daily aggregate reference, but also require the
 * entire gross to fit in EACH possible capped payment bucket. Thus unknown
 * allocation across months or across the March boundary cannot change the
 * accepted amount. Partial capped months remain unsupported. Count-only days
 * are usable only in a homogeneous uncapped or daily interval. */
export function ordinaryTransitionCeiling(year:1992|1993,period:CalendarInterval,exactAbsences:readonly CalendarInterval[],countOnlyDays:number,gross:number) {
  const march=`${year}-03-01`,DAY=86400000;
  if(!withinCalendarYear(period,year)||!positiveMoney(gross)||!Number.isSafeInteger(countOnlyDays)||countOnlyDays<0||
    exactAbsences.some(a=>!withinCalendarYear(a,year)||a.start<period.start||a.end>period.end)||countOnlyDays&&exactAbsences.length)return;
  const paid=new Set<number>();
  for(let d=Date.parse(period.start);d<=Date.parse(period.end);d+=DAY)paid.add(d);
  for(const a of exactAbsences)for(let d=Date.parse(a.start);d<=Date.parse(a.end);d+=DAY)if(!paid.delete(d))return;
  if(countOnlyDays>=paid.size)return;
  if(countOnlyDays) {
    // No invented dates: the count is sufficient only inside one regime.
    if(year===1992&&period.end<march)return {ceiling:null,cappedPeriodMonths:0,dailyPeriodDays:0,allocationSafeCeiling:null,withinCeiling:true};
    if(year!==1993||period.start<march)return;
    const dailyPeriodDays=paid.size-countOnlyDays,ceiling=2500*dailyPeriodDays;
    return {ceiling,cappedPeriodMonths:0,dailyPeriodDays,allocationSafeCeiling:ceiling,withinCeiling:gross<=ceiling};
  }
  if(!paid.size)return;
  const limit=earlyAggregateCeiling(year,paid);
  if(!limit)return;
  const buckets=[...(limit.cappedPeriodMonths?[75000]:[]),...(limit.dailyPeriodDays?[2500*limit.dailyPeriodDays]:[])];
  const allocationSafeCeiling=buckets.length?Math.min(...buckets):null;
  return {...limit,allocationSafeCeiling,withinCeiling:allocationSafeCeiling===null||gross<=allocationSafeCeiling};
}

/** The September 2020 floor is monthly, not annual. For one month the
 * reconciled non-contributory day count establishes the ordinary reference
 * (Tbj 27(2)); regular pay alone can establish that no uplift is needed.
 * Across months, do not allocate aggregate money or calculate a floor.
 * A high aggregate is only a plausibility screen for an explicit no-uplift
 * assumption, not evidence that every month's floor was met. */
export function ordinaryModernFloor(period:CalendarInterval,paidDays:number,regular:number,fullService:boolean) {
  const year=Number(period.start.slice(0,4));
  if(year<2020||year>2026||!withinCalendarYear(period,year)||!positiveMoney(regular)||
    !Number.isSafeInteger(paidDays)||paidDays<1||paidDays>(Date.parse(period.end)-Date.parse(period.start))/86400000+1)return;
  if(period.end<'2020-09-01')return {mode:'pre-floor' as const};
  if(period.start.slice(0,7)===period.end.slice(0,7)) {
    // The full-month branch also makes this reusable outside absence preparation.
    const monthStart=period.start.slice(0,7)+'-01';
    const monthDays=new Date(Date.UTC(year,Number(period.start.slice(5,7)),0)).getUTCDate();
    const floor=minimumWage(monthStart)*(paidDays===monthDays?30:paidDays)/100;
    if(regular<floor)return;
    return {mode:'single-month-no-uplift' as const,floor};
  }
  if(fullService)return {mode:'assumed-no-monthly-uplift' as const};
}
