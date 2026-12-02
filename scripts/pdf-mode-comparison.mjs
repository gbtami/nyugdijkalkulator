import {composedJenyiSicknessPreparation} from '../dist/pdf/jenyi-baseline.js';
import {composedMixed1998Preparation} from '../dist/pdf/mixed-1998.js';
import {composedSequential1996Preparation} from '../dist/pdf/sequential-1996.js';
import {composedCooperativePreparation} from '../dist/pdf/cooperative-scenario.js';
// Local developer audit only. Never contact an external service or store records.
import {estimatePdfComparison,prepareSimplifiedPdf,prepareDetailedPlan,calculatePreparedOrdinaryPdf} from '../dist/pdf/simplified-estimate.js';
import {composedMixedRegimePreparation} from '../dist/pdf/mixed-regime-composition.js';
import {composedEkhoPreparation} from '../dist/pdf/ekho-composition.js';
import {missingPreparationAssumptions} from '../dist/pdf/preparation-contracts.js';
import {privateMakFill} from './pdf-mak-fill.mjs';

function confirmed(entry) {
  return !!entry.monthlyContributionFloor||['mixed-regime-scenario','cooperative-scenario','missing-earnings-scenario','sequential-1996-scenario','mixed-1998-scenario','ekho-scenario','overlapping-wage-scenario'].includes(entry.status)||
    entry.status==='partial-insurance-baseline'&&(entry.trace.historicalCeiling!==undefined||entry.trace.transitionCeiling!==undefined)||
    entry.status==='jenyi-baseline'&&entry.trace.assumedSicknessDays!==undefined;
}
function annualAmounts(a) {
  const afterContributions=a.regularAfterContributions+a.bonusAfterContributions+a.exemptAfterContributions;
  return {days:a.days,gross:a.eligibleGross,contributions:a.eligibleGross-afterContributions,
    afterContributions,tax:a.tax,net:a.net,valorised:a.valorised};
}
function summary(c) {
  const {days,total,monthly,degressed,serviceYears,percent,final}=c;
  return {days,total,monthly,degressed,serviceYears,percent,final};
}
const delta=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,b[k]-a[k]]));

export function privateModeComparison(review,acceptance=[]) {
  const scoped=!Array.isArray(acceptance);
  let e=estimatePdfComparison(review,acceptance);
  let comparisonBasis='prepared-detailed';
  if(e.status!=='calculated')throw Error('Comparison unavailable');
  const accepted=e.years.filter(confirmed).map(y=>y.year);
  if(scoped) {
    // Only issued mixed-regime, EKHO, cooperative, sequential, mixed 1998 and JENYI sickness scopes are supported by this audit.
    // Do not mint confirmations from years or accept unused/duplicate tokens.
    const scopedPreparation=y=>{
      const entry=review.years.find(r=>r.year===y.year);
      return y.status==='mixed-regime-scenario'?composedMixedRegimePreparation(review,entry):
        y.status==='ekho-scenario'?composedEkhoPreparation(review,entry):
        y.status==='cooperative-scenario'?composedCooperativePreparation(review,entry):
        y.status==='sequential-1996-scenario'?composedSequential1996Preparation(review,entry):
        y.status==='mixed-1998-scenario'?composedMixed1998Preparation(review,entry):
        y.status==='jenyi-baseline'&&y.trace.assumedSicknessDays!==undefined?composedJenyiSicknessPreparation(review,entry):undefined;
    };
    const selected=e.years.filter(confirmed);
    // Preserve formerly supported missing-earnings combinations with sequential,
    // mixed 1998 or JENYI sickness, without translating years to scoped tokens.
    const legacy=selected.filter(y=>y.status==='missing-earnings-scenario');
    const legacyYears=acceptance.legacyYears??[];
    if((legacy.length&&!selected.some(y=>['sequential-1996-scenario','mixed-1998-scenario'].includes(y.status)||y.status==='jenyi-baseline'&&y.trace.assumedSicknessDays!==undefined))||new Set(legacyYears).size!==legacyYears.length||legacy.length!==legacyYears.length||legacyYears.some(y=>!legacy.some(e=>e.year===y)))throw Error('Unmatched confirmation');
    const prepared=selected.filter(y=>!legacy.includes(y)).map(scopedPreparation);
    const scopes=prepared.flatMap(p=>p?.scopes??[]);
    if(!accepted.length||prepared.some(p=>!p)||
      acceptance.confirmations.length!==scopes.length||missingPreparationAssumptions(review,scopes,acceptance).length)throw Error('Unmatched confirmation');
  } else if(new Set(acceptance).size!==acceptance.length||accepted.length!==acceptance.length||acceptance.some(y=>!accepted.includes(y)))throw Error('Unmatched confirmation');
  // An automatically prepared absence may have no differently rated detailed
  // year. For this private diagnostic only, reconcile the unchanged baseline
  // using explicit fallback decisions. Do not invent a detailed refinement
  // or replace a genuinely unavailable detailed calculation.
  if(e.result.detailed.status==='not-prepared'&&e.years.some(y=>y.status==='partial-insurance-baseline')) {
    const preparation=prepareSimplifiedPdf(review,acceptance);
    if(preparation.status!=='prepared')throw Error('Comparison unavailable');
    const plan=prepareDetailedPlan(preparation.years,true);
    if(!plan||plan.some(y=>y.status!=='simplified'))throw Error('Ordinary detailed comparison unavailable');
    e=calculatePreparedOrdinaryPdf(preparation,plan);
    if(e.status!=='calculated')throw Error('Comparison unavailable');
    comparisonBasis='unchanged-baseline';
  }
  const {simplified:s,detailed:d}=e.result;
  if(d.status!=='calculated'&&d.status!=='conditional-calculated')throw Error('Ordinary detailed comparison unavailable');
  const c=d.calculation;
  if(s.pre1988.length||c.pre1988.length||s.days!==s.actualDays||c.days!==c.actualDays)throw Error('Supplemented comparison unsupported');
  const byYear=new Map(c.annual.map(a=>[a.year,a]));
  if(byYear.size!==s.annual.length||s.annual.some(a=>!byYear.has(a.year)))throw Error('Different annual coverage');
  const annual=s.annual.map(a=>{
    const b=byYear.get(a.year),simplified=annualAmounts(a),detailed=annualAmounts(b);
    const plan=d.years.find(y=>y.year===a.year);
    if(!plan)throw Error('Missing detailed decision');
    return {year:a.year,preparation:e.years.find(y=>y.year===a.year).status,decision:plan.status,
      reason:plan.reason,simplified,detailed,delta:delta(simplified,detailed)};
  });
  const difference=delta(summary(s),summary(c));
  if(annual.reduce((n,a)=>n+a.delta.valorised,0)!==difference.total||annual.reduce((n,a)=>n+a.delta.days,0)!==difference.days)throw Error('Annual reconciliation failed');
  const changed=annual.filter(a=>Object.values(a.delta).some(n=>n!==0));
  // Use the existing strict export guard; never emit the generated expression.
  let makFillAllowed=false;
  try {privateMakFill(review,acceptance);makFillAllowed=true;} catch { /* not equivalent or not supported */ }
  const makForm={status:makFillAllowed?'existing-private-helper-available':'not-supported-by-private-helper',
    ekhoYears:e.years.filter(y=>y.status==='ekho-scenario'||y.status==='mixed-regime-scenario'&&y.trace.ekhoOriginalBase).map(y=>y.year),
    unverifiedScenarioYears:e.years.filter(y=>confirmed(y)&&!['missing-earnings-scenario','sequential-1996-scenario','mixed-1998-scenario'].includes(y.status)).map(y=>y.year)};
  return {awardStart:review.start,confirmedYears:accepted,assumptions:e.assumptions,
    comparisonBasis,detailedStatus:d.status,deferredBenefitYears:d.deferredBenefitYears??[],makForm,
    simplified:summary(s),detailed:summary(c),delta:difference,changedYears:changed.map(a=>a.year),annual};
}
