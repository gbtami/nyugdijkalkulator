import {reconciledConcurrentService} from './concurrent-baseline.js';
import {dailyCeiling,employeeRate} from '../historical.js';
import {assumed2020H1MandateRateTenths,ordinaryRegimeForYear, type OrdinaryIncomeKind} from '../ordinary-insured-contributions.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import type {CategoryHint} from './registry-layout.js';
import {sourceRecordsForYear} from './source-records.js';

const DAY=86400000;
const supported=(category:CategoryHint|undefined)=>category==='company-member'||category==='primary-company-member'||category==='contractor';
const allowedIssues:readonly ReviewCode[]=['insured-income-regime','contribution-base','missing-earnings','partial-document-year'];
export interface ReportedBaseTrace {
  reportedBase:number;
  rate:number;
  sources:readonly {page:number;serial:number;category:CategoryHint|undefined;base:number;start:string;end:string;standardRate:number|null}[];
}

/** A simplified scenario for a positive, unmixed reported pension base in
 * the uncapped era. Historical standard
 * nonemployee rates are informational; the baseline uses the ordinary
 * annual rate explicitly. Regular is the engine's taxable annual input bucket,
 * not a reclassification of the source as wages. No actual contribution or
 * payment-date reconstruction, and no inferred reviewed regime confirmation. */
export function reportedBaseBaseline(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:ReportedBaseTrace}|undefined {
  const {year,issues}=entry;
  // The simplified annual scenario is not a verified historical regime.
  // Exclude capped years and generic sole-proprietor labels.
  if(year<2013||year>2026||!issues.includes('contribution-base')||issues.some(i=>!allowedIssues.includes(i)))return;
  if(dailyCeiling(year)!==null)return;
  if(!review.coverage||review.layoutIssues.length||(review.serviceIssues.length&&!reconciledConcurrentService(review)))return;
  const {earnings,insurance}=sourceRecordsForYear(review,year);
  if(!earnings.length||earnings.length!==entry.sources.length||!insurance.length||insurance.length!==entry.insuranceSources.length)return;
  const rangeStart=Date.UTC(year,0,1),rangeEnd=Math.min(Date.UTC(year+1,0,1),Date.parse(review.start));
  const insured=new Map<number,CategoryHint>();
  for(const r of insurance) {
    if(!supported(r.category))return;
    const a=Date.parse(r.start),b=Date.parse(r.end);
    if(!Number.isFinite(a)||!Number.isFinite(b)||b<a||r.recognisedDays!==(b-a)/DAY+1)return;
    for(let d=Math.max(a,rangeStart);d<=Math.min(b,rangeEnd-DAY);d+=DAY) {
      if(insured.has(d))return;
      insured.set(d,r.category!);
    }
  }
  const paid=new Set<number>();
  let reportedBase=0;
  const sources:ReportedBaseTrace['sources'][number][]=[];
  for(const r of earnings) {
    if(!supported(r.category)||r.contributionBase===null||!Number.isSafeInteger(r.contributionBase)||r.contributionBase<=0||r.contributionBase>1e12||
      [r.regular,r.bonus,r.profitShare,r.exemptRegular,r.exemptBonus,r.unpaidDays].some(v=>v!==null&&v!==0))return;
    const a=Date.parse(r.start),b=Date.parse(r.end);
    if(!Number.isFinite(a)||!Number.isFinite(b)||a<rangeStart||b>=rangeEnd||b<a)return;
    let standardRate:number|null;
    if(year===2020) {
      // Record dates are not payment dates. For a straddling mandate the
      // annual base is usable, but its allocation is unknown. Never prorate.
      standardRate=r.category!=='contractor'?18.5:
        r.end<'2020-07-01'?assumed2020H1MandateRateTenths/10:r.start>='2020-07-01'?18.5:null;
    } else {
      const kind:OrdinaryIncomeKind=year>=2021?'standard-unified-insured':r.category==='contractor'?'standard-insured-mandate':'standard-entrepreneur';
      const regime=ordinaryRegimeForYear(year,kind);
      if(!regime||regime.from!==`${year}-01-01`||regime.to!==`${year}-12-31`||
        (year>=2021&&regime.rateTenths!==employeeRate(year)*10))return;
      standardRate=regime.rateTenths/10;
    }
    for(let d=a;d<=b;d+=DAY) {
      const category=insured.get(d);
      if(paid.has(d)||!(category===r.category||(r.category==='primary-company-member'&&category==='company-member')))return;
      paid.add(d);
    }
    reportedBase+=r.contributionBase;
    sources.push({page:r.page,serial:r.serial,category:r.category,base:r.contributionBase,start:r.start,end:r.end,standardRate});
  }
  // Every recognised insurance day must be accounted for. A missing record
  // or unmatched period is not presumed to have zero income.
  if(!paid.size||paid.size!==insured.size||reportedBase>1e12)return;
  return {row:{year,regular:reportedBase,bonus:0,exempt:0,days:paid.size},trace:{reportedBase,rate:employeeRate(year),sources}};
}
