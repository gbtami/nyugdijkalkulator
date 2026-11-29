import {minimumWage} from '../historical.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview} from './annual-review.js';
import type {SourceRow} from './registry-layout.js';
import {sourceRecordsForYear} from './source-records.js';

const DAY=86400000;
const zero=(v:number|null)=>v===null||v===0;
const money=(v:number|null):v is number=>v!==null&&Number.isSafeInteger(v)&&v>=0&&v<=1e12;
const span=(r:SourceRow)=>(Date.parse(r.end)-Date.parse(r.start))/DAY+1;
const special=(r:SourceRow)=>r.benefitKind||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit||r.passiveSicknessBenefit||r.unpaidLeave||r.ekhoEvidence||r.kataEvidence||r.agriculturalProducerEvidence||r.agriculturalCooperativeEvidence||r.cooperativeEvidence||r.paidSickLeaveEvidence;
const valid=(r:SourceRow,year:number)=>[r.start,r.end].every(d=>d.startsWith(`${year}-`)&&Number.isFinite(Date.parse(d))&&new Date(Date.parse(d)).toISOString().slice(0,10)===d)&&span(r)>0;
export interface ConcurrentEfoTrace {salary:number;bonus:number;efoBase:number;efoDays:number;records:number;days:number}

/** Explicit simplified annual-method fallback, not an EFO-specific tax rule.
 * All EFO days are already covered by one full ordinary wage year. No new
 * service or divisor days; no inferred levy, actual pay or EFO subtype. */
export function concurrentEfoScenario(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:ConcurrentEfoTrace}|undefined {
  const {year}=entry,from=`${year}-01-01`,to=`${year}-12-31`;
  if(![2017,2021,2022].includes(year)||!entry.issues.includes('casual-employment-unresolved')||
    entry.issues.some(i=>!['casual-employment-unresolved','unrecognised-category','contribution-base','missing-regular','overlapping-earnings'].includes(i))||
    !review.coverage||review.layoutIssues.length||review.serviceIssues.length||entry.conditionalSources.length||
    review.coverage.start>from||review.coverage.end<to||review.start<=to)return;
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  if(insurance.length!==1||insurance.length!==entry.insuranceSources.length||earnings.length<2||earnings.length!==entry.sources.length||
    [...insurance,...earnings].some(r=>!valid(r,year)||special(r)))return;
  const i=insurance[0]!,wages=earnings.filter(r=>r.category==='employee'),efo=earnings.filter(r=>r.category==='casual-employment');
  if(i.category!=='employee'||i.casualEmploymentEvidence||(i.tenHourWorkdays??0)>0||i.start!==from||i.end!==to||i.recognisedDays!==span(i)||
    wages.length!==1||efo.length+wages.length!==earnings.length)return;
  const w=wages[0]!;
  if(w.casualEmploymentEvidence||w.start!==from||w.end!==to||!money(w.regular)||w.regular<=0||
    (w.bonus!==null&&!money(w.bonus))||![w.profitShare,w.exemptRegular,w.exemptBonus,w.contributionBase,w.unpaidDays].every(zero)||
    !money(w.paidPensionContribution)||w.paidPensionContribution<=0)return;
  // Avoid introducing a proportional-service question from a low ordinary wage.
  const minimum=Array.from({length:12},(_,m)=>minimumWage(`${year}-${String(m+1).padStart(2,'0')}-01`)).reduce((a,b)=>a+b,0);
  if(w.regular<minimum)return;
  let efoBase=0,efoDays=0,last='';
  for(const r of [...efo].sort((a,b)=>a.start.localeCompare(b.start))) {
    const days=span(r),base=r.contributionBase;
    if(!r.casualEmploymentEvidence||r.start<=last||r.end>(year===2022?'2022-06-30':to)||
      ![r.regular,r.bonus,r.profitShare,r.exemptRegular,r.exemptBonus,r.unpaidDays].every(zero)||
      !money(base)||![1370*days,2740*days].includes(base)||r.paidPensionContribution!==base/10)return;
    efoBase+=base;efoDays+=days;last=r.end;
  }
  const regular=w.regular+efoBase,bonus=w.bonus??0;
  if(!money(regular)||!money(regular+bonus))return;
  return {row:{year,regular,bonus,exempt:0,days:span(i)},trace:{salary:w.regular,bonus,efoBase,efoDays,records:efo.length,days:span(i)}};
}
