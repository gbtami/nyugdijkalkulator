import test from 'node:test';
import assert from 'node:assert/strict';
import {mixed2010UnexplainedCareer,mixedEkho2011Career,get,year,accepted,insurance,wage} from './pdf-estimate-fixtures.mjs';
import {followingYearOtherWorkCareerScopes,followingYearOtherWorkCareerReferences,prepareSimplifiedPdf,estimatePdfComparison} from '../dist/pdf/simplified-estimate.js';
import {annualProposalInventory} from '../dist/pdf/preparation-proposals.js';
import {coverageAudit,residualBlockerAudit,privateOtherWorkSensitivity} from '../scripts/pdf-coverage-audit.mjs';
import {privateMakFill} from '../scripts/pdf-mak-fill.mjs';
import {privateModeComparison} from '../scripts/pdf-mode-comparison.mjs';
import {netEarnings} from '../dist/net-earnings.js';
import {pensionAmount} from '../dist/pension.js';

// Independently invented histories reused from the prior two-year audit.
function make(mixed=false,mutate=()=>{}) {
  const l=mixed2010UnexplainedCareer();
  Object.assign(l.earnings.find(e=>e.category==='other-work'),{start:'2010-10-01',end:'2010-12-31',paidPensionContribution:20000});
  if(mixed){const m=mixedEkho2011Career();for(const key of ['insurance','earnings'])l[key]=l[key].filter(e=>!e.start.startsWith('2011-')).concat(m[key].filter(e=>e.start.startsWith('2011-')));}
  mutate(l);
  return get(l);
}
const scopes=r=>followingYearOtherWorkCareerScopes(r);
const allScopes=r=>[...scopes(r),...(annualProposalInventory(r,year(r,2011)).get('mixed')?.scopes??[])];
const evaluate=(r,a=accepted(r,...allScopes(r)))=>followingYearOtherWorkCareerReferences(r,a);

test('whole-career amounts independently reconstructed from frozen two-year totals and unaffected years',()=>{
  const r=make(),before=structuredClone(r),x=evaluate(r);assert.ok(x);
  assert.equal(x.status,'research-only');assert.equal(x.history,'reported-history-only');
  assert.equal(x.recognisedServiceDays,7291);assert.equal(x.amountServiceDays,7291);
  const annual=Array.from({length:20},(_,i)=>2006+i).filter(y=>y!==2010&&y!==2011).map(year=>netEarnings({year,days:year%4===0?366:365,regular:3600000,bonus:0,exempt:0}));
  const unaffected=annual.reduce((s,a)=>s+a.valorised,0);
  const days=annual.reduce((s,a)=>s+a.days,0)+716;
  const pension=total=>pensionAmount(total,days,7291,'partial',0,7291).final;
  assert.deepEqual(x.simplified,{reportedYear:pension(unaffected+14595782),paymentYear:pension(unaffected+14574247),difference:-35,divisorDays:7291});
  assert.deepEqual(x.simplified,{reportedYear:259070,paymentYear:259035,difference:-35,divisorDays:7291});
  assert.deepEqual(x.detailed,x.simplified);assert.deepEqual(r,before);
});

test('mixed receiving year keeps the detailed mandate refinement separate from the simplified one',()=>{
  const r=make(true),x=evaluate(r);assert.ok(x);
  assert.equal(x.receivingYearStatus,'mixed-regime-scenario');
  assert.deepEqual(x.simplified,{reportedYear:263430,paymentYear:263390,difference:-40,divisorDays:7286});
  assert.deepEqual(x.detailed,{reportedYear:263455,paymentYear:263420,difference:-35,divisorDays:7286});
  assert.equal(x.recognisedServiceDays,7291);assert.equal(x.amountServiceDays,7291);
});

test('research requires every issued scope, including the receiving year and its ordinary preparation',()=>{
  const r=make(true),s=allScopes(r),a=accepted(r,...s);assert.ok(evaluate(r,a));
  assert.equal(s.filter(s=>s.rule==='other-work-income-year-allocation-research').length,1);
  assert.equal(s.find(s=>s.rule==='other-work-income-year-allocation-research').year,2011);
  for(let i=0;i<s.length;i++)assert.equal(evaluate(r,{confirmations:a.confirmations.filter((_,j)=>i!==j)}),undefined,s[i].rule);
  assert.equal(evaluate(r,{confirmations:[]}),undefined);
  assert.equal(evaluate(r,{confirmations:s}),undefined);
  assert.equal(evaluate(r,structuredClone(a)),undefined);
  const foreign=make(true);assert.equal(evaluate(r,accepted(foreign,...allScopes(foreign))),undefined);
});

test('no active estimate, export, or later consent is authorized by the research',()=>{
  const r=make(true),a=accepted(r,...allScopes(r));assert.ok(evaluate(r,a));
  assert.equal(annualProposalInventory(r,year(r,2010)).get('mandate'),undefined);
  assert.equal(prepareSimplifiedPdf(r,a).status,'unavailable');
  assert.equal(estimatePdfComparison(r,a).status,'unavailable');
  assert.throws(()=>privateMakFill(r,a));assert.throws(()=>privateModeComparison(r,a));
  assert.equal(evaluate(r,{confirmations:[]}),undefined);
});

for(const [name,mutate] of [
  ['another unresolved year',l=>{l.earnings.find(e=>e.start==='2013-01-01').regular=null;}],
  ['structural issue',l=>l.issues.push({page:1,code:'unanchored-cell'})],
  ['service mismatch',l=>l.serviceStatements[0].days+=1],
  ['receiving year missing',l=>l.earnings=l.earnings.filter(e=>e.start!=='2011-01-01')],
  ['ordinary current-year contribution',l=>l.earnings.find(e=>e.category==='other-work').paidPensionContribution=19000],
])test(`whole-career research rejects ${name}`,()=>{
  const r=make(false,mutate),s=scopes(r);
  assert.equal(followingYearOtherWorkCareerReferences(r,s?accepted(r,...s):{confirmations:[]}),undefined);
  assert.deepEqual(privateOtherWorkSensitivity(r),{status:'unavailable'});
});

test('hypothetical residual diagnostic remains amount-free and separate from coverage',()=>{
  const r=make(true),before=structuredClone(r),{residualYears,...summary}=residualBlockerAudit(r);
  assert.deepEqual(summary,coverageAudit(r));assert.equal(summary.allExistingScenarios.status,'unavailable');
  const c=residualYears.find(y=>y.year===2010).otherWork2010Checks;
  assert.equal(c.wholeCareerResearchAvailable,true);assert.equal(c.wholeCareerSimplifiedEffect,'reported-year-higher');
  assert.equal(c.wholeCareerDetailedEffect,'reported-year-higher');assert.doesNotMatch(JSON.stringify(c),/\d|"sources"|"row"|"trace"/);
  const p=privateOtherWorkSensitivity(r);assert.deepEqual(p,{status:'research-only',simplified:{reportedYear:263430,paymentYear:263390,difference:-40},detailed:{reportedYear:263455,paymentYear:263420,difference:-35},paymentDate:'not-established',incomeYear:'not-established',ceilingHypothesis:'source-year-held-fixed',deferredBenefitComparison:false,missingEarnings:false,history:'reported-history-only'});
  assert.deepEqual(r,before);assert.equal(estimatePdfComparison(r).status,'unavailable');
});

test('known-earnings-only qualification survives a separately accepted service-only year',()=>{
  const r=make(false,l=>{
    l.insurance.push(insurance(wage(1996,{serial:999,start:'1996-01-01',end:'1996-01-31'})));
    const statement=l.serviceStatements[0];statement.start='1996-01-01';statement.days+=31;
    if(statement.days>=365){statement.years++;statement.days-=365;}
  });
  const missing=annualProposalInventory(r,year(r,1996)).get('missing');assert.ok(missing);
  assert.equal(evaluate(r),undefined);
  const x=evaluate(r,accepted(r,...allScopes(r),...missing.scopes));assert.ok(x);
  assert.deepEqual(x.missingEarningsYears,[1996]);assert.equal(privateOtherWorkSensitivity(r).missingEarnings,true);
});
