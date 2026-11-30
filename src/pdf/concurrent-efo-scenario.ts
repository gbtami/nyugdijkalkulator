import {minimumWage} from '../historical.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview} from './annual-review.js';
import type {SourceRow} from './registry-layout.js';
import {completeYearSources,emptyOrZero as zero,inclusiveSpan as span,nonnegativeMoney as money} from './preparation-evidence.js';
import {fixedEfoIntervalBaseCandidates} from './casual-employment-reference.js';

const special=(r:SourceRow)=>r.benefitKind||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit||r.passiveSicknessBenefit||r.unpaidLeave||r.ekhoEvidence||r.kataEvidence||r.agriculturalProducerEvidence||r.agriculturalCooperativeEvidence||r.cooperativeEvidence||r.paidSickLeaveEvidence;
import type {AccountedMonetaryCell} from './preparation-contracts.js';
export interface ConcurrentEfoTrace {salary:number;bonus:number;efoBase:number;efoDays:number;records:number;days:number;monetaryCells?:readonly AccountedMonetaryCell[];assumedOrdinaryFloor?:boolean;additionalEfoDays?:number;historicalCeiling?:{ordinaryGross:number;ordinaryDays:number;ordinaryLimit:number}}

/** Explicit simplified annual-method fallback, not an EFO-specific tax rule.
 * All EFO days are already covered by one full ordinary wage year. No new
 * service or divisor days; no inferred levy, actual pay or EFO subtype. */
export function concurrentEfoScenario(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:ConcurrentEfoTrace}|undefined {
  const {year}=entry,from=`${year}-01-01`,to=`${year}-12-31`;
  if(![2017,2021,2022].includes(year)||!entry.issues.includes('casual-employment-unresolved')||
    entry.issues.some(i=>!['casual-employment-unresolved','unrecognised-category','contribution-base','missing-regular','overlapping-earnings'].includes(i)))return;
  const sources=completeYearSources(review,entry);
  if(!sources)return;
  const {insurance,earnings}=sources;
  if(insurance.length!==1||earnings.length<2||[...insurance,...earnings].some(special))return;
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
    // Use the common effective-date reference, not a second daily-rate table.
    // This does not broaden the explicitly audited scenario years.
    const bases=fixedEfoIntervalBaseCandidates(r.start,r.end);
    if(!r.casualEmploymentEvidence||r.start<=last||r.end>(year===2022?'2022-06-30':to)||
      ![r.regular,r.bonus,r.profitShare,r.exemptRegular,r.exemptBonus,r.unpaidDays].every(zero)||
      !money(base)||!bases.includes(base)||r.paidPensionContribution!==base/10)return;
    efoBase+=base;efoDays+=days;last=r.end;
  }
  const regular=w.regular+efoBase,bonus=w.bonus??0;
  if(!money(regular)||!money(regular+bonus))return;
  return {row:{year,regular,bonus,exempt:0,days:span(i)},trace:{salary:w.regular,bonus,efoBase,efoDays,records:efo.length,days:span(i)}};
}
