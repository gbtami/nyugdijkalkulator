import {calculateEstimates} from '../estimates.js';
import {availableDays, FIRST_YEAR, AWARD_YEAR, validStart} from '../form-data.js';
import type {PensionInput, PensionRow} from '../pension.js';
import {dailyBaseline,type DailyBaselineTrace} from './daily-baseline.js';
import {reportedBaseBaseline,type ReportedBaseTrace} from './reported-base-baseline.js';
import {earlyBaseline,type EarlyBaselineTrace} from './early-baseline.js';
import type {RegistryReview, ReviewCode} from './annual-review.js';

export type BaselineYear = {year:number} & (
  | {status:'reported'|'reported-partial-year'; row:PensionRow}
  | {status:'reported-base-baseline'; row:PensionRow; trace:ReportedBaseTrace}
  | {status:'daily-ceiling-baseline'; row:PensionRow; trace:DailyBaselineTrace}
  | {status:'early-ceiling-baseline'; row:PensionRow; trace:EarlyBaselineTrace}
  | {status:'no-records'|'outside-document'}
  | {status:'unavailable'; issues:readonly ReviewCode[]}
);
export type BaselineBlocker = 'invalid-review'|'service-unavailable'|'unresolved-years'|'insufficient-coverage'|'engine-rejected';
export type BaselineAssumption = 'reported-history-only'|'blank-years-no-reported-earnings'|'amount-service-equals-entitlement'|'ordinary-domestic-no-delay'|'standard-ordinary-netting'|'early-aggregate-ceilings'|'daily-aggregate-ceilings'|'standard-reported-base'|'historical-reported-base';
interface PreparationTrace {
  years:readonly BaselineYear[];
  assumptions:readonly BaselineAssumption[];
}
export type BaselinePreparation = PreparationTrace & (
  | {status:'prepared'; input:PensionInput}
  | {status:'unavailable'; blockers:readonly BaselineBlocker[]}
);

/** Prepare a record-only hypothetical baseline from the supported layout.
 * No manual form values, partial wage subsets, unknown benefit classifications,
 * or inferred historical payroll exemptions. Missing years are not certified
 * zero: the scenario expressly assumes no additional unreported earnings/service.
 * The existing release and manual-review gates are not changed. */
export function prepareSimplifiedPdf(review:RegistryReview):BaselinePreparation {
  const expected=Array.from({length:AWARD_YEAR-FIRST_YEAR+1},(_,i)=>FIRST_YEAR+i).filter(y=>availableDays(y,review.start)>0);
  const years:BaselineYear[]=[];
  const assumptions:BaselineAssumption[]=['reported-history-only','amount-service-equals-entitlement','ordinary-domestic-no-delay','standard-ordinary-netting'];
  const blockers:BaselineBlocker[]=[];
  const unavailable=():BaselinePreparation=>({status:'unavailable',years,assumptions,blockers});
  if(!validStart(review.start)||review.years.length!==expected.length||expected.some((y,i)=>review.years[i]?.year!==y)) {
    blockers.push('invalid-review');return unavailable();
  }
  if(review.layoutIssues.length||!review.coverage||review.serviceIssues.length||review.recognisedDays===null||
    !Number.isSafeInteger(review.recognisedDays)||review.recognisedDays<15*365||review.recognisedDays>30000) blockers.push('service-unavailable');
  for(const entry of review.years) {
    const {year,issues}=entry;
    const candidate=issues.length===0?entry.candidate:
      issues.length===1&&issues[0]==='partial-document-year'?entry.documentCandidate:undefined;
    const early=earlyBaseline(review,entry);
    const daily=dailyBaseline(review,entry);
    const base=reportedBaseBaseline(review,entry);
    if(base) {
      years.push({year,status:'reported-base-baseline',...base});
    } else if(daily) {
      years.push({year,status:'daily-ceiling-baseline',...daily});
    } else if(early) {
      years.push({year,status:'early-ceiling-baseline',...early});
    } else if(candidate&&entry.sources.length&&entry.insuranceSources.length) {
      years.push({year,status:issues.length?'reported-partial-year':'reported',row:{year,...candidate}});
    } else if(!entry.sources.length&&!entry.insuranceSources.length&&!entry.conditionalSources.length&&issues.includes('no-earnings-record')&&
      issues.every(i=>i==='no-earnings-record'||i==='outside-document'||i==='partial-document-year')) {
      years.push({year,status:issues.includes('outside-document')?'outside-document':'no-records'});
    } else {
      years.push({year,status:'unavailable',issues:[...issues]});
    }
  }
  if(years.some(y=>y.status==='reported-base-baseline'&&y.year>=2021)) assumptions.push('standard-reported-base');
  if(years.some(y=>y.status==='reported-base-baseline'&&y.year<2020)) assumptions.push('historical-reported-base');
  if(years.some(y=>y.status==='daily-ceiling-baseline')) assumptions.push('daily-aggregate-ceilings');
  if(years.some(y=>y.status==='early-ceiling-baseline')) assumptions.push('early-aggregate-ceilings');
  if(years.some(y=>y.status==='no-records')) assumptions.push('blank-years-no-reported-earnings');
  if(years.some(y=>y.status==='unavailable')) blockers.push('unresolved-years');
  if(blockers.length)return unavailable();
  const serviceDays=review.recognisedDays!;
  const earnings=years.flatMap(y=>'row' in y?[y.row]:[]);
  const requiredDays=Math.ceil(Math.min((Date.parse(review.start)-Date.UTC(FIRST_YEAR,0,1))/86400000,serviceDays)/2);
  // Never assert that older earnings have been exhausted or manufacture gap
  // dates to get a result. Supplementation requires additional evidence.
  if(earnings.reduce((n,r)=>n+r.days,0)<requiredDays) {
    blockers.push('insufficient-coverage');return unavailable();
  }
  return {status:'prepared',years,assumptions,input:{start:review.start,
    // Complete by construction *within the stated hypothetical scenario*, not
    // an assertion of verified real-world history or an authority decision.
    historyConfirmed:true,earnings,serviceDays,amountServiceDays:serviceDays,
    pensionType:serviceDays>=20*365?'full':'partial',delayDays:0}};
}

/** Calculate only when the complete scenario is prepared; keep engine failures
 * distinct from unclassified source records. No partial estimate on failure. */
export function estimateSimplifiedPdf(review:RegistryReview):
  | (PreparationTrace & {status:'calculated'; result:ReturnType<typeof calculateEstimates>})
  | (PreparationTrace & {status:'unavailable'; blockers:readonly BaselineBlocker[]}) {
  const preparation=prepareSimplifiedPdf(review);
  if(preparation.status==='unavailable')return preparation;
  const {years,assumptions}=preparation;
  try {
    return {status:'calculated',years,assumptions,result:calculateEstimates(preparation.input)};
  } catch(error) {
    if(!(error instanceof RangeError))throw error;
    return {status:'unavailable',years,assumptions,blockers:['engine-rejected']};
  }
}
