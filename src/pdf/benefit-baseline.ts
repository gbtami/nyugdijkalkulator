import type {IsolatedBenefitKind} from '../benefit-netting.js';
import {yearDays} from '../historical.js';
import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import {sourceRecordsForYear} from './source-records.js';

export interface BenefitBaselineTrace {
  kind:IsolatedBenefitKind;
  year:number;
  gross:number;
  days:number;
}
const allowed:readonly ReviewCode[]=['conditional-benefit','contribution-base','missing-regular','missing-earnings'];

/** MÁK guide: omit income and divisor days in an isolated supported benefit year.
 * Require exact category evidence in both tables and the reported base for a
 * subsequent hypothetical comparison. No inferred payment dates, mixed years,
 * unrecognised benefits, or partially recognised service. */
export function benefitBaseline(review:RegistryReview,entry:AnnualReview):BenefitBaselineTrace|undefined {
  const {year,issues}=entry;
  if(year<2021||year>2025||!issues.includes('conditional-benefit')||issues.some(i=>!allowed.includes(i))||
    !review.coverage||review.layoutIssues.length)return;
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  if(insurance.length!==1||earnings.length!==1||entry.insuranceSources.length!==1||entry.sources.length!==1)return;
  const [i]=insurance,[e]=earnings;
  if(!i||!e||!i.benefitKind||i.benefitKind!==e.benefitKind||[i,e].some(r=>r.category!=='conditional-benefit')||i.start!==e.start||i.end!==e.end||!i.start.startsWith(`${year}-`)||!i.end.startsWith(`${year}-`))return;
  const kind=i.benefitKind;
  if(kind==='gyed'&&year>=2025)return;
  const days=(Date.parse(i.end)-Date.parse(i.start))/86400000+1;
  if(!Number.isSafeInteger(days)||days<1||(kind==='jobseekerAllowance'?days>90:days!==yearDays(year)))return;
  if(i.recognisedDays!==days||e.end>=review.start||e.contributionBase===null||!Number.isSafeInteger(e.contributionBase)||e.contributionBase<=0||e.contributionBase>1e12||
    [e.regular,e.bonus,e.profitShare,e.exemptRegular,e.exemptBonus,e.unpaidDays].some(v=>v!==null&&v!==0))return;
  return {kind,year,gross:e.contributionBase,days};
}
