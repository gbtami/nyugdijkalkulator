import {dailyCeiling} from '../historical.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import type {SourceRow} from './registry-layout.js';
import {proportionalPeriodService} from './proportional-service.js';
import {sourceRecordsForYear} from './source-records.js';

const DAY=86400000;
const allowed:readonly ReviewCode[]=['insured-income-regime','contribution-base','contractual-coverage-unconfirmed','overlapping-earnings'];
const zero=(v:number|null)=>v===null||v===0;
const positive=(v:number|null):v is number=>v!==null&&Number.isSafeInteger(v)&&v>0&&v<=1e12;
const span=(r:SourceRow)=>(Date.parse(r.end)-Date.parse(r.start))/DAY+1;
const valid=(r:SourceRow,year:number)=>[r.start,r.end].every(d=>d.startsWith(`${year}-`)&&Number.isFinite(Date.parse(d))&&new Date(Date.parse(d)).toISOString().slice(0,10)===d)&&span(r)>0;
const special=(r:SourceRow)=>r.benefitKind||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit||r.passiveSicknessBenefit||r.unpaidLeave||r.ekhoEvidence||r.kataEvidence||r.agriculturalProducerEvidence||r.casualEmploymentEvidence||r.paidSickLeaveEvidence;
export interface ConcurrentMandateTrace {salary:number;mandateBase:number;records:number;days:number;dailyLimit:number;annualLimit:number; assumedUnidentifiedAbsenceDays?:number}

/** Opt-in inclusion of reported mandate bases without separate insurance rows.
 * Positive contributions corroborate, but do not establish, insured status.
 * No added service/divisor days, inferred monthly threshold or cap allocation. */
export function concurrentMandateScenario(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:ConcurrentMandateTrace}|undefined {
  const {year}=entry;
  const partial=year===2004;
  const absenceIssues:readonly ReviewCode[]=['partially-recognised-insurance','unrecognised-category','missing-regular','missing-earnings','unpaid-ambiguous','insurance-coverage'];
  if(![1997,1998,2004,2006].includes(year)||!entry.issues.includes('contractual-coverage-unconfirmed')||entry.issues.some(i=>!allowed.includes(i)&&!(partial&&absenceIssues.includes(i)))||
    (partial&&!entry.issues.includes('partially-recognised-insurance'))||
    !review.coverage||review.layoutIssues.length||review.serviceIssues.length||entry.conditionalSources.length||
    review.coverage.start>`${year}-01-01`||review.coverage.end<`${year}-12-31`||review.start<=`${year}-12-31`)return;
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  if(insurance.length!==1||insurance.length!==entry.insuranceSources.length||earnings.length<2||earnings.length!==entry.sources.length||
    [...insurance,...earnings].some(r=>!valid(r,year)||special(r)))return;
  const i=insurance[0]!;
  if(i.category!=='employee'||i.start!==`${year}-01-01`||i.end!==`${year}-12-31`||(!partial&&i.recognisedDays!==span(i)))return;
  const wages=earnings.filter(r=>r.category==='employee'),mandates=earnings.filter(r=>r.category==='contractor');
  const absences=earnings.filter(r=>r.category==='other');
  if(wages.length!==1||!mandates.length||absences.length!==(partial?1:0)||wages.length+mandates.length+absences.length!==earnings.length)return;
  const w=wages[0]!,dailyLimit=dailyCeiling(year);
  if(dailyLimit===null||w.start!==i.start||w.end!==i.end||!positive(w.regular)||!zero(w.contributionBase)||
    [...wages,...mandates].some(r=>!positive(r.paidPensionContribution)||![r.bonus,r.profitShare,r.exemptRegular,r.exemptBonus,r.unpaidDays].every(zero)))return;
  let days=span(i);
  const absence=absences[0];
  if(partial) {
    if(!absence||absence.start<i.start||absence.end>i.end||absence.unpaidDays!==span(absence)||
      ![absence.regular,absence.bonus,absence.profitShare,absence.exemptRegular,absence.exemptBonus,absence.contributionBase,absence.paidPensionContribution].every(zero)||
      mandates.some(m=>m.start<=absence.end&&m.end>=absence.start))return;
    days-=span(absence);
    const service=proportionalPeriodService(w.start,w.end,w.regular,[],[absence]);
    if(!service||days<=0||i.recognisedDays!==days||service.insuredDays!==days||service.amountDays!==days||w.regular<service.minimumWageTotal)return;
  }
  let mandateBase=0;
  const keys=new Set<string>();
  for(const m of mandates) {
    if(!zero(m.regular)||!positive(m.contributionBase)||m.contributionBase>dailyLimit*span(m))return;
    const key=[m.start,m.end,m.contributionBase].join('/');
    if(keys.has(key))return;keys.add(key);
    mandateBase+=m.contributionBase;
  }
  const annualLimit=dailyLimit*days,regular=w.regular+mandateBase;
  if(!positive(regular)||regular>annualLimit)return;
  return {row:{year,regular,bonus:0,exempt:0,days,capAlreadyApplied:true},trace:{salary:w.regular,mandateBase,records:mandates.length,days,dailyLimit,annualLimit,...(absence?{assumedUnidentifiedAbsenceDays:span(absence)}:{})}};
}
