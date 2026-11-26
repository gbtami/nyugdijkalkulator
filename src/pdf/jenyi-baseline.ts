import {reconciledConcurrentService} from './concurrent-baseline.js';
import {earlyAggregateCeiling} from './early-baseline.js';
import {dailyCeiling,employeeRate} from '../historical.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import {sourceRecordsForYear} from './source-records.js';

const DAY=86400000;
const allowedIssues:readonly ReviewCode[]=['insured-income-regime','missing-earnings','partial-document-year','early-ceiling'];
export interface JenyiBaselineTrace {
  sources:readonly {page:number;serial:number;start:string;end:string;regular:number;bonus:number|null;category:string}[];
  dailyLimit:number|null;
  earlyLimit?:{cappedPeriodMonths:number;dailyPeriodDays:number;uncappedEarnings:number};
  ceiling:number;
  rate:number;
}

/** A record-only simplified scenario, not proof of primary occupation or
 * actual contributions. JENYI is a reporting form, not a payroll regime.
 * Require complete, disjoint salary-shaped records and employee insurance. */
export function jenyiBaseline(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:JenyiBaselineTrace}|undefined {
  const {year,issues}=entry;
  if(year<1992||year>1996||!issues.includes('insured-income-regime')||issues.some(i=>!allowedIssues.includes(i)))return;
  if(!review.coverage||review.layoutIssues.length||(review.serviceIssues.length&&!reconciledConcurrentService(review)))return;
  const {earnings,insurance}=sourceRecordsForYear(review,year);
  if(!earnings.length||earnings.length!==entry.sources.length||!insurance.length||insurance.length!==entry.insuranceSources.length)return;
  const from=Date.UTC(year,0,1),until=Math.min(Date.UTC(year+1,0,1),Date.parse(review.start));
  const insured=new Set<number>(),paid=new Set<number>();
  for(const r of insurance) {
    const a=Date.parse(r.start),b=Date.parse(r.end);
    if(r.category!=='employee'||!Number.isFinite(a)||!Number.isFinite(b)||b<a||r.recognisedDays!==(b-a)/DAY+1)return;
    for(let d=Math.max(a,from);d<=Math.min(b,until-DAY);d+=DAY) {
      if(insured.has(d))return;
      insured.add(d);
    }
  }
  const amount=(n:number|null):n is number=>n!==null&&Number.isSafeInteger(n)&&n>=0&&n<=1e12;
  let regular=0,bonus=0,uncappedEarnings=0;
  const march=Date.UTC(1992,2,1);
  const sources:JenyiBaselineTrace['sources'][number][]=[];
  for(const r of earnings) {
    const a=Date.parse(r.start),b=Date.parse(r.end);
    const uncapped=year===1992&&r.category==='employee'&&b<march;
    const jenyi=r.category==='mixed-insured'&&(year!==1992||a>=march);
    if((!uncapped&&!jenyi)||!Number.isFinite(a)||!Number.isFinite(b)||a<from||b>=until||b<a||
      !amount(r.regular)||(r.bonus!==null&&!amount(r.bonus))||!(r.regular+(r.bonus??0))||
      [r.contributionBase,r.profitShare,r.exemptRegular,r.exemptBonus,r.unpaidDays].some(v=>v!==null&&v!==0))return;
    for(let d=a;d<=b;d+=DAY) {
      if(!insured.has(d)||paid.has(d))return;
      paid.add(d);
    }
    regular+=r.regular;bonus+=r.bonus??0;
    if(uncapped)uncappedEarnings+=r.regular+(r.bonus??0);
    sources.push({page:r.page,serial:r.serial,start:r.start,end:r.end,regular:r.regular,bonus:r.bonus,category:uncapped?'employee':'mixed-insured'});
  }
  if(!paid.size||paid.size!==insured.size||regular>1e12||bonus>1e12||!sources.some(s=>s.category==='mixed-insured'))return;
  const early=year===1992||year===1993?earlyAggregateCeiling(year,paid):undefined;
  const dailyLimit=year<=1993?null:dailyCeiling(year);
  const ceiling=year<=1993?early?.ceiling:dailyLimit===null?null:dailyLimit*paid.size;
  if(ceiling===null||ceiling===undefined)return;
  // Preserve the reported regular/bonus split. Do not allocate an excess
  // between them, infer missed pay periods or reconstruct actual deductions.
  if(regular+bonus-uncappedEarnings>ceiling)return;
  return {row:{year,regular,bonus,exempt:0,days:paid.size,capAlreadyApplied:true},
    trace:{sources,dailyLimit,ceiling,rate:employeeRate(year),...(early?{earlyLimit:{cappedPeriodMonths:early.cappedPeriodMonths,dailyPeriodDays:early.dailyPeriodDays,uncappedEarnings}}:{})}};
}
