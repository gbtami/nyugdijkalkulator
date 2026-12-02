import type {RegistryReview} from './annual-review.js';
import {sourceRecordsForYear} from './source-records.js';

const supported=(year:number)=>year>=1997&&year<=2026&&year!==2020;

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

/** Disjoint-year preparers may rely on the same career-wide service proof
 * as final preparation, but never handle an overlap in their own year.
 * This is only a service diagnostic gate: annual source checks and all
 * applicable overlap-year preparations and confirmations remain mandatory. */
export function disjointYearServiceAvailable(review:RegistryReview,year:number):boolean {
  return !review.serviceIssues.length||(reconciledConcurrentService(review,true,true,true)&&!review.concurrentService!.overlapYears.includes(year));
}
