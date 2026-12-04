import {cooperativeMonthlyAverageReferences} from '../historical-cooperative-netting.js';
import {cooperativeAnnualReferences,type CooperativeChoice} from './cooperative-career-references.js';
import {isolated1991CooperativeReferences} from './historical-cooperative-draft.js';
import {followingYearOtherWorkNettingReferences,followingYearOtherWorkAllocationReferences} from './other-work-payment-year-reference.js';
import {annualProposalInventory} from './preparation-proposals.js';
import type {AnnualPreparationProposal} from './preparation-proposals.js';
import type {MissingEarningsEvidence} from './missing-earnings.js';
import type {MonthlyFloorTrace} from './monthly-floor.js';
import type {OverlappingWageTrace} from './overlapping-wage-composition.js';
import type {MixedRegimeTrace} from './mixed-regime-composition.js';
import {composedMandateServiceReduction,type ComposedMandateTrace} from './mandate-composition.js';
import type {ComposedEfoTrace} from './efo-composition.js';
import type {AbsenceFailure} from './ordinary-absence.js';
import {annualSourceRefs,preparationScopeValid,missingPreparationAssumptions,type PreparationAcceptance} from './preparation-contracts.js';
import type {ComposedCooperativeTrace} from './cooperative-scenario.js';
import type {ComposedEkhoTrace} from './ekho-composition.js';
import {forecast2027,forecastSensitivityRates,type ForecastScenario,type ForecastAnnual} from './retirement-forecast.js';
import {netEarnings,reviewedOrdinaryComponents} from '../net-earnings.js';
import {prepareForecastEmployment,prepareRecentEmployment,type RecentEmploymentPeriod} from './recent-employment.js';
import {benefitUpperBoundReference} from './benefit-upper-bound-reference.js';
import {historicalGyesReferences} from './historical-gyes-reference.js';
import {ordinaryRegimeForYear,sharedHistoricalNonemployeeRateTenths,sequentialHistoricalDifferentRateRegimes} from '../ordinary-insured-contributions.js';
import type {Mixed1998Trace} from './mixed-1998.js';
import type {Sequential1996Trace} from './sequential-1996.js';
import {passiveSickness,type PassiveSicknessTrace} from './passive-sickness.js';
import {fullYearSickness,type FullYearSicknessTrace} from './full-year-sickness.js';
import {partialInsuranceBaseline,type PartialInsuranceTrace} from './partial-insurance-baseline.js';
import {assumedSequentialWageMandateService,type SequentialServiceTrace,assumedMandateService,assumedContributionFloor,assumedProportionalService,type ContributionFloorTrace,type ProportionalServiceTrace} from './proportional-service.js';
import {sourceRecordsForYear} from './source-records.js';
import {jenyiBaseline,type JenyiBaselineTrace} from './jenyi-baseline.js';
import {compareAssumedBenefit} from '../favourable.js';
import {benefitBaseline,historicalBenefitOnly,type BenefitBaselineTrace} from './benefit-baseline.js';
import {calculateEstimates, type DetailedYearPlan} from '../estimates.js';
import {availableDays, FIRST_YEAR, AWARD_YEAR, validStart} from '../form-data.js';
import {calculatePension,pensionAmount,type PensionInput,type PensionRow} from '../pension.js';
import {concurrentBaseline,sequentialWageMandateBaseline,reconciledConcurrentService,type ConcurrentBaselineTrace} from './concurrent-baseline.js';
import {dailyBaseline,type DailyBaselineTrace} from './daily-baseline.js';
import {reportedBaseBaseline,type ReportedBaseTrace} from './reported-base-baseline.js';
import {earlyBaseline,type EarlyBaselineTrace} from './early-baseline.js';
import type {RegistryReview, ReviewCode} from './annual-review.js';

export type BaselineYear = {year:number; proportionalService?:ProportionalServiceTrace; sequentialService?:SequentialServiceTrace; contributionFloor?:ContributionFloorTrace; monthlyContributionFloor?:MonthlyFloorTrace; contributionFloorUnresolved?:true; mandateServiceUnresolved?:true; ordinaryCompanyService?:true; ordinarySoleProprietorService?:true} & (
  | {status:'reported'|'reported-partial-year'; row:PensionRow; profitShareGross?:number}
  | {status:'partial-insurance-baseline'; row:PensionRow; trace:PartialInsuranceTrace}
  | {status:'concurrent-baseline'|'sequential-wage-mandate-baseline'; row:PensionRow; trace:ConcurrentBaselineTrace}
  | {status:'jenyi-baseline'; row:PensionRow; trace:JenyiBaselineTrace}
  | {status:'reported-base-baseline'; row:PensionRow; trace:ReportedBaseTrace}
  | {status:'daily-ceiling-baseline'; row:PensionRow; trace:DailyBaselineTrace}
  | {status:'early-ceiling-baseline'; row:PensionRow; trace:EarlyBaselineTrace}
  | {status:'benefit-baseline'; trace:BenefitBaselineTrace}
  | ({status:'historical-unemployment-scenario'} & Pick<AnnualPreparationProposal<'historicalUnemployment'>['payload'],'row'|'trace'|'monetary'|'wageCeilings'|'recognisedDays'|'continuationHypothesis'|'jenyiResearch'>)
  | {status:'mixed-benefit-baseline'; row:PensionRow; trace:BenefitBaselineTrace}
  | {status:'passive-sickness'; trace:PassiveSicknessTrace}
  | {status:'mixed-passive-sickness'; trace:PassiveSicknessTrace; row:PensionRow}
  | {status:'full-year-sickness'; trace:FullYearSicknessTrace}
  | {status:'missing-earnings-scenario'; recognisedDays:number; evidence:MissingEarningsEvidence}
  | {status:'mixed-regime-scenario'; row:PensionRow; trace:MixedRegimeTrace}
  | {status:'composed-mandate-scenario'; row:PensionRow; trace:ComposedMandateTrace}
  | ({status:'taxable-unemployment-efo-scenario'} & Pick<AnnualPreparationProposal<'taxableUnemploymentEfo'>['payload'],'row'|'trace'>)
  | {status:'concurrent-efo-scenario'; row:PensionRow; trace:ComposedEfoTrace}
  | {status:'overlapping-wage-scenario'; row:PensionRow; trace:OverlappingWageTrace}
  | {status:'ekho-scenario'; row:PensionRow; trace:ComposedEkhoTrace}
  | {status:'mixed-1998-scenario'; row:PensionRow; trace:Mixed1998Trace}
  | {status:'cooperative-scenario'; row:PensionRow; trace:ComposedCooperativeTrace}
  | {status:'sequential-1996-scenario'; row:PensionRow; trace:Sequential1996Trace}
  | {status:'no-records'|'outside-document'}
  | {status:'unavailable'; issues:readonly ReviewCode[]; absenceFailure?:AbsenceFailure}
);
export type BaselineBlocker = 'invalid-review'|'service-unavailable'|'unresolved-years'|'insufficient-coverage'|'engine-rejected';
export type BaselineAssumption = 'confirmed-taxable-unemployment-efo-research'|'confirmed-historical-unemployment-continuity'|'confirmed-historical-unemployment-exclusion'|'confirmed-monthly-contribution-floor'|'confirmed-ordinary-bonus-full-service'|'confirmed-recognition-preserving-leave'|'confirmed-distinct-mandate-same-window'|'confirmed-mandate-pooled-service'|'confirmed-unexplained-recognition-deficit'|'confirmed-special-payment-cross-relationship'|'confirmed-other-work-standard-mandate-regime'|'confirmed-distinct-wage-cross-owner-envelope'|'confirmed-distinct-wage-partition-coverage'|'confirmed-special-payment-absence-envelope'|'confirmed-distinct-overlapping-mandate-payments'|'confirmed-distinct-wage-absence-envelope'|'confirmed-distinct-wage-same-window'|'confirmed-distinct-wage-exact-absences'|'confirmed-unidentified-non-earning-absence'|'confirmed-mandate-reporting-window-ceiling'|'confirmed-mixed-regime-scenario'|'confirmed-mixed-regime-overlap-paid'|'reported-history-only'|'blank-years-no-reported-earnings'|'amount-service-equals-entitlement'|'ordinary-domestic-no-delay'|'standard-ordinary-netting'|'early-aggregate-ceilings'|'daily-aggregate-ceilings'|'standard-reported-base'|'historical-reported-base'|'primary-jel-base'|'jenyi-salary'|'capped-reported-base'|'historical-sole-proprietor-base'|'transition-reported-base'|'sequential-wage-mandate'|'assumed-sequential-service'|'unresolved-sequential-service'|'concurrent-ordinary'|'concurrent-capped'|'isolated-benefit'|'mixed-benefit'|'assumed-proportional-service'|'assumed-contribution-floor'|'unresolved-contribution-floor'|'unresolved-concurrent-proportional-service'|'reconciled-unpaid-leave'|'historical-profit-share'|'full-year-sickness'|'passive-sickness'|'assumed-mandate-service'|'unresolved-mandate-service'|'ordinary-company-service'|'ordinary-sole-proprietor-service'|'historical-gyes-exclusion'|'historical-benefit-only-exclusion'|'confirmed-missing-earnings-scenario'|'confirmed-cooperative-scenario'|'confirmed-sequential-1996-scenario'|'confirmed-mixed-1998-scenario'|'confirmed-composed-ekho-scenario'|'confirmed-ekho-historical-ceiling'|'confirmed-ekho-ordinary-floor'|'confirmed-ekho-independent-service'|'confirmed-ekho-overlap-paid'|'confirmed-overlapping-wage-scenario'|'confirmed-composed-mandate-scenario'|'confirmed-mandate-2020-timing'|'confirmed-mandate-long-term-reported-base'|'confirmed-mandate-ordinary-floor'|'confirmed-mandate-pre1997-primary'|'confirmed-mandate-pre1997-secondary-exclusion'|'confirmed-mandate-independent-service'|'confirmed-mandate-historical-ceiling'|'confirmed-mandate-historical-standard'|'confirmed-capped-ordinary-absence'|'confirmed-modern-ordinary-absence'|'confirmed-transition-ordinary-absence'|'confirmed-1993-jenyi-sickness'|'confirmed-concurrent-efo-scenario'|'confirmed-independent-efo-days'|'confirmed-efo-historical-ceiling';
interface PreparationTrace {
  years:readonly BaselineYear[];
  assumptions:readonly BaselineAssumption[];
}
export type BaselinePreparation = PreparationTrace & (
  | {status:'prepared'; input:PensionInput}
  | {status:'unavailable'; blockers:readonly BaselineBlocker[]}
);

/** Prepare a record-only hypothetical baseline from the supported layout.
 * No manual form values, partial wage subsets, automatic unknown benefit classifications,
 * or inferred historical payroll exemptions. Missing years are not certified
 * zero: the incomplete-evidence scenario uses only known earnings and divisor days.
 * The existing release and manual-review gates are not changed. */
export function prepareSimplifiedPdf(review:RegistryReview,acceptance:PreparationAcceptance={confirmations:[]}):BaselinePreparation {
  return preparePdf(review,acceptance);
}

// The optional draft is private to the whole-career research function below.
// It cannot be supplied through the active preparation or estimate API.
function preparePdf(review:RegistryReview,acceptance:PreparationAcceptance,
  research?:NonNullable<ReturnType<typeof followingYearOtherWorkNettingReferences>>['draft'],
  cooperativeResearch?:ReadonlyMap<number,PensionRow>):BaselinePreparation {
  // Untyped/obsolete callers cannot supply consent through a year array.
  if(!Array.isArray(acceptance?.confirmations))acceptance={confirmations:[]};
  const expected=Array.from({length:AWARD_YEAR-FIRST_YEAR+1},(_,i)=>FIRST_YEAR+i).filter(y=>availableDays(y,review.start)>0);
  const years:BaselineYear[]=[];
  const assumptions:BaselineAssumption[]=['reported-history-only','amount-service-equals-entitlement','ordinary-domestic-no-delay','standard-ordinary-netting'];
  const blockers:BaselineBlocker[]=[];
  const unavailable=():BaselinePreparation=>({status:'unavailable',years,assumptions,blockers});
  if(!validStart(review.start)||review.years.length!==expected.length||expected.some((y,i)=>review.years[i]?.year!==y)) {
    blockers.push('invalid-review');return unavailable();
  }
  const reconciled=reconciledConcurrentService(review,true,true,true);
  if(review.layoutIssues.length||!review.coverage||(review.serviceIssues.length&&!reconciled)||review.recognisedDays===null||
    !Number.isSafeInteger(review.recognisedDays)||review.recognisedDays<15*365||review.recognisedDays>30000) blockers.push('service-unavailable');
  for(const entry of review.years) {
    const {year,issues}=entry;
    const source=sourceRecordsForYear(review,year);
    // Discovery is lazy; preserve dispatch priority and terminal guards below.
    const inventory=annualProposalInventory(review,entry);
    const monthly=inventory.get('monthly');
    if(monthly&&missingPreparationAssumptions(review,monthly.scopes,acceptance).length===0) {
      years.push({year,status:issues.length?'reported-partial-year':'reported',row:monthly.payload.row,monthlyContributionFloor:monthly.payload.trace});continue;
    }
    const mixedRegime=inventory.get('mixed');
    if(mixedRegime) {
      if(missingPreparationAssumptions(review,mixedRegime.scopes,acceptance).length===0)years.push({year,status:'mixed-regime-scenario',row:mixedRegime.payload.row,trace:mixedRegime.payload.trace,...(mixedRegime.payload.trace.monthlyFloor?{monthlyContributionFloor:mixedRegime.payload.trace.monthlyFloor}:{})});
      else years.push({year,status:'unavailable',issues:[...issues]});
      continue;
    }
    if([...source.insurance,...source.earnings].some(r=>r.category==='long-term-mandate')) {
      const composed=inventory.get('mandate');
      if(composed&&missingPreparationAssumptions(review,composed.scopes,acceptance).length===0)years.push({year,status:'composed-mandate-scenario',row:composed.payload.row,trace:composed.payload.trace,...(composed.payload.trace.monthlyFloor?{monthlyContributionFloor:composed.payload.trace.monthlyFloor}:{})});
      else years.push({year,status:'unavailable',issues:[...issues]});
      continue;
    }
    const taxableEfo=inventory.get('taxableUnemploymentEfo');
    if(taxableEfo) {
      if(missingPreparationAssumptions(review,taxableEfo.scopes,acceptance).length===0) {
        const {row,trace}=taxableEfo.payload;
        years.push({year,status:'taxable-unemployment-efo-scenario',row,trace});
      } else years.push({year,status:'unavailable',issues:[...issues]});
      continue;
    }
    const composedEfo=inventory.get('efo');
    if(composedEfo&&missingPreparationAssumptions(review,composedEfo.scopes,acceptance).length===0) {
      const {row,trace}=composedEfo.payload;years.push({year,status:'concurrent-efo-scenario',row,trace,...(trace.monthlyFloor?{monthlyContributionFloor:trace.monthlyFloor}:{})});continue;
    }
    const composedEkho=inventory.get('ekho');
    if(composedEkho&&missingPreparationAssumptions(review,composedEkho.scopes,acceptance).length===0) {
      const {row,trace}=composedEkho.payload;years.push({year,status:'ekho-scenario',row,trace,...(trace.monthlyFloor?{monthlyContributionFloor:trace.monthlyFloor}:{})});continue;
    }
    if(composedEkho?.payload.trace.monthlyFloor) {years.push({year,status:'unavailable',issues:[...issues]});continue;}
    const wageGroup=inventory.get('wage');
    if(wageGroup&&missingPreparationAssumptions(review,wageGroup.scopes,acceptance).length===0) {
      years.push({year,status:'overlapping-wage-scenario',row:wageGroup.payload.row,trace:wageGroup.payload.trace});continue;
    }
    const composedMandate=inventory.get('mandate');
    if(composedMandate&&missingPreparationAssumptions(review,composedMandate.scopes,acceptance).length===0) {
      const {row,trace}=composedMandate.payload;years.push({year,status:'composed-mandate-scenario',row,trace,...(trace.monthlyFloor?{monthlyContributionFloor:trace.monthlyFloor}:{})});continue;
    }
    if(research&&year===research.row.year) {
      years.push({year,status:'composed-mandate-scenario',row:research.row,trace:research.trace});continue;
    }
    // Private geometry carrier only; never supplied by an active estimate.
    const cooperativeCarrier=cooperativeResearch?.get(year);
    if(cooperativeCarrier) {
      years.push({year,status:'reported',row:cooperativeCarrier});continue;
    }
    const cooperative=inventory.get('cooperative');
    if(cooperative&&missingPreparationAssumptions(review,cooperative.scopes,acceptance).length===0) {years.push({year,status:'cooperative-scenario',row:cooperative.payload.row,trace:cooperative.payload.trace});continue;}
    const absence=inventory.ordinaryAbsence();
    const capped=year>=1992&&year<=2012;
    const conditionalAbsence=capped||year>=2020;
    const absenceProposal=conditionalAbsence?inventory.get('absence'):undefined;
    const acceptedCap=absenceProposal&&missingPreparationAssumptions(review,absenceProposal.scopes,acceptance).length===0;
    if(absence.status==='prepared'&&(!conditionalAbsence||acceptedCap)) {
      const {row,trace,proportionalService}=absence;
      years.push({year,status:'partial-insurance-baseline',row,trace,...(proportionalService?{proportionalService}:{})});continue;
    }
    if(absence.status==='unresolved'&&!conditionalAbsence) {
      years.push({year,status:'unavailable',issues:[...issues],absenceFailure:absence.reason});continue;
    }
    // Never pass unresolved same-family earnings, EKHO or profit-share evidence to a preparer.
    if(issues.includes('overlapping-earnings')||issues.includes('ekho-unresolved')||issues.includes('kata-unresolved')||issues.includes('agricultural-producer-unresolved')||issues.includes('agricultural-cooperative-unresolved')||issues.includes('casual-employment-unresolved')||issues.includes('sole-proprietor-regime-unresolved')||issues.includes('paid-sick-leave-unresolved')||issues.includes('profit-share')) {
      years.push({year,status:'unavailable',issues:[...issues]});continue;
    }
    if(issues.includes('passive-sickness-review')) {
      const passive=passiveSickness(review,entry);
      years.push(passive?(passive.row?{year,status:'mixed-passive-sickness',row:passive.row,trace:passive.trace}:{year,status:'passive-sickness',trace:passive.trace}):{year,status:'unavailable',issues:[...issues]});
      continue;
    }
    if(issues.includes('partially-recognised-insurance')) {
      const partial=partialInsuranceBaseline(review,entry);
      years.push(partial?{year,status:'partial-insurance-baseline',...partial}:{year,status:'unavailable',issues:[...issues],...(absence.status==='unresolved'?{absenceFailure:absence.reason}:{})});
      continue;
    }
    const sickness=fullYearSickness(review,entry);
    if(sickness) {
      years.push({year,status:'full-year-sickness',trace:sickness});continue;
    }
    const missing=inventory.get('missing');
    if(missing&&missingPreparationAssumptions(review,missing.scopes,acceptance).length===0) {years.push({year,status:'missing-earnings-scenario',recognisedDays:missing.payload.recognisedDays,evidence:missing.payload.evidence});continue;}
    const sequential=inventory.get('sequential');
    if(sequential&&missingPreparationAssumptions(review,sequential.scopes,acceptance).length===0) {years.push({year,status:'sequential-1996-scenario',row:sequential.payload.row,trace:sequential.payload.trace});continue;}
    const mixed=inventory.get('mixed1998');
    if(mixed&&missingPreparationAssumptions(review,mixed.scopes,acceptance).length===0) {years.push({year,status:'mixed-1998-scenario',row:mixed.payload.row,trace:mixed.payload.trace});continue;}
    const candidate=issues.length===0?entry.candidate:
      issues.length===1&&issues[0]==='partial-document-year'?entry.documentCandidate:undefined;
    const early=earlyBaseline(review,entry);
    const daily=dailyBaseline(review,entry);
    const concurrent=concurrentBaseline(review,entry);
    const sequentialWageMandate=sequentialWageMandateBaseline(review,entry);
    const base=reportedBaseBaseline(review,entry);
    const benefit=benefitBaseline(review,entry)??historicalBenefitOnly(review,entry);
    const historicalUnemployment=inventory.get('historicalUnemployment');
    const scopedJenyi=inventory.get('jenyi');
    const jenyi=jenyiBaseline(review,entry)??(scopedJenyi&&missingPreparationAssumptions(review,scopedJenyi.scopes,acceptance).length===0?{row:scopedJenyi.payload.row,trace:scopedJenyi.payload.trace}:undefined);
    if(concurrent) {
      years.push({year,status:'concurrent-baseline',...concurrent});
    } else if(reconciled&&review.concurrentService!.overlapYears.includes(year)) {
      // Do not fall back to a wage-only candidate in a concurrent year.
      years.push({year,status:'unavailable',issues:[...issues]});
    } else if(sequentialWageMandate) {
      years.push({year,status:'sequential-wage-mandate-baseline',...sequentialWageMandate});
    } else if(benefit) {
      years.push(benefit.wage?{year,status:'mixed-benefit-baseline',row:benefit.wage,trace:benefit}:{year,status:'benefit-baseline',trace:benefit});
    } else if(historicalUnemployment&&missingPreparationAssumptions(review,historicalUnemployment.scopes,acceptance).length===0) {
      const {row,trace,monetary,wageCeilings,recognisedDays,continuationHypothesis,jenyiResearch}=historicalUnemployment.payload;
      years.push({year,status:'historical-unemployment-scenario',row,trace,monetary,wageCeilings,recognisedDays,...(continuationHypothesis?{continuationHypothesis,jenyiResearch}:{})});
    } else if(jenyi) {
      years.push({year,status:'jenyi-baseline',...jenyi});
    } else if(base) {
      years.push({year,status:'reported-base-baseline',...base});
    } else if(daily) {
      years.push({year,status:'daily-ceiling-baseline',...daily});
    } else if(early) {
      years.push({year,status:'early-ceiling-baseline',...early});
    } else if(candidate&&entry.sources.length&&entry.insuranceSources.length) {
      const profitShareGross=year<=1991?sourceRecordsForYear(review,year).earnings.reduce((n,r)=>n+(r.profitShare??0),0):0;
      years.push({year,status:issues.length?'reported-partial-year':'reported',row:{year,...candidate},...(profitShareGross>0?{profitShareGross}:{})});
    } else if(!entry.sources.length&&!entry.insuranceSources.length&&!entry.conditionalSources.length&&issues.includes('no-earnings-record')&&
      issues.every(i=>i==='no-earnings-record'||i==='outside-document'||i==='partial-document-year')) {
      years.push({year,status:issues.includes('outside-document')?'outside-document':'no-records'});
    } else {
      years.push({year,status:'unavailable',issues:[...issues],...(absence.status==='unresolved'?{absenceFailure:absence.reason}:{})});
    }
  }
  if(years.some(y=>((y.status==='reported'||y.status==='reported-partial-year')&&y.profitShareGross)||(y.status==='partial-insurance-baseline'&&y.trace.historicalProfitShareGross))) assumptions.push('historical-profit-share');
  if(years.some(y=>y.status==='partial-insurance-baseline'&&y.trace.historicalCeiling===undefined&&!y.trace.transitionCeiling&&!y.trace.modernFloor)) assumptions.push('reconciled-unpaid-leave');
  if(years.some(y=>y.status==='partial-insurance-baseline'&&y.trace.modernFloor)) assumptions.push('confirmed-modern-ordinary-absence');
  if(years.some(y=>y.status==='partial-insurance-baseline'&&y.trace.transitionCeiling)) assumptions.push('confirmed-transition-ordinary-absence');
  if(years.some(y=>y.status==='partial-insurance-baseline'&&y.trace.ceilingDays!==undefined)) assumptions.push('confirmed-capped-ordinary-absence');
  if(years.some(y=>((y.status==='partial-insurance-baseline'&&y.trace.ceilingDays!==undefined)||y.status==='overlapping-wage-scenario'||y.status==='composed-mandate-scenario'||y.status==='mixed-regime-scenario'||y.status==='concurrent-efo-scenario'||y.status==='ekho-scenario')&&y.trace.assumedUnidentifiedAbsenceDays!==undefined)) assumptions.push('confirmed-unidentified-non-earning-absence');
  if(years.some(y=>y.status==='composed-mandate-scenario'&&y.trace.pooledService)) assumptions.push('confirmed-mandate-pooled-service');
  if(years.some(y=>y.status==='composed-mandate-scenario'&&y.trace.unexplainedExcludedDays)) assumptions.push('confirmed-unexplained-recognition-deficit');
  if(years.some(y=>y.status==='taxable-unemployment-efo-scenario'))assumptions.push('confirmed-taxable-unemployment-efo-research');
  if(years.some(y=>y.status==='historical-unemployment-scenario'&&!y.continuationHypothesis))assumptions.push('confirmed-historical-unemployment-exclusion');
  if(years.some(y=>y.status==='historical-unemployment-scenario'&&y.continuationHypothesis))assumptions.push('confirmed-historical-unemployment-continuity');
  if(years.some(y=>y.status==='mixed-benefit-baseline'&&!y.trace.exclusionOnly)) assumptions.push('mixed-benefit');
  if(years.some(y=>y.status==='mixed-benefit-baseline'&&y.trace.exclusionOnly)) assumptions.push('historical-gyes-exclusion');
  if(years.some(y=>y.status==='benefit-baseline'&&!y.trace.exclusionOnly)) assumptions.push('isolated-benefit');
  if(years.some(y=>y.status==='benefit-baseline'&&y.trace.exclusionOnly)) assumptions.push('historical-benefit-only-exclusion');
  if(years.some(y=>y.status==='sequential-wage-mandate-baseline')) assumptions.push('sequential-wage-mandate');
  if(years.some(y=>y.status==='concurrent-baseline')) {
    assumptions.push('concurrent-ordinary','unresolved-concurrent-proportional-service');
  }
  if(years.some(y=>y.status==='concurrent-baseline'&&y.trace.ceiling)) assumptions.push('concurrent-capped');
  if(years.some(y=>y.status==='reported-base-baseline'&&y.year>=2021)) assumptions.push('standard-reported-base');
  if(years.some(y=>y.status==='reported-base-baseline'&&y.year===2020)) assumptions.push('transition-reported-base');
  if(years.some(y=>y.status==='reported-base-baseline'&&y.year>=2013&&y.year<2020)) assumptions.push('historical-reported-base');
  if(years.some(y=>y.status==='jenyi-baseline')) assumptions.push('jenyi-salary');
  if(years.some(y=>y.status==='jenyi-baseline'&&y.trace.assumedSicknessDays!==undefined)) assumptions.push('confirmed-1993-jenyi-sickness');
  if(years.some(y=>y.status==='reported-base-baseline'&&y.year<1997&&y.trace.sources.some(s=>s.category==='primary-company-member'))) assumptions.push('primary-jel-base');
  if(years.some(y=>y.status==='reported-base-baseline'&&y.year>=1997&&y.year<2013)) assumptions.push('capped-reported-base');
  if(years.some(y=>y.status==='reported-base-baseline'&&y.trace.sources.some(s=>s.category==='self-employed'))) assumptions.push('historical-sole-proprietor-base');
  if(years.some(y=>y.status==='daily-ceiling-baseline')) assumptions.push('daily-aggregate-ceilings');
  if(years.some(y=>y.status==='early-ceiling-baseline'||y.status==='jenyi-baseline'&&y.trace.earlyLimit)) assumptions.push('early-aggregate-ceilings');
  if(years.some(y=>y.status==='passive-sickness'||y.status==='mixed-passive-sickness')) assumptions.push('passive-sickness');
  if(years.some(y=>y.status==='full-year-sickness')) assumptions.push('full-year-sickness');
  if(years.some(y=>y.status==='composed-mandate-scenario'&&y.trace.excludedSecondaryBase!==undefined))assumptions.push('confirmed-mandate-pre1997-secondary-exclusion');
  if(years.some(y=>y.status==='composed-mandate-scenario'&&y.trace.pre1997Primary))assumptions.push('confirmed-mandate-pre1997-primary');
  if(years.some(y=>y.status==='composed-mandate-scenario'&&y.trace.independentService))assumptions.push('confirmed-mandate-independent-service');
  if(years.some(y=>y.status==='composed-mandate-scenario'))assumptions.push('confirmed-composed-mandate-scenario');
  if(years.some(y=>(y.status==='composed-mandate-scenario'||y.status==='mixed-regime-scenario'||y.status==='ekho-scenario')&&y.trace.specialCrossRelationship))assumptions.push('confirmed-special-payment-cross-relationship');
  if(years.some(y=>(y.status==='composed-mandate-scenario'||y.status==='mixed-regime-scenario'||y.status==='ekho-scenario')&&y.trace.specialAbsenceEnvelope))assumptions.push('confirmed-special-payment-absence-envelope');
  if(years.some(y=>(y.status==='composed-mandate-scenario'||y.status==='mixed-regime-scenario')&&y.trace.assumedOtherWorkRegime))assumptions.push('confirmed-other-work-standard-mandate-regime');
  if(years.some(y=>(y.status==='composed-mandate-scenario'||y.status==='mixed-regime-scenario')&&y.trace.sameWindowMandateGroups))assumptions.push('confirmed-distinct-mandate-same-window');
  if(years.some(y=>(y.status==='composed-mandate-scenario'||y.status==='mixed-regime-scenario')&&y.trace.overlappingMandatePayments))assumptions.push('confirmed-distinct-overlapping-mandate-payments');
  if(years.some(y=>(y.status==='composed-mandate-scenario'||y.status==='mixed-regime-scenario')&&y.trace.mandateWindowExcesses?.length))assumptions.push('confirmed-mandate-reporting-window-ceiling');
  if(years.some(y=>y.status==='composed-mandate-scenario'&&y.trace.historicalCeiling!==undefined))assumptions.push('confirmed-mandate-historical-ceiling');
  if(years.some(y=>y.status==='composed-mandate-scenario'&&(y.trace.pre1997Primary||y.trace.historicalCeiling!==undefined)))assumptions.push('confirmed-mandate-historical-standard');
  if(years.some(y=>y.status==='composed-mandate-scenario'&&y.year===2020))assumptions.push('confirmed-mandate-2020-timing');
  if(years.some(y=>(y.status==='composed-mandate-scenario'||y.status==='mixed-regime-scenario')&&y.trace.longTerm))assumptions.push('confirmed-mandate-long-term-reported-base');
  if(years.some(y=>y.status==='composed-mandate-scenario'&&y.trace.assumedOrdinaryFloor))assumptions.push('confirmed-mandate-ordinary-floor');
  if(years.some(y=>y.status==='mixed-regime-scenario'))assumptions.push('confirmed-mixed-regime-scenario');
  if(years.some(y=>y.status==='mixed-regime-scenario'&&y.trace.overlapDays))assumptions.push('confirmed-mixed-regime-overlap-paid');
  if(years.some(y=>y.status==='concurrent-efo-scenario'))assumptions.push('confirmed-concurrent-efo-scenario');
  if(years.some(y=>y.status==='concurrent-efo-scenario'&&y.trace.historicalCeiling))assumptions.push('confirmed-efo-historical-ceiling');
  if(years.some(y=>y.status==='concurrent-efo-scenario'&&(y.trace.additionalEfoDays??0)>0))assumptions.push('confirmed-independent-efo-days');
  if(years.some(y=>(y.status==='overlapping-wage-scenario'||y.status==='composed-mandate-scenario'||y.status==='ekho-scenario'||y.status==='mixed-regime-scenario'||y.status==='concurrent-efo-scenario')&&y.trace.wageAbsences))assumptions.push('confirmed-distinct-wage-exact-absences');
  if(years.some(y=>(y.status==='overlapping-wage-scenario'||y.status==='composed-mandate-scenario'||y.status==='ekho-scenario'||y.status==='mixed-regime-scenario'||y.status==='concurrent-efo-scenario')&&y.trace.wageAbsences?.spanningPayments))assumptions.push('confirmed-distinct-wage-absence-envelope');
  if(years.some(y=>(y.status==='overlapping-wage-scenario'||y.status==='composed-mandate-scenario'||y.status==='ekho-scenario'||y.status==='mixed-regime-scenario'||y.status==='concurrent-efo-scenario')&&y.trace.sameWindowGroups))assumptions.push('confirmed-distinct-wage-same-window');
  if(years.some(y=>(y.status==='overlapping-wage-scenario'||y.status==='composed-mandate-scenario'||y.status==='ekho-scenario'||y.status==='mixed-regime-scenario'||y.status==='concurrent-efo-scenario')&&y.trace.partitionGroups))assumptions.push('confirmed-distinct-wage-partition-coverage');
  if(years.some(y=>(y.status==='overlapping-wage-scenario'||y.status==='composed-mandate-scenario'||y.status==='ekho-scenario'||y.status==='mixed-regime-scenario'||y.status==='concurrent-efo-scenario')&&y.trace.crossOwnerEnvelopes))assumptions.push('confirmed-distinct-wage-cross-owner-envelope');
  if(years.some(y=>y.status==='overlapping-wage-scenario'))assumptions.push('confirmed-overlapping-wage-scenario');
  if(years.some(y=>(y.status==='ekho-scenario'||y.status==='mixed-regime-scenario')&&y.trace.recognitionPreservedLeaveDays))assumptions.push('confirmed-recognition-preserving-leave');
  if(years.some(y=>y.status==='ekho-scenario'&&y.trace.bonusService))assumptions.push('confirmed-ordinary-bonus-full-service');
  if(years.some(y=>y.status==='ekho-scenario'))assumptions.push('confirmed-composed-ekho-scenario');
  if(years.some(y=>y.status==='ekho-scenario'&&y.trace.historicalCeiling!==undefined))assumptions.push('confirmed-ekho-historical-ceiling');
  if(years.some(y=>y.status==='ekho-scenario'&&y.trace.independentService?.length))assumptions.push('confirmed-ekho-independent-service');
  if(years.some(y=>y.status==='ekho-scenario'&&y.trace.independentService?.some(t=>t.overlapDays>0)))assumptions.push('confirmed-ekho-overlap-paid');
  if(years.some(y=>y.status==='ekho-scenario'&&y.trace.assumedOrdinaryFloor))assumptions.push('confirmed-ekho-ordinary-floor');
  if(years.some(y=>y.status==='missing-earnings-scenario'))assumptions.push('confirmed-missing-earnings-scenario');
  if(years.some(y=>y.status==='mixed-1998-scenario'))assumptions.push('confirmed-mixed-1998-scenario');
  if(years.some(y=>y.status==='cooperative-scenario'))assumptions.push('confirmed-cooperative-scenario');
  if(years.some(y=>y.status==='sequential-1996-scenario'))assumptions.push('confirmed-sequential-1996-scenario');
  if(years.some(y=>y.status==='no-records')) assumptions.push('blank-years-no-reported-earnings');
  if(reconciled&&review.concurrentService!.overlapYears.some(y=>!years.some(e=>e.year===y&&(e.status==='concurrent-baseline'||e.status==='mixed-regime-scenario'&&!!e.trace.overlapDays||e.status==='ekho-scenario'&&e.trace.independentService?.some(t=>t.overlapDays>0)||e.status==='composed-mandate-scenario'&&(e.trace.excludedSecondaryBase!==undefined||e.trace.longTerm?.some(t=>t.additionalDays<t.days))))))blockers.push('service-unavailable');
  if(years.some(y=>y.status==='unavailable')) blockers.push('unresolved-years');
  if(blockers.length)return unavailable();
  const serviceDays=review.recognisedDays!;
  // Both methods share the assumed pension base and amount-specific service.
  // Entitlement and divisor days remain unchanged.
  let reduction=0;
  for(const entry of years) {
    // Preserve authority service for the pre-1993 cooperative reference.
    if(cooperativeResearch?.has(entry.year))continue;
    if(entry.monthlyContributionFloor) {
      const trace=entry.monthlyContributionFloor.service;
      if(trace.amountDays<trace.insuredDays) {entry.proportionalService=trace;reduction+=trace.insuredDays-trace.amountDays;}
      continue;
    }
    if(entry.status==='taxable-unemployment-efo-scenario') {
      if(entry.trace.monthlyFloorAssumed)entry.contributionFloorUnresolved=true;
      continue;
    }
    const ordinary=entry.status==='reported'||entry.status==='reported-partial-year';
    const floor=ordinary?assumedContributionFloor(review,entry.row):undefined;
    if(floor&&ordinary) {
      entry.contributionFloor=floor;
      entry.row={...entry.row,regular:floor.pensionBase};
    } else if('row' in entry&&!(entry.status==='partial-insurance-baseline'&&(entry.trace.modernFloor?.mode==='single-month-no-uplift'||entry.trace.modernFloor?.mode==='composed-no-uplift'))&&!((entry.status==='concurrent-efo-scenario'||entry.status==='ekho-scenario'||entry.status==='mixed-regime-scenario'||entry.status==='overlapping-wage-scenario')&&entry.trace.assumedOrdinaryFloor===false)&&entry.year>=2020&&sourceRecordsForYear(review,entry.year).earnings.some(e=>e.category==='employee'&&e.end>='2020-09-01')) {
      entry.contributionFloorUnresolved=true;
    }
    // Tny 43(1) establishes unique service days, not how overlapping
    // sub-minimum bases are combined under Tny 39 and Vhr 56. The
    // concurrent years retain the explicitly disclosed no-reduction fallback.
    if(entry.status==='mixed-regime-scenario') {
      reduction+=entry.trace.independentPeriods?.reduce((sum,t)=>sum+t.days-t.amountDays,0)??0;
      continue;
    }
    if(entry.status==='composed-mandate-scenario') {
      reduction+=composedMandateServiceReduction(entry.trace);
      continue;
    }
    if(entry.status==='partial-insurance-baseline') {
      const trace=entry.proportionalService;
      if(trace)reduction+=trace.insuredDays-trace.amountDays;
      continue;
    }
    // Tny 39(1) does not enumerate ordinary insured company entrepreneurs.
    // This trace is conditional on the existing ordinary-regime classification;
    // never infer KATA status, cure a contribution debt or resolve overlaps.
    if(entry.year>=2013&&entry.year<=2019&&entry.status==='reported-base-baseline'&&
      entry.trace.sources.length>0&&entry.trace.sources.every(s=>s.category==='company-member'||s.category==='primary-company-member')) {
      entry.ordinaryCompanyService=true;
      continue;
    }
    // Pre-KATA ordinary sole proprietors are also outside Tny 39(1).
    // Keep the existing reported-base and regime assumptions; no new earnings path.
    if(entry.year>=1997&&entry.year<=2012&&entry.status==='reported-base-baseline'&&
      entry.trace.sources.length>0&&entry.trace.sources.every(s=>s.category==='self-employed')) {
      entry.ordinarySoleProprietorService=true;
      continue;
    }
    if(entry.status==='sequential-wage-mandate-baseline') {
      const trace=assumedSequentialWageMandateService(review,entry.row);
      if(trace) {
        entry.sequentialService=trace;
        reduction+=trace.insuredDays-trace.amountDays;
      }
      continue;
    }
    if(entry.status==='reported-base-baseline'&&entry.trace.sources.some(s=>s.category==='contractor')) {
      const trace=assumedMandateService(review,entry.row);
      if(trace) {
        entry.proportionalService=trace;
        reduction+=trace.insuredDays-trace.amountDays;
      } else entry.mandateServiceUnresolved=true;
      continue;
    }
    if(!ordinary)continue;
    const trace=floor?.service??assumedProportionalService(review,entry.row);
    if(trace&&trace.amountDays<trace.insuredDays) {entry.proportionalService=trace;reduction+=trace.insuredDays-trace.amountDays;}
  }
  if(reduction) {
    assumptions.splice(assumptions.indexOf('amount-service-equals-entitlement'),1,'assumed-proportional-service');
  }
  if(years.some(y=>y.sequentialService))assumptions.push('assumed-sequential-service');
  if(years.some(y=>y.status==='sequential-wage-mandate-baseline'&&!y.sequentialService))assumptions.push('unresolved-sequential-service');
  if(years.some(y=>y.status==='reported-base-baseline'&&y.proportionalService))assumptions.push('assumed-mandate-service');
  if(years.some(y=>y.ordinaryCompanyService))assumptions.push('ordinary-company-service');
  if(years.some(y=>y.ordinarySoleProprietorService))assumptions.push('ordinary-sole-proprietor-service');
  if(years.some(y=>y.mandateServiceUnresolved))assumptions.push('unresolved-mandate-service');
  if(years.some(y=>y.monthlyContributionFloor))assumptions.push('confirmed-monthly-contribution-floor');
  if(years.some(y=>y.contributionFloor))assumptions.push('assumed-contribution-floor');
  if(years.some(y=>y.contributionFloorUnresolved))assumptions.push('unresolved-contribution-floor');
  const earnings=years.flatMap(y=>'row' in y?[y.row]:[]);
  const amountServiceDays=serviceDays-reduction;
  if(amountServiceDays<1) {blockers.push('engine-rejected');return unavailable();}
  const requiredDays=Math.ceil(Math.min((Date.parse(review.start)-Date.UTC(FIRST_YEAR,0,1))/86400000,serviceDays)/2);
  // Never assert that older earnings have been exhausted or manufacture gap
  // dates to get a result. Supplementation requires additional evidence.
  if(earnings.reduce((n,r)=>n+r.days,0)<requiredDays) {
    blockers.push('insufficient-coverage');return unavailable();
  }
  return {status:'prepared',years,assumptions,input:{start:review.start,
    // Complete by construction *within the stated hypothetical scenario*, not
    // an assertion of verified real-world history or an authority decision.
    historyConfirmed:true,earnings,serviceDays,amountServiceDays,
    pensionType:serviceDays>=20*365?'full':'partial',delayDays:0}};
}

/** Discover research-only consent, including the receiving year's complete
 * source scope. Discovery does not issue tokens or activate an estimate. */
export function followingYearOtherWorkCareerScopes(review:RegistryReview) {
  const entry=review.years.find(e=>e.year===2010);
  const reference=entry&&followingYearOtherWorkNettingReferences(review,entry);
  if(!reference||!review.years.some(e=>e.year===2011))return;
  const scopes=[...reference.draft.scopes,{year:2011,rule:'other-work-income-year-allocation-research',sources:annualSourceRefs(review,2011)}];
  if(scopes.every(s=>preparationScopeValid(review,s)))return scopes;
}

/** Whole-career attribution sensitivity ONLY. No annual proposal is activated,
 * no favourable choice is made, and no prepared input is returned for export.
 * Hold all other preparation assumptions and both years' divisor days fixed. */
export function followingYearOtherWorkCareerReferences(review:RegistryReview,acceptance:PreparationAcceptance) {
  if(!Array.isArray(acceptance?.confirmations))return;
  const scopes=followingYearOtherWorkCareerScopes(review);
  if(!scopes||missingPreparationAssumptions(review,scopes,acceptance).length)return;
  const original=prepareSimplifiedPdf(review,acceptance);
  if(original.status!=='unavailable'||original.blockers.some(b=>b!=='unresolved-years')||
    original.years.filter(y=>y.status==='unavailable').map(y=>y.year).join(',')!=='2010')return;
  const entry=review.years.find(e=>e.year===2010)!;
  const reference=followingYearOtherWorkNettingReferences(review,entry)!;
  const preparation=preparePdf(review,acceptance,reference.draft);
  if(preparation.status!=='prepared')return;
  const {input,years}=preparation;
  const receiving=years.find(y=>y.year===2011);
  if(!receiving||!('row' in receiving))return;
  // Use the ordinary engine for coverage, all unaffected annual arithmetic
  // and validation of service. Replace only the two annual contributions to
  // the valorised total, without exposing this temporary calculation as a
  // baseline result. No supplementation is supported by this preparation.
  const plan=prepareDetailedPlan(years,true,true);
  if(!plan||plan.some(p=>p.status==='unavailable'))return;
  const evaluate=(detailed:boolean)=>{
    const earnings=input.earnings.map(row=>detailed&&row.year!==2010?plan.find(p=>p.year===row.year)?.row??row:row);
    const next=earnings.find(r=>r.year===2011);
    if(!next)return;
    const allocation=followingYearOtherWorkAllocationReferences(review,entry,{...receiving,row:next});
    if(!allocation)return;
    const baseline=calculatePension({...input,earnings});
    const affected=baseline.annual.filter(a=>a.year===2010||a.year===2011);
    if(affected.length!==2||baseline.pre1988.length||baseline.annual.some(a=>a.minimumWageDays!==0)||
      affected.some((a,i)=>a.days!==allocation.reportedYearAllocation[i]?.days||a.eligibleGross!==allocation.reportedYearAllocation[i]?.eligibleGross)||
      allocation.reportedYearTotal.gross!==allocation.paymentYearTotal.gross||allocation.reportedYearTotal.days!==allocation.paymentYearTotal.days)return;
    const unaffected=baseline.total-affected.reduce((n,a)=>n+a.valorised,0);
    const amount=(valorised:number)=>pensionAmount(unaffected+valorised,baseline.days,input.amountServiceDays,input.pensionType,input.delayDays,input.serviceDays).final;
    const reportedYear=amount(allocation.reportedYearTotal.valorised),paymentYear=amount(allocation.paymentYearTotal.valorised);
    return {reportedYear,paymentYear,difference:paymentYear-reportedYear,divisorDays:baseline.days};
  };
  try {
    const simplified=evaluate(false),detailed=evaluate(true);
    if(!simplified||!detailed||simplified.divisorDays!==detailed.divisorDays)return;
    const {missingEarningsYears,benefitYears,benefitContinuityYears,incompleteBenefitYears,benefitEfo}=evidenceYearQualifications(years);
    const flags:ResultQualification[]=['conditional-assumptions'];
    if(missingEarningsYears.length)flags.push('known-earnings-only');
    if(benefitContinuityYears.length)flags.push('unverified-benefit-continuity');
    if(incompleteBenefitYears.length)flags.push('incomplete-benefit-evidence');
    if(benefitEfo)flags.push('unverified-benefit-efo-divisor');
    if(benefitYears.length)flags.push('deferred-favourable-calculation');
    const qualifications:PdfResultQualifications={history:'reported-history-only',earlierHistory:'not-established',uncoveredAfterStatementDays:daysAfterStatement(review),missingEarningsYears,benefitYears,
      ...(benefitContinuityYears.length?{benefitContinuityYears}:{}),...(incompleteBenefitYears.length?{incompleteBenefitYears}:{}),simplified:flags,detailed:[...flags]};
    return {status:'research-only' as const,simplified,detailed,recognisedServiceDays:input.serviceDays,amountServiceDays:input.amountServiceDays,
      assumptions:preparation.assumptions,qualifications,receivingYearStatus:receiving.status,ceilingHypothesis:'source-year-held-fixed' as const,
      paymentDate:'not-established' as const,incomeYear:'not-established' as const,
      deferredBenefitYears:benefitYears,missingEarningsYears,
      history:'reported-history-only' as const};
  } catch(error) {if(!(error instanceof RangeError))throw error;return;}
}

/** Whole-career comparison for an isolated 1991 source shape only. All
 * other years must be prepared; no missing cooperative year is omitted. The
 * geometry carrier is used exclusively to obtain the existing career service
 * and coverage decisions. Its ordinary netting is NEVER evaluated. */
export function isolated1991CooperativeCareerReferences(review:RegistryReview,acceptance:PreparationAcceptance,assumedExcludedDays:number) {
  if(!Array.isArray(acceptance?.confirmations))return;
  const reference=isolated1991CooperativeReferences(review,assumedExcludedDays);
  if(!reference||missingPreparationAssumptions(review,[reference.scope],acceptance).length)return;
  const original=prepareSimplifiedPdf(review,acceptance);
  if(original.status!=='unavailable'||original.blockers.some(b=>b!=='unresolved-years')||
    original.years.filter(y=>y.status==='unavailable').map(y=>y.year).join(',')!=='1991')return;
  const carrier={year:1991,days:reference.days,regular:reference.gross,bonus:0,exempt:0};
  const preparation=preparePdf(review,acceptance,undefined,new Map([[carrier.year,carrier]]));
  if(preparation.status!=='prepared')return;
  const {input,years}=preparation;
  const plan=prepareDetailedPlan(years,true,true);
  if(!plan||plan.some(p=>p.year!==1991&&p.status==='unavailable'))return;
  const evaluate=(detailed:boolean)=>{
    const unaffected=input.earnings.filter(r=>r.year!==1991).map(row=>detailed?plan.find(p=>p.year===row.year)?.row??row:row);
    // The unaffected rows retain the ordinary engine's annual validation.
    // Check award-date geometry explicitly: half-coverage of the unaffected
    // subset alone is not required. Include the cooperative divisor once.
    if(new Set(unaffected.map(r=>r.year)).size!==unaffected.length||unaffected.some(row=>
      !Number.isSafeInteger(row.days)||row.days<1||row.days>availableDays(row.year,input.start)||
      (row.capDays!==undefined&&(!Number.isSafeInteger(row.capDays)||row.capDays<(row.assumedEfoOutsideCap===undefined?1:0)||row.capDays>availableDays(row.year,input.start)))||
      reviewedOrdinaryComponents(row).some(c=>c.paymentTo>=input.start)||
      (!row.regular&&!row.bonus&&!row.exempt&&!reviewedOrdinaryComponents(row).some(c=>c.gross))))return;
    const annual=unaffected.map(row=>netEarnings(row));
    if(annual.some(a=>a.minimumWageDays!==0))return;
    const days=annual.reduce((n,a)=>n+a.days,reference.days);
    const requiredDays=Math.ceil(Math.min((Date.parse(input.start)-Date.UTC(FIRST_YEAR,0,1))/86400000,input.serviceDays)/2);
    if(days<requiredDays||days>input.serviceDays)return;
    const total=annual.reduce((n,a)=>n+a.valorised,0);
    const amount=(v:number)=>pensionAmount(total+v,days,input.amountServiceDays,input.pensionType,input.delayDays,input.serviceDays).final;
    const pair=(v:typeof reference.valorised.pensionOnly)=>({thirtyDay:amount(v.thirtyDay),calendar:amount(v.calendar)});
    return {pensionOnly:pair(reference.valorised.pensionOnly),pensionAndWorker:pair(reference.valorised.pensionAndWorker),divisorDays:days};
  };
  try {
    const simplified=evaluate(false),detailed=evaluate(true);
    if(!simplified||!detailed||simplified.divisorDays!==detailed.divisorDays)return;
    const {missingEarningsYears,benefitYears,benefitContinuityYears,incompleteBenefitYears,benefitEfo}=evidenceYearQualifications(years);
    return {status:'research-only' as const,simplified,detailed,assumedExcludedDays,
      recognisedServiceDays:input.serviceDays,amountServiceDays:input.amountServiceDays,
      assumptions:preparation.assumptions,missingEarningsYears,deferredBenefitYears:benefitYears,benefitContinuityYears,incompleteBenefitYears,benefitEfo,
      history:'reported-history-only' as const,incomeEvidence:reference.incomeEvidence,divisorEvidence:reference.divisorEvidence};
  } catch(error) {if(!(error instanceof RangeError))throw error;return;}
}

/** Discover the exact source-scoped reference matrix for ALL remaining blocked
 * years. No substitution for unrelated unresolved years or unsupported shapes. */
function combinedCooperativeMatrix(review:RegistryReview,acceptance:PreparationAcceptance) {
  const original=prepareSimplifiedPdf(review,acceptance);
  if(original.status!=='unavailable'||original.blockers.some(b=>b!=='unresolved-years'))return;
  const blocked=original.years.filter(y=>y.status==='unavailable');
  if(blocked.length<2)return;
  const annual=blocked.map(({year})=>[0,30].flatMap(excluded=>{
    const reference=cooperativeAnnualReferences(review,year,excluded);
    return reference?[reference]:[];
  }));
  // Require the zero-exclusion reference for each year. A short cooperative
  // spell may not admit thirty exclusions: report its actual tested set.
  if(annual.some(a=>a[0]?.choices[0]?.assumedExcludedDays!==0))return;
  return annual;
}
export function combinedCooperativeCareerScopes(review:RegistryReview,acceptance:PreparationAcceptance) {
  return combinedCooperativeMatrix(review,acceptance)?.flatMap(a=>a.map(r=>r.scope));
}

/** Cartesian sensitivity only, never an estimator or legally favourable
 * selection. Independent year choices are hypotheses, not probability or
 * legal bounds. All other preparation decisions remain fixed. */
export function combinedCooperativeCareerReferences(review:RegistryReview,acceptance:PreparationAcceptance) {
  if(!Array.isArray(acceptance?.confirmations))return;
  const matrix=combinedCooperativeMatrix(review,acceptance);
  if(!matrix||missingPreparationAssumptions(review,matrix.flatMap(a=>a.map(r=>r.scope)),acceptance).length)return;
  const carriers=new Map(matrix.map(a=>[a[0]!.carrier.year,a[0]!.carrier]));
  const preparation=preparePdf(review,acceptance,undefined,carriers);
  if(preparation.status!=='prepared')return;
  const {input,years}=preparation;
  // Do not run even the detailed-plan dispatch for the geometry carriers.
  const plan=prepareDetailedPlan(years.filter(y=>!carriers.has(y.year)),true,true);
  if(!plan||plan.some(p=>p.status==='unavailable'))return;
  const unaffected=(detailed:boolean)=>{
    const rows=input.earnings.filter(r=>!carriers.has(r.year)).map(r=>detailed?plan.find(p=>p.year===r.year)?.row??r:r);
    if(new Set(rows.map(r=>r.year)).size!==rows.length||rows.some(row=>
      !Number.isSafeInteger(row.days)||row.days<1||row.days>availableDays(row.year,input.start)||
      (row.capDays!==undefined&&(!Number.isSafeInteger(row.capDays)||row.capDays<(row.assumedEfoOutsideCap===undefined?1:0)||row.capDays>availableDays(row.year,input.start)))||
      reviewedOrdinaryComponents(row).some(c=>c.paymentTo>=input.start)||
      (!row.regular&&!row.bonus&&!row.exempt&&!reviewedOrdinaryComponents(row).some(c=>c.gross))))return;
    const annual=rows.map(r=>netEarnings(r));
    if(annual.some(a=>a.minimumWageDays!==0))return;
    return {days:annual.reduce((n,a)=>n+a.days,0),total:annual.reduce((n,a)=>n+a.valorised,0)};
  };
  type Witness={monthlyPension:number;divisorDays:number;choices:CooperativeChoice[]};
  type Extrema={minimum:Witness;maximum:Witness};
  try {
    // Ensure the private preparation really consumed exactly the intended
    // carriers rather than an earlier active dispatch branch.
    if([...carriers].some(([year,row])=>input.earnings.find(r=>r.year===year)!==row))return;
    const s=unaffected(false),d=unaffected(true);
    if(!s||!d||s.days!==d.days)return;
    const requiredDays=Math.ceil(Math.min((Date.parse(input.start)-Date.UTC(FIRST_YEAR,0,1))/86400000,input.serviceDays)/2);
    const choicesByYear=matrix.map(a=>a.flatMap(r=>r.choices));
    let simplified:Extrema|undefined,detailed:Extrema|undefined,evaluatedCount=0,coverageRejectedCount=0;
    let minimumDivisorDays=Infinity,maximumDivisorDays=0;
    // Only zero-exclusion references are eligible for this paired experiment.
    // Use the recognised cooperative portions of the actual matched intervals,
    // not whole-year carrier days in mixed years or post-1992 service.
    const specialDays=matrix.reduce((n,a)=>n+a[0]!.pre1993CooperativeServiceDays,0);
    type MonthlyPair=ReturnType<typeof cooperativeMonthlyAverageReferences>;
    type MonthlyRange={minimumDifference:MonthlyPair;maximumDifference:MonthlyPair};
    let monthlySimplified:MonthlyRange|undefined,monthlyDetailed:MonthlyRange|undefined,monthlyCount=0;
    const extendMonthly=(range:MonthlyRange|undefined,pair:MonthlyPair):MonthlyRange=>!range?{minimumDifference:pair,maximumDifference:pair}:{
      minimumDifference:pair.difference<range.minimumDifference.difference?pair:range.minimumDifference,
      maximumDifference:pair.difference>range.maximumDifference.difference?pair:range.maximumDifference};
    // These are subsets of the existing experiment, not approved defaults.
    // In particular, zero exclusions is not evidence that none occurred.
    const specialPeriodCandidate=(c:CooperativeChoice)=>c.year<=1990?c.model==='mixedTaxPeriod':
      c.year===1991?['pensionOnly/thirtyDay','pensionAndWorker/thirtyDay'].includes(c.model):
      c.year===1992?['pensionHealth/thirtyDay','pensionHealthAndWorker/thirtyDay'].includes(c.model):c.year===1993;
    const subsets=[
      {kind:'zeroExclusions' as const,includes:(cs:CooperativeChoice[])=>cs.every(c=>c.assumedExcludedDays===0)},
      {kind:'specialPeriodZeroExclusions' as const,includes:(cs:CooperativeChoice[])=>cs.every(c=>specialPeriodCandidate(c)&&c.assumedExcludedDays===0)},
      {kind:'specialPeriodPre1993Stress' as const,includes:(cs:CooperativeChoice[])=>cs.every(c=>specialPeriodCandidate(c)&&(c.year<1993||c.assumedExcludedDays===0))},
    ].map(subset=>({...subset,evaluatedCount:0,coverageRejectedCount:0,simplified:undefined as Extrema|undefined,detailed:undefined as Extrema|undefined}));
    const visit=(choices:CooperativeChoice[],index:number,total:number,days:number)=>{
      if(index<choicesByYear.length) {
        for(const c of choicesByYear[index]!)visit([...choices,c],index+1,total+c.valorised,days+c.days);
        return;
      }
      const matching=subsets.filter(subset=>subset.includes(choices));
      if(days<requiredDays||days>input.serviceDays){coverageRejectedCount++;for(const subset of matching)subset.coverageRejectedCount++;return;}
      const witness=(base:number):Witness=>({monthlyPension:pensionAmount(base+total,days,input.amountServiceDays,input.pensionType,input.delayDays,input.serviceDays).final,divisorDays:days,choices});
      const extend=(range:Extrema|undefined,w:Witness):Extrema=>!range?{minimum:w,maximum:w}:{minimum:w.monthlyPension<range.minimum.monthlyPension?w:range.minimum,maximum:w.monthlyPension>range.maximum.monthlyPension?w:range.maximum};
      const sw=witness(s.total),dw=witness(d.total);
      simplified=extend(simplified,sw);detailed=extend(detailed,dw);evaluatedCount++;
      if(specialDays>0&&choices.every(c=>specialPeriodCandidate(c)&&c.assumedExcludedDays===0)) {
        monthlySimplified=extendMonthly(monthlySimplified,cooperativeMonthlyAverageReferences(s.total+total,days,specialDays));
        monthlyDetailed=extendMonthly(monthlyDetailed,cooperativeMonthlyAverageReferences(d.total+total,days,specialDays));
        monthlyCount++;
      }
      for(const subset of matching){subset.simplified=extend(subset.simplified,sw);subset.detailed=extend(subset.detailed,dw);subset.evaluatedCount++;}
      minimumDivisorDays=Math.min(minimumDivisorDays,days);maximumDivisorDays=Math.max(maximumDivisorDays,days);
    };
    visit([],0,0,s.days);
    if(!simplified||!detailed)return;
    const range=(r:Extrema)=>({...r,spread:r.maximum.monthlyPension-r.minimum.monthlyPension});
    const {missingEarningsYears,benefitYears,benefitContinuityYears,incompleteBenefitYears,benefitEfo}=evidenceYearQualifications(years);
    return {status:'research-only' as const,rangeKind:'tested-hypotheses-not-legal-bounds' as const,
      annualOptions:choicesByYear.map(a=>({year:a[0]!.year,excludedDays:[...new Set(a.map(c=>c.assumedExcludedDays))],count:a.length})),
      combinationCount:evaluatedCount+coverageRejectedCount,evaluatedCount,coverageRejectedCount,minimumDivisorDays,maximumDivisorDays,
      simplified:range(simplified),detailed:range(detailed),
      researchSubsets:subsets.map(({kind,evaluatedCount,coverageRejectedCount,simplified,detailed})=>({kind,
        combinationCount:evaluatedCount+coverageRejectedCount,evaluatedCount,coverageRejectedCount,
        simplified:simplified?range(simplified):null,detailed:detailed?range(detailed):null})),
      monthlyAveragingComparison:monthlyCount?{status:'research-only' as const,model:'weighted-months-zero-cooperative-exclusions' as const,
        evaluatedCount:monthlyCount,specialDays,simplified:monthlySimplified!,detailed:monthlyDetailed!}:null,
      recognisedServiceDays:input.serviceDays,amountServiceDays:input.amountServiceDays,
      assumptions:preparation.assumptions,missingEarningsYears,deferredBenefitYears:benefitYears,benefitContinuityYears,incompleteBenefitYears,benefitEfo,
      history:'reported-history-only' as const,earlierHistory:'not-established' as const,uncoveredAfterStatementDays:daysAfterStatement(review),incomeEvidence:'assumed-taxable-eligible' as const,divisorEvidence:'assumed-not-established' as const};
  } catch(error) {if(!(error instanceof RangeError))throw error;return;}
}

/** Calculate only when the complete scenario is prepared; keep engine failures
 * distinct from unclassified source records. No partial estimate on failure. */
type OrdinaryComparison=ReturnType<typeof calculateEstimates>;
type PdfComparisonResult=Omit<OrdinaryComparison,'detailed'>&{detailed:OrdinaryComparison['detailed']|
  {status:'favourable-calculated'; comparison:ReturnType<typeof compareAssumedBenefit>; difference:number; years:readonly DetailedYearPlan[]}|
  {status:'favourable-unavailable'; reason:string}|
  (Omit<Extract<OrdinaryComparison['detailed'],{status:'calculated'}>,'status'>&
    {status:'conditional-calculated'; deferredBenefitYears:readonly number[]; historicalGyesReferences:ReturnType<typeof historicalGyesReferences>; benefitUpperBound:ReturnType<typeof benefitUpperBoundReference>})};
// Successful results expose the exact service inputs shared by both modes.
// Unavailable estimates do not expose a purported calculated service total.
type PdfCalculationOutcome =
  | (PreparationTrace & {status:'calculated'; serviceDays:number; amountServiceDays:number; result:PdfComparisonResult})
  | (PreparationTrace & {status:'unavailable'; blockers:readonly BaselineBlocker[]});
/** Result qualifications describe evidence, not statutory correctness. They
 * are independent of whether the arithmetic succeeded. A detailed comparison
 * can resolve a benefit choice that the simplified amount has not made. */
export type ResultQualification = 'unverified-benefit-efo-divisor'|'unverified-benefit-continuity'|'incomplete-benefit-evidence'|'supported-estimate'|'conditional-assumptions'|'known-earnings-only'|'deferred-favourable-calculation';
export interface PdfResultQualifications {
  readonly history: 'reported-history-only'|'reported-history-with-supplement';
  /** A reconciliation interval does not establish that earlier service is absent. */
  readonly earlierHistory: 'not-established';
  /** Explicit supplementary wage-as-base hypothesis below the part-time wage reference. */
  readonly partTimeBelowMinimumMonths?: readonly string[];
  /** Calendar days after the statement not covered by the scenario; null when
   * only a prepared input (without a statement) is available. Not lost service. */
  readonly uncoveredAfterStatementDays: number|null;
  readonly missingEarningsYears: readonly number[];
  readonly benefitYears: readonly number[];
  readonly benefitContinuityYears?: readonly number[];
  readonly incompleteBenefitYears?: readonly number[];
  readonly simplified: readonly ResultQualification[];
  readonly detailed: readonly ResultQualification[]|null;
}
export type PdfEstimate =
  | (Extract<PdfCalculationOutcome,{status:'calculated'}>&{qualifications:PdfResultQualifications})
  | Extract<PdfCalculationOutcome,{status:'unavailable'}>;

// Ordinary-model assumptions are distinguished from additional preparation
// assumptions even though earlier career completeness remains unverified.
const ordinaryModelAssumptions:readonly BaselineAssumption[]=[
  'reported-history-only','amount-service-equals-entitlement','ordinary-domestic-no-delay',
  'standard-ordinary-netting','blank-years-no-reported-earnings',
];
function evidenceYearQualifications(years:readonly BaselineYear[]) {
  const missingEarningsYears=years.filter(y=>y.status==='missing-earnings-scenario'||y.status==='sequential-1996-scenario'&&y.trace.uncoveredDays>0).map(y=>y.year);
  const benefitYears=years.filter(y=>y.status==='benefit-baseline'||y.status==='mixed-benefit-baseline'||y.status==='historical-unemployment-scenario'||y.status==='taxable-unemployment-efo-scenario'||y.status==='mixed-1998-scenario').map(y=>y.year);
  const benefitContinuityYears=years.filter(y=>y.status==='historical-unemployment-scenario'&&y.continuationHypothesis).map(y=>y.year);
  const incompleteBenefitYears=years.filter(y=>y.status==='historical-unemployment-scenario'&&y.continuationHypothesis&&y.trace.reportedBaseIncomplete).map(y=>y.year);
  return {missingEarningsYears,benefitYears,benefitContinuityYears,incompleteBenefitYears,benefitEfo:years.some(y=>y.status==='taxable-unemployment-efo-scenario')};
}
function qualifyEstimate(outcome:PdfCalculationOutcome,history:PdfResultQualifications['history'],uncoveredAfterStatementDays:number|null):PdfEstimate {
  if(outcome.status!=='calculated')return outcome;
  const {years,assumptions,result}=outcome;
  const {missingEarningsYears,benefitYears,benefitContinuityYears,incompleteBenefitYears,benefitEfo}=evidenceYearQualifications(years);
  const conditional=history==='reported-history-with-supplement'||hasConfirmedScenario(years)||assumptions.some(a=>!ordinaryModelAssumptions.includes(a));
  const flags=(deferred:boolean,additionalAssumptions=false):ResultQualification[]=>{
    const values:ResultQualification[]=[];
    if(conditional||additionalAssumptions)values.push('conditional-assumptions');
    if(missingEarningsYears.length)values.push('known-earnings-only');
    if(benefitContinuityYears.length)values.push('unverified-benefit-continuity');
    if(incompleteBenefitYears.length)values.push('incomplete-benefit-evidence');
    if(benefitEfo)values.push('unverified-benefit-efo-divisor');
    if(deferred&&benefitYears.length)values.push('deferred-favourable-calculation');
    // No PDF-only input establishes the absence of earlier recognised service.
    // Do not label an amount as supported on the strength of the end date alone.
    return values;
  };
  const d=result.detailed;
  const detailed=d.status==='favourable-calculated'?flags(false,true):
    d.status==='calculated'||d.status==='conditional-calculated'?flags(true,d.status==='conditional-calculated'||d.years.some(y=>y.status==='estimated'||y.status==='pdf-data')):null;
  return {...outcome,qualifications:{history,earlierHistory:'not-established',uncoveredAfterStatementDays,missingEarningsYears,benefitYears,...(benefitContinuityYears.length?{benefitContinuityYears}:{}),...(incompleteBenefitYears.length?{incompleteBenefitYears}:{}),simplified:flags(true),detailed}};
}
function daysAfterStatement(review:RegistryReview):number|null {
  if(!review.coverage)return null;
  const days=(Date.parse(review.start)-Date.parse(review.coverage.end))/86400000-1;
  return Number.isSafeInteger(days)&&days>=0?days:null;
}

/** Local read-only audit of the actual simplified input rows and annual results.
 * Do not turn missing/excluded years into zero earnings or split 1992 by inference. */
export function baselineAuditRows(estimate:PdfEstimate) {
  if(estimate.status!=='calculated')return;
  const annual=estimate.result.simplified.annual;
  return estimate.years.flatMap(entry=>{
    if(!('row' in entry))return [];
    const r=entry.row,net=annual.find(a=>a.year===r.year)!;
    return [{year:r.year,regular:r.regular,bonus:r.bonus,exempt:r.exempt,days:r.days,
      eligibleGross:net.eligibleGross,net:net.net,valorised:net.valorised}];
  });
}
function hasConfirmedScenario(years:readonly BaselineYear[]):boolean {
  return years.some(y=>!!y.monthlyContributionFloor||(y.status==='jenyi-baseline'&&y.trace.assumedSicknessDays!==undefined)||(y.status==='partial-insurance-baseline'&&(y.trace.historicalCeiling!==undefined||y.trace.transitionCeiling||y.trace.modernFloor))||y.status==='mixed-regime-scenario'||y.status==='composed-mandate-scenario'||y.status==='concurrent-efo-scenario'||y.status==='overlapping-wage-scenario'||y.status==='ekho-scenario'||y.status==='missing-earnings-scenario'||y.status==='cooperative-scenario'||y.status==='sequential-1996-scenario'||y.status==='mixed-1998-scenario'||y.status==='historical-unemployment-scenario'||y.status==='taxable-unemployment-efo-scenario');
}
function estimatePdf(review:RegistryReview,compare:boolean,acceptance:PreparationAcceptance={confirmations:[]}):PdfEstimate {
  const preparation=prepareSimplifiedPdf(review,acceptance);
  if(preparation.status==='unavailable')return preparation;
  return qualifyEstimate(estimatePreparedPdf(preparation,compare),'reported-history-only',daysAfterStatement(review));
}

function estimatePreparedPdf(preparation:Extract<BaselinePreparation,{status:'prepared'}>,compare:boolean,extraPlan:readonly DetailedYearPlan[]=[]):PdfCalculationOutcome {
  const {years,assumptions,input}=preparation;
  const service={serviceDays:input.serviceDays,amountServiceDays:input.amountServiceDays};
  const benefits=years.flatMap(y=>y.status==='benefit-baseline'||y.status==='mixed-benefit-baseline'||y.status==='historical-unemployment-scenario'?[y.trace]:[]);
  const conditional=hasConfirmedScenario(years);
  const originalPlan=compare?prepareDetailedPlan(years,benefits.length>0||conditional,conditional):undefined;
  const plan=originalPlan?[...originalPlan,...extraPlan]:undefined;
  if(compare&&benefits.length&&!conditional) {
    try {
      const {simplified}=calculateEstimates(input);
      if(benefits.some(b=>b.exclusionOnly))return {status:'calculated',years,assumptions,...service,result:{simplified,detailed:{status:'favourable-unavailable',reason:'A történeti ellátások beszámításával járó képzett adó és járulék számítása még nem igazolt; csak az ellátás nélküli egyszerűsített változat érhető el.'}}};
      if(benefits.length!==1)return {status:'calculated',years,assumptions,...service,result:{simplified,detailed:{status:'favourable-unavailable',reason:'Több ellátási év esetén a kedvezőbb számításhoz szükséges jogszabályi csoportosítás még nem tisztázott.'}}};
      try {
        // Reuse ordinary detailed refinements in BOTH alternatives. The baseline
        // is independently preserved even if the benefit comparison fails.
        const common={...input,earnings:input.earnings.map(row=>plan?.find(p=>p.year===row.year)?.row??row)};
        const comparison=compareAssumedBenefit(common,benefits[0]!,benefits[0]!.wage);
        const preferred=comparison.preferred==='included'?comparison.included:comparison.excluded;
        return {status:'calculated',years,assumptions,...service,result:{simplified,detailed:{status:'favourable-calculated',comparison,difference:preferred.final-simplified.final,years:plan??[]}}};
      } catch(error) {
        if(!(error instanceof RangeError))throw error;
        return {status:'calculated',years,assumptions,...service,result:{simplified,detailed:{status:'favourable-unavailable',reason:'A két ellátási változat nem számítható ki érvényesen.'}}};
      }
    } catch(error) {
      if(!(error instanceof RangeError))throw error;
      return {status:'unavailable',years,assumptions,blockers:['engine-rejected']};
    }
  }
  return calculatePreparedOrdinary(preparation,plan);
}

/** Evaluate a prepared ordinary-only comparison. A rejected refinement never
 * hides a valid baseline. The caller must resolve all preparation blockers first. */
export function calculatePreparedOrdinaryPdf(preparation:Extract<BaselinePreparation,{status:'prepared'}>,plan?:readonly DetailedYearPlan[]):PdfEstimate {
  return qualifyEstimate(calculatePreparedOrdinary(preparation,plan),'reported-history-only',null);
}
function calculatePreparedOrdinary(preparation:Extract<BaselinePreparation,{status:'prepared'}>,plan?:readonly DetailedYearPlan[]):PdfCalculationOutcome {
  const {years,assumptions,input}=preparation;
  const service={serviceDays:input.serviceDays,amountServiceDays:input.amountServiceDays};
  try {
    const result=calculateEstimates(input,plan);
    if(hasConfirmedScenario(years)&&result.detailed.status==='calculated') {
      // Conditional ordinary comparison keeps all baseline benefit exclusions,
      // including GYES embedded in the mixed 1998 scenario. No favourable choice.
      const deferredBenefitYears=years.filter(y=>y.status==='benefit-baseline'||y.status==='mixed-benefit-baseline'||y.status==='historical-unemployment-scenario'||y.status==='taxable-unemployment-efo-scenario'||y.status==='mixed-1998-scenario').map(y=>y.year);
      const gyes=historicalGyesReferences(years,result.detailed.years);
      return {status:'calculated',years,assumptions,...service,result:{simplified:result.simplified,
        detailed:{...result.detailed,status:'conditional-calculated',deferredBenefitYears,historicalGyesReferences:gyes,benefitUpperBound:benefitUpperBoundReference(years,result.detailed.calculation,gyes)}}};
    }
    return {status:'calculated',years,assumptions,...service,result};
  } catch(error) {
    if(!(error instanceof RangeError))throw error;
    if(plan) {
      // Retry the unchanged baseline only. A failed detailed branch must not
      // suppress it or quietly publish an identical detailed result.
      try {
        const {simplified}=calculateEstimates(input);
        const decisions:DetailedYearPlan[]=plan.map(p=>p.status==='estimated'||p.status==='pdf-data'?{year:p.year,status:'unavailable',reason:'A részletes tesztszámítás nem ad érvényes eredményt.'}:p);
        return {status:'calculated',years,assumptions,...service,result:{simplified,detailed:{status:'unavailable',years:decisions}}};
      } catch(baselineError) {
        if(!(baselineError instanceof RangeError))throw baselineError;
      }
    }
    return {status:'unavailable',years,assumptions,blockers:['engine-rejected']};
  }
}
export function estimateSimplifiedPdf(review:RegistryReview,acceptance:PreparationAcceptance={confirmations:[]}):PdfEstimate {
  return estimatePdf(review,false,acceptance);
}

/** Refine only years with a supported, differently rated reported base.
 * All other earnings years retain their baseline inputs, explicitly. Never
 * infer payment dates or create reviewed-income confirmations from PDF labels. */
export function prepareDetailedPlan(years:readonly BaselineYear[],includeFallbacks=false,deferBenefits=false):DetailedYearPlan[]|undefined {
  const plan:DetailedYearPlan[]=years.flatMap((entry):DetailedYearPlan[]=>{
    if(!('row' in entry))return [];
    const fallback:DetailedYearPlan={year:entry.year,status:'simplified',reason:'Nincs további alkalmazott részletes szabály; az egyszerűsített éves adatokat megtartjuk.'};
    if(entry.status==='mixed-regime-scenario') {
      const reason='Külön közölt alapokat feltételezünk; az EFO-ra az egyszerűsített levonás, az EKHO-ra a feltételezett külön nettósítás, minden keresetre közös adószámítás vonatkozik. A két módszer osztónapjai és szolgálati ideje azonosak.';
      if(entry.year<=2012&&entry.trace.mandateBase)return [{year:entry.year,status:'estimated',row:{...entry.row,assumedMandateBase:entry.trace.mandateBase,assumedMandatePeriod:'1997-2012-composed-standard'},reason:reason+' A megbízási alapra feltételezett '+(entry.trace.mandateRateTenths!/10)+'%-os levonást alkalmazunk; a szokásos járulékrend és a közös plafon feltételezett.'}];
      if(entry.year<2020&&entry.trace.mandateBase)return [{year:entry.year,status:'estimated',row:{...entry.row,assumedMandateBase:entry.trace.mandateBase,assumedMandatePeriod:'2013-2019-composed-standard'},reason:reason+' A megbízási alapra feltételezett 17%-os levonást alkalmazunk.'}];
      if(entry.year===2020&&entry.trace.oldLawBase)return [{year:entry.year,status:'estimated',row:{...entry.row,assumedMandateBase:entry.trace.oldLawBase,assumedMandatePeriod:'2020-H1-composed-standard'},reason:reason+' A július 1. előtti külön megbízási alapra feltételezett 17%-os, a későbbi megbízásra 18,5%-os levonást alkalmazunk; a kifizetési időszak és a különleges átmeneti szabályok, kedvezmények hiánya feltételezett.'}];
      return [{...fallback,reason:reason+(entry.year===2020&&entry.trace.mandateBase?' A július 1. utáni megbízási alapra 18,5%-ot alkalmazunk; a kifizetési időszak és a különleges átmeneti szabályok, kedvezmények hiánya feltételezett.':'')}];
    }
    if(entry.status==='taxable-unemployment-efo-scenario')return [{...fallback,reason:'Kutatási változat: az EFO-alap egyszerűsített nettósítása és az ellátás alatti EFO-napok osztóba számítása nem igazolt; a kedvezőbb ellátásszámítást nem végezzük el.'}];
    if(entry.status==='concurrent-efo-scenario')return [{...fallback,reason:'Az EFO közölt ellátási alapjára is az egyszerűsített éves járulék- és adólevonást alkalmazzuk. Az EFO külön nyugdíjszámítási nettósítása nem igazolt; a közölt elméleti járulék nem tényleges levonás.'}];
    if(entry.status==='cooperative-scenario')return [{year:entry.year,status:'simplified',reason:'Feltételes szövetkezeti kereset: a munkaviszony vagy vállalkozási jellegű jogviszony nem azonosítható. A 11,5%-os egyszerűsített levonást megtartjuk, a munkavállalói járulék tényleges alkalmazhatósága nem igazolt.'}];
    if(entry.status==='sequential-1996-scenario')return [{year:entry.year,status:'estimated',row:{...entry.row,assumedEarlyEntrepreneurBase:entry.trace.reportedBase},
      reason:'Feltételezés: az 1996. évi külön közölt JEL alapra 10% levonás (6% nyugdíj- és 4% egészségbiztosítási járulék), a JENYI keresetre és jutalomra változatlanul 11,5%. A főfoglalkozás és a kifizetés éve feltételezett; a feltételes alap, plafon, osztónap és szolgálati idő nem változik.'}];
    if(entry.status==='reported-base-baseline'&&(entry.year===1995||entry.year===1996)) {
      const kind=entry.year===1995?'primary-sole-proprietor':'primary-company-member';
      const category=entry.year===1995?'self-employed':'primary-company-member';
      const regime=ordinaryRegimeForYear(entry.year,kind);
      const sources=entry.trace.sources;
      if(regime&&sources.length===1&&sources.every(s=>s.category===category&&s.start>=regime.from&&s.end<=regime.to)&&
        entry.row.capAlreadyApplied===true&&sources[0]!.base===entry.row.regular) {
        return [{year:entry.year,status:'estimated',row:{...entry.row,assumedEarlyEntrepreneurBase:entry.row.regular},
          reason:'Feltételezés: a közölt vállalkozói alapra a szokásos 10%-os levonást (6% nyugdíj- és 4% egészségbiztosítási járulék) alkalmazzuk 11,5% helyett. A főfoglalkozás, azonos járulékalap és a közölt időszak szerinti kifizetés feltételezett; a tényleges kifizetési időpont és az eltérő szabályok nem igazoltak.'+(entry.year===1995?' Az 1995. évi képzett adókedvezmény egyszerűsített szabálya változatlan.':'')}];
      }
    }
    if(entry.status==='composed-mandate-scenario'&&entry.year>=2020) {
      const base=entry.trace.oldLawBase??0;
      if(!base)return [{...fallback,reason:'A feltételezett szokásos biztosított megbízási alapra is 18,5% levonást alkalmazunk; az egyszerűsített éves nettósítás változatlan.'+(entry.trace.longTerm?' A külön tartós megbízási alapot a teljes beszámítható járulékalapnak feltételezzük; nincs további alsóhatár-emelés.'+(entry.trace.mandateBase>entry.trace.longTerm.reduce((n,t)=>n+t.base,0)?' A többi megbízási címkét szokásos jogviszonynak feltételezzük.':''):entry.year===2026?' A 2026. évi címkét nem tartós megbízásnak feltételezzük.':'')}];
      return [{year:entry.year,status:'estimated',row:{...entry.row,assumedMandateBase:base,assumedMandatePeriod:'2020-H1-composed-standard'},reason:'A külön, július 1. előtti megbízási alapra feltételezett 17%-os levonást, a többi keresetre 18,5%-ot alkalmazunk. A kifizetési időszak, az átmeneti és különleges szabályok hiánya feltételezett.'}];
    }
    if(entry.status==='composed-mandate-scenario'&&entry.trace.pre1997Primary)return [{year:entry.year,status:'estimated',row:{...entry.row,...(entry.trace.mandateBase?{assumedMandateBase:entry.trace.mandateBase,assumedMandatePeriod:'1988-1996-independent-standard' as const}:{})},reason:(entry.trace.excludedSecondaryBase!==undefined?'A teljes törvényes munkaidős főfoglalkozás mellett végzett megbízást nem számítjuk be (feltételezés). ':'')+(entry.trace.mandateBase?'Az egymást nem átfedő, elismert megbízási időszakokat főfoglalkozásnak és a közölt alapot beszámíthatónak feltételezzük. A részletes megbízási levonás 10%; a kifizetés ideje és az alkalmazandó korabeli szabály feltételezett. ':'')+'1997 előtt nincs minimálbér-arányos szolgálatiidő-csökkentés.'}];
    if(entry.status==='composed-mandate-scenario'&&entry.year<=2012)return [{year:entry.year,status:'estimated',row:{...entry.row,assumedMandateBase:entry.trace.mandateBase,assumedMandatePeriod:'1997-2012-composed-standard'},reason:'A közölt megbízási alapra a szokásos '+(entry.trace.rateTenths/10)+'%-os levonást feltételezzük. A heti 36 órás mentesség, a kifizetés ideje és a közös plafon elszámolása nem igazolt.'+(entry.trace.unexplainedExcludedDays?` ${entry.trace.unexplainedExcludedDays} további, nem elismert napot kereset nélkülinek feltételezünk; az ok és a dátumok ismeretlenek.`:'')}];
    if(entry.status==='composed-mandate-scenario')return [{year:entry.year,status:'estimated',row:{...entry.row,assumedMandateBase:entry.trace.mandateBase,assumedMandatePeriod:'2013-2019-composed-standard'},reason:'A közölt megbízási alapra feltételezett 17%-os levonást, a munkabérre és jutalomra 18,5%-ot alkalmazunk. A megbízás biztosítása, külön kifizetése, azonos járulékalapja, kifizetési éve és a szokásos levonás feltételezett. Az átfedő napokat egyszer számoljuk.'}];
    if(entry.status==='mixed-1998-scenario') {
      const {salary,mandateBase,excludedByCeiling}=entry.trace;
      if(entry.year===1998&&excludedByCeiling===0&&salary>0&&mandateBase>0&&salary+mandateBase===entry.row.regular&&entry.row.capAlreadyApplied===true) {
        return [{year:1998,status:'estimated',row:{...entry.row,assumedMandateBase:mandateBase,assumedMandatePeriod:'1998-standard'},
          reason:'Feltételezés: az 1998. évi külön közölt megbízási alapra 10% levonás (7% nyugdíj- és 3% egészségbiztosítási járulék), a munkabérre változatlanul 11,5%. A megbízás biztosítását, az azonos járulékalapot, az 1998. évi kifizetést és a heti 36 órás mentesség hiányát feltételezzük. A munkaidő nem ismert; mentesség esetén a megbízási levonás 7% lehetne. A plafon nem csökkentette a két alap összegét. A GYES kedvezőbb beszámítása továbbra sem igazolt.'}];
      }
      return [{...fallback,reason:'A feltételes munkabér/megbízás alapot, együttes plafont és osztónapokat megtartjuk; a plafonnal csökkentett alap megosztása és a GYES kedvezőbb beszámítása nem igazolt.'}];
    }
    if(entry.status==='historical-unemployment-scenario')return [{...fallback,reason:'A feltételes történeti munkabért és jutalmat megtartjuk; a munkanélküli ellátás kedvezőbb beszámítása nem igazolt.'}];
    if(entry.status==='mixed-benefit-baseline'&&(entry.trace.exclusionOnly||deferBenefits))return [{...fallback,reason:'Az ellátás nélküli munkabért megtartjuk; a kedvezőbb ellátásszámítás ebben a változatban még nem készült el.'}];
    if(entry.status==='mixed-benefit-baseline')return [{...fallback,reason:'A munkabér az ellátás nélküli éves változat alapja; a két teljes éves nettó összeget külön hasonlítjuk össze.'}];
    if(entry.year===2020&&entry.status==='reported-base-baseline') {
      // A crossing row may hide an arbitrary allocation; retain the entire
      // annual baseline in this case, even if another row is separable.
      if(entry.trace.sources.some(s=>s.standardRate===null))return [{...fallback,reason:'A július 1-jén átnyúló megbízási alap időbeli felosztása nem ismert; az egyszerűsített éves adatokat megtartjuk.'}];
      const base=entry.trace.sources.filter(s=>s.category==='contractor'&&s.end<'2020-07-01'&&s.standardRate===17).reduce((sum,s)=>sum+s.base,0);
      if(!base)return [fallback];
      return [{year:2020,status:'estimated',row:{...entry.row,assumedMandateBase:base,assumedMandatePeriod:'2020-H1'},
        reason:'Feltételezés: a július 1. előtti külön közölt megbízási alapra a régi Tbj. általános 17%-os kulcsa alkalmazható; a többi alapra 18,5%. A forrássor időszaka nem igazolt kifizetési időpont; eltérő átmeneti és járványügyi szabályt nem alkalmazunk.'}];
    }
    if(entry.status==='reported-base-baseline'&&entry.year>=1997&&entry.year<=2012) {
      const {sources,ceiling,reportedBase,rate}=entry.trace;
      // Use only the existing matched nonoverlapping reported-base scenario;
      // never expand the baseline to a mixed sole proprietor or concurrent job.
      const sharedRate=sharedHistoricalNonemployeeRateTenths(entry.year);
      const pair=sequentialHistoricalDifferentRateRegimes(entry.year);
      if((pair||(sharedRate!==undefined&&sharedRate!==Math.round(rate*10)))&&
        sources.some(s=>s.category==='contractor')&&sources.some(s=>s.category==='company-member'||s.category==='primary-company-member')&&
        sources.every(s=>(s.category==='contractor'||s.category==='company-member'||s.category==='primary-company-member')&&
          s.standardRate===(pair?(s.category==='contractor'?pair.mandate.rateTenths:pair.entrepreneur.rateTenths):sharedRate!)/10&&Number.isSafeInteger(s.base)&&s.base>0&&
          s.start>=`${entry.year}-01-01`&&s.end<=`${entry.year}-12-31`&&s.start<=s.end)&&
        ceiling&&ceiling.days===entry.row.days&&entry.row.capAlreadyApplied===true&&reportedBase===entry.row.regular&&reportedBase<=ceiling.amount&&
        sources.reduce((sum,s)=>sum+s.base,0)===reportedBase&&!entry.row.bonus&&!entry.row.exempt) {
        const ordered=[...sources].sort((a,b)=>a.start.localeCompare(b.start));
        const dateValid=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
        if(ordered.every((s,i)=>dateValid(s.start)&&dateValid(s.end)&&(i===0||ordered[i-1]!.end<s.start))&&
          ordered.reduce((sum,s)=>sum+(Date.parse(s.end)-Date.parse(s.start))/86400000+1,0)===entry.row.days) {
          if(pair) {
            if(entry.row.capDays!==undefined)return [fallback];
            const mandateBase=sources.filter(s=>s.category==='contractor').reduce((sum,s)=>sum+s.base,0);
            return [{year:entry.year,status:'estimated',row:{...entry.row,assumedSequentialHistoricalMandateBase:mandateBase},
              reason:`Feltételezés: az egymást nem átfedő, teljesen lefedett társas vállalkozói alapra ${String(pair.entrepreneur.rateTenths/10).replace('.',',')}%, a megbízási alapra ${String(pair.mandate.rateTenths/10).replace('.',',')}% szokásos levonást alkalmazunk. Jogcímenként összesítünk és kerekítünk, majd együttesen számítjuk az éves képzett adót. Az azonos járulékalapokat, az adott évi kifizetést, a szokásos biztosítási jogállást és a mentességek hiányát feltételezzük. A tényleges kifizetés, járulékelszámolás és egyéb foglalkozás nem igazolt. A közölt alap, a plafon, az osztónap és a szolgálati idő változatlan.`+(entry.year===2006?' A Tny. 22. § (7) szerinti 4,6%-os képzett egészségbiztosítási levonást mindkét jogcímnél alkalmazzuk, nem a korabeli tényleges járulékkulcsot.':'')}];
          }
          return [{year:entry.year,status:'estimated',row:{...entry.row,assumedHistoricalRegime:'standard-sequential-nonemployee'},
            reason:`Feltételezés: az egymást nem átfedő, teljesen lefedett társas vállalkozói és megbízási alapokra az adott év azonos szokásos ${String(sharedRate!/10).replace('.',',')}%-os levonását alkalmazzuk ${String(rate).replace('.',',')}% helyett. Az alapokat együttesen kerekítjük; az azonos járulékalapokat, az adott évi kifizetést, a szokásos biztosítási jogállást és a mentességek hiányát feltételezzük. A tényleges kifizetés, járulékelszámolás és egyéb foglalkozás nem igazolt. A képzett adó szabálya, a közölt alap, a plafon, az osztónap és a szolgálati idő változatlan.`}];
        }
      }
      // Only a single relationship category, no mixed or concurrent annual
      // allocation. The baseline already verified matched financial coverage.
      const category=sources[0]?.category;
      const kind=category==='contractor'?'standard-insured-mandate':
        category==='company-member'||category==='primary-company-member'||category==='self-employed'?'standard-entrepreneur':undefined;
      const regime=kind?ordinaryRegimeForYear(entry.year,kind):undefined;
      const fullYear=regime?.from===`${entry.year}-01-01`&&regime.to===`${entry.year}-12-31`;
      const partialWindow=entry.year===2009&&kind==='standard-entrepreneur'&&regime?.from==='2009-01-01'&&regime.to==='2009-06-30'?'2009-H1':
        entry.year===2010&&kind==='standard-insured-mandate'&&regime?.from==='2010-01-11'&&regime.to==='2010-12-31'?'2010-after-jan10':undefined;
      if(kind&&regime&&(fullYear||partialWindow)&&regime.rateTenths!==Math.round(rate*10)&&
        sources.length>0&&sources.every(s=>s.category===category&&(fullYear?s.standardRate===regime.rateTenths/10:s.standardRate===null)&&s.start>=regime.from&&s.end<=regime.to)&&
        (!partialWindow||entry.row.days<=(Date.parse(regime.to)-Date.parse(regime.from))/86400000+1)&&
        ceiling&&ceiling.days===entry.row.days&&entry.row.capAlreadyApplied===true&&reportedBase===entry.row.regular&&reportedBase<=ceiling.amount&&
        sources.reduce((sum,s)=>sum+s.base,0)===reportedBase&&!entry.row.bonus&&!entry.row.exempt) {
        return [{year:entry.year,status:'estimated',row:{...entry.row,assumedHistoricalRegime:kind,...(partialWindow?{assumedHistoricalPartialWindow:partialWindow}:{})},
          reason:`Feltételezés: az elkülönített, teljesen lefedett közölt ${kind==='standard-insured-mandate'?'megbízási':'vállalkozói'} alapra a szokásos ${String(regime.rateTenths/10).replace('.',',')}%-os levonást alkalmazzuk ${String(rate).replace('.',',')}% helyett. Az azonos járulékalapokat, az adott évi kifizetést, a szokásos biztosítási jogállást és a mentességek hiányát feltételezzük. A tényleges kifizetés, járulékelszámolás és egyéb foglalkozás nem igazolt. A képzett adó szabálya, a közölt alap, a plafon, az osztónap és a szolgálati idő változatlan.`+(entry.year===2006?' A Tny. 22. § (7) szerinti 4,6%-os képzett egészségbiztosítási levonást alkalmazzuk, nem a korabeli tényleges járulékkulcsot.':'')+(partialWindow?` A teljes közölt alap kifizetését a ${regime.from}–${regime.to} közötti időszakban feltételezzük, korábbi vagy későbbi szabály szerinti kifizetés nélkül; a forrássor időszaka ezt nem igazolja. Az átmeneten átnyúló alapot nem osztjuk fel.`:'')}];
      }
    }
    if((entry.status==='concurrent-baseline'||entry.status==='sequential-wage-mandate-baseline')&&((entry.year>=1997&&entry.year<=2009)||entry.year===2011||entry.year===2012)) {
      // The baseline has already reconciled unique insured days, complete
      // matched paid periods and an unchanged shared cap. Only wage plus
      // mandate, not company-member or other mixed bases, is refined here.
      const {reportedRegular,reportedBase,mandateBase,insuredDays,concurrentDays,excludedDays,ceiling}=entry.trace;
      const regime=ordinaryRegimeForYear(entry.year,'standard-insured-mandate');
      if(regime?.from===`${entry.year}-01-01`&&regime.to===`${entry.year}-12-31`&&
        Number.isSafeInteger(reportedRegular)&&reportedRegular>0&&Number.isSafeInteger(mandateBase)&&mandateBase>0&&reportedBase===mandateBase&&
        reportedRegular+mandateBase===entry.row.regular&&ceiling&&ceiling.days===insuredDays&&insuredDays===entry.row.days&&
        (entry.status==='sequential-wage-mandate-baseline'?concurrentDays===0:concurrentDays>0&&concurrentDays<=insuredDays)&&excludedDays===0&&entry.row.regular<=ceiling.amount&&
        entry.row.capAlreadyApplied===true&&entry.row.capDays===undefined&&!entry.row.bonus&&!entry.row.exempt) {
        if(entry.status==='sequential-wage-mandate-baseline')return [{year:entry.year,status:'estimated',row:{...entry.row,assumedMandateBase:mandateBase,assumedMandatePeriod:'1997-2012-sequential-standard'},
          reason:`Feltételezés: az egymást nem átfedő munkaviszony és megbízás külön közölt alapjaira ${String(entry.trace.rate).replace('.',',')}%, illetve ${String(regime.rateTenths/10).replace('.',',')}% szokásos levonást alkalmazunk. A közölt alapok azonossága, az adott évi kifizetés és a különleges szabályok hiánya feltételezett. A plafon nem csökkentette az alapokat; az osztónap és a szolgálati idő feltételezése változatlan. Az arányos szolgálati idő vegyes jogviszonyok esetén nem számított.`+
            (entry.year===2006?' A Tny. 22. § (7) szerinti 4,6%-os képzett egészségbiztosítási levonást alkalmazzuk.':'')+
            (entry.year===1997||entry.year===2012?' Az év eleji kifizetési átmenet nem igazolt.':'')}];
        const early=entry.year<=2004;
        const middle=entry.year>=2005&&entry.year<=2009;
        // Historical payroll exemption only; its pension-specific treatment is unresolved.
        const exemptionRate=early?regime.rateTenths/10-(entry.year===1997||entry.year===2004?4:3):14;
        const exemptionNote=early?
          ` A heti 36 órás foglalkoztatás miatti teljes egyéni egészségbiztosítási járulékmentességet nem alkalmazzuk; a munkaidő és a mentesség nyugdíjszámítási hatása nem igazolt (a korabeli járulékszabály szerint mentesség esetén ${String(exemptionRate).replace('.',',')}% lehetne).`+
          (entry.year===1997?' Az 1997. januári járulékátmenet, illetve a korábbi szabály szerinti kifizetés nem igazolt.':''):
          middle?(entry.year===2005?
            ' A heti 36 órás foglalkoztatás miatti teljes egyéni egészségbiztosítási mentességet nem alkalmazzuk; a munkaidő és a mentesség nyugdíjszámítási hatása nem igazolt.':
            entry.year===2006?
              ' A Tny. 22. § (7) szerinti 4,6%-os képzett egészségbiztosítási levonást alkalmazzuk, nem a korabeli tényleges járulékkulcsot. A heti 36 órás foglalkoztatáshoz kapcsolódó egészségbiztosítási mentesség 2006 január–augusztusában nem állt fenn, szeptembertől a pénzbeli járulékra vonatkozott; ezt a mentességet nem alkalmazzuk, nyugdíjszámítási hatása és a munkaidő nem igazolt.':
              ' A heti 36 órás munkaviszony miatti pénzbeli egészségbiztosítási mentességet nem alkalmazzuk; a munkaidő és a mentesség nyugdíjszámítási hatása nem igazolt.'):
          entry.year===2011?' A heti 36 órás munkaviszony miatti pénzbeli egészségbiztosítási mentességet nem alkalmazzuk; a munkaidő és a mentesség nyugdíjszámítási hatása nem igazolt (a korabeli járulék mentesség esetén 14% lehetne).':
          ' A 2011. decemberi, 2012. január 10-éig megszerzett és decemberre bevallandó jövedelem átmeneti szabályát nem alkalmazzuk; a tényleges kifizetés nem igazolt.';
        return [{year:entry.year,status:'estimated',row:{...entry.row,assumedMandateBase:mandateBase,assumedMandatePeriod:early?'1997-2004-concurrent-standard':middle?'2005-2009-concurrent-standard':'2011-2012-concurrent-standard'},
          reason:`Feltételezés: a párhuzamos munkaviszony mellett külön közölt megbízási alapra ${String(regime.rateTenths/10).replace('.',',')}% szokásos levonást alkalmazunk, a munkabérre változatlanul ${String(entry.trace.rate).replace('.',',')}%-ot. A közölt alapok azonosságát, az adott évi kifizetést, a szokásos biztosítást és a különleges szabályok hiányát feltételezzük. A közös plafon nem csökkentette az alapokat; az egyszer számított osztónap és a szolgálati idő feltételezése változatlan.`+exemptionNote}];
      }
    }
    if(entry.year<2013&&(entry.status==='reported-base-baseline'||entry.status==='concurrent-baseline'||entry.status==='sequential-wage-mandate-baseline'))return [{...fallback,reason:'A történeti járulékalapra csak az egyszerűsített levonást alkalmazzuk; a jogviszony szerinti járulékalapok és átmeneti szabályok részletes kezelése nem igazolt.'}];
    if(entry.year<2013||entry.year>2019)return [fallback];
    const base=entry.status==='concurrent-baseline'?entry.trace.mandateBase:
      entry.status==='reported-base-baseline'?entry.trace.sources.filter(s=>s.category==='contractor'&&s.standardRate===17).reduce((sum,s)=>sum+s.base,0):0;
    if(!base)return [fallback];
    return [{year:entry.year,status:'estimated',row:{...entry.row,assumedMandateBase:base},
      reason:'Feltételezés: a közölt megbízási járulékalapra az adott év általános 17%-os kulcsa alkalmazható (18,5% helyett); nincs eltérő fizetési időpont vagy különleges szabály.'}];
  });
  return includeFallbacks||plan.some(p=>p.status==='estimated')?plan:undefined;
}

/** A failed refinement must not remove a valid simplified result. */
export function estimatePdfComparison(review:RegistryReview,acceptance:PreparationAcceptance={confirmations:[]}):PdfEstimate {
  return estimatePdf(review,true,acceptance);
}

/** Separate scenario: leave the PDF-only review, audit and export unchanged.
 * Re-evaluate the whole statutory engine and any supported benefit comparison. */
export function estimateSupplementedPdf(review:RegistryReview,periods:readonly RecentEmploymentPeriod[],acceptance:PreparationAcceptance={confirmations:[]}) {
  const preparation=prepareSimplifiedPdf(review,acceptance);
  if(preparation.status!=='prepared'||!review.coverage)throw new RangeError('Előbb érvényes PDF-tesztszámítás szükséges.');
  const supplement=prepareRecentEmployment(preparation.input,review.coverage.end,periods);
  // Only document-external years may be added, even if a PDF year lacks wages.
  if(supplement.annual.some(a=>preparation.years.find(y=>y.year===a.row.year)?.status!=='outside-document'))throw new RangeError('Csak a dokumentumon kívüli év egészíthető ki.');
  const extraPlan:DetailedYearPlan[]=supplement.annual.map(a=>({year:a.row.year,status:'simplified',reason:'Megadott, teljes havi munkabér; az általános levonást mindkét változatban használjuk.'}));
  const estimate=qualifyEstimate(estimatePreparedPdf({...preparation,input:supplement.input},true,extraPlan),'reported-history-with-supplement',supplement.uncoveredDays);
  if(estimate.status!=='calculated')throw new RangeError('A kiegészített tesztszámítás nem ad érvényes eredményt.');
  return {supplement,result:estimate.result,qualifications:{...estimate.qualifications,
    ...(supplement.partTimeBelowMinimumMonths?{partTimeBelowMinimumMonths:supplement.partTimeBelowMinimumMonths}:{})}};
}

/** Separate hypothetical 2027 scenario using validated 2026 historical traces.
 * Do not pass a future date to calculatePension or reuse a selected favourable
 * branch: its preference can change after supplementation/valorisation. */
function preparePdfForecast(review:RegistryReview,periods:readonly RecentEmploymentPeriod[],acceptance:PreparationAcceptance) {
  const preparation=prepareSimplifiedPdf(review,acceptance);
  if(preparation.status!=='prepared'||!review.coverage)throw new RangeError('Előbb érvényes PDF-tesztszámítás szükséges.');
  const estimate=estimatePreparedPdf(preparation,true);
  if(estimate.status!=='calculated')throw new RangeError('Előbb érvényes PDF-tesztszámítás szükséges.');
  const supplement=prepareForecastEmployment(preparation.input,review.coverage.end,periods);
  const extra=supplement.annual.map(a=>netEarnings(a.row));
  const {serviceDays,amountServiceDays}=supplement;
  const projectScenario=(scenario:ForecastScenario)=>{
    const project=(annual:readonly ForecastAnnual[])=>forecast2027([...annual,...extra],serviceDays,amountServiceDays,scenario);
    const ordinary=(calculation:OrdinaryComparison['simplified'])=>{
      if(calculation.pre1988.length||calculation.actualDays!==calculation.days)throw new RangeError('Keresetpótlással készült számítás nem vetíthető előre.');
      return project(calculation.annual);
    };
    const simplified=ordinary(estimate.result.simplified);
    const detail=estimate.result.detailed;
    let detailed:ReturnType<typeof forecast2027>|undefined;
    if(detail.status==='calculated'||detail.status==='conditional-calculated')detailed=ordinary(detail.calculation);
    else if(detail.status==='favourable-calculated') {
      const c=detail.comparison;
      const included=project([...c.commonAnnual,...c.included.annual]);
      const excluded=project([...c.commonAnnual,...c.excluded.annual]);
      detailed=included.final>excluded.final?included:excluded;
    }
    const qualified=qualifyEstimate(estimate,'reported-history-with-supplement',supplement.uncoveredDays);
    if(qualified.status!=='calculated')throw new RangeError('Forecast qualifications unavailable');
    return {simplified,detailed,supplement,qualifications:{...qualified.qualifications,
      ...(supplement.partTimeBelowMinimumMonths?{partTimeBelowMinimumMonths:supplement.partTimeBelowMinimumMonths}:{})}};
  };
  return {projectScenario,baseline:estimate.result.simplified,input:preparation.input};
}

export function forecastPdf2027(review:RegistryReview,periods:readonly RecentEmploymentPeriod[],scenario:ForecastScenario,acceptance:PreparationAcceptance={confirmations:[]}) {
  return preparePdfForecast(review,periods,acceptance).projectScenario(scenario);
}

/** Fixed-input parameter sensitivity, not a statistical uncertainty interval.
 * Prepare the history once and reassess supported benefit branches at each rate.
 * Attribution uses the simplified branch only and one explicit counterfactual
 * ordering: earnings first, then service, then wage growth. */
export function forecastPdf2027Sensitivity(review:RegistryReview,periods:readonly RecentEmploymentPeriod[],scenario:ForecastScenario,acceptance:PreparationAcceptance={confirmations:[]}) {
  const rates=forecastSensitivityRates(scenario.growthTenths);
  const {projectScenario,baseline,input}=preparePdfForecast(review,periods,acceptance);
  const project=(growthTenths:number)=>projectScenario({...scenario,growthTenths});
  const central=project(rates.central);
  const lower=rates.lower===rates.central?central:project(rates.lower);
  const upper=rates.upper===rates.central?central:project(rates.upper);
  const zero=rates.central===0?central:project(0);
  // Use the augmented earnings/divisor but retain the PDF-only service/type.
  // This is a final-stage arithmetic illustration, not an eligibility claim.
  const earningsOnly=pensionAmount(zero.simplified.total,zero.simplified.days,input.amountServiceDays,input.pensionType,0,input.serviceDays).final;
  const breakdown={baseline:baseline.final,earnings:earningsOnly-baseline.final,
    service:zero.simplified.final-earningsOnly,valorisation:central.simplified.final-zero.simplified.final,
    final:central.simplified.final};
  return {rates,lower,central,upper,breakdown};
}
