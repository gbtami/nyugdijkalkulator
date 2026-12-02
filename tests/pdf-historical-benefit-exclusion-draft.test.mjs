import test from 'node:test';
import assert from 'node:assert/strict';
import {benefitOnlyHistory,benefitInsurance,oldBenefit,wage,insurance,get} from './pdf-estimate-fixtures.mjs';
import {historicalBenefitExclusionDraft} from '../dist/pdf/historical-benefit-exclusion.js';
import {annualProposalInventory} from '../dist/pdf/preparation-proposals.js';
import {confirmPreparationAssumption} from '../dist/pdf/preparation-contracts.js';
import {coverageAudit} from '../scripts/pdf-coverage-audit.mjs';
import {estimateSimplifiedPdf,estimatePdfComparison} from '../dist/pdf/simplified-estimate.js';

// Independently invented history; no authentic dates or amounts copied.
function layout(y=1997) {
  const b=oldBenefit(y,'unemploymentAllowance',{start:`${y}-02-01`,end:`${y}-03-31`,contributionBase:29000,paidPensionContribution:1740});
  const w1=wage(y,{serial:102,start:`${y}-01-01`,end:`${y}-01-31`,regular:42000,bonus:6000});
  const w2=wage(y,{serial:103,start:`${y}-04-01`,end:`${y}-12-31`,regular:210000,bonus:4000});
  return benefitOnlyHistory([insurance(w1),benefitInsurance(b),insurance(w2)],[b,w1,w2]);
}
function draft(l,y=1997){const r=get(l);return historicalBenefitExclusionDraft(r,r.years.find(e=>e.year===y));}
for(const y of [1994,1995,1996,1997])test(`exclusion draft accounts for all cells and days in ${y}`,()=>{
  const l=layout(y),r=get(l),entry=r.years.find(e=>e.year===y),before=structuredClone(r);
  const d=historicalBenefitExclusionDraft(r,entry);
  assert.ok(d);
  assert.deepEqual(d.row,{year:y,regular:252000,bonus:10000,exempt:0,days:306,capAlreadyApplied:true});
  assert.equal(d.trace.gross,29000);assert.equal(d.trace.days,y===1996?60:59);
  assert.equal(d.recognisedDays,y===1996?366:365);assert.equal(d.favourableComparison,'deferred');
  assert.equal(d.monetary.cells.length,21);assert.equal(d.monetary.cells.filter(c=>c.role==='excluded').length,1);
  assert.equal(d.monetary.cells.find(c=>c.source.serial===101&&c.source.field==='paidPensionContribution').role,'corroborating');
  assert.deepEqual(d.monetary.totals,{regular:252000,bonus:10000,exempt:0,deduction:0});
  assert.equal(d.scopes.length,1);assert.equal(d.scopes[0].sources.length,6);
  assert.equal(annualProposalInventory(r,entry).all().length,0);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
  assert.deepEqual(r,before);
  const confirmation=confirmPreparationAssumption(r,d.scopes[0]);
  assert.equal(confirmation.rule,'historical-disjoint-unemployment-exclusion');
  for(const estimate of [estimateSimplifiedPdf,estimatePdfComparison])assert.equal(estimate(r,{confirmations:[confirmation]}).status,'unavailable');
});
test('broad service label can retain explicit allowance financial evidence',()=>{
  const l=layout();l.insurance[1].benefitKind='historicalUnemploymentBenefit';assert.ok(draft(l));
});
test('two benefit payments account for all cells without adding service twice',()=>{
  const l=layout(),b=l.earnings[0];b.end='1997-02-28';
  l.earnings.push({...b,serial:104,start:'1997-03-01',end:'1997-03-31',contributionBase:30000});
  const d=draft(l);assert.ok(d);assert.equal(d.trace.gross,59000);assert.equal(d.trace.days,59);assert.equal(d.recognisedDays,365);assert.equal(d.monetary.cells.length,28);
});
test('exact per-employment ceiling includes bonus; excess is not transferred',()=>{
  const l=layout(),w=l.earnings[1];w.regular=3300*31-6000;
  assert.ok(draft(l));w.bonus++;assert.equal(draft(l),undefined);
});
for(const [name,mutate] of [
 ['unidentified earnings label',l=>delete l.earnings[0].benefitKind],
 ['broad earnings label',l=>l.earnings[0].benefitKind='historicalUnemploymentBenefit'],
 ['conflicting earnings label',l=>l.earnings[0].benefitKind='gyes'],
 ['missing benefit row',l=>l.earnings.splice(0,1)],
 ['missing benefit base',l=>l.earnings[0].contributionBase=null],
 ['zero benefit base',l=>l.earnings[0].contributionBase=0],
 ['non-base benefit money',l=>l.earnings[0].regular=100],
 ['invalid contribution',l=>l.earnings[0].paidPensionContribution=-1],
 ['partial financial coverage',l=>l.earnings[0].end='1997-03-30'],
 ['overlap',l=>l.earnings[0].end='1997-04-01'],
 ['legacy wage mapping',l=>l.earnings[1].category='mixed-insured'],
 ['missing wages',l=>l.earnings.splice(1,1)],
 ['partial wage interval',l=>l.earnings[1].end='1997-01-30'],
 ['invalid reference',l=>l.earnings[0].page=0],
 ['structural issue',l=>l.issues.push({page:1,code:'unanchored-cell'})],
 ['incompatible insurance recognition',l=>l.insurance[1].recognisedDays--],
 ['contradictory special regime',l=>l.earnings[0].ekhoEvidence=true],
])test(`exclusion draft rejects ${name}`,()=>{const l=layout();mutate(l);assert.equal(draft(l),undefined);});
test('entry from a different review cannot be used',()=>{
  const a=get(layout()),b=get(layout());assert.equal(historicalBenefitExclusionDraft(a,b.years.find(e=>e.year===1997)),undefined);
});
test('out-of-window draft is not available',()=>{assert.equal(draft(layout(1998),1998),undefined);});

test('cross-year insurance is clipped without prorating annual money',()=>{
  const l=layout(),i=l.insurance[0];i.start='1996-12-01';i.recognisedDays+=31;
  const s=l.serviceStatements[0];s.start=i.start;const total=s.years*365+s.days+31;s.years=Math.floor(total/365);s.days=total%365;
  const d=draft(l);assert.ok(d);assert.equal(d.row.days,306);assert.equal(d.recognisedDays,365);assert.equal(d.row.regular,252000);
});

test('combined statutory label supports exclusion draft without guessing subtype',()=>{
 const l=layout();l.insurance[1].benefitKind='historicalUnemploymentBenefit';
 l.earnings[0].benefitKind='unemploymentAllowanceOrEarningsReplacement';
 const r=get(l),entry=r.years.find(e=>e.year===1997),d=historicalBenefitExclusionDraft(r,entry);
 assert.ok(d);assert.equal(d.trace.kind,'unemploymentAllowanceOrEarningsReplacement');
 assert.deepEqual(d.trace.kinds,['unemploymentAllowanceOrEarningsReplacement']);
 assert.equal(d.trace.exclusionOnly,true);assert.equal(d.favourableComparison,'deferred');
 assert.deepEqual(d.row,{year:1997,regular:252000,bonus:10000,exempt:0,days:306,capAlreadyApplied:true});
 assert.equal(d.monetary.cells.length,21);assert.equal(d.recognisedDays,365);
 assert.equal(annualProposalInventory(r,entry).all().length,0);
 const token=confirmPreparationAssumption(r,d.scopes[0]);
 assert.equal(estimateSimplifiedPdf(r,{confirmations:[token]}).status,'unavailable');
});
test('mixed explicit payment labels preserve each category in exclusion trace',()=>{
 const l=layout(),b=l.earnings[0];b.end='1997-02-28';
 l.earnings.push({...b,serial:104,start:'1997-03-01',end:'1997-03-31',benefitKind:'unemploymentAllowanceOrEarningsReplacement'});
 const d=draft(l);assert.ok(d);assert.equal(d.trace.gross,58000);
 assert.deepEqual(new Set(d.trace.kinds),new Set(['unemploymentAllowance','unemploymentAllowanceOrEarningsReplacement']));
 assert.equal(d.trace.days,59);assert.equal(d.monetary.cells.length,28);
});

test('combined hint cannot activate a modern benefit baseline',()=>{
 const l=layout(2024);l.insurance[1].benefitKind='unemploymentAllowanceOrEarningsReplacement';
 l.earnings[0].benefitKind='unemploymentAllowanceOrEarningsReplacement';
 const r=get(l);assert.equal(estimateSimplifiedPdf(r).status,'unavailable');
});
