// Local developer audit only. Never contact an external service or store records.
import {estimatePdfComparison} from '../dist/pdf/simplified-estimate.js';
import {privateMakFill} from './pdf-mak-fill.mjs';

function confirmed(entry) {
  return ['cooperative-scenario','missing-earnings-scenario','sequential-1996-scenario','mixed-1998-scenario','ekho-scenario','overlapping-wage-scenario','concurrent-mandate-scenario'].includes(entry.status)||
    entry.status==='partial-insurance-baseline'&&entr(y.trace.historicalCeiling!==undefined||y.trace.transitionCeiling)||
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

export function privateModeComparison(review,confirmedYears=[]) {
  const e=estimatePdfComparison(review,confirmedYears);
  if(e.status!=='calculated')throw Error('Comparison unavailable');
  const accepted=e.years.filter(confirmed).map(y=>y.year);
  if(new Set(confirmedYears).size!==confirmedYears.length||accepted.length!==confirmedYears.length||confirmedYears.some(y=>!accepted.includes(y)))throw Error('Unmatched confirmation');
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
  try {privateMakFill(review,confirmedYears);makFillAllowed=true;} catch { /* not equivalent or not supported */ }
  const makForm={status:makFillAllowed?'existing-private-helper-available':'not-supported-by-private-helper',
    ekhoYears:e.years.filter(y=>y.status==='ekho-scenario').map(y=>y.year),
    unverifiedScenarioYears:e.years.filter(y=>confirmed(y)&&!['missing-earnings-scenario','sequential-1996-scenario','mixed-1998-scenario'].includes(y.status)).map(y=>y.year)};
  return {awardStart:review.start,confirmedYears:accepted,assumptions:e.assumptions,
    detailedStatus:d.status,deferredBenefitYears:d.deferredBenefitYears??[],makForm,
    simplified:summary(s),detailed:summary(c),delta:difference,changedYears:changed.map(a=>a.year),annual};
}
