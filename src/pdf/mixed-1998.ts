import {disjointYearServiceAvailable} from './service-reconciliation.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import type {SourceRow} from './registry-layout.js';
import {sourceRecordsForYear} from './source-records.js';
import {dailyCeiling} from '../historical.js';

const DAY=86400000;
const allowed:readonly ReviewCode[]=['insured-income-regime','conditional-benefit','contribution-base','missing-regular','contractual-coverage-unconfirmed','missing-earnings'];
const span=(r:SourceRow)=>(Date.parse(r.end)-Date.parse(r.start))/DAY+1;
const valid=(r:SourceRow)=>[r.start,r.end].every(d=>d.startsWith('1998-')&&Number.isFinite(Date.parse(d))&&new Date(Date.parse(d)).toISOString().slice(0,10)===d)&&span(r)>0;
const contains=(a:SourceRow,b:SourceRow)=>a.start<=b.start&&a.end>=b.end;
const zero=(v:number|null)=>v===null||v===0;
const positive=(v:number|null):v is number=>v!==null&&Number.isSafeInteger(v)&&v>0&&v<=1e12;
const special=(r:SourceRow)=>r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit||r.passiveSicknessBenefit||r.unpaidLeave||r.ekhoEvidence||r.kataEvidence||r.agriculturalProducerEvidence||r.agriculturalCooperativeEvidence||r.cooperativeEvidence||r.casualEmploymentEvidence||r.paidSickLeaveEvidence;
export interface Mixed1998Trace {
  salary:number;mandateBase:number;benefitBase:number;benefitDays:number;mandateDays:number;recognisedDays:number;dailyLimit:number;combinedLimit:number;excludedByCeiling:number;
}

/** Explicit simplified development scenario, not proof of mandate insurance or
 * actual cap allocation. Treat both reported bases as eligible regular income,
 * and use the wage interval once for the hypothetical combined cap/divisor. */
export function mixed1998Scenario(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:Mixed1998Trace}|undefined {
  if(entry.year!==1998||!entry.issues.includes('contractual-coverage-unconfirmed')||!entry.issues.includes('conditional-benefit')||entry.issues.some(i=>!allowed.includes(i))||
    !review.coverage||review.layoutIssues.length||!disjointYearServiceAvailable(review,entry.year))return;
  const {insurance,earnings}=sourceRecordsForYear(review,1998);
  if(insurance.length!==1||earnings.length!==4||insurance.length!==entry.insuranceSources.length||earnings.length!==entry.sources.length||[...insurance,...earnings].some(r=>!valid(r)||special(r)))return;
  const [i]=insurance;
  if(!i||i.category!=='employee'||i.benefitKind||i.start!=='1998-01-01'||i.end!=='1998-12-31'||i.recognisedDays!==365)return;
  const wages=earnings.filter(r=>r.category==='employee'),mandates=earnings.filter(r=>r.category==='contractor'),benefits=earnings.filter(r=>r.category==='conditional-benefit'&&r.benefitKind==='gyes');
  if(wages.length!==1||mandates.length!==1||benefits.length!==2)return;
  const w=wages[0]!,m=mandates[0]!;
  if(w.benefitKind||m.benefitKind||!contains(w,m)||!positive(w.regular)||!positive(m.contributionBase)||!positive(m.paidPensionContribution)||!positive(w.paidPensionContribution))return;
  if(earnings.some(r=>![r.bonus,r.profitShare,r.exemptRegular,r.exemptBonus,r.unpaidDays].every(zero))||!zero(w.contributionBase)||!zero(m.regular)||benefits.some(r=>!zero(r.regular)||!positive(r.contributionBase)||!positive(r.paidPensionContribution)))return;
  // Require exact coverage by wage and two GYES intervals; no inferred gap,
  // benefit overlap or extra divisor for the contained mandate.
  const partition=[w,...benefits].sort((a,b)=>a.start.localeCompare(b.start));
  if(partition[0]===w||partition[2]===w||partition[0]!.start!==i.start||partition[2]!.end!==i.end||partition.slice(1).some((r,n)=>Date.parse(r.start)!==Date.parse(partition[n]!.end)+DAY))return;
  const days=span(w),dailyLimit=dailyCeiling(1998);
  if(dailyLimit===null)return;
  const combinedLimit=days*dailyLimit,salary=w.regular,mandateBase=m.contributionBase;
  const regular=Math.min(salary+mandateBase,combinedLimit);
  return {row:{year:1998,regular,bonus:0,exempt:0,days,capAlreadyApplied:true},trace:{salary,mandateBase,benefitBase:benefits.reduce((n,r)=>n+r.contributionBase!,0),benefitDays:365-days,mandateDays:span(m),recognisedDays:365,dailyLimit,combinedLimit,excludedByCeiling:salary+mandateBase-regular}};
}
