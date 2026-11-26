import {minimumWage} from '../historical.js';
import type {PensionRow} from '../pension.js';
import type {RegistryReview} from './annual-review.js';
import {sourceRecordsForYear} from './source-records.js';

const DAY=86400000;
export interface ProportionalServiceTrace {
  gross:number;
  minimumWageTotal:number;
  months:number;
  insuredDays:number;
  amountDays:number;
}

/** Vhr 56(1)–(2), whole-month, single-year, fully paid scenario only.
 * The caller must establish the category and eligible contribution base. */
export function wholeMonthService(start:string,end:string,gross:number):ProportionalServiceTrace|undefined {
  const a=Date.parse(start),b=Date.parse(end);
  if(!Number.isFinite(a)||!Number.isFinite(b)||a>b||new Date(a).toISOString().slice(0,10)!==start||
    new Date(b).toISOString().slice(0,10)!==end||start.slice(0,4)!==end.slice(0,4)||
    new Date(a).getUTCDate()!==1||new Date(b+DAY).getUTCDate()!==1||
    !Number.isSafeInteger(gross)||gross<=0||gross>1e12)return;
  const year=Number(start.slice(0,4));
  if(year<2017||year>2026||year===2020)return;
  let minimumWageTotal=0,months=0;
  for(let m=new Date(a).getUTCMonth();m<=new Date(b).getUTCMonth();m++) {
    minimumWageTotal+=minimumWage(new Date(Date.UTC(year,m,1)).toISOString().slice(0,10));months++;
  }
  const insuredDays=(b-a)/DAY+1;
  // Exact integer ceiling; do not round the ratio or treat a month as 30 days.
  const amountDays=gross>=minimumWageTotal?insuredDays:Number((BigInt(gross)*BigInt(insuredDays)+BigInt(minimumWageTotal)-1n)/BigInt(minimumWageTotal));
  return {gross,minimumWageTotal,months,insuredDays,amountDays};
}

/** PDF assumption: a low regular wage is the pension base and the relationship
 * is subject to Tny 39 (not exempt full-time/training employment). No proof of
 * working hours is inferred. No reduction for other record shapes. */
export function assumedProportionalService(review:RegistryReview,row:PensionRow):ProportionalServiceTrace|undefined {
  const {insurance,earnings}=sourceRecordsForYear(review,row.year);
  if(insurance.length!==1||earnings.length!==1)return;
  const i=insurance[0]!,e=earnings[0]!;
  if(i.category!=='employee'||e.category!=='employee'||i.start!==e.start||i.end!==e.end||
    e.start.slice(0,4)!==String(row.year)||e.end>=review.start||e.regular!==row.regular||row.bonus!==0||row.exempt!==0||
    [e.bonus,e.profitShare,e.exemptRegular,e.exemptBonus,e.contributionBase,e.unpaidDays].some(v=>v!==null&&v!==0))return;
  const trace=wholeMonthService(e.start,e.end,row.regular);
  if(!trace||trace.insuredDays!==i.recognisedDays||trace.insuredDays!==row.days||trace.amountDays===trace.insuredDays)return;
  return trace;
}
