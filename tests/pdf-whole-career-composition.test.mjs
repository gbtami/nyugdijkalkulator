import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareSimplifiedPdf,estimatePdfComparison,prepareDetailedPlan} from '../dist/pdf/simplified-estimate.js';
import {confirmPreparationAssumption,annualSourceRefs} from '../dist/pdf/preparation-contracts.js';
import {ordinaryAbsenceScope} from '../dist/pdf/ordinary-absence.js';
import {monthlyFloorPreparation} from '../dist/pdf/monthly-floor.js';
import {composedOverlappingWagePreparation} from '../dist/pdf/overlapping-wage-composition.js';
import {composedMandatePreparation} from '../dist/pdf/mandate-composition.js';
import {composedEkhoPreparation} from '../dist/pdf/ekho-composition.js';
import {composedEfoPreparation} from '../dist/pdf/efo-composition.js';
import {composedMixedRegimePreparation} from '../dist/pdf/mixed-regime-composition.js';
import {calculateEstimates} from '../dist/estimates.js';
import {reconciledConcurrentService,disjointYearServiceAvailable} from '../dist/pdf/service-reconciliation.js';
import {coverageAudit} from '../scripts/pdf-coverage-audit.mjs';
import {
  career,wage,insurance,days,get,year,cooperativeCareer,jenyiSickness1993Career,mixed1998History,
  partialMandateCareer,concurrentMandateCareer,historicalLeaveCareer,mixed2010UnexplainedCareer,
  mixedEkho2011Career,cappedEkhoCareer,sicknessCareer,distinctWageCareer,recognisedOverlappingEkhoCareer,
  overlappingMixedCareer,mixedRegimeCareer,concurrentEfoFixture,gyesCareer,ekhoCareer
} from './pdf-estimate-fixtures.mjs';

// Synthetic year fragments only. Each is first tested in the same ordinary
// career, then combined without altering its dates, amounts or local references.
const pooled=()=>{const l=concurrentMandateCareer(2006);l.earnings.find(e=>e.start==='2006-01-01').regular=550000;return l;};
function monthly() {
  const l=career(),y=2021;
  l.earnings=l.earnings.filter(e=>!e.start.startsWith('2021'));
  l.insurance=l.insurance.filter(e=>!e.start.startsWith('2021'));
  const a=wage(y,{start:'2021-01-01',end:'2021-01-31',regular:40000,paidPensionContribution:7400});
  const b=wage(y,{start:'2021-02-01',end:'2021-02-28',regular:50220,paidPensionContribution:9291});
  l.earnings.push(a,b);l.insurance.push(insurance({...a,end:b.end}));return l;
}
const cases=[
  ['jenyi',1993,jenyiSickness1993Career,'jenyi-sickness'],
  ['cooperative',1996,()=>cooperativeCareer(1996),'cooperative'],
  ['mixed-1998',1998,mixed1998History,'mixed-1998'],
  ['mandate-absence',2004,partialMandateCareer,composedMandatePreparation],
  ['pooled-mandate',2006,pooled,composedMandatePreparation],
  ['capped-leave',2009,historicalLeaveCareer,ordinaryAbsenceScope],
  ['mandate-deficit',2010,mixed2010UnexplainedCareer,composedMandatePreparation],
  ['mixed-ekho-leave',2011,mixedEkho2011Career,composedMixedRegimePreparation],
  ['ekho-recognition',2012,cappedEkhoCareer,composedEkhoPreparation],
  ['sickness',2014,sicknessCareer,null],
  ['overlapping-wage',2016,()=>distinctWageCareer(2016),composedOverlappingWagePreparation],
  ['ekho-overlap',2018,()=>recognisedOverlappingEkhoCareer(2018),composedEkhoPreparation],
  ['mixed-overlap',2019,()=>overlappingMixedCareer(2019),composedMixedRegimePreparation],
  ['monthly-reduced',2021,monthly,monthlyFloorPreparation],
  ['efo',2022,()=>concurrentEfoFixture(2022).layout,composedEfoPreparation],
  ['mixed-modern',2023,()=>mixedRegimeCareer(2023),composedMixedRegimePreparation],
  ['ekho-modern',2024,()=>ekhoCareer(2024),composedEkhoPreparation],
  ['gyes',2025,()=>gyesCareer(2025),null],
].map(([name,y,make,prepare])=>{
  const l=make(),fragment={};
  for(const table of ['insurance','earnings']){
    fragment[table]=l[table].filter(r=>r.start.startsWith(`${y}-`)).map((r,i)=>({...r,serial:y*100+i+1}));
    assert.ok(fragment[table].every(r=>r.end.startsWith(`${y}-`)),name);
  }
  return {name,y,prepare,fragment};
});

// Independent statement arithmetic: partial recognition is retained for
// disjoint records. Only fully recognised overlapping intervals can be unioned
// in this fixture generator; never invent the placement of unrecognised days.
function serviceCount(rows){
  const ordered=[...rows].sort((a,b)=>a.start.localeCompare(b.start));
  const overlap=ordered.some((r,i)=>ordered.slice(0,i).some(p=>p.end>=r.start));
  if(!overlap)return ordered.reduce((n,r)=>n+r.recognisedDays,0);
  assert.ok(ordered.every(r=>r.recognisedDays===days(r.start,r.end)));
  const union=new Set();for(const r of ordered)for(let d=Date.parse(r.start);d<=Date.parse(r.end);d+=86400000)union.add(d);
  return union.size;
}
function history(selected){
  assert.equal(new Set(selected.map(c=>c.y)).size,selected.length);
  const l=career();
  for(const table of ['insurance','earnings'])l[table]=[...l[table].filter(r=>!selected.some(c=>r.start.startsWith(`${c.y}-`))),...selected.flatMap(c=>structuredClone(c.fragment[table]))].sort((a,b)=>a.start.localeCompare(b.start));
  const years=new Set(l.insurance.map(r=>r.start.slice(0,4)));
  const n=[...years].reduce((sum,y)=>sum+serviceCount(l.insurance.filter(r=>r.start.startsWith(y))),0);
  Object.assign(l.serviceStatements[0],{start:l.insurance[0].start,years:Math.floor(n/365),days:n%365});
  return {l,n};
}
function scopesFor(r,c){
  if(typeof c.prepare==='string')return [{year:c.y,rule:c.prepare,sources:annualSourceRefs(r,c.y)}];
  if(!c.prepare)return [];
  const p=c.prepare(r,year(r,c.y));
  assert.ok(p,`${c.name}: no isolated proposal`);
  return p.scopes??[p.scope??p];
}
const accept=(r,scopes)=>({confirmations:scopes.map(s=>confirmPreparationAssumption(r,s))});
const base=get(career()),baseline=prepareSimplifiedPdf(base);
assert.equal(baseline.status,'prepared');
assert.equal(baseline.input.amountServiceDays,baseline.input.serviceDays);
const controls=new Map();
for(const c of cases){
  const {l,n}=history([c]),r=get(l),scopes=scopesFor(r,c),a=accept(r,scopes),p=prepareSimplifiedPdf(r,a),e=estimatePdfComparison(r,a);
  assert.equal(p.status,'prepared',`${c.name}: ${JSON.stringify(p.blockers)}`);
  assert.equal(e.status,'calculated',c.name);assert.equal(p.input.serviceDays,n);
  controls.set(c.name,{r,scopes,a,p,e,reduction:p.input.serviceDays-p.input.amountServiceDays});
}
function inspect(selected){
  const {l,n}=history(selected),r=get(l),before=structuredClone(r),scopes=selected.flatMap(c=>controls.get(c.name).scopes),a=accept(r,scopes),p=prepareSimplifiedPdf(r,a);
  const e=estimatePdfComparison(r,a);
  assert.deepEqual(r,before);assert.equal(r.recognisedDays,n);
  if(p.status!=='prepared'){
    assert.equal(e.status,'unavailable');assert.ok(!('result' in e));
    return {blocked:p.years.filter(y=>y.status==='unavailable').map(y=>y.year),blockers:p.blockers,issues:r.serviceIssues};
  }
  assert.equal(e.status,'calculated');
  for(const c of selected){
    const control=controls.get(c.name);
    assert.deepEqual(year(p,c.y),year(control.p,c.y),c.name);
    assert.deepEqual(scopesFor(r,c),control.scopes,c.name);
  }
  const expectedRows=baseline.input.earnings.filter(row=>!selected.some(c=>c.y===row.year));
  for(const c of selected){const row=year(controls.get(c.name).p,c.y).row;if(row)expectedRows.push(row);}
  expectedRows.sort((a,b)=>a.year-b.year);
  const expected={...baseline.input,earnings:expectedRows,serviceDays:n,amountServiceDays:n-selected.reduce((sum,c)=>sum+controls.get(c.name).reduction,0),pensionType:n>=20*365?'full':'partial'};
  assert.deepEqual(p.input,expected);
  assert.deepEqual(e.result.simplified,calculateEstimates(expected).simplified);
  // Detailed plan assembled from the independent annual decisions, not the
  // combined preparer's output. Benefit choices are career-dependent; do not
  // assert that the favourable calculation is a sum of standalone choices.
  if(!selected.some(c=>c.name==='gyes')||e.result.detailed.status==='conditional-calculated'){
    const byYear=new Map(prepareDetailedPlan(baseline.years,true).map(x=>[x.year,x]));
    for(const c of selected){byYear.delete(c.y);const plan=prepareDetailedPlan(controls.get(c.name).p.years,true).find(x=>x.year===c.y);if(plan)byYear.set(c.y,plan);}
    const expectedDetailed=calculateEstimates(expected,[...byYear.values()]).detailed;
    assert.ok(['calculated','conditional-calculated'].includes(e.result.detailed.status),JSON.stringify(e.result.detailed.status));
    assert.deepEqual(e.result.detailed.calculation,expectedDetailed.calculation);
    if(selected.some(c=>c.name==='gyes'))assert.ok(e.result.detailed.deferredBenefitYears.includes(2025));
  } else {
    assert.equal(e.result.detailed.status,'favourable-calculated');
  }
  return {ok:true};
}
// Preserve every original pair, now requiring parity with isolated controls.
const overlapNames=new Set(['ekho-overlap','mixed-overlap']);
const partialNames=new Set(['mandate-absence','capped-leave','mandate-deficit','ekho-recognition']);
const globalGuardNames=new Set(['jenyi','cooperative','mixed-1998','pooled-mandate','overlapping-wage']);
for(let i=0;i<cases.length;i++)for(let j=i+1;j<cases.length;j++){
  const pair=[cases[i],cases[j]];
  test(`phase 316 whole-career ${pair.map(c=>c.name).join(' + ')}`,()=>{
    assert.deepEqual(inspect(pair),{ok:true});
  });
}

test('phase 316 sixteen disjoint annual histories retain independent rows and service reductions',()=>{
  assert.deepEqual(inspect(cases.filter(c=>!overlapNames.has(c.name))),{ok:true});
});
test('phase 316 two reconciled overlaps coexist with seven other supported years',()=>{
  const selected=cases.filter(c=>!partialNames.has(c.name)&&!globalGuardNames.has(c.name));
  assert.equal(selected.length,9);assert.deepEqual(inspect(selected),{ok:true});
});

test('phase 318 all eighteen independently supported years compose together',()=>{
  assert.deepEqual(inspect(cases),{ok:true});
  const {l}=history(cases);assert.equal(coverageAudit(get(l)).allExistingScenarios.status,'calculated');
});

test('phase 316 successful career still needs independent review-bound confirmations',()=>{
  const selected=cases.filter(c=>['pooled-mandate','mixed-ekho-leave','monthly-reduced','efo','gyes'].includes(c.name));
  const {l}=history(selected),r=get(l),scopes=selected.flatMap(c=>controls.get(c.name).scopes),a=accept(r,scopes),p=prepareSimplifiedPdf(r,a);
  assert.equal(p.status,'prepared');assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  for(const name of ['pooled-mandate','mixed-ekho-leave','efo']){
    const c=selected.find(c=>c.name===name),without=accept(r,scopes.filter(s=>s.year!==c.y));
    const result=estimatePdfComparison(r,without);assert.equal(result.status,'unavailable');assert.equal(year(result,c.y).status,'unavailable');
  }
  // The explicitly disclosed ordinary no-uplift fallback is not the selected
  // monthly proposal. Withholding that scope must never silently apply it.
  const withoutMonthly=prepareSimplifiedPdf(r,accept(r,scopes.filter(s=>s.year!==2021)));
  assert.equal(year(withoutMonthly,2021).monthlyContributionFloor,undefined);
  const fresh=get(l);assert.equal(estimatePdfComparison(fresh,a).status,'unavailable');
  const wrong=structuredClone(l);wrong.serviceStatements[0].days++;
  const bad=get(wrong);assert.equal(estimatePdfComparison(bad,accept(bad,scopes)).status,'unavailable');
});

// Preserve both previously failing groups as explicit parity regressions.
test('phase 317 unrelated partial recognition preserves the concurrent proof',()=>{
  const overlap=cases.find(c=>c.name==='ekho-overlap');
  for(const name of partialNames){
    const partial=cases.find(c=>c.name===name),{l,n}=history([partial,overlap]),r=get(l);
    assert.equal(r.recognisedDays,n);assert.deepEqual(r.concurrentService,{uniqueDays:n,overlapYears:[overlap.y]});
    assert.ok(reconciledConcurrentService(r,true,true,true));
    assert.ok(l.insurance.some(i=>i.start.startsWith(`${partial.y}-`)&&i.recognisedDays<days(i.start,i.end)));
    assert.ok(controls.get(overlap.name).r.concurrentService);
    const scopes=[...controls.get(partial.name).scopes,...controls.get(overlap.name).scopes];
    const p=prepareSimplifiedPdf(r,accept(r,scopes));
    assert.deepEqual(year(p,overlap.y),year(controls.get(overlap.name).p,overlap.y));
    assert.deepEqual(year(p,partial.y),year(controls.get(partial.name).p,partial.y));
    assert.equal(p.status,'prepared');assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  }
});
test('phase 318 valid concurrent proof unblocks disjoint guarded preparers',()=>{
  const overlap=cases.find(c=>c.name==='ekho-overlap');
  for(const name of globalGuardNames){
    const other=cases.find(c=>c.name===name),{l,n}=history([other,overlap]),r=get(l);
    assert.deepEqual(r.concurrentService,{uniqueDays:n,overlapYears:[overlap.y]});
    const scopes=[...controls.get(other.name).scopes,...controls.get(overlap.name).scopes];
    const p=prepareSimplifiedPdf(r,accept(r,scopes));assert.equal(p.status,'prepared');
    assert.deepEqual(year(p,other.y),year(controls.get(other.name).p,other.y));
    assert.deepEqual(year(p,overlap.y).row,year(controls.get(overlap.name).p,overlap.y).row);
    assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  }
});


test('phase 317 two overlap years coexist with disjoint partially recognised EKHO',()=>{
  const selected=cases.filter(c=>overlapNames.has(c.name)||c.name==='ekho-recognition');
  assert.deepEqual(inspect(selected),{ok:true});
  const {l,n}=history(selected),r=get(l),scopes=selected.flatMap(c=>controls.get(c.name).scopes);
  assert.deepEqual(r.concurrentService,{uniqueDays:n,overlapYears:[2018,2019]});
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  for(const c of selected){
    const e=estimatePdfComparison(r,accept(r,scopes.filter(s=>s.year!==c.y)));
    assert.equal(e.status,'unavailable');assert.ok(!('result' in e));
  }
  for(const delta of [-1,1]){
    const wrong=structuredClone(l),total=n+delta;
    Object.assign(wrong.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
    const bad=get(wrong);assert.deepEqual(bad.concurrentService,r.concurrentService);
    assert.equal(reconciledConcurrentService(bad,true,true,true),false);
    const e=estimatePdfComparison(bad,accept(bad,scopes));assert.equal(e.status,'unavailable');assert.ok(e.blockers.includes('service-unavailable'));
  }
});

test('phase 317 partial recognition inside an actual overlap cannot be reconciled',()=>{
  const selected=cases.filter(c=>overlapNames.has(c.name)||c.name==='ekho-recognition');
  const {l}=history(selected),scopes=selected.flatMap(c=>controls.get(c.name).scopes);
  for(const y of [2018,2019]){
    const badLayout=structuredClone(l),rows=badLayout.insurance.filter(i=>i.start.startsWith(`${y}-`));
    for(const row of rows){
      row.recognisedDays--;
      const r=get(badLayout);assert.equal(r.concurrentService,undefined);
      assert.equal(reconciledConcurrentService(r,true,true,true),false);
      const e=estimatePdfComparison(r,accept(r,scopes));assert.equal(e.status,'unavailable');assert.ok(e.blockers.includes('service-unavailable'));
      row.recognisedDays++;
    }
  }
});

// A successful service proof is not an acceptance of any annual proposal.
test('phase 318 disjoint-year guard rejects own-year overlap and unresolved service evidence',()=>{
  const {l}=history(cases),r=get(l);
  assert.deepEqual(r.concurrentService.overlapYears,[2018,2019]);
  for(const c of cases)assert.equal(disjointYearServiceAvailable(r,c.y),!overlapNames.has(c.name),c.name);
  for(const issue of ['layout-issues','unconfirmed-service','service-after-start']){
    const bad={...r,serviceIssues:[...r.serviceIssues,issue]};
    assert.equal(disjointYearServiceAvailable(bad,2006),false);
  }
  assert.equal(disjointYearServiceAvailable({...r,concurrentService:undefined},2006),false);
  assert.equal(disjointYearServiceAvailable({...r,recognisedDays:r.recognisedDays+1},2006),false);
});
test('phase 318 full career still withholds estimate without each overlap scope',()=>{
  const {l}=history(cases),r=get(l),scopes=cases.flatMap(c=>controls.get(c.name).scopes);
  assert.equal(estimatePdfComparison(r,accept(r,scopes)).status,'calculated');
  for(const c of cases.filter(c=>overlapNames.has(c.name))){
    const e=estimatePdfComparison(r,accept(r,scopes.filter(s=>s.year!==c.y)));
    assert.equal(e.status,'unavailable');assert.ok(e.blockers.includes('service-unavailable'));assert.ok(!('result' in e));
  }
});
