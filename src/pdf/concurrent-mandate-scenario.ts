import {dailyCeiling} from '../historical.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import type {SourceRow} from './registry-layout.js';
import {proportionalPeriodService} from './proportional-service.js';
import {sourceRecordsForYear} from './source-records.js';
import {annualSourceRefs,preparationScopeValid} from './preparation-contracts.js';
import {conservativePaidEnvelopeDays} from './special-absence-envelope.js';
import {hasStandardOtherWorkContribution} from './other-work-composition.js';

import {DAY_MS as DAY,emptyOrZero as zero,positiveMoney as positive,inclusiveSpan as span,withinCalendarYear as valid} from './preparation-evidence.js';
const allowed:readonly ReviewCode[]=['insured-income-regime','contribution-base','contractual-coverage-unconfirmed','overlapping-earnings'];
const special=(r:SourceRow,allowUnpaidLeave=false)=>r.benefitKind||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit||r.passiveSicknessBenefit||(r.unpaidLeave&&!allowUnpaidLeave)||r.ekhoEvidence||r.kataEvidence||r.agriculturalProducerEvidence||r.agriculturalCooperativeEvidence||r.cooperativeEvidence||r.casualEmploymentEvidence||r.paidSickLeaveEvidence;
export interface ConcurrentMandateTrace {salary:number;mandateBase:number;records:number;days:number;dailyLimit:number;annualLimit:number; assumedUnidentifiedAbsenceDays?:number; unpaidLeaveDays?:number; salaryBonus?:number; mandateOverlapsLeave?:boolean; unexplainedExcludedDays?:number}

/** Opt-in inclusion of reported mandate bases without separate insurance rows.
 * Positive contributions corroborate, but do not establish, insured status.
 * No added service/divisor days, inferred monthly threshold or cap allocation. */
export function concurrentMandateScenario(review:RegistryReview,entry:AnnualReview):{row:PensionRow;trace:ConcurrentMandateTrace}|undefined {
  const {year}=entry;
  if(year===2010)return concurrent2010Scenario(review,entry);
  const partial=year===2004;
  const absenceIssues:readonly ReviewCode[]=['partially-recognised-insurance','unrecognised-category','missing-regular','missing-earnings','unpaid-ambiguous','insurance-coverage'];
  if(![1997,1998,2004,2006].includes(year)||!entry.issues.includes('contractual-coverage-unconfirmed')||entry.issues.some(i=>!allowed.includes(i)&&!(partial&&absenceIssues.includes(i)))||
    (partial&&!entry.issues.includes('partially-recognised-insurance'))||
    !review.coverage||review.layoutIssues.length||review.serviceIssues.length||entry.conditionalSources.length||
    review.coverage.start>`${year}-01-01`||review.coverage.end<`${year}-12-31`||review.start<=`${year}-12-31`)return;
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  // Even the development-only year acceptance must not bypass source identity
  // or accept a historical ten-hour workday count on ordinary employment.
  if(!preparationScopeValid(review,{year,rule:'concurrent-mandate',sources:annualSourceRefs(review,year)})||
    insurance.some(i=>!zero(i.tenHourWorkdays??null)))return;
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
    // Legacy conservative reporting-window screen, not proof of a separate
    // statutory per-payment ceiling. The composed alternative explicitly
    // scopes above-window evidence; do not broaden this year-only adapter.
    if(!zero(m.regular)||!positive(m.contributionBase)||m.contributionBase>dailyLimit*span(m))return;
    // Same-window payments now require their own composed confirmation.
    const key=[m.start,m.end].join('/');
    if(keys.has(key))return;keys.add(key);
    mandateBase+=m.contributionBase;
  }
  const annualLimit=dailyLimit*days,regular=w.regular+mandateBase;
  if(!positive(regular)||regular>annualLimit)return;
  // Even if every reported mandate base were eligible, the unreduced
  // legacy amount-service result cannot be justified below this boundary.
  // Do not infer eligibility or apply a reduction here: only the composed
  // path may do so with its explicit pooled-service confirmation.
  if(!partial) {
    const upper=proportionalPeriodService(i.start,i.end,regular);
    if(!upper||upper.insuredDays!==days||upper.amountDays!==days)return;
  }
  return {row:{year,regular,bonus:0,exempt:0,days,capAlreadyApplied:true},trace:{salary:w.regular,mandateBase,records:mandates.length,days,dailyLimit,annualLimit,...(absence?{assumedUnidentifiedAbsenceDays:span(absence)}:{})}};
}

type Mandate2010Failure=
  |'review-issues'
  |'review-layout-or-service'
  |'review-coverage'
  |'conditional-sources'
  |'source-rows'
  |'insurance-shape'
  |'earnings-shape'
  |'leave-evidence'
  |'leave-day-count'
  |'recognised-days'
  |'ceiling-unavailable'
  |'primary-wage'
  |'wage-fields'
  |'additional-wage-overlaps-leave'
  |'additional-wage-reduced-cap'
  |'duplicate-wage'
  |'paid-period-service'
  |'primary-wage-minimum'
  |'mandate-window'
  |'mandate-fields'
  |'mandate-contribution-unresolved'
  |'mandate-reduced-cap'
  |'annual-reduced-cap';

/** Amount-free explanation from the very same preparation path. */
export function mandate2010ScenarioCheck(review:RegistryReview,entry:AnnualReview):'available'|Mandate2010Failure|'not-applicable' {
  if(entry.year!==2010)return 'not-applicable';
  let failure:Mandate2010Failure|undefined;
  if(concurrent2010Scenario(review,entry,reason=>{failure=reason;}))return 'available';
  return failure??'not-applicable';
}

/** 2010 only: a paid-day hypothesis for broad contractual reporting intervals.
 * Do not interpret the contract interval as independently recognised days.
 * Source dates are not payment dates; require the entire mandate interval
 * after Jan 10 and explicitly assume no old-law payments. */
function concurrent2010Scenario(review:RegistryReview,entry:AnnualReview,reportFailure?:(reason:Mandate2010Failure)=>void):{row:PensionRow;trace:ConcurrentMandateTrace}|undefined {
  const fail=(reason:Mandate2010Failure):undefined=>{reportFailure?.(reason);return undefined;};
  const year=2010;
  const issues:readonly ReviewCode[]=[...allowed,'partially-recognised-insurance','unrecognised-category','missing-regular','insurance-coverage'];
  if(!entry.issues.includes('contractual-coverage-unconfirmed')||!entry.issues.includes('partially-recognised-insurance')||entry.issues.some(i=>!issues.includes(i)))return fail('review-issues');
  if(review.layoutIssues.length||review.serviceIssues.length)return fail('review-layout-or-service');
  if(entry.conditionalSources.length)return fail('conditional-sources');
  if(!review.coverage||review.coverage.start>'2010-01-01'||review.coverage.end<'2010-12-31'||review.start<='2010-12-31')return fail('review-coverage');
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  if(!preparationScopeValid(review,{year,rule:'concurrent-mandate',sources:annualSourceRefs(review,year)})||
    insurance.some(i=>!zero(i.tenHourWorkdays??null)))return fail('source-rows');
  if(insurance.length!==1||insurance.length!==entry.insuranceSources.length||earnings.length!==entry.sources.length||
    [...insurance,...earnings].some(r=>!valid(r,year)))return fail('source-rows');
  const i=insurance[0]!;
  if(i.category!=='employee'||i.start!=='2010-01-01'||i.end!=='2010-12-31'||special(i))return fail('insurance-shape');
  const wages=earnings.filter(r=>r.category==='employee'),mandates=earnings.filter(r=>r.category==='other-work'),absences=earnings.filter(r=>r.category==='unpaid');
  if(wages.length<2||mandates.length!==1||absences.length!==1||wages.length+mandates.length+absences.length!==earnings.length||
    [...wages,...mandates].some(r=>special(r)||!positive(r.paidPensionContribution)||![r.profitShare,r.exemptRegular,r.exemptBonus,r.unpaidDays].every(zero)))return fail('earnings-shape');
  const a=absences[0]!,m=mandates[0]!;
  if(!a.unpaidLeave||special(a,true)||
    ![a.regular,a.bonus,a.profitShare,a.exemptRegular,a.exemptBonus,a.contributionBase,a.paidPensionContribution].every(zero))return fail('leave-evidence');
  if(a.unpaidDays!==span(a))return fail('leave-day-count');
  const documentedPaidDays=span(i)-span(a),days=i.recognisedDays,dailyLimit=dailyCeiling(year);
  if(days===null||!Number.isSafeInteger(days)||days<=0||days>documentedPaidDays)return fail('recognised-days');
  // Conditional only: unexplained non-recognised days are also non-earning
  // days. Do not invent dates, absence categories or new service reductions.
  const unexplainedExcludedDays=documentedPaidDays-days;
  if(dailyLimit===null)return fail('ceiling-unavailable');
  const primary=wages.filter(w=>w.start===i.start&&w.end===i.end);
  if(primary.length!==1)return fail('primary-wage');
  const main=primary[0]!;
  let salary=0,bonus=0;
  const keys=new Set<string>();
  for(const w of wages) {
    if(!positive(w.regular)||!zero(w.contributionBase)||!(zero(w.bonus)||positive(w.bonus)))return fail('wage-fields');
    if(w!==main&&w.start<=a.end&&w.end>=a.start)return fail('additional-wage-overlaps-leave');
    if(w!==main&&unexplainedExcludedDays) {
      const paid=conservativePaidEnvelopeDays(w,[a],unexplainedExcludedDays);
      if(paid<=0||w.regular!+(w.bonus??0)>dailyLimit*paid)return fail('additional-wage-reduced-cap');
    }
    const key=[w.start,w.end,w.regular,w.bonus??0].join('/');
    if(keys.has(key))return fail('duplicate-wage');keys.add(key);
    salary+=w.regular;bonus+=w.bonus??0;
  }
  // The full-year wage alone must support the paid-period minimum; do not
  // use the additional payment or contract to mask possible proportional service.
  const service=proportionalPeriodService(main.start,main.end,main.regular!,[],[a]);
  if(!service||service.insuredDays!==documentedPaidDays)return fail('paid-period-service');
  // Retain the stricter minimum for all days except documented leave.
  if(service.amountDays!==documentedPaidDays||main.regular!<service.minimumWageTotal)return fail('primary-wage-minimum');
  const overlap=Math.max(0,(Math.min(Date.parse(m.end),Date.parse(a.end))-Math.max(Date.parse(m.start),Date.parse(a.start)))/DAY+1);
  if(m.start<'2010-01-11')return fail('mandate-window');
  if(!zero(m.regular)||!zero(m.bonus)||!positive(m.contributionBase))return fail('mandate-fields');
  // Worst case: all unexplained excluded days fall within the mandate
  // interval, outside documented leave. No actual dates are inferred.
  const conservativeMandateDays=Math.max(0,span(m)-overlap-unexplainedExcludedDays);
  if(m.contributionBase>dailyLimit*conservativeMandateDays)return fail('mandate-reduced-cap');
  const regular=salary+m.contributionBase,annualLimit=dailyLimit*days;
  if(!positive(regular)||!Number.isSafeInteger(bonus)||regular+bonus>annualLimit)return fail('annual-reduced-cap');
  // The broad other-work label alone cannot establish the assumed standard
  // regime. Retain the earlier structural/cap diagnostic precedence.
  if(!hasStandardOtherWorkContribution(year,m))return fail('mandate-contribution-unresolved');
  return {row:{year,regular,bonus,exempt:0,days,capAlreadyApplied:true},trace:{salary,mandateBase:m.contributionBase,records:1,days,dailyLimit,annualLimit,unpaidLeaveDays:span(a),salaryBonus:bonus,mandateOverlapsLeave:overlap>0,unexplainedExcludedDays}};
}
