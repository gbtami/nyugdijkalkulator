import {dailyCeiling} from '../historical.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview} from './annual-review.js';
import type {SourceRow} from './registry-layout.js';
import {sourceRecordsForYear} from './source-records.js';

const DAY=86400000;
const zero=(v:number|null)=>v===null||v===0;
const positive=(v:number|null):v is number=>v!==null&&Number.isSafeInteger(v)&&v>0&&v<=1e12;
const span=(r:SourceRow)=>(Date.parse(r.end)-Date.parse(r.start))/DAY+1;
const valid=(r:SourceRow,year:number)=>[r.start,r.end].every(d=>d.startsWith(`${year}-`)&&Number.isFinite(Date.parse(d))&&new Date(Date.parse(d)).toISOString().slice(0,10)===d)&&span(r)>0;
const special=(r:SourceRow)=>r.benefitKind||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit||r.passiveSicknessBenefit||r.unpaidLeave||r.ekhoEvidence||r.kataEvidence||r.agriculturalProducerEvidence||r.agriculturalCooperativeEvidence||r.cooperativeEvidence||r.casualEmploymentEvidence||r.paidSickLeaveEvidence;
export interface OverlappingWageTrace {regular:number;records:number;days:number;overlapDays:number;dailyLimit:number;annualLimit:number}

/** Opt-in assumption that distinct-looking records are separate additive wages,
 * not replacements. Dates and amounts alone cannot establish that fact. Only
 * fully recognised disjoint ordinary insurance, complete wage coverage, no
 * absences or other income, and unchanged annual aggregate within the cap. */
export function overlappingWageScenario(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:OverlappingWageTrace}|undefined {
  const {year}=entry;
  if((year!==2002&&year!==2003)||entry.issues.length!==1||entry.issues[0]!=='overlapping-earnings'||
    !review.coverage||review.layoutIssues.length||review.serviceIssues.length||entry.conditionalSources.length||
    review.coverage.start>`${year}-01-01`||review.coverage.end<`${year}-12-31`||review.start<=`${year}-12-31`)return;
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  if(!insurance.length||insurance.length!==entry.insuranceSources.length||earnings.length<2||earnings.length!==entry.sources.length||
    [...insurance,...earnings].some(r=>!valid(r,year)||special(r)||r.category!=='employee'))return;
  const insured=new Set<number>(),paid=new Set<number>(),overlap=new Set<number>();
  for(const i of insurance) {
    if(i.recognisedDays!==span(i)||!earnings.some(e=>e.start===i.start&&e.end===i.end))return;
    for(let d=Date.parse(i.start);d<=Date.parse(i.end);d+=DAY) {if(insured.has(d))return;insured.add(d);}
  }
  const dailyLimit=dailyCeiling(year);
  if(dailyLimit===null)return;
  let regular=0;
  const keys=new Set<string>();
  for(const r of earnings) {
    if(!positive(r.regular)||!positive(r.paidPensionContribution)||
      ![r.bonus,r.profitShare,r.exemptRegular,r.exemptBonus,r.contributionBase,r.unpaidDays].every(zero)||r.regular>dailyLimit*span(r))return;
    // Same dates and money remain ambiguous even if contributions differ.
    const key=[r.start,r.end,r.regular].join('/');
    if(keys.has(key))return;keys.add(key);
    for(let d=Date.parse(r.start);d<=Date.parse(r.end);d+=DAY) {
      if(!insured.has(d))return;
      if(paid.has(d))overlap.add(d);paid.add(d);
    }
    regular+=r.regular;
  }
  const annualLimit=dailyLimit*insured.size;
  if(!overlap.size||paid.size!==insured.size||!positive(regular)||regular>annualLimit)return;
  // Standard aggregate cap and deductions, not a verified historical allocation.
  return {row:{year,regular,bonus:0,exempt:0,days:paid.size},
    trace:{regular,records:earnings.length,days:paid.size,overlapDays:overlap.size,dailyLimit,annualLimit}};
}
