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
  /** Present for partial months or explicitly identified sickness benefit. */
  paidPeriod?:{days:number;partialMonthDays:number;sicknessDays:number;amountDays:number};
}
interface Period {start:string;end:string}
function validInterval(start:string,end:string):boolean {
  const a=Date.parse(start),b=Date.parse(end);
  return Number.isFinite(a)&&Number.isFinite(b)&&a<=b&&new Date(a).toISOString().slice(0,10)===start&&
    new Date(b).toISOString().slice(0,10)===end&&start.slice(0,4)===end.slice(0,4);
}

/** Vhr 56(1)–(2), single-year insurance, with independently identified fully
 * recognised non-contributory sickness days. Full paid months use the monthly
 * minimum; other paid days use 1/30. Keep the denominator in thirtieths of HUF
 * for exact arithmetic, rounding only the resulting day count upward. */
export function proportionalPeriodService(start:string,end:string,gross:number,sickness:readonly Period[]=[]):ProportionalServiceTrace|undefined {
  if(!validInterval(start,end)||!Number.isSafeInteger(gross)||gross<=0||gross>1e12)return;
  const year=Number(start.slice(0,4));
  // Tny 39 reaches back to 1997 for the supported 2026 award.
  // The arithmetic accepts an already established base, including 2020.
  // PDF wage-to-base assumptions are guarded separately below.
  if(year<1997||year>2026)return;
  const a=Date.parse(start),b=Date.parse(end),excluded=new Set<number>();
  for(const period of sickness) {
    if(!validInterval(period.start,period.end)||period.start<start||period.end>end)return;
    for(let d=Date.parse(period.start);d<=Date.parse(period.end);d+=DAY) {
      if(excluded.has(d))return; // do not infer ownership of duplicate exclusions
      excluded.add(d);
    }
  }
  let minimumThirtieths=0,months=0,partialMonthDays=0;
  for(let m=new Date(a).getUTCMonth();m<=new Date(b).getUTCMonth();m++) {
    const first=Date.UTC(year,m,1),next=Date.UTC(year,m+1,1);
    let paid=0;
    for(let d=Math.max(first,a);d<Math.min(next,b+DAY);d+=DAY)if(!excluded.has(d))paid++;
    const minimum=minimumWage(new Date(first).toISOString().slice(0,10));
    if(paid===(next-first)/DAY) {minimumThirtieths+=minimum*30;months++;}
    else {minimumThirtieths+=minimum*paid;partialMonthDays+=paid;}
  }
  const insuredDays=(b-a)/DAY+1,paidDays=insuredDays-excluded.size;
  if(!paidDays||!minimumThirtieths)return;
  const denominator=BigInt(minimumThirtieths),numerator=BigInt(gross)*30n;
  const amountPaidDays=numerator>=denominator?paidDays:Number((numerator*BigInt(paidDays)+denominator-1n)/denominator);
  return {gross,minimumWageTotal:minimumThirtieths/30,months,insuredDays,amountDays:amountPaidDays+excluded.size,
    ...(partialMonthDays||excluded.size?{paidPeriod:{days:paidDays,partialMonthDays,sicknessDays:excluded.size,amountDays:amountPaidDays}}:{})};
}

/** Whole-month convenience API; the partial-period calculation is separate. */
export function wholeMonthService(start:string,end:string,gross:number):ProportionalServiceTrace|undefined {
  if(!validInterval(start,end)||new Date(start).getUTCDate()!==1||new Date(Date.parse(end)+DAY).getUTCDate()!==1)return;
  return proportionalPeriodService(start,end,gross);
}

/** PDF assumption: a low regular wage is the pension base and the relationship
 * is subject to Tny 39 (not exempt full-time/training employment). Only exact,
 * unambiguous sickness labels in fully recognised insurance may be added back.
 * Generic unpaid days or other record shapes retain the earlier fallback. */
export function assumedProportionalService(review:RegistryReview,row:PensionRow):ProportionalServiceTrace|undefined {
  const {insurance,earnings}=sourceRecordsForYear(review,row.year);
  const wages=earnings.filter(e=>e.category==='employee'),absences=earnings.filter(e=>e.category==='unpaid');
  if(insurance.length!==1||wages.length!==1||wages.length+absences.length!==earnings.length)return;
  const i=insurance[0]!,e=wages[0]!;
  // From September 2020 the statutory contribution floor may exceed wages
  // (Tbj 27(2), 104(7); Tny 22(1)(h)). No monthly base allocation available.
  if(row.year===2020&&e.end>='2020-09-01')return;
  if(i.category!=='employee'||i.start!==e.start||i.end!==e.end||
    e.start.slice(0,4)!==String(row.year)||e.end>=review.start||e.regular!==row.regular||row.bonus!==0||row.exempt!==0||
    [e.bonus,e.profitShare,e.exemptRegular,e.exemptBonus,e.contributionBase,e.unpaidDays].some(v=>v!==null&&v!==0))return;
  if(absences.some(a=>a.sicknessBenefit!==true||a.unpaidDays!==(Date.parse(a.end)-Date.parse(a.start))/DAY+1||
    [a.regular,a.bonus,a.profitShare,a.exemptRegular,a.exemptBonus,a.contributionBase,a.paidPensionContribution].some(v=>v!==null&&v!==0)))return;
  const trace=proportionalPeriodService(e.start,e.end,row.regular,absences);
  if(!trace||trace.insuredDays!==i.recognisedDays||(trace.paidPeriod?.days??trace.insuredDays)!==row.days||trace.amountDays===trace.insuredDays)return;
  return trace;
}
