// Phase 322: freeze the legacy sequential JENYI/JEL domain before migration.
// All inputs are invented; these are software observations, not award evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sequential1996Scenario} from '../dist/pdf/sequential-1996.js';
import {prepareSimplifiedPdf,estimatePdfComparison} from '../dist/pdf/simplified-estimate.js';
import {preparationScopeValid} from '../dist/pdf/preparation-contracts.js';
import {composedOverlappingWagePreparation} from '../dist/pdf/overlapping-wage-composition.js';
import {composedMandatePreparation} from '../dist/pdf/mandate-composition.js';
import {composedEkhoPreparation} from '../dist/pdf/ekho-composition.js';
import {composedEfoPreparation} from '../dist/pdf/efo-composition.js';
import {composedMixedRegimePreparation} from '../dist/pdf/mixed-regime-composition.js';
import {composedCooperativePreparation} from '../dist/pdf/cooperative-scenario.js';
import {ordinaryAbsencePreparation} from '../dist/pdf/ordinary-absence.js';
import {earlyBaseline} from '../dist/pdf/early-baseline.js';
import {dailyBaseline} from '../dist/pdf/daily-baseline.js';
import {reportedBaseBaseline} from '../dist/pdf/reported-base-baseline.js';
import {jenyiBaseline} from '../dist/pdf/jenyi-baseline.js';
import {accepted,concurrentCareer,days,get,scope,sequentialHistory,year} from './pdf-estimate-fixtures.mjs';

import {privateModeComparison} from '../scripts/pdf-mode-comparison.mjs';
import {privateMakFill} from '../scripts/pdf-mak-fill.mjs';
import {coverageAudit} from '../scripts/pdf-coverage-audit.mjs';

const preparers=[composedOverlappingWagePreparation,composedMandatePreparation,composedEkhoPreparation,
  composedEfoPreparation,composedMixedRegimePreparation,composedCooperativePreparation,earlyBaseline,dailyBaseline,reportedBaseBaseline,jenyiBaseline];
const salary=l=>l.earnings.at(-2),base=l=>l.earnings.at(-1),employee=l=>l.insurance.at(-2),company=l=>l.insurance.at(-1);
function reconcile(l) {
  const n=l.insurance.reduce((s,i)=>s+i.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{start:l.insurance.map(i=>i.start).sort()[0],years:Math.floor(n/365),days:n%365});
}
function interval(r,start,end) {Object.assign(r,{start,end});if('recognisedDays' in r)r.recognisedDays=days(start,end);}
function geometry(l,dates) {
  const [a,b,c,d,e,f]=dates.map(d=>`1996-${d}`);
  interval(salary(l),a,b);interval(employee(l),a,b);interval(base(l),c,d);interval(company(l),e,f);reconcile(l);
}
export function sequentialAuditCases() {
  const cases=[];
  const add=(label,mutate=()=>{},y=1996)=>{const l=sequentialHistory();mutate(l);cases.push({label,l,y});};
  // Original geometry, exact adjacent coverage, reversed occupation order,
  // and a one-day leap-day salary with one-day JEL surrounded by service.
  const geometries=[['02-01','03-31','08-01','10-31','07-01','11-30'],
    ['01-01','06-30','07-01','12-31','07-01','12-31'],
    ['09-01','12-31','02-01','02-29','01-01','04-30'],
    ['02-29','02-29','05-01','05-01','04-01','06-30']];
  for(const [g,dates] of geometries.entries())for(const s of ['zero','one','below','exact','above'])for(const b of ['zero','one','below','exact','above']) {
    add(`geometry/${g}/salary-${s}/base-${b}`,l=>{
      geometry(l,dates);
      const limit=(r,k)=>({zero:0,one:1,below:2500*days(r.start,r.end)-1,exact:2500*days(r.start,r.end),above:2500*days(r.start,r.end)+1})[k];
      salary(l).regular=limit(salary(l),s);salary(l).bonus=null;base(l).contributionBase=limit(base(l),b);
    });
  }
  add('original');
  for(const v of [null,0,1,59999,60000,60001,-1,0.5])add(`bonus/${v}`,l=>salary(l).bonus=v);
  for(const [name,select] of [['salary',salary],['base',base]]) {
    for(const v of [null,0,1,5400,10800,999999,-1,1.5,Number.MAX_SAFE_INTEGER+1])add(`${name}/paid/${v}`,l=>select(l).paidPensionContribution=v);
    for(const field of ['profitShare','exemptRegular','exemptBonus','unpaidDays',name==='salary'?'contributionBase':'regular',...(name==='base'?['bonus']:[])]) {
      for(const value of [0,1])add(`${name}/${field}/${value}`,l=>select(l)[field]=value);
    }
    for(const flag of ['sicknessBenefit','accidentSicknessBenefit','childCareSicknessBenefit','passiveSicknessBenefit','unpaidLeave','ekhoEvidence','kataEvidence','agriculturalProducerEvidence','agriculturalCooperativeEvidence','cooperativeEvidence','casualEmploymentEvidence','paidSickLeaveEvidence'])add(`${name}/${flag}`,l=>select(l)[flag]=true);
    add(`${name}/cooperative-subtype`,l=>select(l).cooperativeSubtype='employment');
    add(`${name}/benefit`,l=>select(l).benefitKind='gyes');
  }
  for(const [label,mutate] of [
    ['employee-label',l=>employee(l).category='employee'],['primary-company-label',l=>company(l).category='primary-company-member'],
    ['both-insurance-labels',l=>{employee(l).category='employee';company(l).category='primary-company-member';}],
    ['salary-employee-label',l=>salary(l).category='employee'],['base-company-label',l=>base(l).category='company-member'],
    ['company-left-gap-only',l=>{interval(company(l),'1996-07-01','1996-10-31');reconcile(l);}],
    ['company-right-gap-only',l=>{interval(company(l),'1996-08-01','1996-11-30');reconcile(l);}],
    ['company-exact',l=>{interval(company(l),base(l).start,base(l).end);reconcile(l);}],
    ['salary-uncovered-service',l=>{interval(employee(l),'1996-01-01','1996-03-31');reconcile(l);}],
    ['salary-shorter-than-insurance',l=>salary(l).start='1996-02-02'],['base-outside-insurance',l=>base(l).end='1996-12-01'],
    ['overlap-insurance',l=>{interval(company(l),'1996-03-01','1996-11-30');reconcile(l);}],
    ['overlap-earnings',l=>base(l).start='1996-03-15'],['recognition-deficit',l=>{company(l).recognisedDays--;reconcile(l);}],
    ['workday-count',l=>company(l).tenHourWorkdays=42],['workday-count-zero',l=>company(l).tenHourWorkdays=0],
    ['insurance-cooperative-subtype',l=>company(l).cooperativeSubtype='enterprise-like'],
    ['insurance-special-flag',l=>employee(l).ekhoEvidence=true],['insurance-benefit',l=>company(l).benefitKind='gyes'],
    ['duplicate-earnings',l=>l.earnings.push({...base(l)})],['duplicate-insurance',l=>{l.insurance.push({...company(l)});reconcile(l);}],
    ['extra-earnings',l=>l.earnings.push({...base(l),serial:91})],['structural-error',l=>l.issues.push({page:1,code:'invalid-row'})],
    ['other-year-unresolved',l=>l.earnings[0].regular=null],['statement-mismatch',l=>l.serviceStatements[0].days--],
    ['reverse-source-order',l=>{l.earnings.reverse();l.insurance.reverse();}],
  ])add(label,mutate);
  for(const [name,select] of [['salary',salary],['base',base],['employee',employee],['company',company]])for(const [field,value] of [['page',0],['page',-1],['page',1.5],['serial',0],['serial',-1],['serial',1.5]])add(`reference/${name}/${field}/${value}`,l=>select(l)[field]=value);
  for(const y of [1993,1994,1995,1997,1998])add(`year/${y}`,l=>{
    for(const r of [salary(l),base(l),employee(l),company(l)])interval(r,r.start.replace('1996',String(y)),r.end.replace('1996',String(y)));
    reconcile(l);
  },y);
  return cases;
}
export function sequentialObservation({l,y}) {
  const r=get(l),before=structuredClone(r),entry=year(r,y),s=scope(r,y,'sequential-1996');
  const old=sequential1996Scenario(r,entry),valid=preparationScopeValid(r,s);
  const auto=prepareSimplifiedPdf(r),legacy=prepareSimplifiedPdf(r,[y]),legacyYears=prepareSimplifiedPdf(r,{confirmations:[],legacyYears:[y]});
  const scoped=valid?prepareSimplifiedPdf(r,accepted(r,s)):null;
  const alternatives=preparers.filter(p=>p(r,entry)).map(p=>p.name);
  if(ordinaryAbsencePreparation(r,entry).status==='prepared')alternatives.push('ordinaryAbsencePreparation');
  assert.deepEqual(r,before);
  assert.equal(year(legacy,y).status,year(legacyYears,y).status);
  assert.equal(legacy.status,legacyYears.status);
  if(scoped)assert.equal(year(scoped,y).status,year(legacy,y).status);
  if(old) {
    assert.equal(old.row.days,old.trace.salaryDays+old.trace.baseDays);
    assert.equal(old.trace.recognisedDays,old.row.days+old.trace.uncoveredDays);
    assert.ok(old.trace.salary+old.trace.bonus<=old.trace.salaryDays*old.trace.dailyLimit);
    assert.ok(old.trace.reportedBase<=old.trace.baseDays*old.trace.dailyLimit);
    assert.equal(old.row.regular,old.trace.salary+old.trace.reportedBase);
    assert.equal(year(auto,y).status,'unavailable');
    assert.equal(year(legacy,y).status,'sequential-1996-scenario');
    assert.deepEqual(alternatives,[]);
    if(legacy.status==='prepared')assert.equal(legacy.input.serviceDays,r.recognisedDays);
  }
  return {proposal:old??null,validScope:valid,automatic:year(auto,y).status,legacy:year(legacy,y).status,
    career:legacy.status,scoped:scoped?year(scoped,y).status:null,alternatives};
}

const cases=sequentialAuditCases();
const frozen=JSON.parse(readFileSync(new URL('./fixtures/phase-322-sequential-observations.json',import.meta.url),'utf8'));
for(const c of cases)test(`Phase 322 sequential audit ${c.label}`,()=>assert.deepEqual(sequentialObservation(c),frozen[c.label]));
test('Phase 322 observation labels are unique and complete',()=>assert.deepEqual(cases.map(c=>c.label).sort(),Object.keys(frozen).sort()));

test('Phase 322 frozen simplified and detailed pension checkpoints',()=>{
  const r=get(sequentialHistory()),p=prepareSimplifiedPdf(r,[1996]),e=estimatePdfComparison(r,[1996]);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7518);assert.equal(p.input.amountServiceDays,7518);
  assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'conditional-calculated');
  const expected=[[238950,8850,77476,170324,2733530,274480],[241650,8850,78665,171835,2757780,274520]];
  for(const [i,result] of [e.result.simplified,e.result.detailed.calculation].entries()) {
    const a=year({years:result.annual},1996);
    assert.deepEqual([a.days,a.ceiling,a.eligibleGross,result.days],[152,380000,280000,7457]);
    assert.deepEqual([a.regularAfterContributions,a.bonusAfterContributions,a.tax,a.net,a.valorised,result.final],expected[i]);
  }
});

// Freeze the existing private-only route separately; it is not legal validation.
test('Phase 322 existing private comparison and official-form export',()=>{
  const r=get(sequentialHistory()),a=[1996],comparison=privateModeComparison(r,a);
  assert.equal(comparison.makForm.status,'existing-private-helper-available');
  assert.equal(comparison.simplified.final,274480);assert.equal(comparison.detailed.final,274520);
  assert.deepEqual(comparison.changedYears,[1996]);
  const fill=privateMakFill(r,a);assert.equal(fill.days,7457);assert.equal(fill.final,274480);
  assert.throws(()=>privateMakFill(r),/Preparation unavailable/);
  const audit=coverageAudit(r);assert.equal(audit.automatic.status,'unavailable');
  assert.equal(audit.allExistingScenarios.status,'calculated');
});

test('Phase 322 disjoint JENYI/JEL coexists with an independently reconciled overlap',()=>{
  const l=sequentialHistory(),overlap=concurrentCareer(2019);
  l.earnings.push(overlap.earnings.at(-1));l.insurance.push(overlap.insurance.at(-1));
  // The added insurance interval is wholly covered by the existing wage;
  // authority-recognised service must not increase.
  const r=get(l),reference=get(sequentialHistory()),p=prepareSimplifiedPdf(r,[1996]);
  assert.deepEqual(r.concurrentService,{uniqueDays:7518,overlapYears:[2019]});
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7518);
  assert.deepEqual(year(p,1996),year(prepareSimplifiedPdf(reference,[1996]),1996));
  assert.equal(year(prepareSimplifiedPdf(r),1996).status,'unavailable');
  assert.equal(estimatePdfComparison(r,[1996]).status,'calculated');
});
