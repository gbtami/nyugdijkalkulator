import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewRegistry} from '../dist/pdf/annual-review.js';
import {prepareSimplifiedPdf,estimateSimplifiedPdf} from '../dist/pdf/simplified-estimate.js';
import {calculateEstimates} from '../dist/estimates.js';

const start='2026-12-01';
const days=(start,end)=>(Date.parse(end)-Date.parse(start))/86400000+1;
function wage(year,overrides={}) {
  return {page:2,serial:year-2005,start:`${year}-01-01`,end:`${year}-12-31`,category:'employee',regular:3600000,bonus:null,profitShare:null,exemptRegular:null,exemptBonus:null,contributionBase:null,paidPensionContribution:null,unpaidDays:null,...overrides};
}
function insurance(w,overrides={}) {
  return {page:1,serial:w.serial,start:w.start,end:w.end,category:'employee',recognisedDays:days(w.start,w.end),...overrides};
}
function career(earnings=Array.from({length:20},(_,i)=>wage(2006+i)),options={}) {
  const insured=options.insurance??earnings.map(w=>insurance(w));
  const service=insured.reduce((n,r)=>n+r.recognisedDays,0);
  return {insurance:insured,earnings,issues:[],requiresReview:true,
    serviceStatements:[{start:'2006-01-01',end:'2025-12-31',years:Math.floor(service/365),days:service%365}],...options};
}
const get=(layout,award=start)=>reviewRegistry(layout,award);
const normal=()=>get(career());
const year=(r,y)=>r.years.find(x=>x.year===y);
const withheld=(r,reason)=>{const result=estimateSimplifiedPdf(r);assert.equal(result.status,'unavailable');assert.ok(result.blockers.includes(reason));assert.ok(!('result' in result));return result;};

test('automatically prepares the known synthetic career without a manual form or confirmations',()=>{
  const r=normal(),copy=structuredClone(r),p=prepareSimplifiedPdf(r);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  assert.equal(p.input.pensionType,'full');assert.equal(p.input.delayDays,0);assert.equal(p.input.earnings.length,20);
  assert.deepEqual(p.years.filter(y=>y.status==='outside-document').map(y=>y.year),[...Array.from({length:18},(_,i)=>1988+i),2026]);
  assert.ok(p.assumptions.includes('reported-history-only'));assert.ok(p.assumptions.includes('amount-service-equals-entitlement'));
  const e=estimateSimplifiedPdf(r);assert.equal(e.status,'calculated');assert.equal(e.result.simplified.final,274490);assert.equal(e.result.detailed.status,'not-prepared');
  assert.deepEqual(e.result,calculateEstimates(p.input));assert.deepEqual(r,copy);
});
test('a wholly undocumented year inside the statement is recorded as an assumption, not a verified zero row',()=>{
  const layout=career();layout.earnings=layout.earnings.filter(w=>!w.start.startsWith('2018'));layout.insurance=layout.insurance.filter(w=>!w.start.startsWith('2018'));
  layout.serviceStatements[0].years--;
  const p=prepareSimplifiedPdf(get(layout));assert.equal(p.status,'prepared');assert.equal(year(p,2018).status,'no-records');
  assert.ok(p.assumptions.includes('blank-years-no-reported-earnings'));assert.ok(!p.input.earnings.some(r=>r.year===2018));
});
test('a partial first and last document year can use its complete reported aggregate, without enabling partial wage subsets',()=>{
  const wages=career().earnings;
  wages[0]={...wages[0],start:'2006-03-01'};wages.at(-1).end='2025-10-31';
  const layout=career(wages);layout.serviceStatements[0].start=wages[0].start;layout.serviceStatements[0].end=wages.at(-1).end;
  const r=get(layout);assert.equal(year(r,2006).candidate,null);assert.ok(year(r,2006).documentCandidate);
  const p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');assert.equal(year(p,2006).status,'reported-partial-year');assert.equal(year(p,2025).status,'reported-partial-year');
  assert.equal(year(p,2006).row.days,306);assert.equal(year(p,2025).row.days,304);assert.equal(estimateSimplifiedPdf(r).status,'calculated');
});
test('boundary year with an unresolved additional record is not a complete document candidate',()=>{
  const wages=career().earnings;wages[0].start='2006-03-01';wages[0].profitShare=1000;
  const layout=career(wages);layout.serviceStatements[0].start=wages[0].start;
  const r=get(layout);assert.equal(year(r,2006).documentCandidate,undefined);const e=withheld(r,'unresolved-years');assert.equal(year(e,2006).status,'unavailable');
});
for(const [name,overrides,code] of [
  ['unknown role',{category:'other'},'unrecognised-category'],['benefit',{category:'conditional-benefit'},'conditional-benefit'],
  ['self-employed base',{category:'self-employed',regular:null,contributionBase:3600000},'self-employed'],
  ['insured mandate',{category:'contractor'},'insured-income-regime'],['missing regular',{regular:null},'missing-regular'],
  ['profit share',{profitShare:1000},'profit-share'],['base',{contributionBase:3600000},'contribution-base'],
  ['exempt bonus',{exemptBonus:100},'exempt-bonus'],['post-1990 exempt',{exemptRegular:100},'exempt-after-1990'],
  ['unpaid count without interval',{unpaidDays:4},'unpaid-ambiguous'],
]) test(`does not silently substitute or omit ${name}`,()=>{
  const layout=career();Object.assign(layout.earnings[10],overrides);const e=withheld(get(layout),'unresolved-years');
  assert.ok(year(e,2016).issues.includes(code));
});
test('actual paid contribution does not change a clean ordinary calculation',()=>{
  const layout=career();layout.earnings[10].paidPensionContribution=12345;
  assert.equal(estimateSimplifiedPdf(get(layout)).result.simplified.final,274490);
});
test('explicitly matched unpaid days reduce the divisor without treating unpaid rows as earnings',()=>{
  const layout=career();layout.earnings.push({...wage(2016),serial:30,category:'unpaid',start:'2016-02-01',end:'2016-02-05',regular:null,unpaidDays:5});
  const p=prepareSimplifiedPdf(get(layout));assert.equal(p.status,'prepared');assert.equal(year(p,2016).row.days,361);
});
test('insurance without an earnings record is not a blank year',()=>{
  const layout=career();layout.earnings.splice(10,1);const e=withheld(get(layout),'unresolved-years');assert.equal(year(e,2016).status,'unavailable');
});
test('overlapping earnings are blocked even when an independently usable subset exists',()=>{
  const layout=career();layout.earnings.push({...wage(2016),serial:30,start:'2016-07-01'});const e=withheld(get(layout),'unresolved-years');assert.ok(year(e,2016).issues.includes('overlapping-earnings'));
});
test('conditional insurance-only evidence is never omitted',()=>{
  const layout=career();layout.insurance[10].category='conditional-benefit';const e=withheld(get(layout),'unresolved-years');assert.ok(year(e,2016).issues.includes('conditional-benefit'));
});
test('structural extraction issues, missing/conflicting statement and service mismatch block preparation',()=>{
  for(const modify of [l=>l.issues.push({page:2,code:'invalid-row'}),l=>l.serviceStatements=[],l=>l.serviceStatements.push({...l.serviceStatements[0],days:6}),l=>l.serviceStatements[0].days++,l=>l.insurance.push({...l.insurance[0],serial:31})]) {
    const layout=career();modify(layout);withheld(get(layout),'service-unavailable');
  }
});
test('coverage ending on or after commencement is not truncated',()=>{
  const layout=career();layout.serviceStatements[0].end='2026-12-01';withheld(get(layout),'service-unavailable');
});
test('a 2026 partial award-year record ends before the award and uses only reported days',()=>{
  const layout=career();const w=wage(2026,{start:'2026-01-01',end:'2026-03-31'});layout.earnings.push(w);layout.insurance.push(insurance(w));
  layout.serviceStatements[0].end=w.end;layout.serviceStatements[0].days+=90;
  const p=prepareSimplifiedPdf(get(layout,'2026-04-01'));assert.equal(p.status,'prepared');assert.equal(year(p,2026).row.days,90);
});
test('a service total below fifteen years is withheld rather than assuming entitlement',()=>{
  const wages=career().earnings.slice(0,14);const layout=career(wages);withheld(get(layout),'service-unavailable');
});
test('a historical half-coverage shortfall is not filled with invented minimum-wage dates',()=>{
  const wages=career().earnings.slice(0,5);const layout=career(wages);
  const old={page:1,serial:40,start:'1965-01-01',end:'1987-12-31',category:'employee',recognisedDays:days('1965-01-01','1987-12-31')};
  layout.insurance.push(old);const total=layout.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  layout.serviceStatements=[{start:old.start,end:'2025-12-31',years:Math.floor(total/365),days:total%365}];
  withheld(get(layout),'insufficient-coverage');
});
test('early ceiling years and mixed capped earnings are still withheld',()=>{
  const layout=career();const w=wage(1993,{regular:100000});layout.earnings.push(w);layout.insurance.push(insurance(w));
  layout.serviceStatements[0].start=w.start;layout.serviceStatements[0].years++;
  const e=withheld(get(layout),'unresolved-years');assert.ok(year(e,1993).issues.includes('early-ceiling'));
  const capped=career();capped.earnings[0].regular=10000000;assert.ok(year(withheld(get(capped),'unresolved-years'),2006).issues.includes('mixed-ceiling'));
});
test('malformed year sequence and invalid engine input never yield an amount',()=>{
  const r=normal();r.years.pop();withheld(r,'invalid-review');
  const other=normal();year(other,2016).candidate.regular=-1;withheld(other,'engine-rejected');
});
