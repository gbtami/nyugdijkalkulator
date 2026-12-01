import {dailyCeiling,employeeRate} from '../historical.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import {divisorDraft} from './divisor-draft.js';
import {sourceRecordsForYear} from './source-records.js';
import {ordinaryRegimeForYear} from '../ordinary-insured-contributions.js';

const allowedIssues:readonly ReviewCode[]=['insured-income-regime','contribution-base','missing-earnings','partial-document-year','unpaid-unmatched'];
const supported=(year:number)=>year>=1997&&year<=2026&&year!==2020;
const zero=(v:number|null)=>v===null||v===0;
const positive=(v:number|null):v is number=>v!==null&&Number.isSafeInteger(v)&&v>0&&v<=1e12;
const category=(v:string|undefined)=>v==='employee'||v==='company-member'||v==='primary-company-member'||v==='contractor';
export interface ConcurrentBaselineTrace {
  reportedRegular:number;
  reportedBase:number;
  mandateBase:number;
  rate:number;
  insuredDays:number;
  concurrentDays:number;
  excludedDays:number;
  ceiling?:{dailyLimit:number;days:number;amount:number};
}

// Only opt in to 2020 geometry for distinct wage/EKHO insurance. The
// ordinary concurrent adapter still excludes the 2020 contribution transition.
function hasEkhoInsuranceOverlap(review:RegistryReview,year:number):boolean {
  const {insurance}=sourceRecordsForYear(review,year);
  return insurance.some(i=>i.category==='ekho'&&i.ekhoEvidence&&insurance.some(w=>w.category==='employee'&&i.start<=w.end&&w.start<=i.end));
}

// Only the mixed preparer and its final service gate opt in to distinct
// 2020 mixed-category geometry. This does not certify the deduction timing.
function hasMixedInsuranceOverlap2020(review:RegistryReview):boolean {
  const {insurance,earnings}=sourceRecordsForYear(review,2020);
  const families=['contractor','ekho','casual-employment'];
  return families.filter(f=>earnings.some(e=>e.category===f)).length>=2&&insurance.some(i=>
    (i.category==='employee'||families.includes(i.category??''))&&insurance.some(j=>i.category!==j.category&&
      (j.category==='employee'||families.includes(j.category??''))&&i.start<=j.end&&j.start<=i.end));
}
/** This verifies the service statement, not amount-specific service time.
 * Every overlapping year must separately pass its applicable preparation rule
 * before a result is released. Historical geometry is opt-in and does not
 * establish earnings eligibility. Manual review keeps its original flags. */
export function reconciledConcurrentService(review:RegistryReview,allowHistoricalMandate=false,allowEkho2020=false,allowMixed2020=false):boolean {
  const proof=review.concurrentService;
  return !!proof&&!!review.coverage&&!review.layoutIssues.length&&
    review.serviceIssues.includes('overlapping-insurance')&&
    review.serviceIssues.every(i=>i==='overlapping-insurance'||i==='service-mismatch')&&
    proof.uniqueDays===review.recognisedDays&&proof.overlapYears.length>0&&proof.overlapYears.every(y=>supported(y)||(allowHistoricalMandate&&y>=1988&&y<=1996)||(y===2020&&((allowEkho2020&&hasEkhoInsuranceOverlap(review,y))||(allowMixed2020&&hasMixedInsuranceOverlap2020(review)))));
}

/** Distinct category relationships only, all money accounted for.
 * Reuse the conservative divisor draft for owner association and day counting.
 * No assumed identity for same-family records, no missing-pay inference,
 * only supported employee sickness outside simultaneous relationships,
 * no ambiguous absence or 2020 regime transition. Capped years require
 * fully paid periods and an unchanged aggregate within one shared ceiling. */
export function concurrentBaseline(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:ConcurrentBaselineTrace}|undefined {
  const {year,issues}=entry;
  if(!supported(year)||!reconciledConcurrentService(review)||!review.concurrentService!.overlapYears.includes(year)||
    issues.some(i=>!allowedIssues.includes(i)))return;
  return matchedOrdinaryBaseline(review,entry,false);
}

/** Disjoint, fully paid wage and insured mandate records only. The existing
 * aggregate cap and divisor assumptions are unchanged; no payment dates inferred. */
export function sequentialWageMandateBaseline(review:RegistryReview,entry:AnnualReview) {
  const {year,issues}=entry;
  if(year<1997||year>2012||year===2010||issues.some(i=>!allowedIssues.includes(i))||
    review.concurrentService?.overlapYears.includes(year))return;
  const regime=ordinaryRegimeForYear(year,'standard-insured-mandate');
  if(regime?.from!==`${year}-01-01`||regime.to!==`${year}-12-31`)return;
  return matchedOrdinaryBaseline(review,entry,true);
}

function matchedOrdinaryBaseline(review:RegistryReview,entry:AnnualReview,sequential:boolean):{row:PensionRow;trace:ConcurrentBaselineTrace}|undefined {
  const {year}=entry;
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  if(!insurance.length||insurance.length!==entry.insuranceSources.length||!earnings.length||earnings.length!==entry.sources.length||
    insurance.some(r=>!category(r.category)))return;
  const draft=divisorDraft(review,year);
  if(!draft||(sequential?draft.concurrentDays!==0:!draft.concurrentDays))return;
  if(sequential&&([...insurance,...earnings].some(r=>r.category!=='employee'&&r.category!=='contractor')||
    !insurance.some(r=>r.category==='employee')||!insurance.some(r=>r.category==='contractor')))return;
  const dailyLimit=dailyCeiling(year);
  // Only fully paid periods in capped years: ceiling days and divisor days
  // are not generally interchangeable. Never infer a missing cap allocation.
  if(dailyLimit!==null&&(draft.excludedDays||earnings.some(r=>r.category==='unpaid')))return;
  let reportedRegular=0,reportedBase=0,mandateBase=0;
  for(const r of earnings) {
    if(r.category==='unpaid')continue; // divisorDraft already checks all absence fields and owner.
    if(!category(r.category)||![r.bonus,r.profitShare,r.exemptRegular,r.exemptBonus,r.unpaidDays].every(zero))return;
    if(r.category==='employee') {
      if(!positive(r.regular)||!zero(r.contributionBase))return;
      reportedRegular+=r.regular;
    } else {
      if(!positive(r.contributionBase)||!zero(r.regular))return;
      const regime=ordinaryRegimeForYear(year,year>=2021?'standard-unified-insured':r.category==='contractor'?'standard-insured-mandate':'standard-entrepreneur');
      if(dailyLimit===null&&(!regime||regime.from!==`${year}-01-01`||regime.to!==`${year}-12-31`||
        regime.rateTenths!==(year<=2019&&r.category==='contractor'?170:employeeRate(year)*10)))return;
      reportedBase+=r.contributionBase;
      if(r.category==='contractor')mandateBase+=r.contributionBase;
    }
  }
  const regular=reportedRegular+reportedBase;
  if(!positive(regular)||(sequential&&(!reportedRegular||!mandateBase)))return;
  const ceiling=dailyLimit===null?undefined:{dailyLimit,days:draft.insuredDays,amount:dailyLimit*draft.insuredDays};
  if(ceiling&&regular>ceiling.amount)return;
  return {row:{year,regular,bonus:0,exempt:0,days:draft.days,...(ceiling?{capAlreadyApplied:true}:{})},trace:{reportedRegular,reportedBase,mandateBase,rate:employeeRate(year),insuredDays:draft.insuredDays,concurrentDays:draft.concurrentDays,excludedDays:draft.excludedDays,...(ceiling?{ceiling}:{})}};
}
