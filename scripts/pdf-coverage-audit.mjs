import {composedMissingEarningsPreparation} from '../dist/pdf/missing-earnings.js';
import {composedJenyiSicknessPreparation} from '../dist/pdf/jenyi-baseline.js';
import {composedMixed1998Preparation} from '../dist/pdf/mixed-1998.js';
import {composedSequential1996Preparation} from '../dist/pdf/sequential-1996.js';
import {composedCooperativePreparation} from '../dist/pdf/cooperative-scenario.js';
import {monthlyFloorPreparation} from '../dist/pdf/monthly-floor.js';
import {composedOverlappingWagePreparation} from '../dist/pdf/overlapping-wage-composition.js';
import {composedMixedRegimePreparation} from '../dist/pdf/mixed-regime-composition.js';
import {composedEkhoPreparation} from '../dist/pdf/ekho-composition.js';
import {composedMandatePreparation} from '../dist/pdf/mandate-composition.js';
import {composedEfoPreparation} from '../dist/pdf/efo-composition.js';
import {ordinaryAbsenceScope} from '../dist/pdf/ordinary-absence.js';
import {confirmPreparationAssumption} from '../dist/pdf/preparation-contracts.js';
// Local development coverage audit, not a financial export or approval to
// accept assumptions. Evaluate the existing engine without changing its inputs.
import {estimatePdfComparison} from '../dist/pdf/simplified-estimate.js';

function summarize(estimate) {
  const blocked=estimate.years.filter(y=>y.status==='unavailable');
  const issues={};
  for(const year of blocked) for(const code of new Set(year.issues)) issues[code]=(issues[code]??0)+1;
  const benefitYears=estimate.years.filter(y=>y.status==='benefit-baseline'||y.status==='mixed-benefit-baseline'||y.status==='mixed-1998-scenario');
  const detailed=estimate.status==='calculated'?estimate.result.detailed:undefined;
  return {
    status:estimate.status,
    blockers:estimate.status==='unavailable'?[...estimate.blockers]:[],
    blockedYearCount:blocked.length,
    blockedYearIssueCounts:issues,
    missingWageScenarioCount:estimate.years.filter(y=>y.status==='missing-earnings-scenario').length,
    benefitYearCount:benefitYears.length,
    benefitExclusionOnlyCount:benefitYears.filter(y=>y.trace.exclusionOnly===true||y.status==='mixed-1998-scenario').length,
    detailedStatus:detailed?.status??'not-reached',
    deferredBenefitCount:detailed?.status==='conditional-calculated'?detailed.deferredBenefitYears.length:
      detailed?.status==='favourable-unavailable'?benefitYears.length:null,
  };
}

export function coverageAudit(review) {
  const automatic=estimatePdfComparison(review);
  const unavailable=automatic.years.filter(y=>y.status==='unavailable').map(y=>y.year);
  // This is a hypothetical engine run, not acceptance by an applicant. Only
  // existing guarded scenarios can consume these years; unsupported ones stay
  // blocked. No results/years are persisted or returned beyond the summary.
  const confirmations=[];
  for(const year of unavailable) {
    const entry=review.years.find(e=>e.year===year);
    const scope=entry?ordinaryAbsenceScope(review,entry):undefined;
    const efo=entry?composedEfoPreparation(review,entry):undefined;
    const mandate=entry?composedMandatePreparation(review,entry):undefined;
    const ekho=entry?composedEkhoPreparation(review,entry):undefined;
    const mixed=entry?composedMixedRegimePreparation(review,entry):undefined;
    const wageGroup=entry?composedOverlappingWagePreparation(review,entry):undefined;
    const cooperative=entry?composedCooperativePreparation(review,entry):undefined;
    const sequential=entry?composedSequential1996Preparation(review,entry):undefined;
    const mixed1998=entry?composedMixed1998Preparation(review,entry):undefined;
    const jenyi=entry?composedJenyiSicknessPreparation(review,entry):undefined;
    const missing=entry?composedMissingEarningsPreparation(review,entry):undefined;
    const monthly=entry?monthlyFloorPreparation(review,entry):undefined;
    if(monthly)confirmations.push(confirmPreparationAssumption(review,monthly.scope));
    else if(mixed)confirmations.push(...mixed.scopes.map(s=>confirmPreparationAssumption(review,s)));
    else if(ekho)confirmations.push(...ekho.scopes.map(s=>confirmPreparationAssumption(review,s)));
    else if(mandate)confirmations.push(...mandate.scopes.map(s=>confirmPreparationAssumption(review,s)));
    else if(efo)confirmations.push(...efo.scopes.map(s=>confirmPreparationAssumption(review,s)));
    else if(wageGroup)confirmations.push(...wageGroup.scopes.map(s=>confirmPreparationAssumption(review,s)));
    else if(cooperative)confirmations.push(...cooperative.scopes.map(s=>confirmPreparationAssumption(review,s)));
    else if(sequential)confirmations.push(...sequential.scopes.map(s=>confirmPreparationAssumption(review,s)));
    else if(mixed1998)confirmations.push(...mixed1998.scopes.map(s=>confirmPreparationAssumption(review,s)));
    else if(jenyi)confirmations.push(...jenyi.scopes.map(s=>confirmPreparationAssumption(review,s)));
    else if(scope)confirmations.push(confirmPreparationAssumption(review,scope));
    else if(missing)confirmations.push(...missing.scopes.map(s=>confirmPreparationAssumption(review,s)));
  }
  const conditional=unavailable.length?estimatePdfComparison(review,{confirmations}):automatic;
  return {automatic:summarize(automatic),allExistingScenarios:summarize(conditional),
    newlyPreparedYearCount:unavailable.length-conditional.years.filter(y=>y.status==='unavailable').length};
}
