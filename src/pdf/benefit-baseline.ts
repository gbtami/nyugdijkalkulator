import {yearDays} from '../historical.js';
import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import {sourceRecordsForYear} from './source-records.js';

export interface GyesBaselineTrace {
  year:number;
  gross:number;
  days:number;
}
const allowed:readonly ReviewCode[]=['conditional-benefit','contribution-base','missing-regular','missing-earnings'];

/** MÁK guide: omit income and divisor days in an isolated full GYES year.
 * Require exact category evidence in both tables and the reported base for a
 * subsequent hypothetical comparison. No inferred payment dates, mixed years,
 * unrecognised benefits, or partially recognised service. */
export function gyesBaseline(review:RegistryReview,entry:AnnualReview):GyesBaselineTrace|undefined {
  const {year,issues}=entry;
  if(year<2021||year>2025||!issues.includes('conditional-benefit')||issues.some(i=>!allowed.includes(i))||
    !review.coverage||review.layoutIssues.length)return;
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  if(insurance.length!==1||earnings.length!==1||entry.insuranceSources.length!==1||entry.sources.length!==1)return;
  const [i]=insurance,[e]=earnings;
  if(!i||!e||[i,e].some(r=>r.category!=='conditional-benefit'||r.benefitKind!=='gyes'||r.start!==`${year}-01-01`||r.end!==`${year}-12-31`))return;
  const days=yearDays(year);
  if(i.recognisedDays!==days||e.end>=review.start||e.contributionBase===null||!Number.isSafeInteger(e.contributionBase)||e.contributionBase<=0||e.contributionBase>1e12||
    [e.regular,e.bonus,e.profitShare,e.exemptRegular,e.exemptBonus,e.unpaidDays].some(v=>v!==null&&v!==0))return;
  return {year,gross:e.contributionBase,days};
}
