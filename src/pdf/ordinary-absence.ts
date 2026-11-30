import type {CalendarInterval} from '../divisor-days.js';
import type {AnnualReview,RegistryReview} from './annual-review.js';
import type {SourceRow,EarningsRow} from './registry-layout.js';
import {emptyOrZero,inclusiveSpan,positiveMoney,withinCalendarYear} from './preparation-evidence.js';
import {accountMonetaryCells,monetaryFields,type AccountedMonetaryCell,type MonetaryDecision} from './preparation-contracts.js';
import {proportionalPeriodService,type ProportionalServiceTrace} from './proportional-service.js';
import {supportedSickness} from './sickness-evidence.js';
import {sourceRecordsForYear} from './source-records.js';
import type {PensionRow} from '../pension.js';

export interface OrdinaryAbsence extends CalendarInterval {
  kind:'leave'|'sickness';
  days:number;
}
export type AbsenceFailure = 'ambiguous-owner'|'invalid-interval-or-count'|'overlapping-absences'|'service-deficit'|'missing-date-for-minimum'|'bonus-service-base-unresolved'|'unsupported-source';
export type AbsenceReconciliation = {status:'unresolved';reason:AbsenceFailure}|{
  status:'reconciled';calendarDays:number;recognisedDays:number;unpaidLeaveDays:number;sicknessDays:number;divisorDays:number;
  countOnlyAbsenceDays:number;exactLeave:CalendarInterval[];exactSickness:CalendarInterval[];
};
const fail=(reason:AbsenceFailure)=>({status:'unresolved' as const,reason});

/** Calendar evidence, not a legal regime selector. A count-only row describes
 * a reporting envelope, not an interval of absence. One such row with no
 * other absences avoids guessing overlap or ownership within that envelope. */
export function reconcileOrdinaryAbsences(period:CalendarInterval,recognisedDays:number,absences:readonly OrdinaryAbsence[]):AbsenceReconciliation {
  const year=Number(period.start.slice(0,4)),calendarDays=inclusiveSpan(period);
  if(!withinCalendarYear(period,year)||!Number.isSafeInteger(recognisedDays)||recognisedDays<=0||recognisedDays>calendarDays||!absences.length)return fail('invalid-interval-or-count');
  const ordered=[...absences].sort((a,b)=>a.start.localeCompare(b.start));
  let unpaidLeaveDays=0,sicknessDays=0,countOnlyAbsenceDays=0,last='';
  const exactLeave:CalendarInterval[]=[],exactSickness:CalendarInterval[]=[];
  for(const a of ordered) {
    if(!withinCalendarYear(a,year)||a.start<period.start||a.end>period.end||!Number.isSafeInteger(a.days)||a.days<=0||a.days>inclusiveSpan(a))return fail('invalid-interval-or-count');
    if(a.start<=last)return fail('overlapping-absences');
    last=a.end;
    if(a.days!==inclusiveSpan(a)) {
      if(ordered.length!==1)return fail('overlapping-absences');
      if(a.start!==period.start||a.end!==period.end)return fail('invalid-interval-or-count');
      countOnlyAbsenceDays=a.days;
    } else (a.kind==='leave'?exactLeave:exactSickness).push({start:a.start,end:a.end});
    if(a.kind==='leave')unpaidLeaveDays+=a.days;else sicknessDays+=a.days;
  }
  if(calendarDays-unpaidLeaveDays!==recognisedDays)return fail('service-deficit');
  const divisorDays=recognisedDays-sicknessDays;
  if(divisorDays<=0)return fail('invalid-interval-or-count');
  return {status:'reconciled',calendarDays,recognisedDays,unpaidLeaveDays,sicknessDays,divisorDays,countOnlyAbsenceDays,exactLeave,exactSickness};
}

export interface OrdinaryAbsenceTrace {
  calendarDays:number;recognisedDays:number;unpaidLeaveDays:number;sicknessDays:number;paidPeriodMinimum:number;
  countOnlyAbsenceDays?:number;
  minimumIsUpperBound?:true;
  monetaryCells:readonly AccountedMonetaryCell[];
}
export type OrdinaryAbsencePreparation={status:'not-applicable'}|{status:'unresolved';reason:AbsenceFailure}|{
  status:'prepared';row:PensionRow;trace:OrdinaryAbsenceTrace;proportionalService?:ProportionalServiceTrace;
};
const special=(r:SourceRow)=>r.benefitKind||r.ekhoEvidence||r.kataEvidence||r.agriculturalProducerEvidence||r.agriculturalCooperativeEvidence||r.cooperativeEvidence||r.casualEmploymentEvidence||r.paidSickLeaveEvidence||r.passiveSicknessBenefit;
const absenceHint=(r:SourceRow)=>r.unpaidLeave||r.sicknessBenefit||r.accidentSicknessBenefit||r.childCareSicknessBenefit;
const kind=(r:EarningsRow):OrdinaryAbsence['kind']|undefined=>special(r)||r.category!=='unpaid'?undefined:
  supportedSickness(r)?'sickness':r.unpaidLeave&&!r.sicknessBenefit&&!r.accidentSicknessBenefit&&!r.childCareSicknessBenefit?'leave':undefined;

/** First migration: existing uncapped pre-floor ordinary regime (2013–19),
 * 2026 award. This is a conservative implementation interval, not a statutory
 * absence cutoff. Exact paid dates use the existing Vhr 56 calculation;
 * count-only dates can establish full amount service when regular pay alone
 * exceeds the full-interval minimum (a sufficient upper bound). */
export function ordinaryAbsencePreparation(review:RegistryReview,entry:AnnualReview):OrdinaryAbsencePreparation {
  const {year,issues}=entry;
  if(year<2013||year>2019||!review.start.startsWith('2026-')||!issues.some(i=>i==='partially-recognised-insurance'||i==='unpaid-ambiguous'))return {status:'not-applicable'};
  const {insurance,earnings}=sourceRecordsForYear(review,year);
  const absences=earnings.filter(r=>r.category==='unpaid'),wages=earnings.filter(r=>r.category==='employee');
  if(!absences.some(a=>absenceHint(a)))return {status:'not-applicable'};
  if(insurance.length!==1||wages.length!==1)return fail('ambiguous-owner');
  const i=insurance[0]!,w=wages[0]!;
  if(!review.coverage||review.layoutIssues.length||review.serviceIssues.length||entry.conditionalSources.length||
    issues.some(code=>!['partially-recognised-insurance','insurance-coverage','partial-document-year','unpaid-ambiguous'].includes(code))||
    insurance.length!==entry.insuranceSources.length||earnings.length!==entry.sources.length||wages.length+absences.length!==earnings.length||
    i.category!=='employee'||(i.tenHourWorkdays!==undefined&&!emptyOrZero(i.tenHourWorkdays))||i.start!==w.start||i.end!==w.end||w.start<review.coverage.start||w.end>review.coverage.end||w.end>=review.start||
    [i,w,...absences].some(special)||[i,w].some(absenceHint)||!positiveMoney(w.regular)||!emptyOrZero(w.unpaidDays)||
    [w.profitShare,w.exemptRegular,w.exemptBonus,w.contributionBase].some(v=>!emptyOrZero(v))||
    absences.some(a=>!kind(a)||monetaryFields.some(f=>!emptyOrZero(a[f]))))return fail('unsupported-source');
  const d=reconcileOrdinaryAbsences(i,i.recognisedDays,absences.map(a=>({start:a.start,end:a.end,kind:kind(a)!,days:a.unpaidDays??0})));
  if(d.status==='unresolved')return d;
  const decisions:MonetaryDecision[]=earnings.flatMap(r=>monetaryFields.map(field=>({
    source:{table:'earnings',page:r.page,serial:r.serial,field},
    role:r[field]===null?'absent':r[field]===0?'zero':field==='regular'?'regular':field==='bonus'?'bonus':'corroborating',
    reason:r[field]===null?'Irrelevant blank field in matched ordinary source':r[field]===0?'Explicit zero':field==='paidPensionContribution'?'Reported contribution is not an additional earning or statutory deduction':'Reported ordinary earnings component'
  })));
  const ledger=accountMonetaryCells(earnings,decisions);
  if(ledger.status!=='complete')return fail('unsupported-source');
  const {regular,bonus,exempt}=ledger.totals;
  const service=proportionalPeriodService(w.start,w.end,regular,d.exactSickness,d.exactLeave);
  if(!service)return fail('unsupported-source');
  // Removing paid days cannot increase the monthly minimum reference: a full
  // 31-day month is 30 thirtieths, and removing any day leaves at most 30.
  // Do not fabricate dates or calculate a low-pay ratio from an upper bound.
  if(d.countOnlyAbsenceDays&&service.amountDays!==service.insuredDays)return fail('missing-date-for-minimum');
  if(!d.countOnlyAbsenceDays&&(service.insuredDays!==d.recognisedDays||(service.paidPeriod?.days??service.insuredDays)!==d.divisorDays))return fail('service-deficit');
  // A bonus may itself contribute to the minimum comparison. Do not ignore it
  // in a low-pay case; regular pay alone must establish full amount service.
  if(bonus&&service.amountDays!==service.insuredDays)return fail('bonus-service-base-unresolved');
  return {status:'prepared',row:{year,regular,bonus,exempt,days:d.divisorDays},trace:{calendarDays:d.calendarDays,recognisedDays:d.recognisedDays,
    unpaidLeaveDays:d.unpaidLeaveDays,sicknessDays:d.sicknessDays,paidPeriodMinimum:service.minimumWageTotal,monetaryCells:ledger.cells,
    ...(d.countOnlyAbsenceDays?{countOnlyAbsenceDays:d.countOnlyAbsenceDays,minimumIsUpperBound:true as const}:{})},
    ...(!d.countOnlyAbsenceDays&&service.amountDays<service.insuredDays?{proportionalService:service}:{})};
}
