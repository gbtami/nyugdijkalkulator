import type {MonthlyFloorTrace} from './monthly-floor.js';
import {composedEkhoPreparation} from './ekho-composition.js';
import {composedMixedRegimePreparation} from './mixed-regime-composition.js';
import type {ProportionalServiceTrace} from './proportional-service.js';
import type {DistinctWageAbsenceTrace} from './overlapping-wage-composition.js';
import {plausibleFullRate,ambiguousCappedEkhoRatio} from './ekho-reference.js';
import {hasStandardOtherWorkContribution} from './other-work-composition.js';
import {annualSourceRefs,preparationScopeValid,type AccountedMonetaryCell} from './preparation-contracts.js';
import type {PensionRow} from '../pension.js';
import type {AnnualReview,RegistryReview,ReviewCode} from './annual-review.js';
import type {SourceRow} from './registry-layout.js';
import {sourceRecordsForYear} from './source-records.js';
import {roundProduct} from '../rounding.js';
import {dailyCeiling,minimumWage} from '../historical.js';

import {DAY_MS as DAY,emptyOrZero as zero,positiveMoney as positive,inclusiveSpan as span,withinCalendarYear as valid} from './preparation-evidence.js';
const allowed:readonly ReviewCode[]=['ekho-unresolved','unrecognised-category','contribution-base','missing-regular'];
const special=(r:SourceRow,allowLeave=false)=>r.benefitKind||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit||r.passiveSicknessBenefit||(!allowLeave&&r.unpaidLeave)||r.kataEvidence||r.agriculturalProducerEvidence||r.agriculturalCooperativeEvidence||r.cooperativeEvidence||r.casualEmploymentEvidence||r.paidSickLeaveEvidence;

export interface EkhoScenarioTrace {monthlyFloor?:MonthlyFloorTrace;bonusService?:ProportionalServiceTrace;recognitionPreservedLeaveDays?:number;specialCrossRelationship?:true;specialAbsenceEnvelope?:true;crossOwnerEnvelopes?:number;partitionGroups?:number;sameWindowGroups?:number;wageAbsences?:DistinctWageAbsenceTrace;assumedUnidentifiedAbsenceDays?:number;independentService?:{screenGross:number;minimumWageTotal:number;days:number;additionalDays:number;overlapDays:number}[];monetaryCells?:readonly AccountedMonetaryCell[];assumedOrdinaryFloor?:boolean;salary:number;bonus:number;originalBase:number;gross:number;afterContributions:number;records:number;days:number;overlapDays?:number;unpaidLeaveDays?:number;unidentifiedAbsenceDays?:number;historicalCeiling?:number;recognisedInsuranceDays?:number;mandateBase?:number;mandateRecords?:number}

/** Explicit research assumption, not automatic statutory support. Only distinct
 * positive EKHO base records fully concurrent with paid, fully recognised
 * ordinary employee periods; no additional service or divisor days.
 * 2013 separately assumes exact reported unpaid leave excludes earning days
 * in all concurrent records, while preserving the authority’s service total.
 * 2012 additionally reconciles partial insurance and screens original EKHO
 * bases against reduced ceilings before accepting unchanged monetary amounts.
 * 2011 adds separately reported other-work bases under the explicit standard
 * insured-mandate assumption, with full recognised employment and exact leave. */
export function ekhoScenario(review:RegistryReview,entry:AnnualReview,onFailure?:(reason:string)=>void):{row:PensionRow;trace:EkhoScenarioTrace}|undefined {
  const fail=(reason:string)=>{onFailure?.(reason);return undefined;};
  const {year}=entry;
  // 2011–14 explicitly combine the EKHO and distinct-payment hypotheses.
  const mixed=year===2011,partial=year===2012,capped=mixed||partial,leaveYear=capped||year===2013,overlapping=leaveYear||year===2014;
  const explicitLeave=(r:SourceRow)=>leaveYear&&r.category==='unpaid'&&(partial||r.unpaidLeave===true);
  if(year<2011||year>2021||!entry.issues.includes('ekho-unresolved')||
    (overlapping&&!entry.issues.includes('overlapping-earnings'))||
    (leaveYear&&!mixed&&!entry.issues.includes('unpaid-unmatched'))||
    (mixed&&!entry.issues.includes('contractual-coverage-unconfirmed'))||
    entry.issues.some(i=>!allowed.includes(i)&&!(overlapping&&i==='overlapping-earnings')&&!(leaveYear&&i==='unpaid-unmatched')&&!(partial&&['partially-recognised-insurance','insurance-coverage'].includes(i))&&!(mixed&&i==='contractual-coverage-unconfirmed'))||
    !review.coverage||review.layoutIssues.length||review.serviceIssues.length||entry.conditionalSources.length)return fail('review-issues');
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  if(!insurance.length||insurance.length!==entry.insuranceSources.length||!earnings.length||earnings.length!==entry.sources.length||
    [...insurance,...earnings].some(r=>!valid(r,year)||special(r,explicitLeave(r))||r.start<review.coverage!.start||r.end>review.coverage!.end||r.end>=review.start))return fail('source-records');
  if(!preparationScopeValid(review,{year,rule:'ekho',sources:annualSourceRefs(review,year)}))return fail('source-records');
  if(year===2013&&(insurance.length!==1||insurance[0]!.start!=='2013-01-01'||insurance[0]!.end!=='2013-12-31'))return fail('insurance-shape');
  if((partial&&(insurance.length!==2||insurance.filter(i=>i.recognisedDays<span(i)).length!==1))||(mixed&&insurance.length!==2))return fail('insurance-shape');
  const insured=new Set<number>(),paid=new Set<number>(),overlap=new Set<number>(),leave=new Set<number>();
  for(const i of insurance) {
    if(i.category!=='employee'||i.ekhoEvidence||(!partial&&i.recognisedDays!==span(i))||!Number.isSafeInteger(i.recognisedDays)||i.recognisedDays<=0||i.recognisedDays>span(i)||
      (overlapping&&!earnings.some(e=>e.category==='employee'&&!e.ekhoEvidence&&(mixed?e.start<=i.start&&e.end>=i.end:e.start===i.start&&e.end===i.end))))return fail('insurance-wage-match');
    for(let d=Date.parse(i.start);d<=Date.parse(i.end);d+=DAY) {if(insured.has(d))return fail('insurance-overlap');insured.add(d);}
  }
  let salary=0,bonus=0,originalBase=0,records=0,unidentifiedAbsenceDays=0,mandateBase=0;
  const ekhoRows:typeof earnings=[],mandateRows:typeof earnings=[];
  const ekhoKeys=new Set<string>(),wageKeys=new Set<string>(),mandateKeys=new Set<string>();
  for(const r of earnings) {
    if(explicitLeave(r)) {
      if(r.ekhoEvidence||r.unpaidDays!==span(r)||![r.regular,r.bonus,r.profitShare,r.exemptRegular,r.exemptBonus,r.contributionBase,r.paidPensionContribution].every(zero))return fail('leave-fields');
      if(capped&&insurance.filter(i=>r.start>=i.start&&r.end<=i.end).length!==1)return fail('leave-insurance-match');
      if(capped&&!r.unpaidLeave)unidentifiedAbsenceDays+=span(r);
      for(let d=Date.parse(r.start);d<=Date.parse(r.end);d+=DAY) {
        if(!insured.has(d)||leave.has(d))return fail('leave-overlap-or-coverage');leave.add(d);
      }
      continue;
    }
    if(![r.profitShare,r.exemptRegular,r.exemptBonus,r.unpaidDays].every(zero)||!positive(r.paidPensionContribution))return fail('income-fields');
    if(r.category==='employee'&&!r.ekhoEvidence) {
      if(!positive(r.regular)||!zero(r.contributionBase)||!(zero(r.bonus)||positive(r.bonus))||
        (!overlapping&&insurance.filter(i=>i.start===r.start&&i.end===r.end).length!==1))return fail('wage-fields');
      if(overlapping) {
        const key=[r.start,r.end,r.regular,r.bonus??0].join('/');
        if(wageKeys.has(key))return fail('duplicate-wage');wageKeys.add(key);
      }
      salary+=r.regular;bonus+=r.bonus??0;
      for(let d=Date.parse(r.start);d<=Date.parse(r.end);d+=DAY) {if(!insured.has(d))return fail('income-coverage');
        if(paid.has(d)) {if(!overlapping)return fail('wage-overlap');overlap.add(d);}
        paid.add(d);}
    } else if(r.category==='ekho') {
      if(!r.ekhoEvidence||!zero(r.regular)||!zero(r.bonus)||!positive(r.contributionBase)||!plausibleFullRate(r.contributionBase,r.paidPensionContribution))return fail('ekho-fields-or-ratio');
      if(ambiguousCappedEkhoRatio(year,r.contributionBase,r.paidPensionContribution))return fail('ekho-ratio-ambiguous');
      const key=[r.start,r.end,r.contributionBase].join('/');
      if(ekhoKeys.has(key))return fail('duplicate-ekho');ekhoKeys.add(key);
      for(let d=Date.parse(r.start);d<=Date.parse(r.end);d+=DAY)if(!insured.has(d))return fail('income-coverage');
      originalBase+=r.contributionBase;records++;ekhoRows.push(r);
    } else if(mixed&&r.category==='other-work'&&!r.ekhoEvidence) {
      if(!zero(r.regular)||!zero(r.bonus)||!positive(r.contributionBase))return fail('mandate-fields');
      const key=[r.start,r.end,r.contributionBase].join('/');
      if(mandateKeys.has(key))return fail('duplicate-mandate');mandateKeys.add(key);
      for(let d=Date.parse(r.start);d<=Date.parse(r.end);d+=DAY)if(!insured.has(d))return fail('income-coverage');
      mandateBase+=r.contributionBase;mandateRows.push(r);
    } else return fail('income-category');
  }
  if(!records||!salary||!paid.size||paid.size!==insured.size||!positive(originalBase)||
    (overlapping&&!overlap.size)||(mixed&&(!positive(mandateBase)||bonus!==0||insured.size!==365)))return fail('wage-coverage');
  // The reporting intervals do not establish remuneration on each individual
  // day. In 2011–13, assume every reported non-earning day is excluded from
  // the divisor despite the overlapping reports.
  // Require full-year ordinary wages above the general minimum as a cautious
  // no-reduction screen; no inference of individual employment terms.
  if(leaveYear) {
    if(!leave.size||salary<12*minimumWage(`${year}-01-01`))return fail('leave-or-minimum');
    if(capped) {
      // Only the partially recognised relationship must reconcile exactly;
      // full recognition does not itself establish paid days.
      for(const i of insurance) {
        const absent=[...leave].filter(d=>d>=Date.parse(i.start)&&d<=Date.parse(i.end)).length;
        if(i.recognisedDays<span(i)&&span(i)-i.recognisedDays!==absent)return fail('recognised-days');
      }
    }
    for(const d of leave){paid.delete(d);overlap.delete(d);}
    if(!paid.size||!overlap.size)return fail('paid-days');
  }
  const historicalCeiling=capped?dailyCeiling(year)!*paid.size:undefined;
  if(historicalCeiling!==undefined) {
    // Ekho Act §4(2): test the original full-rate base, not its 61%
    // pension gross. No cap allocation, clipping or lower-rate inference.
    if(salary+bonus+originalBase+mandateBase>historicalCeiling)return fail('annual-original-base-cap');
    const ekhoDays=new Set<number>();
    for(const r of ekhoRows) {
      let count=0;
      for(let d=Date.parse(r.start);d<=Date.parse(r.end);d+=DAY)if(paid.has(d)){count++;ekhoDays.add(d);}
      if(r.contributionBase!>dailyCeiling(year)!*count)return fail('ekho-period-cap');
    }
    if(originalBase>dailyCeiling(year)!*ekhoDays.size)return fail('ekho-union-cap');
    if(mixed) {
      const mandateDays=new Set<number>();
      for(const r of mandateRows) {
        let count=0;
        for(let d=Date.parse(r.start);d<=Date.parse(r.end);d+=DAY)if(paid.has(d)){count++;mandateDays.add(d);}
        if(r.contributionBase!>dailyCeiling(year)!*count)return fail('mandate-period-cap');
      }
      if(mandateBase>dailyCeiling(year)!*mandateDays.size)return fail('mandate-union-cap');
    }
  }
  // Preserve structural/ceiling diagnostic precedence. Every other-work
  // payment must corroborate the assumed standard pension component, not
  // merely report a positive amount. This is not a payroll reconstruction.
  if(mixed&&mandateRows.some(r=>!hasStandardOtherWorkContribution(year,r)))return fail('mandate-contribution-unresolved');
  // The new bonus-based full-service hypothesis requires its own scoped
  // acceptance; do not offer the old year-only alternative for it.
  if(year>=2015&&year<=2019&&insurance.length===1&&bonus>0&&salary<12*minimumWage(`${year}-01-01`)&&
    composedEkhoPreparation(review,entry)?.trace.bonusService)return fail('composed-bonus-service-required');
  const gross=roundProduct(originalBase,61,100),regular=salary+gross+mandateBase;
  if(!positive(gross)||!positive(regular+bonus))return fail('amount-range');
  const row:PensionRow={year,regular,bonus,exempt:0,days:paid.size,assumedEkhoBase:originalBase,...(capped?{capAlreadyApplied:true}:{})};
  // Phase 311: legacy confirmation is not evidence of full amount-service
  // or of eligible earnings above an owner's conservative ceiling. Keep the
  // old adapter only for compatibility with an independently available
  // composed proposal. Do not select a new EKHO service numerator here.
  const composed=composedMixedRegimePreparation(review,entry)??composedEkhoPreparation(review,entry);
  if(!composed)return fail('composed-evidence-unresolved');
  const {capDays,assumedCappedMixedRegime,...composedRow}=composed.row;
  // The capped mixed path explicitly records the same cap-day union. Any
  // other monetary or day marker must agree, including future additions.
  if((capDays!==undefined&&capDays!==row.days)||
    (assumedCappedMixedRegime!==undefined&&(!capped||!mixed))||
    Object.keys(composedRow).length!==Object.keys(row).length||
    Object.keys(row).some(key=>!Object.is(row[key as keyof PensionRow],composedRow[key as keyof typeof composedRow])))return fail('composed-row-mismatch');
  return {row,
    trace:{salary,bonus,originalBase,gross,afterContributions:roundProduct(gross,945,1000),records,days:paid.size,...(mixed?{mandateBase,mandateRecords:mandateRows.length}:{}),...(overlapping?{overlapDays:overlap.size}:{}),...(leaveYear?{unpaidLeaveDays:leave.size-unidentifiedAbsenceDays}:{}),...(capped?{historicalCeiling,unidentifiedAbsenceDays,recognisedInsuranceDays:insurance.reduce((sum,i)=>sum+i.recognisedDays,0)}:{})}};
}
