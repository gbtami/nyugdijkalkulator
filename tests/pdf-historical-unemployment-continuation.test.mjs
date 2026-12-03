import test from 'node:test';
import assert from 'node:assert/strict';
import {benefitOnlyHistory,benefitInsurance,oldBenefit,wage,insurance,get,year,days} from './pdf-estimate-fixtures.mjs';
import {historicalUnemploymentContinuationEvidence,historicalBenefitResidualChecks} from '../dist/pdf/historical-benefit-probe.js';
import {historicalJenyiBenefitExclusionDraft,historicalJenyiContinuationExclusionDraft} from '../dist/pdf/historical-benefit-exclusion.js';
import {annualProposalInventory} from '../dist/pdf/preparation-proposals.js';
import {confirmPreparationAssumption,missingPreparationAssumptions} from '../dist/pdf/preparation-contracts.js';
import {estimatePdfComparison} from '../dist/pdf/simplified-estimate.js';
import {coverageAudit,residualBlockerAudit} from '../scripts/pdf-coverage-audit.mjs';

// Independently invented dates and amounts, not copied from a real history.
function layout(y=1995,followingEnd=`${y+1}-04-30`) {
  const w=wage(y,{serial:201,category:'mixed-insured',end:`${y}-02-28`,regular:34000,bonus:2000});
  const absent=oldBenefit(y,'unemploymentAllowance',{serial:202,start:`${y}-03-01`,end:`${y}-03-31`});
  const w2=wage(y,{serial:203,category:'employee',start:`${y}-04-01`,end:`${y}-08-31`,regular:88000,bonus:7000});
  const b=oldBenefit(y,'historicalUnemploymentBenefit',{serial:204,start:`${y}-09-01`,contributionBase:49000,paidPensionContribution:2940});
  const b2=oldBenefit(y+1,'unemploymentAllowanceOrEarningsReplacement',{serial:205,end:followingEnd,contributionBase:58000,paidPensionContribution:3480});
  const nextDay=new Date(Date.parse(followingEnd)+86400000).toISOString().slice(0,10);
  const w3=wage(y+1,{serial:206,start:nextDay,regular:140000});
  return benefitOnlyHistory([insurance(w),benefitInsurance(absent),insurance(w2),benefitInsurance(b,{end:followingEnd,recognisedDays:days(b.start,followingEnd)}),insurance(w3)],[w,w2,b,b2,w3]);
}
const examine=(l,y=1995)=>{const r=get(l);return historicalBenefitResidualChecks(r,y)?.continuationChecks?.[0];};
const draft=(l,y=1995)=>{const r=get(l);return historicalJenyiContinuationExclusionDraft(r,year(r,y));};
const positive={status:'corroborated-continuation',fullIntervalExceedsSixMonths:true,crossesIntoFollowingYear:true,sameInsuranceRecord:true,currentFinancialCoverage:true,followingExplicitCoverage:true};
for(const y of [1994,1995,1996])test(`shared cross-year benefit source supports an inactive continuity hypothesis ${y}`,()=>{
  const r=get(layout(y)),entry=year(r,y),before=structuredClone(r);
  const evidence=historicalUnemploymentContinuationEvidence(r,y);
  assert.equal(evidence.length,1);
  assert.deepEqual(historicalBenefitResidualChecks(r,y).continuationChecks,[positive]);
  const d=historicalJenyiContinuationExclusionDraft(r,entry);
  assert.ok(d,JSON.stringify(entry.issues));
  assert.equal(d.row.regular,122000);assert.equal(d.row.bonus,9000);assert.equal(d.row.days,212);
  assert.equal(d.recognisedDays,365); // deliberate February 29 gap in leap-year test
  assert.equal(d.trace.gross,49000);assert.equal(d.trace.days,153);assert.equal(d.trace.kind,'historicalUnemploymentBenefit');
  assert.equal(d.trace.reportedBaseIncomplete,true);assert.equal(d.monetary.cells.length,21);
  assert.deepEqual(d.scopes.map(s=>s.year),[y,y+1]);assert.equal(d.scopes[0].sources.length,7);assert.equal(d.scopes[1].sources.length,2);
  assert.deepEqual(d.scopes[1].sources,[{table:'insurance',page:1,serial:204},{table:'earnings',page:2,serial:205}]);
  const confirmations=d.scopes.map(s=>confirmPreparationAssumption(r,s));
  assert.equal(missingPreparationAssumptions(r,d.scopes,{confirmations}).length,0);
  for(const c of confirmations)assert.equal(missingPreparationAssumptions(r,d.scopes,{confirmations:[c]}).length,1);
  assert.equal(historicalJenyiBenefitExclusionDraft(r,entry),undefined);
  assert.equal(annualProposalInventory(r,entry).get('historicalUnemployment'),undefined);
  assert.equal(estimatePdfComparison(r,{confirmations}).status,'unavailable');
  const {residualYears,...summary}=residualBlockerAudit(r);
  assert.deepEqual(summary,coverageAudit(r));
  assert.deepEqual(residualYears.find(x=>x.year===y).historicalBenefitChecks.continuationChecks,[positive]);
  assert.equal(residualYears.find(x=>x.year===y).historicalBenefitChecks.continuationDraftAvailable,true);
  assert.doesNotMatch(JSON.stringify(positive),/\d|"(?:page|serial|rows|owner|sources)"/);
  assert.deepEqual(r,before);
});
test('duration threshold is a conservative screen, not proof of eligibility',()=>{
  const short=layout(1995,'1996-03-02');assert.equal(days('1995-09-01','1996-03-02'),184);
  assert.deepEqual(examine(short),{...positive,fullIntervalExceedsSixMonths:false});assert.equal(draft(short),undefined);
  const long=layout(1995,'1996-03-03');assert.equal(days('1995-09-01','1996-03-03'),185);
  assert.deepEqual(examine(long),positive);assert.ok(draft(long));
});
for(const [name,mutate,status] of [
 ['broad subsequent payment',l=>l.earnings[3].benefitKind='historicalUnemploymentBenefit','following-payment-unresolved'],
 ['unidentified subsequent payment',l=>delete l.earnings[3].benefitKind,'following-payment-unresolved'],
 ['conflicting subsequent payment',l=>l.earnings[3].benefitKind='gyes','following-payment-unresolved'],
 ['absent subsequent payment',l=>l.earnings.splice(3,1),'following-payment-unresolved'],
 ['partial subsequent coverage',l=>l.earnings[3].start='1996-01-02','following-payment-unresolved'],
 ['zero subsequent benefit base',l=>l.earnings[3].contributionBase=0,'following-payment-unresolved'],
 ['regular money in subsequent benefit',l=>l.earnings[3].regular=123,'following-payment-unresolved'],
 ['partial current coverage',l=>l.earnings[2].start='1995-09-02','current-payment-unresolved'],
 ['missing current benefit base',l=>l.earnings[2].contributionBase=null,'current-payment-unresolved'],
 ['overlapping next-year wage',l=>l.earnings[4].start='1996-04-29','following-owner-unresolved'],
 ['invalid next-year source reference',l=>l.earnings[3].page=0,'following-owner-unresolved'],
 ['invalid next-year monetary cell',l=>l.earnings[3].paidPensionContribution=-1,'following-owner-unresolved'],
 ['next-year wage with wrong insurance owner',l=>l.earnings[4].category='conditional-benefit','following-owner-unresolved'],
])test(`continuity evidence does not authorize ${name}`,()=>{
  const l=layout();mutate(l);assert.equal(examine(l)?.status,status);assert.equal(draft(l),undefined);
});
test('adjacent periods with separate insurance records do not corroborate continuation',()=>{
  const l=layout(),i=l.insurance[3];i.end='1995-12-31';i.recognisedDays=days(i.start,i.end);
  l.insurance.push(benefitInsurance(l.earnings[3],{benefitKind:'historicalUnemploymentBenefit'}));
  assert.equal(examine(l).status,'not-cross-year');assert.equal(draft(l),undefined);
});
test('no continuity draft for an already explicit payment',()=>{
  const l=layout();l.earnings[2].benefitKind='unemploymentAllowance';
  assert.equal(examine(l),undefined);assert.equal(draft(l),undefined);const r=get(l);assert.ok(historicalJenyiBenefitExclusionDraft(r,year(r,1995)));
});
test('structural failure suppresses the entire diagnostic and draft',()=>{
  const l=layout();l.issues.push({page:1,code:'unanchored-cell'});assert.equal(examine(l),undefined);assert.equal(draft(l),undefined);
});
test('independently valid continuation does not bypass a JENYI wage ceiling',()=>{
  const l=layout();l.earnings[0].regular=1e6;assert.deepEqual(examine(l),positive);assert.equal(draft(l),undefined);
  assert.equal(residualBlockerAudit(get(l)).residualYears.find(x=>x.year===1995).historicalBenefitChecks.continuationDraftAvailable,false);
});
