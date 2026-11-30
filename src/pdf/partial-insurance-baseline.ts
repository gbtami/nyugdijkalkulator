import type {AccountedMonetaryCell} from './preparation-contracts.js';
import {dailyCeiling} from '../historical.js';
import {supportedSickness} from './sickness-evidence.js';
import type {AnnualReview,RegistryReview} from './annual-review.js';
import type {PensionRow} from '../pension.js';
import {proportionalPeriodService,type ProportionalServiceTrace} from './proportional-service.js';
import {sourceRecordsForYear} from './source-records.js';

const DAY=86400000;
const span=(r:{start:string;end:string})=>(Date.parse(r.end)-Date.parse(r.start))/DAY+1;
export interface PartialInsuranceTrace {
  calendarDays:number;
  recognisedDays:number;
  unpaidLeaveDays:number;
  sicknessDays:number;
  paidPeriodMinimum?:number;
  historicalProfitShareGross?:number;
  /** Present only in the opt-in capped historical cases. */
  historicalCeiling?:number;
  /** Independently reconciled by the migrated capped component. */
  ceilingDays?:number;
  transitionCeiling?:import('./ordinary-absence.js').OrdinaryAbsenceTrace['transitionCeiling'];
  modernFloor?:import('./ordinary-absence.js').OrdinaryAbsenceTrace['modernFloor'];
  countOnlyAbsenceDays?:number;
  minimumIsUpperBound?:true;
  monetaryCells?:readonly AccountedMonetaryCell[];
  relationships?:import('./ordinary-absence.js').OrdinaryAbsenceTrace['relationships'];
  combinedMinimumUpperBound?:number;
  assumedUnidentifiedAbsenceDays?:number;
}

/** A narrow pre-contribution-floor scenario, uncapped by default. The authority's
 * recognised total is already reduced; the explicit leave dates establish the
 * divisor independently. Never place unidentified missing service days. */
export function partialInsuranceBaseline(review:RegistryReview,entry:AnnualReview,confirmedHistorical=false):{row:PensionRow;trace:PartialInsuranceTrace;proportionalService?:ProportionalServiceTrace}|undefined {
  const {year,issues}=entry;
  const ambiguousHistorical=year===2007&&confirmedHistorical;
  const historical2000=year===2000&&confirmedHistorical;
  const historical=(year===2009&&confirmedHistorical)||ambiguousHistorical||historical2000;
  const allowedAmbiguousIssues=['unrecognised-category','missing-regular','missing-earnings','unpaid-ambiguous'];
  if((!historical&&(year<2013||year>2019))||!issues.includes('partially-recognised-insurance')||
    issues.some(i=>i!=='partially-recognised-insurance'&&i!=='insurance-coverage'&&i!=='partial-document-year'&&!(ambiguousHistorical&&allowedAmbiguousIssues.includes(i)))||
    review.serviceIssues.length||!review.coverage)return;
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  const unidentified=earnings.filter(r=>r.category==='other');
  // 2007 only: an explicit hypothesis, not a parser classification. Require
  // one unidentified non-earning interval alongside exact labelled leave.
  const assumedAbsence=ambiguousHistorical&&unidentified.length===1?unidentified[0]:undefined;
  const wages=earnings.filter(r=>r.category==='employee'),absences=earnings.filter(r=>r===assumedAbsence||r.category==='unpaid'&&(supportedSickness(r)||(r.unpaidLeave&&!r.sicknessBenefit&&!r.accidentSicknessBenefit&&!r.childCareSicknessBenefit&&!r.passiveSicknessBenefit)));
  if(ambiguousHistorical&&(!assumedAbsence||assumedAbsence.unpaidLeave||assumedAbsence.sicknessBenefit||assumedAbsence.accidentSicknessBenefit||assumedAbsence.childCareSicknessBenefit))return;
  if(insurance.length!==1||wages.length!==1||!absences.some(r=>r.unpaidLeave)||wages.length+absences.length!==earnings.length)return;
  const i=insurance[0]!,w=wages[0]!;
  if(historical&&(review.layoutIssues.length||entry.conditionalSources.length||
    review.coverage.start>`${year}-01-01`||review.coverage.end<`${year}-12-31`||
    i.start!==`${year}-01-01`||i.end!==`${year}-12-31`||
    absences.some(a=>(a!==assumedAbsence&&!a.unpaidLeave)||supportedSickness(a))||
    w.paidPensionContribution===null||!Number.isSafeInteger(w.paidPensionContribution)||w.paidPensionContribution<=0||
    [i,w,...absences].some(r=>r.benefitKind||r.ekhoEvidence||r.kataEvidence||r.agriculturalProducerEvidence||r.agriculturalCooperativeEvidence||r.cooperativeEvidence||r.casualEmploymentEvidence||r.paidSickLeaveEvidence||r.passiveSicknessBenefit)||
    [i,w].some(r=>r.unpaidLeave||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit)))return;
  const calendarDays=span(i);
  if(i.category!=='employee'||i.start!==w.start||i.end!==w.end||w.start<`${year}-01-01`||w.end>`${year}-12-31`||w.end>=review.start||
    !Number.isSafeInteger(i.recognisedDays)||i.recognisedDays<=0||i.recognisedDays>=calendarDays||
    w.regular===null||!Number.isSafeInteger(w.regular)||w.regular<=0||w.regular>1e12||
    [w.profitShare,w.exemptRegular,w.exemptBonus,w.contributionBase,w.unpaidDays].some(v=>v!==null&&v!==0)||
    (!historical2000&&w.bonus!==null&&w.bonus!==0))return;
  const bonus=w.bonus??0;
  if(!Number.isSafeInteger(bonus)||bonus<0||bonus>1e12)return;
  let unpaidLeaveDays=0,sicknessDays=0,last='';
  for(const a of [...absences].sort((a,b)=>a.start.localeCompare(b.start))) {
    if(a.start<w.start||a.end>w.end||a.start<=last||!Number.isSafeInteger(span(a))||span(a)<=0||a.unpaidDays!==span(a)||
      [a.regular,a.bonus,a.profitShare,a.exemptRegular,a.exemptBonus,a.contributionBase,a.paidPensionContribution].some(v=>v!==null&&v!==0))return;
    if(a.unpaidLeave||a===assumedAbsence)unpaidLeaveDays+=span(a);else sicknessDays+=span(a);
    last=a.end;
  }
  if(calendarDays-unpaidLeaveDays!==i.recognisedDays||calendarDays-unpaidLeaveDays-sicknessDays<=0)return;
  // Exclude both absence types from the reference; only sickness counts as
  // recognised service. Under the existing wage-as-base and Tny 39 assumptions,
  // reduce the already recognised total by the paid-period shortfall only.
  const service=proportionalPeriodService(w.start,w.end,w.regular,
    absences.filter(a=>supportedSickness(a)),absences.filter(a=>a.unpaidLeave||a===assumedAbsence));
  const days=calendarDays-unpaidLeaveDays-sicknessDays;
  if(!service||service.insuredDays!==i.recognisedDays||service.paidPeriod?.days!==days||
    service.paidPeriod.sicknessDays!==sicknessDays)return;
  // Historical paid-day cap is a conditional sufficient check, not an
  // allocation of above-cap earnings. No low-pay historical service inference.
  const limit=historical?dailyCeiling(year):null;
  const historicalCeiling=limit===null?undefined:limit*days;
  if(historical&&(historicalCeiling===undefined||w.regular+bonus>historicalCeiling||w.regular<service.minimumWageTotal||service.amountDays!==service.insuredDays))return;
  return {row:{year,regular:w.regular,bonus,exempt:0,days,...(historical?{capAlreadyApplied:true}:{})},
    trace:{calendarDays,recognisedDays:i.recognisedDays,unpaidLeaveDays,sicknessDays,paidPeriodMinimum:service.minimumWageTotal,...(historicalCeiling!==undefined?{historicalCeiling}:{}),...(assumedAbsence?{assumedUnidentifiedAbsenceDays:span(assumedAbsence)}:{})},
    ...(service.amountDays<service.insuredDays?{proportionalService:service}:{})};
}
