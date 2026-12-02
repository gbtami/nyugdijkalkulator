// Phase 328: freeze software observations before retiring the final legacy rule.
// No new statutory evidence, no authentic data, no external calculator calls.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {missingEarningsScenarioDays,prepareSimplifiedPdf,estimateSimplifiedPdf,estimatePdfComparison,baselineAuditRows} from '../dist/pdf/simplified-estimate.js';
import {annualSourceRefs,preparationScopeValid} from '../dist/pdf/preparation-contracts.js';
import {sourceRecordsForYear} from '../dist/pdf/source-records.js';
import {validDay} from '../dist/pdf/preparation-evidence.js';
import {privateMakFill} from '../scripts/pdf-mak-fill.mjs';
import {privateModeComparison} from '../scripts/pdf-mode-comparison.mjs';
import {accepted,get,missingWageHistory,scope,year,normal,sequentialHistory,sequentialConfirmation,insurance,wage} from './pdf-estimate-fixtures.mjs';
import {missingEarningsAuditCases,halfCoverageHistory,reconcileMissing} from './pdf-estimate-missing-earnings-audit-fixtures.mjs';

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const summary=({days,actualDays,total,monthly,degressed,serviceYears,percent,final,annual})=>({days,actualDays,total,monthly,degressed,serviceYears,percent,final,annualDigest:digest(annual)});
const attempt=fn=>{try{return fn();}catch(e){return {error:e.message};}};
export function observeMissing(c) {
  const {l,y,selected}=c,r=get(l),entry=year(r,y),p=prepareSimplifiedPdf(r,selected);
  const sources=annualSourceRefs(r,y),s=scope(r,y,'missing-earnings'),validScope=preparationScopeValid(r,s);
  const proposal=missingEarningsScenarioDays(r,y)??null;
  const {insurance}=sourceRecordsForYear(r,y);
  const defects=proposal===null?[]:[...(!validScope?['malformed-reference']:[]),...(insurance.some(i=>i.cooperativeSubtype)?['cooperative-subtype']:[]),...(insurance.some(i=>i.tenHourWorkdays!=null&&i.tenHourWorkdays!==0)?['invalid-workdays']:[]),...(insurance.some(i=>!validDay(i.start)||!validDay(i.end))?['invalid-date']:[])];
  const result={proposal,validScope,defects,issues:entry.issues,automatic:year(prepareSimplifiedPdf(r),y).status,
    legacy:year(p,y).status,selected: selected.map(k=>({year:k,status:year(p,k).status,recognisedDays:year(p,k).recognisedDays??null})),career:p.status,
    scopeAcceptance:validScope?year(prepareSimplifiedPdf(r,accepted(r,s)),y).status:null,
    sourceCount:sources.length};
  if(p.status==='unavailable')return {...result,blockers:p.blockers};
  const simple=estimateSimplifiedPdf(r,selected),comparison=estimatePdfComparison(r,selected);
  assert.equal(simple.status,comparison.status);
  const exported=attempt(()=>{const {final,days,years,endDate}=privateMakFill(r,selected);return {final,days,years,endDate};});
  const privateComparison=attempt(()=>{const {confirmedYears,makForm,delta}=privateModeComparison(r,selected);return {confirmedYears,makForm,delta};});
  const input={service:p.input.serviceDays,amountService:p.input.amountServiceDays,rows:p.input.earnings.length,divisor:p.input.earnings.reduce((n,a)=>n+a.days,0),inputDigest:digest(p.input)};
  if(simple.status!=='calculated')return {...result,input,calculation:simple.status,blockers:simple.blockers,exported,privateComparison};
  assert.deepEqual(comparison.result.simplified,simple.result.simplified);
  const d=comparison.result.detailed;
  return {...result,input,calculation:simple.status,simplified:summary(simple.result.simplified),simpleDetailed:simple.result.detailed.status,
    detailed:{status:d.status,...(d.calculation?{calculation:summary(d.calculation)}:{})},exported,privateComparison};
}
const cases=missingEarningsAuditCases();
const frozen=JSON.parse(readFileSync(new URL('./fixtures/phase-328-missing-earnings-observations.json',import.meta.url),'utf8'));
for(const c of cases)test(`Phase 328 missing earnings ${c.label}`,()=>{
  const old=frozen[c.label];assert.ok(old);assert.deepEqual(observeMissing(c),old);
  const r=get(c.l),before=structuredClone(r),p=prepareSimplifiedPdf(r,c.selected),s=scope(r,c.y,'missing-earnings');
  if(old.proposal!==null){
    assert.equal(sourceRecordsForYear(r,c.y).earnings.length,0);
    assert.ok(s.sources.every(ref=>ref.table==='insurance'));
    assert.equal(year(prepareSimplifiedPdf(r,[c.y]),c.y).recognisedDays,old.proposal);
    assert.equal(year(prepareSimplifiedPdf(r,{confirmations:[],legacyYears:[c.y]}),c.y).recognisedDays,old.proposal);
    if(year(p,c.y).status==='missing-earnings-scenario'){
      assert.ok(!('row' in year(p,c.y)));assert.ok(!('monetaryCells' in year(p,c.y)));assert.ok(!('trace' in year(p,c.y)));
      if(p.status==='prepared')assert.ok(!p.input.earnings.some(e=>e.year===c.y));
    }
  }
  assert.deepEqual(r,before);
});
test('Phase 328 frozen labels are complete and unique',()=>{
  assert.equal(new Set(cases.map(c=>c.label)).size,cases.length);
  assert.deepEqual(cases.map(c=>c.label).sort(),Object.keys(frozen).sort());
  const observations=Object.values(frozen),proposals=observations.filter(o=>o.proposal!==null),supported=proposals.filter(o=>!o.defects.length);
  assert.equal(observations.length,169);assert.equal(proposals.length,70);assert.equal(supported.length,55);
  assert.equal(supported.filter(o=>o.career==='prepared'&&o.calculation==='calculated').length,51);
  for(const [kind,count] of [['malformed-reference',9],['cooperative-subtype',2],['invalid-workdays',2],['invalid-date',2]])assert.equal(proposals.filter(o=>o.defects.includes(kind)).length,count);
  assert.equal(observations.filter(o=>o.proposal===null).length,99);
  assert.deepEqual(Object.keys(frozen).filter(k=>frozen[k].proposal===null&&frozen[k].automatic!=='unavailable'),['earnings/regular/10000']);
});
test('Phase 328 cross-year independent selections, service and known earnings',()=>{
  const r=get(missingWageHistory()),before=structuredClone(r),a=scope(r,1994,'missing-earnings'),b=scope(r,1995,'missing-earnings');
  assert.deepEqual(a.sources,b.sources);assert.equal(a.sources.length,1);
  for(const s of [a,b]){
    const p=prepareSimplifiedPdf(r,accepted(r,s));assert.equal(p.status,'unavailable');
    assert.equal(year(p,s.year).status,'missing-earnings-scenario');assert.equal(year(p,s===a?1995:1994).status,'unavailable');
  }
  for(const bad of [{confirmations:[{...accepted(r,a).confirmations[0]}]},accepted(get(missingWageHistory()),a),accepted(r,{...a,rule:'unrelated'})])assert.equal(year(prepareSimplifiedPdf(r,bad),1994).status,'unavailable');
  const p=prepareSimplifiedPdf(r,accepted(r,a,b));assert.equal(p.status,'prepared');
  assert.deepEqual([year(p,1994).recognisedDays,year(p,1995).recognisedDays],[261,41]);
  assert.deepEqual([p.input.serviceDays,p.input.amountServiceDays],[7607,7607]);assert.deepEqual(p.input.earnings,prepareSimplifiedPdf(normal()).input.earnings);
  const e=estimatePdfComparison(r,[1994,1995]);assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7305);
  assert.equal(e.result.detailed.status,'conditional-calculated');assert.deepEqual(e.result.detailed.calculation,e.result.simplified);
  assert.equal(e.result.simplified.final,274490);assert.equal(e.result.simplified.total,131670192);
  assert.ok(baselineAuditRows(e).every(a=>a.year!==1994&&a.year!==1995));
  assert.deepEqual(r,before);
});
test('Phase 328 exact half-coverage versus stricter private official form coverage',()=>{
  for(const delta of [-1,0,1]) {
    const r=get(halfCoverageHistory(delta)),selected=Array.from({length:delta===1?9:8},(_,i)=>1988+i),p=prepareSimplifiedPdf(r,selected);
    assert.equal(r.recognisedDays,5844+delta);
    if(delta===1){assert.equal(p.status,'unavailable');assert.deepEqual(p.blockers,['insufficient-coverage']);continue;}
    assert.equal(p.status,'prepared');assert.equal(p.input.earnings.reduce((n,e)=>n+e.days,0),2922);
    assert.equal(p.input.serviceDays,5844+delta);assert.equal(estimatePdfComparison(r,selected).result.simplified.final,308495);assert.throws(()=>privateMakFill(r,selected),/Not representable on official form/);
  }
});
test('Phase 328 private helper consent asymmetry and existing migrated combination',()=>{
  const r=get(missingWageHistory()),years=[1994,1995],a=accepted(r,...years.map(y=>scope(r,y,'missing-earnings')));
  assert.equal(prepareSimplifiedPdf(r,a).status,'prepared');
  assert.equal(privateMakFill(r,years).days,7305);assert.equal(privateModeComparison(r,years).makForm.status,'existing-private-helper-available');
  assert.throws(()=>privateMakFill(r,a),/Unmatched confirmation/);assert.throws(()=>privateModeComparison(r,a),/Unmatched confirmation/);
  for(const extra of [[1994,1994,1995],[1994,1995,1996]]){assert.throws(()=>privateMakFill(r,extra),/Unmatched confirmation/);assert.throws(()=>privateModeComparison(r,extra),/Unmatched confirmation/);}
  const l=sequentialHistory();l.insurance.push(insurance(wage(1994,{serial:101})));reconcileMissing(l);
  const q=get(l),selection=sequentialConfirmation(q,[1994]);assert.equal(prepareSimplifiedPdf(q,selection).status,'prepared');
  assert.deepEqual(privateModeComparison(q,selection).confirmedYears,[1994,1996]);assert.equal(privateMakFill(q,selection).final,estimatePdfComparison(q,selection).result.simplified.final);
  assert.equal(prepareSimplifiedPdf(q,sequentialConfirmation(q)).status,'unavailable');
});

test('Phase 328 exact source scope for multiple disjoint insurance records',()=>{
  const c=missingEarningsAuditCases().find(c=>c.label==='geometry/gap'),r=get(c.l),s=scope(r,1994,'missing-earnings');
  assert.equal(s.sources.length,2);assert.equal(missingEarningsScenarioDays(r,1994),292);
  for(const ref of s.sources)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,{...s,sources:[ref]})),1994).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(r,accepted(r,s)).status,'prepared');
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,s)),1994).recognisedDays,292);
});
test('Phase 328 one insurance interval across three years requires three distinct approvals',()=>{
  const c=missingEarningsAuditCases().find(c=>c.label==='geometry/three-years'),r=get(c.l),scopes=c.selected.map(y=>scope(r,y,'missing-earnings'));
  for(const s of scopes){assert.deepEqual(s.sources,scopes[0].sources);assert.equal(s.sources.length,1);}
  for(const omitted of scopes){
    const p=prepareSimplifiedPdf(r,accepted(r,...scopes.filter(s=>s!==omitted)));assert.equal(p.status,'unavailable');assert.equal(year(p,omitted.year).status,'unavailable');
  }
  const p=prepareSimplifiedPdf(r,accepted(r,...scopes));assert.equal(p.status,'prepared');
  assert.deepEqual(c.selected.map(y=>year(p,y).recognisedDays),[1,365,1]);assert.equal(p.input.serviceDays,7672);
  const e=estimatePdfComparison(r,accepted(r,...scopes));assert.equal(e.result.simplified.final,284845);assert.equal(e.result.simplified.days,7305);
});
test('Phase 328 unrelated reconciliation does not authorize an overlapping missing year',()=>{
  const c=missingEarningsAuditCases().find(c=>c.label==='geometry/reconciled-own-overlap'),r=get(c.l);
  assert.equal(r.concurrentService.uniqueDays,r.recognisedDays);assert.deepEqual(r.concurrentService.overlapYears,[1994]);
  assert.equal(missingEarningsScenarioDays(r,1994),undefined);assert.equal(prepareSimplifiedPdf(r,[1994]).status,'unavailable');
  const other=missingEarningsAuditCases().find(c=>c.label==='other-year-concurrent'),q=get(other.l),p=prepareSimplifiedPdf(q,[1994]);
  assert.equal(p.status,'prepared');assert.equal(year(p,2019).status,'concurrent-baseline');assert.equal(year(p,1994).recognisedDays,261);
});
