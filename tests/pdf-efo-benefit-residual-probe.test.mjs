import test from 'node:test';
import assert from 'node:assert/strict';
import {career,wage,insurance,get} from './pdf-estimate-fixtures.mjs';
import {efoBenefitResidualChecks,taxableUnemploymentEfoDraft} from '../dist/pdf/efo-benefit-probe.js';
import {coverageAudit,residualBlockerAudit} from '../scripts/pdf-coverage-audit.mjs';
import {annualProposalInventory} from '../dist/pdf/preparation-proposals.js';

// Independently invented dates, amounts and geometry; no authentic PDF data.
function layout() {
  const a=wage(2020,{serial:91,start:'2020-01-01',end:'2020-03-31',regular:780000,paidPensionContribution:78000});
  const extra=wage(2020,{serial:92,start:'2020-03-01',end:'2020-03-15',regular:50000,paidPensionContribution:5000});
  const b=wage(2020,{serial:93,start:'2020-04-01',end:'2020-05-31',category:'conditional-benefit',benefitKind:'jobseekerAllowance',regular:null,contributionBase:180000,paidPensionContribution:18000});
  const c=wage(2020,{serial:94,start:'2020-06-01',end:'2020-12-31',regular:2000000,paidPensionContribution:200000});
  const absent=wage(2020,{serial:95,start:'2020-08-03',end:'2020-08-07',category:'unpaid',sicknessBenefit:true,regular:null,unpaidDays:5});
  const efo=(serial,start,end,base)=>wage(2020,{serial,start,end,category:'casual-employment',casualEmploymentEvidence:true,regular:null,contributionBase:base,paidPensionContribution:base/10});
  const earnings=[a,extra,b,c,absent,efo(96,'2020-02-01','2020-02-02',2740),efo(97,'2020-04-10','2020-04-10',2740),efo(98,'2020-07-01','2020-07-01',1370)];
  const l=career();l.earnings=l.earnings.filter(r=>!r.start.startsWith('2020')).concat(earnings);
  l.insurance=l.insurance.filter(r=>!r.start.startsWith('2020')).concat([insurance(a),insurance(b,{category:'conditional-benefit',benefitKind:'jobseekerAllowance'}),insurance(c)]);
  return l;
}
const examine=l=>efoBenefitResidualChecks(get(l),2020);
const find=(l,serial)=>l.earnings.find(r=>r.serial===serial&&r.start.startsWith('2020'));

test('mixed EFO benefit diagnostic separates wages, benefit, and EFO containment',()=>{
  const r=get(layout()),before=structuredClone(r),c=efoBenefitResidualChecks(r,2020);
  assert.equal(c.status,'compared');assert.equal(c.allRowsContained,true);assert.equal(c.compatibleOwners,true);
  assert.equal(c.wageAbsenceGroup,'available');assert.equal(c.combinedWageMinimum,true);
  assert.deepEqual(c.efoChecks.map(x=>x.calendarLocation),['ordinary','benefit','ordinary']);
  assert.ok(c.efoChecks.every(x=>x.baseReferenceMatch&&x.theoreticalContributionMatch&&x.monetaryComponentAvailable&&!x.overlapsReportedAbsence));
  assert.equal(c.efoIntervalsDisjoint,true);
  assert.deepEqual(c.benefitChecks,[{insuranceLabel:'jobseekerAllowance',earningsLabels:['jobseekerAllowance'],matchingSupportedLabels:true,exactCoverage:true,baseOnlyFields:true,positiveBases:true,tenPercentContributionReference:true,containsEfo:true}]);
  assert.equal(c.benefitEfoDayRule,'not-established');
  const {residualYears,...summary}=residualBlockerAudit(r);
  assert.deepEqual(summary,coverageAudit(r));assert.equal(summary.allExistingScenarios.status,'unavailable');
  assert.deepEqual(residualYears.find(y=>y.year===2020).efoBenefitChecks,c);
  assert.deepEqual(annualProposalInventory(r,r.years.find(y=>y.year===2020)).all(),[]);
  assert.deepEqual(r,before);
  assert.doesNotMatch(JSON.stringify(c),/\d|"page"|"serial"|"sources"|"trace"|"row"/);
});
test('unidentified benefit remains distinct from explicit matching classification',()=>{
  const l=layout();delete find(l,93).benefitKind;delete l.insurance.find(i=>i.serial===93).benefitKind;
  const c=examine(l);assert.equal(c.benefitChecks[0].insuranceLabel,'unidentified');assert.equal(c.benefitChecks[0].matchingSupportedLabels,false);
});
test('conflicting benefit labels fail the classification check',()=>{
  const l=layout();find(l,93).benefitKind='gyes';assert.equal(examine(l).benefitChecks[0].matchingSupportedLabels,false);
});
test('partial benefit coverage remains independent of monetary field shape',()=>{
  const l=layout();find(l,93).end='2020-05-30';const c=examine(l);assert.equal(c.benefitChecks[0].exactCoverage,false);assert.equal(c.benefitChecks[0].baseOnlyFields,true);
});
test('zero benefit base does not corroborate payment',()=>{
  const l=layout();find(l,93).contributionBase=0;assert.equal(examine(l).benefitChecks[0].positiveBases,false);
});
test('EFO arithmetic discrepancy does not affect the independent wage screen',()=>{
  const l=layout();find(l,97).paidPensionContribution++;const c=examine(l);assert.equal(c.efoChecks[1].baseReferenceMatch,true);assert.equal(c.efoChecks[1].theoreticalContributionMatch,false);assert.equal(c.efoChecks[1].monetaryComponentAvailable,false);assert.equal(c.wageAbsenceGroup,'available');
});
test('invalid EFO base can still match theoretical contribution',()=>{
  const l=layout();Object.assign(find(l,97),{contributionBase:3000,paidPensionContribution:300});const c=examine(l);assert.equal(c.efoChecks[1].baseReferenceMatch,false);assert.equal(c.efoChecks[1].theoreticalContributionMatch,true);assert.equal(c.efoChecks[1].monetaryComponentAvailable,false);
});
test('EFO crossing boundary is not contained even with matching base',()=>{
  const l=layout();Object.assign(find(l,97),{start:'2020-03-31',end:'2020-04-01'});const c=examine(l);assert.equal(c.allRowsContained,false);assert.equal(c.efoChecks[1].calendarLocation,'cross-boundary');assert.equal(c.efoChecks[1].monetaryComponentAvailable,true);
});
test('EFO overlapping sickness is not treated as an ordinary paid day',()=>{
  const l=layout();Object.assign(find(l,98),{start:'2020-08-04',end:'2020-08-04'});const c=examine(l);assert.equal(c.efoChecks[2].overlapsReportedAbsence,true);assert.equal(c.benefitEfoDayRule,'not-established');
});
test('overlapping EFO dates are independently detected',()=>{
  const l=layout();Object.assign(find(l,98),{start:'2020-02-01',end:'2020-02-01'});assert.equal(examine(l).efoIntervalsDisjoint,false);
});
test('negative monetary cells and impossible dates cannot pass source screen',()=>{
  const l=layout();find(l,97).paidPensionContribution=-1;assert.equal(examine(l).status,'source-unresolved');
  const m=layout();find(m,97).start='2020-02-30';assert.equal(examine(m).status,'source-unresolved');
});
test('sickness requires compatible owner',()=>{
  const l=layout();Object.assign(find(l,95),{start:'2020-04-03',end:'2020-04-07'});const c=examine(l);assert.equal(c.compatibleOwners,false);assert.equal(c.wageAbsenceGroup,'unresolved');
});
test('no diagnostic for an unrelated year or absence of benefit or EFO',()=>{
  assert.equal(efoBenefitResidualChecks(get(layout()),2019),undefined);
  assert.equal(examine(career()),undefined);
});

function taxableLayout(){const l=layout();find(l,93).benefitKind='taxableUnemploymentBenefit';l.insurance.find(i=>i.serial===93).benefitKind='taxableUnemploymentBenefit';return l;}
test('taxable unemployment EFO draft accounts for every cell without selecting a divisor',()=>{
  const r=get(taxableLayout()),before=structuredClone(r),draft=taxableUnemploymentEfoDraft(r,2020);
  assert.ok(draft);assert.equal(draft.status,'research-only');assert.equal(draft.ledger.cells.length,56);
  assert.equal(draft.ordinaryGross,2830000);assert.equal(draft.efoBase,6850);assert.equal(draft.benefitEfoBase,2740);
  assert.equal(draft.recognisedDays,366);assert.equal(draft.benefitDays,61);assert.equal(draft.ordinaryDays,300);assert.equal(draft.benefitEfoDays,1);
  assert.deepEqual(draft.divisorReferences,{ordinaryOnly:300,ordinaryPlusBenefitEfo:301});
  assert.equal(draft.excludedBenefitBase,180000);assert.equal(draft.ledger.totals.regular,2836850);
  assert.equal(draft.ledger.totals.deduction,0);
  const {residualYears,...summary}=residualBlockerAudit(r);assert.deepEqual(summary,coverageAudit(r));
  assert.equal(summary.allExistingScenarios.status,'unavailable');
  const c=residualYears.find(y=>y.year===2020).efoBenefitChecks;
  assert.equal(c.taxableUnemploymentDraftAvailable,true);
  assert.equal(c.benefitChecks[0].matchingSupportedLabels,false);
  assert.equal(c.benefitEfoDayRule,'not-established');
  assert.doesNotMatch(JSON.stringify(c),/\d|"page"|"serial"|"sources"|"ledger"|"ordinaryDays"/);
  assert.deepEqual(annualProposalInventory(r,r.years.find(y=>y.year===2020)).all(),[]);assert.deepEqual(r,before);
});
for(const [label,mutate] of [
 ['conflicting category',l=>{find(l,93).benefitKind='jobseekerAllowance';}],
 ['missing benefit days',l=>{find(l,93).end='2020-05-30';}],
 ['unexpected benefit money',l=>{find(l,93).bonus=1;}],
 ['wrong benefit contribution',l=>{find(l,93).paidPensionContribution++;}],
 ['wrong EFO contribution',l=>{find(l,97).paidPensionContribution++;}],
 ['cross-boundary EFO',l=>{Object.assign(find(l,97),{start:'2020-03-31',end:'2020-04-01'});}],
 ['EFO in absence',l=>{Object.assign(find(l,98),{start:'2020-08-04',end:'2020-08-04'});}],
 ['duplicate reference',l=>{find(l,97).serial=96;}],
 ['no benefit EFO',l=>{Object.assign(find(l,97),{start:'2020-02-05',end:'2020-02-05'});}],
 ['partial recognition',l=>{l.insurance.find(i=>i.serial===93).recognisedDays--;}],
])test(`taxable unemployment draft rejects ${label}`,()=>{const l=taxableLayout();mutate(l);assert.equal(taxableUnemploymentEfoDraft(get(l),2020),undefined);});
