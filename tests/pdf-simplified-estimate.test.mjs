import {composedOverlappingWagePreparation,distinctOverlappingWages} from '../dist/pdf/overlapping-wage-composition.js';
import {composedEkhoPreparation,ekhoMonetaryComponent} from '../dist/pdf/ekho-composition.js';
import {composedMandatePreparation} from "../dist/pdf/mandate-composition.js";
import {composedEfoPreparation} from '../dist/pdf/efo-composition.js';
import {efoIntervalBaseCandidates} from '../dist/pdf/casual-employment-reference.js';
import {cappedOrdinaryAbsenceScope,ordinaryAbsenceScope,ordinaryAbsencePreparation,reconcileOrdinaryAbsences} from '../dist/pdf/ordinary-absence.js';
import {ordinaryDailyCeiling,ordinaryModernFloor,ordinaryTransitionCeiling} from "../dist/pdf/ordinary-money.js";
import {partialInsuranceBaseline} from '../dist/pdf/partial-insurance-baseline.js';
import {annualSourceRefs,confirmPreparationAssumption,missingPreparationAssumptions,accountMonetaryCells,monetaryFields} from '../dist/pdf/preparation-contracts.js';
import {sourceRecordsForYear} from '../dist/pdf/source-records.js';
import {coverageAudit} from '../scripts/pdf-coverage-audit.mjs';
import {privateModeComparison} from '../scripts/pdf-mode-comparison.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {privateMakFill} from '../scripts/pdf-mak-fill.mjs';
import vm from 'node:vm';
import {blockedYearProbe} from '../dist/pdf/probe-details.js';
import {reviewRegistry} from '../dist/pdf/annual-review.js';
import {baselineAuditRows,prepareSimplifiedPdf,estimateSimplifiedPdf,estimatePdfComparison,prepareDetailedPlan,calculatePreparedOrdinaryPdf,estimateSupplementedPdf} from '../dist/pdf/simplified-estimate.js';
import {recentEmploymentWindow,prepareRecentEmployment} from '../dist/pdf/recent-employment.js';
import {wholeMonthService,proportionalPeriodService} from '../dist/pdf/proportional-service.js';
import {calculateEstimates} from '../dist/estimates.js';
import {netEarnings} from '../dist/net-earnings.js';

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
test('explicitly matched sickness days reduce the divisor without treating absence rows as earnings',()=>{
  const layout=career();layout.earnings.push({...wage(2016),serial:30,category:'unpaid',sicknessBenefit:true,start:'2016-02-01',end:'2016-02-05',regular:null,unpaidDays:5});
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
test('1993 below-cap annual earnings are prepared but later mixed capped earnings are still withheld',()=>{
  const layout=career();const w=wage(1993,{regular:100000});layout.earnings.push(w);layout.insurance.push(insurance(w));
  layout.serviceStatements[0].start=w.start;layout.serviceStatements[0].years++;
  const e=prepareSimplifiedPdf(get(layout));assert.equal(e.status,'prepared');assert.equal(year(e,1993).status,'early-ceiling-baseline');assert.equal(year(e,1993).row.regular,100000);assert.ok(e.assumptions.includes('early-aggregate-ceilings'));
  const capped=career();capped.earnings[0].regular=10000000;capped.earnings[0].bonus=1;assert.ok(year(withheld(get(capped),'unresolved-years'),2006).issues.includes('mixed-ceiling'));
});
test('malformed year sequence and invalid engine input never yield an amount',()=>{
  const r=normal();r.years.pop();withheld(r,'invalid-review');
  const other=normal();year(other,2016).candidate.regular=-1;withheld(other,'engine-rejected');
});

function withEarly(...records) {
  const layout=career();
  // One insurance interval per nonoverlapping record; independent fictional data.
  for(const [i,w] of records.entries()) {
    w.serial=100+i;layout.earnings.push(w);layout.insurance.push(insurance(w));
  }
  const total=layout.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  layout.serviceStatements=[{start:records.map(r=>r.start).sort()[0],end:'2025-12-31',years:Math.floor(total/365),days:total%365}];
  return get(layout);
}
const earlyWage=(year,regular,extra={})=>wage(year,{regular,...extra});
function earlyPrepared(review,y) {
  const p=prepareSimplifiedPdf(review);assert.equal(p.status,'prepared');
  const entry=year(p,y);assert.equal(entry.status,'early-ceiling-baseline');assert.equal(entry.row.capAlreadyApplied,true);
  // Manual review remains conservative; the scenario is not verified payroll.
  assert.equal(year(review,y).candidate,null);assert.ok(year(review,y).issues.includes('early-ceiling'));
  return entry;
}
test('1992 split at March 1: uncapped 60 days and full ten-month aggregate ceiling',()=>{
  const r=withEarly(earlyWage(1992,100000,{end:'1992-02-29',bonus:5000}),earlyWage(1992,800000,{start:'1992-03-01'}));
  const e=earlyPrepared(r,1992);
  assert.deepEqual(e.row,{year:1992,regular:850000,bonus:5000,exempt:0,days:366,capAlreadyApplied:true});
  assert.deepEqual(e.trace,{reportedRegular:900000,reportedBonus:5000,ceiling:750000,cappedPeriodMonths:10,dailyPeriodDays:0,unsplit1992:false});
  assert.equal(estimateSimplifiedPdf(r).status,'calculated');
});
test('1992 January–February only is uncapped, including partial months',()=>{
  const e=earlyPrepared(withEarly(earlyWage(1992,900000,{start:'1992-02-15',end:'1992-02-29'})),1992);
  assert.equal(e.row.regular,900000);assert.equal(e.row.days,15);assert.equal(e.trace.ceiling,null);
});
test('1992 crossing record needs no artificial split if maximum possible capped income fits',()=>{
  const e=earlyPrepared(withEarly(earlyWage(1992,700000,{bonus:50000})),1992);
  assert.equal(e.row.regular,700000);assert.equal(e.row.bonus,50000);assert.equal(e.trace.unsplit1992,true);
  withheld(withEarly(earlyWage(1992,700001,{bonus:50000})),'unresolved-years');
});
test('1992 crossing record bound includes other records in the capped period',()=>{
  const r=withEarly(earlyWage(1992,75000,{end:'1992-03-31'}),earlyWage(1992,675001,{start:'1992-04-01'}));
  withheld(r,'unresolved-years');
});
test('1992 full capped months use monthly rather than daily reference',()=>{
  const e=earlyPrepared(withEarly(earlyWage(1992,180000,{start:'1992-03-01',end:'1992-04-30'})),1992);
  assert.equal(e.trace.ceiling,150000);assert.equal(e.row.regular,150000);assert.equal(e.row.days,61);
});
test('1993 full year combines two monthly limits and 306 daily limits',()=>{
  const e=earlyPrepared(withEarly(earlyWage(1993,950000)),1993);
  assert.equal(e.trace.ceiling,915000);assert.equal(e.trace.cappedPeriodMonths,2);assert.equal(e.trace.dailyPeriodDays,306);
  assert.equal(e.row.regular,915000);assert.equal(e.row.days,365);
});
test('1993 January–February full months use 150000, not 59 times 2500',()=>{
  const e=earlyPrepared(withEarly(earlyWage(1993,200000,{end:'1993-02-28'})),1993);
  assert.equal(e.trace.ceiling,150000);assert.equal(e.row.regular,150000);assert.equal(e.row.days,59);
});
test('1993 March onward accepts partial daily-ceiling periods',()=>{
  const e=earlyPrepared(withEarly(earlyWage(1993,100000,{start:'1993-03-15',end:'1993-03-31'})),1993);
  assert.equal(e.trace.ceiling,42500);assert.equal(e.row.regular,42500);assert.equal(e.row.days,17);
});
test('partial capped months and mixed above-cap totals remain unresolved',()=>{
  for(const w of [earlyWage(1992,10000,{start:'1992-03-02',end:'1992-03-31'}),earlyWage(1993,10000,{end:'1993-02-27'}),earlyWage(1993,900000,{bonus:15001}),earlyWage(1992,750000,{start:'1992-03-01',bonus:1})])withheld(withEarly(w),'unresolved-years');
});
test('early baseline does not bypass other unresolved classification or absence flags',()=>{
  for(const extra of [{category:'contractor'},{contributionBase:10000},{unpaidDays:1},{profitShare:1},{exemptRegular:1},{regular:null}])withheld(withEarly(earlyWage(1993,100000,extra)),'unresolved-years');
  const r=withEarly(earlyWage(1993,100000),earlyWage(1993,100000));withheld(r,'unresolved-years');
});
test('actual pension contributions are not used to invent eligible income or netting',()=>{
  const a=withEarly(earlyWage(1993,950000,{paidPensionContribution:1234}));
  const b=withEarly(earlyWage(1993,950000,{paidPensionContribution:9876}));
  assert.deepEqual(estimateSimplifiedPdf(a),estimateSimplifiedPdf(b));
});

// Published MÁK guide annual values, independently transcribed for all years.
const annualCaps=[912500,912500,915000,1204500,1565850,1854200,2020320,2197300,2368850,3905500,5307000,6000600,6325450,6748850,7137000,7446000,7453300,7665000,7942200];
function capReview(y,overrides={}) {
  const records=career().earnings.filter(w=>!w.start.startsWith(String(y)));
  records.push(wage(y,{regular:annualCaps[y-1994]+1,...overrides}));
  const layout=career(records);
  layout.serviceStatements[0].start=records.map(r=>r.start).sort()[0];
  return get(layout);
}
for(const [i,cap] of annualCaps.entries())test(`automatic ordinary aggregate ceiling ${1994+i}`,()=>{
  const y=1994+i,r=capReview(y),p=prepareSimplifiedPdf(r);
  assert.equal(p.status,'prepared');const e=year(p,y);
  assert.equal(e.status,'daily-ceiling-baseline');assert.equal(e.row.regular,cap);
  assert.equal(e.trace.reportedRegular,cap+1);assert.equal(e.trace.ceilingDays,days(`${y}-01-01`,`${y}-12-31`));
  assert.equal(e.trace.dailyLimit*e.trace.ceilingDays,cap);
  assert.ok(p.assumptions.includes('daily-aggregate-ceilings'));
  assert.equal(year(r,y).candidate,null);assert.ok(year(r,y).issues.includes('mixed-ceiling'));
  const at=prepareSimplifiedPdf(capReview(y,{regular:cap}));assert.equal(year(at,y).row.regular,cap);assert.notEqual(year(at,y).status,'daily-ceiling-baseline');
  const above=estimateSimplifiedPdf(r),exact=estimateSimplifiedPdf(capReview(y,{regular:cap}));
  assert.equal(above.status,'calculated');assert.equal(exact.status,'calculated');assert.deepEqual(above.result,exact.result);
});
test('partial first year uses paid calendar days, not full annual ceiling',()=>{
  const p=prepareSimplifiedPdf(capReview(1999,{start:'1999-07-01',end:'1999-12-31',regular:2000000}));
  assert.equal(p.status,'prepared');const e=year(p,1999);assert.equal(e.row.regular,934720);assert.equal(e.row.days,184);
});
test('2013 is uncapped and has no daily ceiling provenance',()=>{
  const p=prepareSimplifiedPdf(capReview(2013,{regular:10000000,bonus:10000}));assert.equal(p.status,'prepared');assert.equal(year(p,2013).row.regular,10000000);assert.equal(year(p,2013).status,'reported');assert.ok(!p.assumptions.includes('daily-aggregate-ceilings'));
});
test('above-ceiling regular plus bonus and unresolved other fields stay blocked',()=>{
  for(const extra of [{bonus:1},{contributionBase:1000},{unpaidDays:1},{category:'contractor'},{profitShare:1},{exemptRegular:1}])withheld(capReview(1999,extra),'unresolved-years');
});
test('matched unpaid row still blocks automatic above-cap preparation',()=>{
  const layout=career();layout.earnings[0].regular=10000000;
  layout.earnings.push(wage(2006,{serial:100,category:'unpaid',start:'2006-02-01',end:'2006-02-05',regular:null,unpaidDays:5}));
  withheld(get(layout),'unresolved-years');
});
test('sequential employee records use a single annual aggregate ceiling',()=>{
  const r=withEarly(wage(1999,{start:'1999-01-01',end:'1999-06-30',regular:1000000}),wage(1999,{start:'1999-07-01',end:'1999-12-31',regular:1000000}));
  const p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');assert.equal(year(p,1999).row.regular,1854200);
});
test('overlapping employee records cannot enter the automatic ceiling scenario',()=>{
  withheld(withEarly(wage(1999,{regular:2000000}),wage(1999,{regular:1000000})),'unresolved-years');
});

function baseCareer(y=2022,category='contractor',overrides={}) {
  const wages=career().earnings;
  const i=y-2006;
  wages[i]={...wages[i],category,regular:null,contributionBase:4800000,...overrides};
  const layout=career(wages);
  layout.insurance[i]=insurance(wages[i],{category});
  return layout;
}
for(const category of ['contractor','company-member','primary-company-member']) {
  for(const y of [2021,2024,2025]) test(`reported ${category} base ${y} uses standard unified rate and complete days`,()=>{
    const r=get(baseCareer(y,category)),before=structuredClone(r),p=prepareSimplifiedPdf(r);
    assert.equal(p.status,'prepared');const entry=year(p,y);
    assert.equal(entry.status,'reported-base-baseline');assert.equal(entry.row.regular,4800000);
    assert.equal(entry.row.days,y===2024?366:365);assert.equal(entry.trace.rate,18.5);
    assert.equal(entry.trace.sources[0].category,category);assert.equal(entry.trace.reportedBase,4800000);
    assert.ok(p.assumptions.includes('standard-reported-base'));assert.equal(year(r,y).candidate,null);
    assert.equal(estimateSimplifiedPdf(r).status,'calculated');assert.deepEqual(r,before);
    const equivalent=career();equivalent.earnings[y-2006].regular=4800000;
    assert.deepEqual(estimateSimplifiedPdf(r).result,estimateSimplifiedPdf(get(equivalent)).result);
  });
}
test('compatible generic company-member insurance and more specific earnings hint',()=>{
  const l=baseCareer(2022,'primary-company-member');l.insurance[16].category='company-member';
  assert.equal(year(prepareSimplifiedPdf(get(l)),2022).status,'reported-base-baseline');
});
test('sequential base records are summed, but actual paid contribution is not a base or a deduction',()=>{
  const l=baseCareer();const r=l.earnings[16];r.end='2022-06-30';r.contributionBase=2100000;r.paidPensionContribution=100;
  l.earnings.push({...r,serial:50,start:'2022-07-01',end:'2022-12-31',contributionBase:2700000,paidPensionContribution:900000});
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,2022).row.regular,4800000);assert.equal(year(p,2022).trace.sources.length,2);
});
test('partial 2026 base year uses only reported period before award',()=>{
  const l=career();const w=wage(2026,{category:'contractor',regular:null,contributionBase:1800000,end:'2026-03-31'});
  l.earnings.push(w);l.insurance.push(insurance(w,{category:w.category}));l.serviceStatements[0].end=w.end;l.serviceStatements[0].days+=90;
  const p=prepareSimplifiedPdf(get(l,'2026-04-01'));assert.equal(p.status,'prepared');assert.equal(year(p,2026).row.days,90);
});
for(const [name,modify] of [
  ['mixed salary and base',l=>l.earnings[16].regular=100],
  ['bonus',l=>l.earnings[16].bonus=100],
  ['zero base',l=>l.earnings[16].contributionBase=0],
  ['missing base with paid contribution',l=>{l.earnings[16].contributionBase=null;l.earnings[16].paidPensionContribution=100;}],
  ['missing coverage',l=>l.insurance[16].category='employee'],
  ['partial coverage',l=>l.earnings[16].end='2022-06-30'],
  ['absence',l=>l.earnings[16].unpaidDays=1],
  ['overlapping base rows',l=>l.earnings.push({...l.earnings[16],serial:50})],
  ['special or ambiguous relationship',l=>l.earnings[16].category='other'],
  ['generic sole proprietor possibly KATA',l=>{l.earnings[16].category='self-employed';l.insurance[16].category='self-employed';}],
  ['conditional benefit',l=>l.earnings.push({...l.earnings[16],serial:50,category:'conditional-benefit'})],
  ['separate employee income',l=>l.earnings.push(wage(2022,{serial:50}))],
]) test(`reported-base baseline rejects ${name}`,()=>{
  const l=baseCareer();modify(l);withheld(get(l),'unresolved-years');
});
function cappedBaseReview(y,overrides={}) {
  const w=wage(y,{category:'contractor',regular:null,contributionBase:annualCaps[y-1994],...overrides});
  const records=career().earnings.filter(r=>!r.start.startsWith(String(y)));
  records.push(w);
  const l=career(records,{insurance:records.map(r=>insurance(r,{category:r.category}))});
  l.serviceStatements[0].start=records.map(r=>r.start).sort()[0];
  return get(l);
}
for(let y=1997;y<=2012;y++)test(`capped reported base ${y} accepts exact ceiling, rejects one forint above`,()=>{
  const cap=annualCaps[y-1994],r=cappedBaseReview(y),p=prepareSimplifiedPdf(r);
  assert.equal(p.status,'prepared');const e=year(p,y);
  assert.equal(e.status,'reported-base-baseline');assert.equal(e.row.regular,cap);
  assert.equal(e.row.capAlreadyApplied,true);assert.equal(e.trace.ceiling.amount,cap);
  assert.equal(e.trace.ceiling.days,days(`${y}-01-01`,`${y}-12-31`));
  assert.ok(p.assumptions.includes('capped-reported-base'));assert.ok(!p.assumptions.includes('historical-reported-base'));
  assert.equal(year(r,y).candidate,null);
  assert.equal(estimatePdfComparison(r).result.detailed.status,y!==2010?'calculated':'not-prepared');
  const equivalent=estimateSimplifiedPdf(capReview(y,{regular:cap}));
  assert.deepEqual(estimateSimplifiedPdf(r).result,equivalent.result);
  withheld(cappedBaseReview(y,{contributionBase:cap+1}),'unresolved-years');
});
test('partial capped year preserves reported base and checks only matched days',()=>{
  const options={category:'company-member',start:'1999-07-01',contributionBase:900000};
  const p=prepareSimplifiedPdf(cappedBaseReview(1999,options)),e=year(p,1999);
  assert.equal(p.status,'prepared');assert.equal(e.row.regular,900000);assert.equal(e.row.days,184);
  assert.deepEqual(e.trace.ceiling,{dailyLimit:5080,days:184,amount:934720});
  withheld(cappedBaseReview(1999,{...options,contributionBase:934721}),'unresolved-years');
});
test('old category rate hints do not invent full-year regimes for partial or unaudited windows',()=>{
  for(const [y,category,rate] of [[1997,'contractor',10],[2004,'company-member',12.5],[2006,'contractor',13.1],[2006,'company-member',17.1],[2009,'company-member',null],[2010,'contractor',null],[2011,'contractor',16],[2012,'company-member',18.5]]) {
    const e=year(prepareSimplifiedPdf(cappedBaseReview(y,{category})),y);
    assert.equal(e.trace.sources[0].standardRate,rate);
  }
});
test('capped sequential bases use one aggregate ceiling and ignore actual paid contributions',()=>{
  const l=baseCareer(2012,'company-member'),w=l.earnings[6];w.end='2012-06-30';w.contributionBase=5000000;w.paidPensionContribution=100;
  l.earnings.push({...w,serial:50,start:'2012-07-01',end:'2012-12-31',contributionBase:2942200});
  const p=prepareSimplifiedPdf(get(l)),e=year(p,2012);assert.equal(p.status,'prepared');assert.equal(e.row.regular,7942200);
  l.earnings.at(-1).contributionBase++;withheld(get(l),'unresolved-years');
});
test('pre-1997 selection and overlapping capped relationships remain blocked',()=>{
  withheld(cappedBaseReview(1996,{contributionBase:500000}),'unresolved-years');
  const l=baseCareer(2012);l.earnings.push({...l.earnings[6],serial:50});withheld(get(l),'unresolved-years');
});

for(const category of ['contractor','company-member','primary-company-member']) {
  for(const y of [2013,2014,2015,2016,2017,2018,2019]) test(`historical ${category} ${y} uses explicit simplified rate`,()=>{
    const r=get(baseCareer(y,category)),before=structuredClone(r),p=prepareSimplifiedPdf(r);
    assert.equal(p.status,'prepared');const entry=year(p,y);
    assert.equal(entry.status,'reported-base-baseline');assert.equal(entry.row.regular,4800000);
    assert.equal(entry.row.days,y===2016?366:365);assert.equal(entry.trace.rate,18.5);
    assert.equal(entry.trace.sources[0].standardRate,category==='contractor'?17:18.5);
    assert.ok(p.assumptions.includes('historical-reported-base'));assert.ok(!p.assumptions.includes('standard-reported-base'));
    const equivalent=career();equivalent.earnings[y-2006].regular=4800000;
    assert.deepEqual(estimateSimplifiedPdf(r).result,estimateSimplifiedPdf(get(equivalent)).result);
    assert.equal(estimateSimplifiedPdf(r).result.detailed.status,'not-prepared');assert.deepEqual(r,before);
  });
}
test('historical sequential distinct regimes retain separate rate provenance',()=>{
  const l=baseCareer(2016,'contractor');const r=l.earnings[10];r.end='2016-06-30';r.contributionBase=2100000;
  l.insurance[10].end=r.end;l.insurance[10].recognisedDays=182;
  const next={...r,serial:50,start:'2016-07-01',end:'2016-12-31',category:'company-member',contributionBase:2700000};
  l.earnings.push(next);l.insurance.push(insurance(next,{category:next.category}));
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');const entry=year(p,2016);
  assert.equal(entry.row.regular,4800000);assert.equal(entry.row.days,366);
  assert.deepEqual(entry.trace.sources.map(s=>s.standardRate).sort((a,b)=>a-b),[17,18.5]);
});
test('historical generic sole proprietor remains ambiguous',()=>withheld(get(baseCareer(2016,'self-employed')),'unresolved-years'));
test('historical mixed base and salary remains blocked',()=>withheld(get(baseCareer(2016,'contractor',{regular:100})),'unresolved-years'));

for(const y of [2013,2014,2015,2016,2017,2018,2019]) test(`PDF comparison uses assumed mandate rate in ${y}`,()=>{
  const r=get(baseCareer(y,'contractor')),before=structuredClone(r);
  const e=estimatePdfComparison(r), baseline=estimateSimplifiedPdf(r);
  assert.equal(e.status,'calculated');assert.deepEqual(e.result.simplified,baseline.result.simplified);
  const d=e.result.detailed;assert.equal(d.status,'calculated');assert.equal(d.years.length,20);
  const plan=year(d,y);assert.equal(plan.status,'estimated');assert.equal(plan.row.assumedMandateBase,4800000);
  assert.equal(plan.row.ordinaryInsuredIncome,undefined);assert.equal(d.years.filter(p=>p.status==='simplified').length,19);
  const a=d.calculation.annual.find(a=>a.year===y),b=e.result.simplified.annual.find(a=>a.year===y);
  assert.deepEqual(a.assumedMandateContribution,{gross:4800000,rate:17,afterContributions:3984000,contributions:816000});
  assert.equal(a.eligibleGross,b.eligibleGross);assert.equal(a.days,b.days);
  assert.equal(a.regularAfterContributions-b.regularAfterContributions,72000);
  assert.equal(a.net-b.net,y<=2015?60480:61200);
  assert.equal(d.calculation.days,e.result.simplified.days);assert.ok(d.difference>0);
  assert.deepEqual(r,before);
});
test('detailed comparison retains baseline when there is no distinct supported rate',()=>{
  for(const r of [normal(),get(baseCareer(2019,'company-member')),get(baseCareer(2021,'contractor'))]) {
    assert.deepEqual(estimatePdfComparison(r),estimateSimplifiedPdf(r));
  }
});
test('detailed comparison never bypasses baseline blockers',()=>{
  const over=get(baseCareer(2012,'contractor',{contributionBase:7942201}));
  assert.equal(estimatePdfComparison(over).status,'unavailable');
  assert.deepEqual(estimatePdfComparison(over),estimateSimplifiedPdf(over));
  const l=baseCareer(2019);l.earnings.push({...l.earnings[13],serial:50});
  assert.equal(estimatePdfComparison(get(l)).status,'unavailable');
});
test('sequential mixed standard reported-base regimes apply the reduced rate only to the mandate portion',()=>{
  const l=baseCareer(2016,'contractor');const r=l.earnings[10];r.end='2016-06-30';r.contributionBase=2100000;
  l.insurance[10].end=r.end;l.insurance[10].recognisedDays=182;
  const next={...r,serial:50,start:'2016-07-01',end:'2016-12-31',category:'company-member',contributionBase:2700000};
  l.earnings.push(next);l.insurance.push(insurance(next,{category:next.category}));
  const d=estimatePdfComparison(get(l)).result.detailed;assert.equal(d.status,'calculated');
  const a=d.calculation.annual.find(a=>a.year===2016);
  assert.equal(a.assumedMandateContribution.gross,2100000);assert.equal(a.eligibleGross,4800000);
  assert.equal(a.regularAfterContributions,2100000*0.83+2700000*0.815);
});

function concurrentCareer(y=2019) {
  const layout=career();
  const extra=wage(y,{serial:31,start:`${y}-04-01`,end:`${y}-09-30`,category:'contractor',regular:null,contributionBase:2400000});
  layout.earnings.push(extra);layout.insurance.push(insurance(extra,{category:'contractor'}));
  return layout; // authority service total unchanged; additional days overlap.
}
function concurrentAbsence(y=2019,startDate='02-01',endDate='02-05') {
  return wage(y,{serial:32,start:`${y}-${startDate}`,end:`${y}-${endDate}`,category:'unpaid',sicknessBenefit:true,regular:null,unpaidDays:days(`${y}-${startDate}`,`${y}-${endDate}`)});
}
test('concurrent mandate and salary: aggregate all earnings, reconcile service once and refine mandate only',()=>{
  const layout=concurrentCareer();layout.earnings.push(concurrentAbsence());
  const r=get(layout),copy=structuredClone(r),p=prepareSimplifiedPdf(r);
  assert.deepEqual(r.concurrentService,{uniqueDays:7305,overlapYears:[2019]});
  assert.equal(r.insuranceDaySum,7488);assert.ok(r.serviceIssues.includes('service-mismatch'));
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);
  assert.deepEqual(year(p,2019),{year:2019,status:'concurrent-baseline',row:{year:2019,regular:6000000,bonus:0,exempt:0,days:360},trace:{reportedRegular:3600000,reportedBase:2400000,mandateBase:2400000,rate:18.5,insuredDays:365,concurrentDays:183,excludedDays:5}});
  const e=estimatePdfComparison(r);assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7300);
  assert.equal(e.result.detailed.status,'calculated');assert.equal(e.result.detailed.calculation.days,7300);
  assert.equal(e.result.detailed.calculation.annual.find(a=>a.year===2019).assumedMandateContribution.gross,2400000);
  assert.deepEqual(r,copy);assert.ok(e.assumptions.includes('concurrent-ordinary'));
});
for(const [name,rows] of [
 ['unclassified absence',[{...concurrentAbsence(),sicknessBenefit:undefined}]],
 ['explicit unpaid leave',[{...concurrentAbsence(),sicknessBenefit:undefined,unpaidLeave:true}]],
 ['conflicting hints',[{...concurrentAbsence(),unpaidLeave:true}]],
 ['duplicate sickness',[concurrentAbsence(),{...concurrentAbsence(),serial:33}]],
 ['overlapping sickness',[concurrentAbsence(),{...concurrentAbsence(2019,'02-03','02-07'),serial:33}]],
 ['sickness intersecting another insurance relationship',[concurrentAbsence(2019,'03-30','04-03')]],
])test(`phase 281 concurrent baseline withholds ${name}`,()=>{
 const l=concurrentCareer();
 l.earnings.push(...rows);const r=get(l),before=structuredClone(r);
 const p=prepareSimplifiedPdf(r);assert.equal(p.status,'unavailable');
 assert.equal(year(p,2019).status,'unavailable');assert.equal(r.recognisedDays,7305);
 const e=withheld(r,'service-unavailable');assert.deepEqual(estimatePdfComparison(r),e);
 const audit=coverageAudit(r);assert.equal(audit.automatic.status,'unavailable');assert.equal(audit.allExistingScenarios.status,'unavailable');
 assert.deepEqual(r,before);
});
for(const [y,hint,ok] of [[2013,'accidentSicknessBenefit',true],[2019,'accidentSicknessBenefit',true],[2021,'accidentSicknessBenefit',false],[2024,'sicknessBenefit',true]])test(`phase 281 concurrent sickness classification ${y} ${hint}`,()=>{
 const l=concurrentCareer(y);l.earnings.push({...concurrentAbsence(y),sicknessBenefit:undefined,[hint]:true});
 const r=get(l),p=prepareSimplifiedPdf(r);
 assert.equal(p.status,ok?'prepared':'unavailable');
 if(ok){assert.equal(year(p,y).status,'concurrent-baseline');assert.equal(year(p,y).row.days,days(`${y}-01-01`,`${y}-12-31`)-5);assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);}
 else {assert.equal(year(p,y).status,'unavailable');assert.equal(estimatePdfComparison(r).status,'unavailable');}
});
test('phase 281 concurrent baseline rejects a duplicate table-local source reference',()=>{
 const l=concurrentCareer();const w=l.earnings.find(w=>w.start==='2019-01-01');l.earnings.push({...concurrentAbsence(),serial:w.serial});
 const r=get(l);withheld(r,'service-unavailable');assert.equal(year(prepareSimplifiedPdf(r),2019).status,'unavailable');
});
for(const y of [2013,2019,2021,2025])test(`concurrent full paid days and standard regime in ${y}`,()=>{
  const e=estimatePdfComparison(get(concurrentCareer(y)));assert.equal(e.status,'calculated');
  assert.equal(year(e,y).row.days,365);assert.equal(e.result.simplified.days,7305);
  assert.equal(e.result.detailed.status,y<=2019?'calculated':'not-prepared');
});
for(const y of [2020])test(`concurrent unsupported transition ${y} remains blocked`,()=>withheld(get(concurrentCareer(y)),'service-unavailable'));
function cappedConcurrentCareer(y,excess=0) {
  const cap=annualCaps[y-1994];
  const l=career();
  let w=l.earnings.find(w=>w.start===`${y}-01-01`);
  if(!w) {
    w=wage(y,{serial:40});l.earnings.push(w);l.insurance.push(insurance(w));
    const statement=l.serviceStatements[0];statement.start=w.start;
    const service=7305+days(w.start,w.end);statement.years=Math.floor(service/365);statement.days=service%365;
  }
  w.regular=Math.floor(cap/2);
  const extra=wage(y,{serial:41,start:`${y}-04-01`,end:`${y}-09-30`,category:'contractor',regular:null,contributionBase:cap-w.regular+excess});
  l.earnings.push(extra);l.insurance.push(insurance(extra,{category:'contractor'}));
  return l;
}
for(let y=1997;y<=2012;y++)test(`shared historical ceiling ${y}: exact limit accepted, one forint above rejected`,()=>{
  const l=cappedConcurrentCareer(y),r=get(l),copy=structuredClone(r),p=prepareSimplifiedPdf(r);
  assert.equal(p.status,'prepared');const e=year(p,y),cap=annualCaps[y-1994],d=days(`${y}-01-01`,`${y}-12-31`);
  assert.equal(e.status,'concurrent-baseline');assert.equal(e.row.regular,cap);assert.equal(e.row.days,d);assert.equal(e.row.capAlreadyApplied,true);
  assert.deepEqual(e.trace.ceiling,{dailyLimit:cap/d,days:d,amount:cap});assert.equal(e.trace.concurrentDays,183);
  assert.ok(p.assumptions.includes('concurrent-capped'));assert.deepEqual(r,copy);
  const result=estimatePdfComparison(r);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,y<=2009||y>=2011?'calculated':'not-prepared');
  assert.equal(result.result.simplified.annual.find(a=>a.year===y).eligibleGross,cap);
  if(y<=2009||y>=2011)assert.equal(result.result.detailed.calculation.annual.find(a=>a.year===y).eligibleGross,cap);
  withheld(get(cappedConcurrentCareer(y,1)),'unresolved-years');
});
test('partial-year concurrent ceiling uses unique days, not the annual maximum or sum of rows',()=>{
  const l=cappedConcurrentCareer(2012);const w=l.earnings.find(w=>w.start==='2012-01-01');const i=l.insurance.find(w=>w.start==='2012-01-01');
  w.start=i.start='2012-04-01';i.recognisedDays=275;
  const service=7305-91;l.serviceStatements[0].years=Math.floor(service/365);l.serviceStatements[0].days=service%365;
  w.regular=3000000;l.earnings.at(-1).contributionBase=2967500;
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.deepEqual(year(p,2012).trace.ceiling,{dailyLimit:21700,days:275,amount:5967500});
  const refined=year({years:prepareDetailedPlan(p.years,true)},2012);assert.equal(refined.status,'estimated');assert.equal(refined.row.days,275);assert.equal(netEarnings(refined.row).eligibleGross,5967500);
  l.earnings.at(-1).contributionBase++;withheld(get(l),'unresolved-years');
});
test('capped concurrent years with unpaid time or same-family overlap remain blocked',()=>{
  const l=cappedConcurrentCareer(2012);l.earnings.push(concurrentAbsence(2012));withheld(get(l),'unresolved-years');
  const same=cappedConcurrentCareer(2012);same.earnings.at(-1).category='employee';same.earnings.at(-1).regular=100000;same.earnings.at(-1).contributionBase=null;same.insurance.at(-1).category='employee';withheld(get(same),'unresolved-years');
});
test('capped concurrent company member and mandate can coexist with a later detailed refinement',()=>{
  const l=cappedConcurrentCareer(2008);const wageRow=l.earnings.find(w=>w.start==='2008-01-01');wageRow.category='company-member';wageRow.contributionBase=wageRow.regular;wageRow.regular=null;l.insurance.find(w=>w.start==='2008-01-01').category='company-member';
  const later=concurrentCareer(2019);l.earnings.push(later.earnings.at(-1));l.insurance.push(later.insurance.at(-1));
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'calculated');
  assert.equal(year(e,2008).trace.reportedRegular,0);assert.equal(e.result.detailed.years.find(y=>y.year===2008).status,'simplified');
});
for(const [name,mutate] of [
  ['incorrect statement',l=>l.serviceStatements[0].days++],
  ['partially recognised insurance',l=>l.insurance.at(-1).recognisedDays--],
  ['double-counted statement',l=>l.serviceStatements[0].days+=183],
  ['ambiguous same category',l=>{l.insurance.at(-1).category='employee';l.earnings.at(-1).category='employee';l.earnings.at(-1).regular=2400000;l.earnings.at(-1).contributionBase=null;}],
  ['missing earnings',l=>l.earnings.pop()],
  ['unmatched income date',l=>l.earnings.at(-1).start='2019-04-02'],
  ['ambiguous absence during overlap',l=>l.earnings.push(concurrentAbsence(2019,'05-01','05-05'))],
  ['generic self-employment',l=>{l.insurance.at(-1).category='self-employed';l.earnings.at(-1).category='self-employed';}],
  ['bonus allocation',l=>l.earnings.find(w=>w.start==='2019-01-01').bonus=100],
  ['conditional benefit',l=>l.earnings.at(-1).category='conditional-benefit'],
  ['duplicate earnings',l=>l.earnings.push({...l.earnings.at(-1),serial:33})],
  ['unresolved older overlap',l=>{l.insurance.push({...l.insurance[0],serial:34});}],
])test(`concurrent scenario rejects ${name}`,()=>{const l=concurrentCareer();mutate(l);withheld(get(l),'service-unavailable');});
test('concurrent company member uses common deduction without manufacturing a detailed difference',()=>{
  const l=concurrentCareer();l.earnings.at(-1).category='company-member';l.insurance.at(-1).category='company-member';
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(year(e,2019).trace.mandateBase,0);assert.equal(e.result.detailed.status,'not-prepared');
});
test('a nonconcurrent reported-base year is not blocked by independently reconciled overlap elsewhere',()=>{
  const l=concurrentCareer();const w=l.earnings.find(w=>w.start==='2021-01-01');w.category='company-member';w.regular=null;w.contributionBase=4800000;
  l.insurance.find(r=>r.start===w.start).category='company-member';
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(year(e,2021).status,'reported-base-baseline');assert.equal(year(e,2019).status,'concurrent-baseline');
});

// A complete isolated GYES year is expressly excluded by the MÁK baseline
// guide; the detailed method tests exactly two whole-career alternatives.
function gyesCareer(y=2024) {
  const layout=career();
  const e=layout.earnings.find(r=>r.start.startsWith(`${y}-`));
  const i=layout.insurance.find(r=>r.start===e.start);
  Object.assign(e,{category:'conditional-benefit',benefitKind:'gyes',regular:null,contributionBase:342000});
  Object.assign(i,{category:'conditional-benefit',benefitKind:'gyes'});
  return layout;
}
test('isolated 2024 GYES is a documented exclusion from baseline, not a missing or zero-income source record',()=>{
  const r=get(gyesCareer()),copy=structuredClone(r),p=prepareSimplifiedPdf(r);
  assert.equal(p.status,'prepared');assert.deepEqual(year(p,2024),{year:2024,status:'benefit-baseline',trace:{kind:'gyes',year:2024,gross:342000,days:366}});
  assert.ok(p.assumptions.includes('isolated-benefit'));assert.equal(p.input.earnings.length,19);assert.equal(p.input.serviceDays,7305);
  assert.equal(year(r,2024).candidate,null);assert.ok(year(r,2024).issues.includes('conditional-benefit'));
  const baseline=estimateSimplifiedPdf(r),comparison=estimatePdfComparison(r);
  assert.equal(baseline.status,'calculated');assert.equal(baseline.result.detailed.status,'not-prepared');assert.deepEqual(comparison.result.simplified,baseline.result.simplified);
  assert.equal(baseline.result.simplified.days,6939);assert.equal(baseline.result.simplified.final,281700);
  const d=comparison.result.detailed;assert.equal(d.status,'favourable-calculated');assert.equal(d.years.length,19);assert.ok(d.years.every(y=>y.status==='simplified'));
  const c=d.comparison;assert.equal(c.netting.net,307800);assert.equal(c.netting.pensionContribution,34200);assert.equal(c.netting.tax,0);
  assert.equal(c.included.final,270280);assert.equal(c.included.days,7305);assert.equal(c.excluded.final,281700);assert.equal(c.excluded.days,6939);
  assert.equal(c.preferred,'excluded');assert.equal(c.included.serviceYears,c.excluded.serviceYears);assert.equal(d.difference,0);assert.deepEqual(r,copy);
});
test('the higher inclusion alternative is selected when the fictional common earnings are sufficiently low',()=>{
  const l=gyesCareer();for(const e of l.earnings)if(e.category==='employee')e.regular=10000;
  // Retain the low earnings counterexample, but supply earlier recognised
  // service so the assumed reduction does not leave fewer than 15 amount-years.
  const old=insurance(wage(1978,{serial:99,end:'1987-12-31'}));
  l.insurance.push(old);const total=7305+old.recognisedDays;
  l.serviceStatements=[{start:old.start,end:'2025-12-31',years:Math.floor(total/365),days:total%365}];
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');const d=e.result.detailed;
  assert.equal(d.status,'favourable-calculated');assert.equal(d.comparison.preferred,'included');assert.ok(d.difference>0);
  assert.equal(d.difference,d.comparison.included.final-e.result.simplified.final);
});
for(const y of [2021,2025])test(`isolated full-year GYES supported boundary ${y}`,()=>{
  const e=estimatePdfComparison(get(gyesCareer(y)));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'favourable-calculated');assert.equal(e.result.detailed.comparison.netting.days,365);
});
for(const y of [2020,2019])test(`GYES outside new automatic scope ${y} is not silently omitted`,()=>withheld(get(gyesCareer(y)),'unresolved-years'));
for(const [name,mutate] of [
  ['coarse benefit hint only',l=>delete l.earnings[18].benefitKind],
  ['missing insurance hint',l=>delete l.insurance[18].benefitKind],
  ['no reported base',l=>l.earnings[18].contributionBase=null],
  ['zero base',l=>l.earnings[18].contributionBase=0],
  ['salary as well as base',l=>l.earnings[18].regular=10000],
  ['bonus as well as base',l=>l.earnings[18].bonus=1],
  ['absence in benefit row',l=>l.earnings[18].unpaidDays=1],
  ['partial benefit dates',l=>{l.earnings[18].end=l.insurance[18].end='2024-12-30';l.insurance[18].recognisedDays--;l.serviceStatements[0].days--;}],
  ['partial recognition',l=>{l.insurance[18].recognisedDays--;l.serviceStatements[0].days--;}],
  ['another benefit earnings record',l=>l.earnings.push({...l.earnings[18],serial:99})],
  ['another ordinary earnings record',l=>l.earnings.push(wage(2024,{serial:99}))],
  ['insurance evidence of concurrent employment',l=>l.insurance.push(insurance(wage(2024,{serial:99})))],
])test(`GYES preparation refuses ${name}`,()=>{const l=gyesCareer();mutate(l);withheld(get(l),'unresolved-years');});
test('multiple isolated full-year GYES rows keep the simplified calculation, not arbitrary subset optimisation',()=>{
  const l=gyesCareer();const other=gyesCareer(2023);l.earnings[17]=other.earnings[17];l.insurance[17]=other.insurance[17];
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'favourable-unavailable');
  assert.equal(e.result.simplified.days,6574);assert.equal(e.years.filter(y=>y.status==='benefit-baseline').length,2);
});
test('excluded branch must have sufficient earnings coverage without invented supplementation',()=>{
  const l=gyesCareer();l.earnings=l.earnings.filter(w=>w.start>='2017-01-01');l.insurance=l.insurance.filter(w=>w.start>='2017-01-01');
  const old={page:1,serial:99,start:'1970-01-01',end:'1987-12-31',category:'employee',recognisedDays:days('1970-01-01','1987-12-31')};
  l.insurance.push(old);const service=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  l.serviceStatements=[{start:old.start,end:'2025-12-31',years:Math.floor(service/365),days:service%365}];
  withheld(get(l),'insufficient-coverage');
});
test('mandate refinement is included in both detailed GYES alternatives',()=>{
  const l=gyesCareer();Object.assign(l.earnings[13],{category:'contractor',regular:null,contributionBase:6000000});l.insurance[13].category='contractor';
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');const d=e.result.detailed;
  assert.equal(d.status,'favourable-calculated');assert.equal(d.years.find(y=>y.year===2019).row.assumedMandateBase,6000000);
  assert.equal(d.comparison.commonAnnual.find(y=>y.year===2019).assumedMandateContribution.contributions,1020000);
  assert.equal(d.comparison.preferred,'excluded');assert.equal(d.difference,d.comparison.excluded.final-e.result.simplified.final);assert.ok(d.difference>0);
});

function modernBenefitCareer(kind,y=2024,span=undefined,gross=342000) {
  const l=gyesCareer(y),e=l.earnings.find(r=>r.start===`${y}-01-01`),i=l.insurance.find(r=>r.start===e.start);
  e.benefitKind=i.benefitKind=kind;e.contributionBase=gross;
  if(span!==undefined) {
    const end=new Date(Date.UTC(y,0,span)).toISOString().slice(0,10);
    e.end=i.end=end;i.recognisedDays=span;
    const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
    Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
  }
  return l;
}
for(const [kind,y,span,gross,net,tax] of [
  ['gyet',2021,undefined,342000,307800,0],
  ['gyet',2025,undefined,342000,307800,0],
  ['gyed',2021,undefined,2400000,1836000,324000],
  ['gyed',2024,undefined,2400000,1836000,324000],
  ['jobseekerAllowance',2024,90,600000,459000,81000],
  ['jobseekerAllowance',2025,1,6000,4590,810],
])test(`automatic isolated ${kind} ${y} uses benefit-specific netting`,()=>{
  const r=get(modernBenefitCareer(kind,y,span,gross)),p=prepareSimplifiedPdf(r),e=estimatePdfComparison(r);
  assert.equal(p.status,'prepared');assert.equal(e.status,'calculated');
  assert.equal(year(p,y).status,'benefit-baseline');assert.equal(year(p,y).trace.kind,kind);
  assert.deepEqual(e.result.simplified,estimateSimplifiedPdf(r).result.simplified);
  const d=e.result.detailed;assert.equal(d.status,'favourable-calculated');
  const c=d.comparison;assert.equal(c.netting.kind,kind);assert.equal(c.netting.net,net);assert.equal(c.netting.tax,tax);
  assert.equal(c.netting.pensionContribution,gross/10);
  assert.equal(c.included.days-c.excluded.days,span??days(`${y}-01-01`,`${y}-12-31`));
  assert.equal(c.included.serviceYears,c.excluded.serviceYears);
  assert.equal(c.excluded.final,e.result.simplified.final);
  assert.equal(d.difference,Math.max(c.included.final,c.excluded.final)-e.result.simplified.final);
});
for(const [kind,y,span] of [['gyed',2025,undefined],['gyet',2020,undefined],['gyed',2020,undefined],['jobseekerAllowance',2020,90],['jobseekerAllowance',2024,91],['jobseekerAllowance',2024,undefined],['gyed',2024,90],['gyet',2024,90]])test(`automatic ${kind} refuses unsupported ${y}/${span??'full year'}`,()=>withheld(get(modernBenefitCareer(kind,y,span)),'unresolved-years'));
test('different exact benefit hints are not interchangeable',()=>{
  const l=modernBenefitCareer('gyet');l.earnings[18].benefitKind='gyed';withheld(get(l),'unresolved-years');
});
test('jobseeker allowance dates must match even if both periods have the same duration',()=>{
  const l=modernBenefitCareer('jobseekerAllowance',2024,90);Object.assign(l.earnings[18],{start:'2024-01-02',end:'2024-03-31'});withheld(get(l),'unresolved-years');
});
function mixedCareer(kind='jobseekerAllowance',gross=600000,y=2024) {
  const l=modernBenefitCareer(kind,y,90,gross);
  const end=l.earnings.find(r=>r.start===`${y}-01-01`).end;
  const next=new Date(Date.parse(end)+86400000).toISOString().slice(0,10);
  const w=wage(y,{serial:99,start:next,regular:2700000});
  l.earnings.push(w);l.insurance.push(insurance(w));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});return l;
}
for(const [kind,gross,tax,net] of [
  ['jobseekerAllowance',600000,411075,2329425],
  ['gyed',600000,411075,2329425],
  ['gyes',85500,330075,1947375],
  ['gyet',85500,330075,1947375],
])test(`sequential ${kind} retains wages and recalculates complete annual alternatives`,()=>{
  const r=get(mixedCareer(kind,gross)),p=prepareSimplifiedPdf(r),e=estimatePdfComparison(r);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);
  const y=year(p,2024);assert.equal(y.status,'mixed-benefit-baseline');assert.equal(y.row.days,276);assert.equal(y.row.regular,2700000);
  assert.equal(e.status,'calculated');assert.deepEqual(e.result.simplified,estimateSimplifiedPdf(r).result.simplified);
  const d=e.result.detailed;assert.equal(d.status,'favourable-calculated');const c=d.comparison;
  assert.equal(c.netting.tax,null);assert.equal(c.mixedAnnual.included.tax,tax);assert.equal(c.mixedAnnual.included.net,net);
  assert.equal(c.mixedAnnual.excluded.net,1870425);assert.equal(c.excluded.final,e.result.simplified.final);
  assert.equal(c.included.days,7305);assert.equal(c.excluded.days,7215);assert.equal(c.included.serviceYears,c.excluded.serviceYears);
  assert.equal(d.difference,Math.max(c.included.final,c.excluded.final)-e.result.simplified.final);
});
for(const [name,mutate] of [
  ['overlap',l=>{l.earnings.at(-1).start=l.insurance.at(-1).start='2024-03-30';l.insurance.at(-1).recognisedDays++;l.serviceStatements[0].days++;}],
  ['unmatched wage',l=>{l.earnings.at(-1).start='2024-04-01';}],
  ['bonus',l=>l.earnings.at(-1).bonus=1],
  ['unpaid wage',l=>l.earnings.at(-1).unpaidDays=1],
  ['missing wage',l=>l.earnings.at(-1).regular=null],
  ['unmatched insurance',l=>{l.insurance.push({...l.insurance.at(-1),serial:100});}],
  ['second benefit',l=>{l.earnings.push({...l.earnings[18],serial:100});}],
  ['unknown benefit',l=>delete l.insurance[18].benefitKind],
])test(`mixed year refuses ${name}`,()=>{const l=mixedCareer();mutate(l);withheld(get(l),'unresolved-years');});
test('mixed GYED 2025 remains unsupported',()=>withheld(get(mixedCareer('gyed',600000,2025)),'unresolved-years'));
test('mixed year with high benefit can favour inclusion',()=>{
  const e=estimatePdfComparison(get(mixedCareer('gyed',3600000)));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'favourable-calculated');assert.equal(e.result.detailed.comparison.preferred,'included');assert.ok(e.result.detailed.difference>0);
});
test('mixed and isolated benefit years preserve baseline without arbitrary grouping',()=>{
  const l=mixedCareer(),other=modernBenefitCareer('gyes',2023);l.earnings[17]=other.earnings[17];l.insurance[17]=other.insurance[17];
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'favourable-unavailable');
});
test('different isolated benefit years preserve baseline but do not optimise arbitrary groups',()=>{
  const l=modernBenefitCareer('gyet'),other=modernBenefitCareer('gyed',2023);l.earnings[17]=other.earnings[17];l.insurance[17]=other.insurance[17];
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'favourable-unavailable');
});
test('mixed benefit supports separated wage records and a gap without inventing earnings days',()=>{
  const l=mixedCareer();const w=l.earnings.at(-1),i=l.insurance.at(-1);
  w.end=i.end='2024-06-30';i.recognisedDays=92;w.regular=900000;
  const next=wage(2024,{serial:100,start:'2024-08-01',regular:1500000});l.earnings.push(next);l.insurance.push(insurance(next));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(year(e,2024).row.days,245);assert.equal(year(e,2024).row.regular,2400000);
  assert.equal(e.result.detailed.status,'favourable-calculated');assert.equal(e.result.detailed.comparison.included.days-e.result.detailed.comparison.excluded.days,90);
  assert.equal(e.result.detailed.comparison.excluded.final,e.result.simplified.final);
});
test('mixed alternative retains other historical mandate refinements',()=>{
  const l=mixedCareer();Object.assign(l.earnings[13],{category:'contractor',regular:null,contributionBase:6000000});l.insurance[13].category='contractor';
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');const d=e.result.detailed;assert.equal(d.status,'favourable-calculated');
  assert.equal(d.comparison.commonAnnual.find(y=>y.year===2019).assumedMandateContribution.contributions,1020000);
  assert.equal(d.years.find(y=>y.year===2024).status,'simplified');
});

test('different statutory benefit categories across years retain exactly the simplified baseline',()=>{
 const l=mixedCareer(),other=modernBenefitCareer('gyes',2023);
 l.earnings[17]=other.earnings[17];l.insurance[17]=other.insurance[17];
 const r=get(l),base=estimateSimplifiedPdf(r),e=estimatePdfComparison(r);
 assert.equal(base.status,'calculated');assert.equal(e.status,'calculated');
 assert.deepEqual(e.result.simplified,base.result.simplified);
 assert.equal(e.result.detailed.status,'favourable-unavailable');
 assert.equal(e.result.simplified.days,6850);
 assert.match(e.result.detailed.reason,/csoportosítás/);
});

function transitionCareer(category='contractor',secondCategory=category) {
  const l=baseCareer(2020,category),r=l.earnings[14];
  r.end='2020-06-30';r.contributionBase=2100000;
  const next={...r,serial:50,start:'2020-07-01',end:'2020-12-31',category:secondCategory,contributionBase:3900000};
  l.earnings.push(next);
  l.insurance[14]=insurance(r,{category});l.insurance.push(insurance(next,{category:secondCategory}));
  return l;
}
test('2020 split mandate bases: annual baseline and H1-only assumed refinement',()=>{
  const r=get(transitionCareer()),before=structuredClone(r),p=prepareSimplifiedPdf(r);
  assert.equal(p.status,'prepared');assert.ok(p.assumptions.includes('transition-reported-base'));
  const entry=year(p,2020);assert.equal(entry.row.regular,6000000);assert.equal(entry.row.days,366);
  assert.deepEqual(entry.trace.sources.map(s=>s.standardRate),[17,18.5]);
  const e=estimatePdfComparison(r),d=e.result.detailed;
  assert.equal(d.status,'calculated');assert.equal(year(d,2020).row.assumedMandatePeriod,'2020-H1');
  assert.equal(year(d,2020).row.assumedMandateBase,2100000);
  const a=d.calculation.annual.find(a=>a.year===2020),b=e.result.simplified.annual.find(a=>a.year===2020);
  assert.equal(b.net,4156500);assert.equal(a.net,4183275);assert.equal(a.regularAfterContributions-b.regularAfterContributions,31500);
  assert.equal(d.calculation.days,e.result.simplified.days);assert.deepEqual(r,before);
});
test('2020 company-member full-year base has equal standard rates',()=>{
  for(const category of ['company-member','primary-company-member']) {
    const e=estimatePdfComparison(get(baseCareer(2020,category)));assert.equal(e.status,'calculated');
    assert.equal(year(e,2020).trace.sources[0].standardRate,18.5);assert.equal(e.result.detailed.status,'not-prepared');
  }
});
test('unsplit 2020 mandate preserves all earnings without inventing allocation',()=>{
  const e=estimatePdfComparison(get(baseCareer(2020)));assert.equal(e.status,'calculated');
  assert.equal(year(e,2020).trace.sources[0].standardRate,null);assert.equal(year(e,2020).row.regular,4800000);
  assert.equal(e.result.detailed.status,'not-prepared');assert.equal(e.result.simplified.annual.find(a=>a.year===2020).eligibleGross,4800000);
});
test('2020 split company/mandate only refines old-law mandate',()=>{
  const e=estimatePdfComparison(get(transitionCareer('contractor','company-member')));assert.equal(e.result.detailed.status,'calculated');
  assert.equal(year(e.result.detailed,2020).row.assumedMandateBase,2100000);
  const reverse=estimatePdfComparison(get(transitionCareer('company-member','contractor')));assert.equal(reverse.status,'calculated');assert.equal(reverse.result.detailed.status,'not-prepared');
});
test('straddling mandate plus a separated H1 base does not guess any allocation',()=>{
  const l=transitionCareer();l.earnings[14].end='2020-05-31';l.earnings.at(-1).start='2020-06-01';
  l.insurance[14]=insurance(l.earnings[14],{category:'contractor'});l.insurance[l.insurance.length-1]=insurance(l.earnings.at(-1),{category:'contractor'});
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'not-prepared');
  assert.equal(year(e,2020).row.regular,6000000);
});
for(const [name,modify] of [
  ['overlap',l=>l.earnings.at(-1).start='2020-06-30'],
  ['missing period',l=>l.earnings.at(-1).start='2020-07-02'],
  ['missing base',l=>l.earnings.at(-1).contributionBase=null],
  ['mixed salary',l=>l.earnings.at(-1).regular=100],
  ['ambiguous category',l=>l.earnings.at(-1).category='self-employed'],
])test(`2020 transition rejects ${name}`,()=>{const l=transitionCareer();modify(l);withheld(get(l),'unresolved-years');});

test('1996 explicit JEL base at the aggregate ceiling uses the simplified rate without confirming a regime',()=>{
  const r=cappedBaseReview(1996,{category:'primary-company-member',contributionBase:915000}),p=prepareSimplifiedPdf(r),e=year(p,1996);
  assert.equal(p.status,'prepared');assert.equal(e.status,'reported-base-baseline');assert.equal(e.row.regular,915000);
  assert.equal(e.row.days,366);assert.equal(e.row.capAlreadyApplied,true);
  assert.deepEqual(e.trace.ceiling,{dailyLimit:2500,days:366,amount:915000});
  assert.equal(e.trace.rate,11.5);assert.equal(e.trace.sources[0].standardRate,10);
  assert.ok(p.assumptions.includes('primary-jel-base'));assert.ok(!p.assumptions.includes('capped-reported-base'));
  assert.equal(year(r,1996).candidate,null);assert.equal(estimatePdfComparison(r).result.detailed.status,'calculated');
  assert.deepEqual(estimateSimplifiedPdf(r).result,estimateSimplifiedPdf(capReview(1996,{regular:915000})).result);
});
test('1996 JEL base is not clipped and pre-July 1989 remains unsupported',()=>{
  withheld(cappedBaseReview(1996,{category:'primary-company-member',contributionBase:915001}),'unresolved-years');
  withheld(cappedBaseReview(1989,{category:'primary-company-member',contributionBase:200000}),'unresolved-years');
});
for(const category of ['company-member','mixed-insured','contractor'])test(`1996 does not infer a primary occupation from ${category}`,()=>{
  withheld(cappedBaseReview(1996,{category,contributionBase:500000}),'unresolved-years');
});
function jelCareer() {
  const l=career(),w=wage(1996,{category:'primary-company-member',regular:null,contributionBase:500000,serial:50});
  l.earnings.push(w);l.insurance.push(insurance(w,{category:'company-member'}));
  l.serviceStatements[0].start=w.start;l.serviceStatements[0].years++;l.serviceStatements[0].days++;
  return l;
}
test('JEL source may match a generic company member insurance interval, without inventing weekly hours',()=>{
  const p=prepareSimplifiedPdf(get(jelCareer()));assert.equal(p.status,'prepared');assert.equal(year(p,1996).row.regular,500000);
});
for(const [name,modify] of [
  ['mixed earnings',l=>l.earnings.at(-1).regular=100],
  ['missing period',l=>l.earnings.at(-1).start='1996-01-02'],
  ['unpaid days',l=>l.earnings.at(-1).unpaidDays=1],
  ['wrong insurance type',l=>l.insurance.at(-1).category='contractor'],
  ['overlapping employee',l=>{const w=wage(1996,{serial:51,regular:100000,start:'1996-04-01',end:'1996-09-30'});l.earnings.push(w);l.insurance.push(insurance(w));}],
  ['overlapping JEL earnings',l=>l.earnings.push({...l.earnings.at(-1),serial:51})],
])test(`1996 JEL rejects ${name}`,()=>{const l=jelCareer();modify(l);withheld(get(l),'unresolved-years');});

function jenyiCareer(y=1995,records=[wage(y,{category:'mixed-insured',regular:600000,bonus:50000,serial:50})]) {
  const l=career();l.earnings.push(...records);l.insurance.push(...records.map(r=>insurance(r)));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  l.serviceStatements=[{start:records.map(r=>r.start).sort()[0],end:'2025-12-31',years:Math.floor(total/365),days:total%365}];
  return l;
}
for(const y of [1994,1995,1996]) test(`matched ${y} JENYI salary and bonus uses the ordinary annual baseline`,()=>{
  const r=get(jenyiCareer(y)),original=structuredClone(r),p=prepareSimplifiedPdf(r),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.status,'jenyi-baseline');
  assert.deepEqual(e.row,{year:y,regular:600000,bonus:50000,exempt:0,days:days(`${y}-01-01`,`${y}-12-31`),capAlreadyApplied:true});
  assert.equal(e.trace.sources[0].bonus,50000);assert.equal(e.trace.ceiling,e.row.days*2500);
  assert.ok(p.assumptions.includes('jenyi-salary'));assert.equal(year(r,y).candidate,null);
  const employee=jenyiCareer(y);employee.earnings.at(-1).category='employee';
  assert.deepEqual(estimateSimplifiedPdf(r).result,estimateSimplifiedPdf(get(employee)).result);
  assert.equal(estimatePdfComparison(r).result.detailed.status,'not-prepared');assert.deepEqual(r,original);
});
test('JENYI retains the reported regular/bonus split at the ceiling and refuses allocation above it',()=>{
  const l=jenyiCareer();l.earnings.at(-1).regular=862500;
  const e=year(prepareSimplifiedPdf(get(l)),1995);assert.equal(e.status,'jenyi-baseline');assert.equal(e.row.regular+e.row.bonus,912500);
  l.earnings.at(-1).regular++;withheld(get(l),'unresolved-years');
});
test('JENYI sequential partial-year records use only matched paid days; null bonus is zero in the scenario',()=>{
  const l=jenyiCareer(1996,[wage(1996,{category:'mixed-insured',regular:120000,serial:50,start:'1996-02-01',end:'1996-03-31'}),wage(1996,{category:'mixed-insured',regular:150000,bonus:20000,serial:51,start:'1996-07-01',end:'1996-09-30'})]);
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');const e=year(p,1996);
  assert.equal(e.row.days,152);assert.equal(e.row.regular,270000);assert.equal(e.row.bonus,20000);assert.equal(e.trace.sources[0].bonus,null);
});
for(const y of [1991,1992,1997])test(`JENYI ${y} remains outside the automatic salary scenario`,()=>withheld(get(jenyiCareer(y)),'unresolved-years'));
for(const [name,modify] of [
  ['generic insurance label',l=>l.insurance.at(-1).category='mixed-insured'],
  ['contractor insurance',l=>l.insurance.at(-1).category='contractor'],
  ['partially recognised insurance',l=>{l.insurance.at(-1).recognisedDays--;l.serviceStatements[0].days--;}],
  ['unmatched insurance day',l=>l.earnings.at(-1).start='1995-01-02'],
  ['unmatched earnings day',l=>{l.insurance.at(-1).start='1995-01-02';l.insurance.at(-1).recognisedDays--;l.serviceStatements[0].days--;}],
  ['base instead of salary',l=>{l.earnings.at(-1).regular=null;l.earnings.at(-1).contributionBase=600000;}],
  ['mixed base',l=>l.earnings.at(-1).contributionBase=100],
  ['profit share',l=>l.earnings.at(-1).profitShare=100],
  ['exempt income',l=>l.earnings.at(-1).exemptRegular=100],
  ['unpaid days',l=>l.earnings.at(-1).unpaidDays=5],
  ['duplicate earnings',l=>l.earnings.push({...l.earnings.at(-1),serial:51})],
  ['competing occupation',l=>{const w=wage(1995,{serial:51,regular:10000,start:'1995-07-01',end:'1995-07-31'});l.earnings.push(w);l.insurance.push(insurance(w));}],
])test(`JENYI refuses ${name}`,()=>{const l=jenyiCareer();modify(l);withheld(get(l),'unresolved-years');});

function earlyJenyi1992(capped=700000,bonus=50000) {
  return jenyiCareer(1992,[wage(1992,{serial:50,start:'1992-01-01',end:'1992-02-29',regular:100000,bonus:10000}),
    wage(1992,{serial:51,category:'mixed-insured',start:'1992-03-01',regular:capped,bonus})]);
}
test('1992 separately reported uncapped wages and matched JENYI at the capped limit',()=>{
  const l=earlyJenyi1992(),r=get(l),copy=structuredClone(r),p=prepareSimplifiedPdf(r),e=year(p,1992);
  assert.equal(p.status,'prepared');assert.equal(e.status,'jenyi-baseline');
  assert.deepEqual(e.row,{year:1992,regular:800000,bonus:60000,exempt:0,days:366,capAlreadyApplied:true});
  assert.equal(e.trace.ceiling,750000);assert.equal(e.trace.dailyLimit,null);
  assert.deepEqual(e.trace.earlyLimit,{cappedPeriodMonths:10,dailyPeriodDays:0,uncappedEarnings:110000});
  assert.ok(p.assumptions.includes('early-aggregate-ceilings'));assert.ok(p.assumptions.includes('jenyi-salary'));
  assert.deepEqual(r,copy);assert.equal(year(r,1992).candidate,null);
  l.earnings.at(-1).category='employee';assert.deepEqual(estimateSimplifiedPdf(r).result,estimateSimplifiedPdf(get(l)).result);
});
test('1992 JENYI refuses one forint above the capped limit even with separate uncapped wages',()=>withheld(get(earlyJenyi1992(700001)),'unresolved-years'));
test('1992 JENYI March-only full month uses monthly rather than daily ceiling',()=>{
  const l=jenyiCareer(1992,[wage(1992,{category:'mixed-insured',serial:50,start:'1992-03-01',end:'1992-03-31',regular:75000})]);
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,1992).trace.ceiling,75000);
  l.earnings.at(-1).regular++;withheld(get(l),'unresolved-years');
});
test('1992 JENYI refuses a partial capped month',()=>withheld(get(jenyiCareer(1992,[wage(1992,{category:'mixed-insured',serial:50,start:'1992-03-02',end:'1992-03-31',regular:50000})])),'unresolved-years'));
test('1993 full year JENYI retains wages and bonus at 915000 Ft',()=>{
  const l=jenyiCareer(1993,[wage(1993,{category:'mixed-insured',serial:50,regular:865000,bonus:50000})]);
  const p=prepareSimplifiedPdf(get(l)),e=year(p,1993);assert.equal(p.status,'prepared');assert.equal(e.trace.ceiling,915000);
  assert.deepEqual(e.trace.earlyLimit,{cappedPeriodMonths:2,dailyPeriodDays:306,uncappedEarnings:0});
  l.earnings.at(-1).regular++;withheld(get(l),'unresolved-years');
});
for(const [start,end,amount,limit] of [['1993-02-01','1993-03-01',77500,77500],['1993-03-02','1993-03-03',5000,5000]])test(`1993 JENYI period ${start} to ${end} uses exact aggregate ceiling`,()=>{
  const l=jenyiCareer(1993,[wage(1993,{category:'mixed-insured',serial:50,start,end,regular:amount})]);
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,1993).trace.ceiling,limit);
  l.earnings.at(-1).regular++;withheld(get(l),'unresolved-years');
});
test('1993 JENYI refuses a partial monthly ceiling period',()=>withheld(get(jenyiCareer(1993,[wage(1993,{category:'mixed-insured',serial:50,start:'1993-02-02',end:'1993-03-31',regular:50000})])),'unresolved-years'));
for(const [name,modify] of [
 ['pre-March JENYI label',l=>l.earnings.at(-2).category='mixed-insured'],
 ['unmatched earnings',l=>l.earnings.at(-1).start='1992-03-02'],
 ['overlapping income',l=>l.earnings.push({...l.earnings.at(-1),serial:52})],
 ['competing occupation',l=>l.insurance.at(-1).category='company-member'],
])test(`early JENYI refuses ${name}`,()=>{const l=earlyJenyi1992();modify(l);withheld(get(l),'unresolved-years');});

function earlyJelCareer(y,records) {
  const l=career();l.earnings.push(...records);l.insurance.push(...records.map(r=>insurance(r,{category:'company-member'})));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  l.serviceStatements=[{start:records.map(r=>r.start).sort()[0],end:'2025-12-31',years:Math.floor(total/365),days:total%365}];
  return l;
}
const jel=(y,overrides={})=>wage(y,{category:'primary-company-member',regular:null,contributionBase:500000,serial:50,...overrides});
for(const y of [1993,1994,1995])test(`${y} explicit JEL accepts aggregate limit, rejects excess`,()=>{
  const limit=y===1993?915000:912500;
  const r=cappedBaseReview(y,{category:'primary-company-member',contributionBase:limit}),copy=structuredClone(r),p=prepareSimplifiedPdf(r),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.row.regular,limit);assert.equal(e.row.days,365);assert.equal(e.row.capAlreadyApplied,true);
  assert.equal((e.trace.earlyCeiling??e.trace.ceiling).amount,limit);assert.equal(e.trace.sources[0].standardRate,null);
  assert.ok(p.assumptions.includes('primary-jel-base'));assert.deepEqual(r,copy);
  assert.equal(estimatePdfComparison(r).result.detailed.status,'not-prepared');
  withheld(cappedBaseReview(y,{category:'primary-company-member',contributionBase:limit+1}),'unresolved-years');
});
const splitJel92=()=>earlyJelCareer(1992,[jel(1992,{end:'1992-02-29',contributionBase:40000}),jel(1992,{serial:51,start:'1992-03-01',contributionBase:750000})]);
test('1992 JEL has a separate Jan–Feb ceiling, unlike employee wages',()=>{
  const r=get(splitJel92()),p=prepareSimplifiedPdf(r),e=year(p,1992);
  assert.equal(p.status,'prepared');assert.deepEqual(e.row,{year:1992,regular:790000,bonus:0,exempt:0,days:366,capAlreadyApplied:true});
  assert.deepEqual(e.trace.earlyCeiling,{amount:790000,periods:[{label:'január–február',amount:40000,reportedBase:40000},{label:'március–december',amount:750000,reportedBase:750000}]});
  assert.equal(estimatePdfComparison(r).status,'calculated');
});
for(const [name,modify] of [
  ['early excess despite acceptable annual total',l=>{l.earnings.at(-2).contributionBase++;l.earnings.at(-1).contributionBase--;}],
  ['late excess despite acceptable annual total',l=>{l.earnings.at(-2).contributionBase--;l.earnings.at(-1).contributionBase++;}],
  ['unclassified company base',l=>l.earnings.at(-2).category='company-member'],
  ['unpaid period',l=>l.earnings.at(-1).unpaidDays=1],
])test(`1992 JEL rejects ${name}`,()=>{const l=splitJel92();modify(l);withheld(get(l),'unresolved-years');});
test('1992 JEL refuses unsplit crossing source even below annual aggregate',()=>{
  withheld(cappedBaseReview(1992,{category:'primary-company-member',contributionBase:500000}),'unresolved-years');
});
for(const [start,end,base,limit] of [['1992-01-01','1992-01-31',20000,20000],['1992-03-01','1992-03-31',75000,75000],['1993-02-01','1993-03-02',80000,80000],['1994-03-02','1994-03-03',5000,5000]])test(`partial JEL ${start} checks aggregate limit`,()=>{
  const y=Number(start.slice(0,4)),l=earlyJelCareer(y,[jel(y,{start,end,contributionBase:base})]);
  const p=prepareSimplifiedPdf(get(l)),e=year(p,y);assert.equal(p.status,'prepared');assert.equal((e.trace.earlyCeiling??e.trace.ceiling).amount,limit);
  l.earnings.at(-1).contributionBase++;withheld(get(l),'unresolved-years');
});
for(const [start,end] of [['1992-01-02','1992-01-31'],['1992-03-02','1992-03-31'],['1993-02-02','1993-03-31']])test(`JEL refuses partial capped month ${start}`,()=>{
  const y=Number(start.slice(0,4));withheld(get(earlyJelCareer(y,[jel(y,{start,end,contributionBase:10000})])),'unresolved-years');
});

for(const [y,start,end,limit] of [[1989,'1989-07-01','1989-12-31',120000],[1990,'1990-01-01','1990-12-31',240000],[1991,'1991-01-01','1991-12-31',240000],[1990,'1990-02-01','1990-04-30',60000]])test(`${start}–${end} explicit JEL uses whole-month ceiling`,()=>{
  const l=earlyJelCareer(y,[jel(y,{start,end,contributionBase:limit})]),r=get(l),copy=structuredClone(r),p=prepareSimplifiedPdf(r),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.status,'reported-base-baseline');assert.equal(e.row.regular,limit);assert.equal(e.row.days,days(start,end));assert.equal(e.row.capAlreadyApplied,true);
  assert.equal(e.trace.earlyCeiling.amount,limit);assert.equal(e.trace.earlyCeiling.periods[0].reportedBase,limit);assert.equal(e.trace.rate,y===1991?10.2:10);
  assert.equal(e.trace.sources[0].standardRate,null);assert.ok(p.assumptions.includes('primary-jel-base'));assert.deepEqual(r,copy);
  assert.equal(estimatePdfComparison(r).status,'calculated');assert.equal(estimatePdfComparison(r).result.detailed.status,'not-prepared');
  l.earnings.at(-1).contributionBase++;withheld(get(l),'unresolved-years');
});
test('1990 JEL split records across May replacement use same aggregate ceiling',()=>{
  const l=earlyJelCareer(1990,[jel(1990,{end:'1990-04-30',contributionBase:90000}),jel(1990,{serial:51,start:'1990-05-01',contributionBase:150000})]);
  l.insurance.splice(-2,2,insurance(jel(1990),{category:'company-member'}));
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,1990).trace.earlyCeiling.amount,240000);
});
for(const [y,start,end] of [[1988,'1988-07-01','1988-12-31'],[1989,'1989-06-01','1989-06-30'],[1989,'1989-06-01','1989-07-31'],[1989,'1989-07-02','1989-12-31'],[1991,'1991-01-01','1991-02-27']])test(`early JEL rejects unsupported period ${start}–${end}`,()=>{
  withheld(get(earlyJelCareer(y,[jel(y,{start,end,contributionBase:10000})])),'unresolved-years');
});
for(const [name,modify] of [
  ['generic company base',l=>l.earnings.at(-1).category='company-member'],
  ['unpaid period',l=>l.earnings.at(-1).unpaidDays=1],
  ['unmatched earnings',l=>l.earnings.at(-1).start='1991-02-01'],
  ['competing occupation',l=>l.insurance.at(-1).category='employee'],
])test(`early JEL rejects ${name}`,()=>{const l=earlyJelCareer(1991,[jel(1991,{contributionBase:200000})]);modify(l);withheld(get(l),'unresolved-years');});

test('early JEL does not transfer unused ceiling across distinct insurance intervals',()=>{
  const l=earlyJelCareer(1990,[jel(1990,{end:'1990-04-30',contributionBase:90000}),jel(1990,{serial:51,start:'1990-05-01',contributionBase:150000})]);
  withheld(get(l),'unresolved-years');
});

for(let y=1997;y<=2012;y++)test(`sole proprietor ${y} accepts exact ceiling, rejects excess`,()=>{
  const cap=annualCaps[y-1994],options={category:'self-employed',contributionBase:cap};
  const r=cappedBaseReview(y,options),p=prepareSimplifiedPdf(r),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.status,'reported-base-baseline');
  assert.equal(e.row.regular,cap);assert.equal(e.row.capAlreadyApplied,true);
  assert.equal(e.trace.sources[0].category,'self-employed');assert.equal(e.trace.ceiling.amount,cap);
  assert.ok(p.assumptions.includes('historical-sole-proprietor-base'));
  assert.equal(year(r,y).candidate,null);
  assert.equal(estimatePdfComparison(r).result.detailed.status,(y<=2008)?'calculated':'not-prepared');
  assert.deepEqual(estimateSimplifiedPdf(r).result,estimateSimplifiedPdf(capReview(y,{regular:cap})).result);
  withheld(cappedBaseReview(y,{...options,contributionBase:cap+1}),'unresolved-years');
});
test('sole proprietor partial year keeps only matched days',()=>{
  const options={category:'self-employed',start:'1999-07-01',contributionBase:900000};
  const p=prepareSimplifiedPdf(cappedBaseReview(1999,options)),e=year(p,1999);
  assert.equal(p.status,'prepared');assert.equal(e.row.regular,900000);assert.equal(e.row.days,184);
  assert.equal(e.trace.ceiling.amount,934720);
  withheld(cappedBaseReview(1999,{...options,contributionBase:934721}),'unresolved-years');
});
for(const y of [2013,2020,2024])test(`generic sole proprietor ${y} is not inferred to be non-KATA`,()=>withheld(get(baseCareer(y,'self-employed')),'unresolved-years'));
for(const y of [1993,1994,1995,1996]) test(`early sole proprietor ${y} uses its own 900000 Ft annual limit`,()=>{
  const options={category:'self-employed',contributionBase:900000};
  const r=cappedBaseReview(y,options),p=prepareSimplifiedPdf(r),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.status,'reported-base-baseline');
  assert.equal(e.row.regular,900000);assert.equal(e.row.capAlreadyApplied,true);
  assert.equal(e.trace.earlyCeiling.amount,900000);assert.equal(e.trace.sources[0].category,'self-employed');
  assert.equal(e.trace.sources[0].standardRate,null);assert.ok(p.assumptions.includes('historical-sole-proprietor-base'));
  assert.ok(!p.assumptions.includes('primary-jel-base'));
  assert.equal(estimatePdfComparison(r).result.detailed.status,'not-prepared');
  withheld(cappedBaseReview(y,{...options,contributionBase:900001}),'unresolved-years');
});
test('1992 sole proprietor March–December uses the distinct 480000 Ft transitional ceiling',()=>{
  const options={category:'self-employed',start:'1992-03-01',contributionBase:480000};
  const p=prepareSimplifiedPdf(cappedBaseReview(1992,options)),e=year(p,1992);
  assert.equal(p.status,'prepared');assert.equal(e.row.days,306);assert.equal(e.row.regular,480000);
  assert.equal(e.trace.earlyCeiling.amount,480000);
  withheld(cappedBaseReview(1992,{...options,contributionBase:480001}),'unresolved-years');
});
for(const [y,start,end,amount] of [[1991,'1991-01-01','1991-12-31',100000],[1992,'1992-01-01','1992-02-29',20000],[1992,'1992-02-01','1992-12-31',100000],[1996,'1996-02-01','1996-02-29',75000],[1993,'1993-04-01','1993-04-30',75001]])test(`early sole proprietor rejects ${start}–${end}, ${amount} Ft`,()=>withheld(cappedBaseReview(y,{category:'self-employed',start,end,contributionBase:amount}),'unresolved-years'));
test('early sole proprietor complete partial-year months retain the reported amount',()=>{
  const r=cappedBaseReview(1995,{category:'self-employed',start:'1995-04-01',end:'1995-06-30',contributionBase:225000}),p=prepareSimplifiedPdf(r),e=year(p,1995);
  assert.equal(p.status,'prepared');assert.equal(e.row.days,91);assert.equal(e.trace.earlyCeiling.amount,225000);
});
for(const [name,modify] of [
  ['missing base',l=>l.earnings[6].contributionBase=null],
  ['mixed salary',l=>l.earnings[6].regular=100],
  ['unpaid days',l=>l.earnings[6].unpaidDays=1],
  ['missing insurance days',l=>l.earnings[6].end='2012-06-30'],
  ['different insurance category',l=>l.insurance[6].category='company-member'],
  ['overlapping earnings',l=>l.earnings.push({...l.earnings[6],serial:50})],
  ['reduced recognised days',l=>{l.insurance[6].recognisedDays--;l.serviceStatements[0].days--;}],
  ['mixed sequential occupations',l=>{const w=l.earnings[6];w.end='2012-06-30';l.insurance[6].end=w.end;l.insurance[6].recognisedDays=182;const next={...w,serial:50,start:'2012-07-01',end:'2012-12-31',category:'company-member',contributionBase:500000};l.earnings.push(next);l.insurance.push(insurance(next,{category:next.category}));}],
])test(`historical sole proprietor rejects ${name}`,()=>{const l=baseCareer(2012,'self-employed');modify(l);withheld(get(l),'unresolved-years');});
test('sole proprietor sequential bases preserve amount despite actual paid contributions',()=>{
  const l=baseCareer(2012,'self-employed'),w=l.earnings[6];w.end='2012-06-30';w.contributionBase=2000000;w.paidPensionContribution=0;
  l.earnings.push({...w,serial:50,start:'2012-07-01',end:'2012-12-31',contributionBase:2800000,paidPensionContribution:900000});
  const p=prepareSimplifiedPdf(get(l)),e=year(p,2012);assert.equal(p.status,'prepared');assert.equal(e.row.regular,4800000);assert.equal(e.trace.sources.length,2);
});

test('early sole proprietor refuses multiple insurance intervals even if sequential',()=>{
  const w=wage(1995,{serial:50,category:'self-employed',regular:null,contributionBase:100000,start:'1995-01-01',end:'1995-06-30'});
  const w2={...w,serial:51,start:'1995-07-01',end:'1995-12-31'};
  const records=[...career().earnings,w,w2],l=career(records,{insurance:records.map(r=>insurance(r,{category:r.category}))});
  l.serviceStatements[0].start=w.start;
  withheld(get(l),'unresolved-years');
});
test('early sole proprietor refuses a competing occupation',()=>{
  const w=wage(1995,{serial:50,category:'self-employed',regular:null,contributionBase:100000,start:'1995-01-01',end:'1995-06-30'});
  const w2=wage(1995,{serial:51,start:'1995-07-01',end:'1995-12-31',regular:100000});
  const records=[...career().earnings,w,w2],l=career(records,{insurance:records.map(r=>insurance(r,{category:r.category}))});
  l.serviceStatements[0].start=w.start;
  withheld(get(l),'unresolved-years');
});


test('MÁK published 2017 part-time example: 299 amount days, not 298',()=>{
  assert.deepEqual(wholeMonthService('2017-01-01','2017-12-31',1250000),{gross:1250000,minimumWageTotal:1530000,months:12,insuredDays:365,amountDays:299});
});
test('whole-month service calculation uses actual calendar days and exact ceiling',()=>{
  assert.equal(wholeMonthService('2024-02-01','2024-02-29',133400).amountDays,15);
  assert.equal(wholeMonthService('2024-02-01','2024-02-29',266800).amountDays,29);
  assert.equal(wholeMonthService('2024-02-01','2024-02-29',266801).amountDays,29);
  assert.equal(wholeMonthService('2024-02-01','2024-02-29',1).amountDays,1);
});
test('whole-month threshold follows January 2021 and December 2023 minimum-wage changes',()=>{
  assert.equal(wholeMonthService('2021-01-01','2021-02-28',100000).minimumWageTotal,328400);
  assert.equal(wholeMonthService('2023-01-01','2023-12-31',1000000).minimumWageTotal,2818800);
});
for(const [a,b,gross] of [['1996-01-01','1996-12-31',100],['2024-02-02','2024-02-29',100],['2024-02-01','2024-02-28',100],['2024-02-01','2024-02-30',100],['2024-12-01','2025-01-31',100],['2024-02-01','2024-02-29',0]])test(`whole-month service rejects unsupported ${a}/${b}/${gross}`,()=>assert.equal(wholeMonthService(a,b,gross),undefined));
test('automatic amount-service reduction does not change entitlement, coverage or divisor days',()=>{
  const l=career();l.earnings.find(e=>e.start==='2017-01-01').regular=1250000;
  const r=get(l),copy=structuredClone(r),p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');
  assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7239);assert.equal(p.input.pensionType,'full');
  assert.equal(year(p,2017).proportionalService.amountDays,299);assert.equal(year(p,2017).row.days,365);
  assert.ok(p.assumptions.includes('assumed-proportional-service'));assert.ok(!p.assumptions.includes('amount-service-equals-entitlement'));
  const e=estimatePdfComparison(r);assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7305);assert.equal(e.result.simplified.serviceYears,19);
  assert.equal(e.result.simplified.minimumEligible,false);assert.equal(e.result.detailed.status,'not-prepared');
  const unreduced=calculateEstimates({...p.input,amountServiceDays:7305}).simplified;
  assert.equal(e.result.simplified.total,unreduced.total);assert.equal(e.result.simplified.requiredDays,unreduced.requiredDays);assert.ok(e.result.simplified.final<unreduced.final);
  assert.deepEqual(r,copy);
});
test('amount-service reductions from distinct years add independently',()=>{
  const l=career();for(const e of l.earnings)if(e.start==='2017-01-01')e.regular=1250000;else if(e.start==='2024-01-01')e.regular=1600800;
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,7305-66-183);
});
test('a reduced ordinary year and a mandate refinement share the reduced service duration',()=>{
  const l=career();l.earnings.find(e=>e.start==='2017-01-01').regular=1250000;
  const w=l.earnings.find(e=>e.start==='2019-01-01');Object.assign(w,{category:'contractor',regular:null,contributionBase:6000000});l.insurance.find(i=>i.start===w.start).category='contractor';
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'calculated');assert.equal(e.result.detailed.calculation.serviceYears,19);assert.equal(e.result.simplified.serviceYears,19);
});
test('both benefit alternatives use reduced service without altering entitlement or divisor days',()=>{
  const l=gyesCareer();l.earnings.find(e=>e.start==='2017-01-01').regular=1250000;
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'favourable-calculated');
  const c=e.result.detailed.comparison;assert.equal(c.included.serviceYears,19);assert.equal(c.excluded.serviceYears,19);assert.equal(c.included.days,7305);assert.equal(c.excluded.days,6939);
});
test('reduction below 15 amount-years preserves entitlement and compares benefit alternatives',()=>{
  const l=gyesCareer();for(const e of l.earnings)if(e.category==='employee')e.regular=10000;
  const r=get(l),p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');
  assert.equal(p.input.serviceDays,7305);assert.equal(p.input.pensionType,'full');assert.ok(p.input.amountServiceDays<15*365);
  const e=estimatePdfComparison(r);assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'favourable-calculated');
  const c=e.result.detailed.comparison;assert.equal(c.included.percent,c.excluded.percent);assert.equal(c.excluded.percent,13+2*Math.floor(p.input.amountServiceDays/365));
  assert.equal(c.included.minimumEligible,false);assert.equal(c.excluded.minimumEligible,false);
  assert.equal(c.included.days,7305);assert.equal(c.excluded.days,6939);
});
for(const [name,mutate] of [
  ['bonus',l=>l.earnings.find(e=>e.start==='2017-01-01').bonus=100],
  ['split income',l=>{const e=l.earnings.find(e=>e.start==='2017-01-01');e.end='2017-06-30';l.earnings.push({...e,serial:99,start:'2017-07-01',end:'2017-12-31',regular:10000});}],
])test(`low earnings with ${name} retain the explicit no-reduction assumption`,()=>{
  const l=career();l.earnings.find(e=>e.start==='2017-01-01').regular=10000;mutate(l);
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,7305);assert.ok(p.assumptions.includes('amount-service-equals-entitlement'));assert.equal(year(p,2017).proportionalService,undefined);
});

test('MÁK published 2014 sickness example: 240 paid amount days plus 57 sickness days',()=>{
  const t=proportionalPeriodService('2014-01-01','2014-12-31',800000,[{start:'2014-08-05',end:'2014-09-30'}]);
  assert.equal(t.minimumWageTotal,30856000/30);assert.equal(Math.round(t.minimumWageTotal),1028533);
  assert.equal(t.months,10);assert.equal(t.insuredDays,365);assert.equal(t.amountDays,297);
  assert.deepEqual(t.paidPeriod,{days:308,partialMonthDays:4,sicknessDays:57,amountDays:240});
});
test('partial months use thirtieths, but full February uses the monthly minimum',()=>{
  const t=proportionalPeriodService('2014-01-17','2014-02-28',76125);
  assert.equal(t.minimumWageTotal,152250);assert.equal(t.months,1);assert.equal(t.insuredDays,43);
  assert.deepEqual(t.paidPeriod,{days:43,partialMonthDays:15,sicknessDays:0,amountDays:22});
  assert.equal(t.amountDays,22);
  assert.equal(proportionalPeriodService('2024-02-01','2024-02-28',1).minimumWageTotal,266800*28/30);
  assert.equal(proportionalPeriodService('2024-02-01','2024-02-29',1).minimumWageTotal,266800);
});
test('partial-period threshold respects changing monthly minima',()=>{
  const t=proportionalPeriodService('2023-11-16','2023-12-15',124700);
  assert.equal(t.minimumWageTotal,249400);assert.equal(t.amountDays,15);
  assert.equal(proportionalPeriodService('2023-11-16','2023-12-15',249400).amountDays,30);
});
for(const [year,min] of [[2014,101500],[2015,105000],[2016,111000]])test(`verified ${year} minimum wage is used`,()=>{
  assert.equal(wholeMonthService(`${year}-01-01`,`${year}-12-31`,min*6).minimumWageTotal,min*12);
  assert.equal(wholeMonthService(`${year}-01-01`,`${year}-12-31`,min*6).amountDays,Math.ceil(days(`${year}-01-01`,`${year}-12-31`)/2));
});
for(const [name,periods] of [
  ['outside insurance',[{start:'2014-01-01',end:'2014-04-30'}]],
  ['duplicate overlap',[{start:'2014-08-01',end:'2014-08-10'},{start:'2014-08-10',end:'2014-08-20'}]],
  ['invalid date',[{start:'2014-08-01',end:'2014-09-31'}]],
  ['all days excluded',[{start:'2014-05-01',end:'2014-12-31'}]],
])test(`partial service rejects ${name}`,()=>assert.equal(proportionalPeriodService('2014-05-01','2014-12-31',800000,periods),undefined));
function sicknessCareer(){
  const l=career();l.earnings.find(e=>e.start==='2014-01-01').regular=800000;
  l.earnings.push(wage(2014,{serial:99,category:'unpaid',sicknessBenefit:true,start:'2014-08-05',end:'2014-09-30',regular:null,unpaidDays:57}));return l;
}
test('automatic sickness example reduces amount time by 68 days, not 125',()=>{
  const l=sicknessCareer(),r=get(l),p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');
  assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7237);
  assert.equal(year(p,2014).row.days,308);assert.equal(year(p,2014).proportionalService.amountDays,297);
  assert.equal(r.sourceRecords.earnings.find(e=>e.serial===99).sicknessBenefit,true);
  const e=estimatePdfComparison(r);assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7248);assert.equal(e.result.simplified.serviceYears,19);
  const unreduced=calculateEstimates({...p.input,amountServiceDays:7305}).simplified;
  assert.equal(e.result.simplified.total,unreduced.total);assert.ok(e.result.simplified.final<unreduced.final);
});
test('partial employment months automatically reduce only fully recognised matched service',()=>{
  const wages=career().earnings;const w=wages.find(e=>e.start==='2014-01-01');Object.assign(w,{start:'2014-01-17',end:'2014-02-28',regular:76125});
  const p=prepareSimplifiedPdf(get(career(wages)));assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,6983);assert.equal(p.input.amountServiceDays,6962);
  assert.equal(year(p,2014).row.days,43);assert.equal(year(p,2014).proportionalService.amountDays,22);
});
for(const [name,change] of [
  ['unclassified absence',l=>delete l.earnings.at(-1).sicknessBenefit],
  ['duplicate sickness row',l=>l.earnings.push({...l.earnings.at(-1),serial:100})],
])test(`phase 279 generic sickness preparation rejects ${name}`,()=>{
  const l=sicknessCareer();change(l);const r=get(l);withheld(r,'unresolved-years');
  assert.ok(year(r,2014).issues.includes('absence-recognition-unresolved'));
});
test('sickness service retains no-reduction assumption for salary bonus',()=>{
  const l=sicknessCareer();l.earnings.find(e=>e.start==='2014-01-01').bonus=100;const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);assert.equal(year(p,2014).proportionalService,undefined);
});

test('partly recognised insurance with sickness does not bypass the ordinary coverage guard',()=>{
  const l=sicknessCareer();l.insurance.find(i=>i.start==='2014-01-01').recognisedDays--;l.serviceStatements[0].days--;
  withheld(get(l),'unresolved-years');
});

// KSH STADAT 20.1.1.62 statistical cross-check only; primary-law audit pending.
const historicalMinimums=[17000,19500,22500,25500,40000,50000,50000,53000,57000,62500,65500,69000,71500,73500,78000,93000,98000];
for(const [offset,minimum] of historicalMinimums.entries())test(`historical proportional service ${1997+offset}: minimum wage and threshold`,()=>{
  const y=1997+offset,a=`${y}-01-01`,b=`${y}-12-31`,n=days(a,b);
  assert.deepEqual(wholeMonthService(a,b,minimum*6),{gross:minimum*6,minimumWageTotal:minimum*12,months:12,insuredDays:n,amountDays:183});
  assert.equal(wholeMonthService(a,b,minimum*12).amountDays,n);
  assert.equal(wholeMonthService(a,b,minimum*12+1).amountDays,n);
  // Just below the minimum, upward rounding still yields full days.
  assert.equal(wholeMonthService(a,b,minimum*12-1).amountDays,n);
});
test('1997 is the first historical period; earlier years remain outside scope',()=>{
  assert.equal(proportionalPeriodService('1996-12-01','1996-12-31',10000),undefined);
  assert.equal(proportionalPeriodService('1997-01-16','1997-01-31',4533).amountDays,8);
  assert.equal(proportionalPeriodService('2020-01-01','2020-12-31',966000).amountDays,183);
});
test('historical sickness days retain full service in the matched scenario',()=>{
  const t=proportionalPeriodService('2000-01-01','2000-12-31',140250,[{start:'2000-02-01',end:'2000-02-29'}]);
  assert.equal(t.minimumWageTotal,280500);assert.equal(t.amountDays,198);
  assert.deepEqual(t.paidPeriod,{days:337,partialMonthDays:0,sicknessDays:29,amountDays:169});
});
test('historical PDF reductions preserve earnings, entitlement and divisor days',()=>{
  const l=career();for(const e of l.earnings)if(e.start==='2006-01-01')e.regular=375000;else if(e.start==='2013-01-01')e.regular=588000;
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,6941);
  assert.equal(year(p,2006).row.days,365);assert.equal(year(p,2013).row.days,365);
  assert.equal(year(p,2006).proportionalService.amountDays,183);assert.equal(year(p,2013).proportionalService.amountDays,183);
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7305);assert.equal(e.result.simplified.serviceYears,19);
});

// 367/2019 Korm. rendelet §2(1); Tbj 104(7) and Tny 22(1)(h).
test('2020 statutory minimum wage and leap-year arithmetic with a known base',()=>{
  assert.deepEqual(wholeMonthService('2020-01-01','2020-08-31',644000),{gross:644000,minimumWageTotal:1288000,months:8,insuredDays:244,amountDays:122});
  assert.equal(wholeMonthService('2020-02-01','2020-02-29',80500).amountDays,15);
  assert.equal(wholeMonthService('2020-01-01','2020-08-31',1288000).amountDays,244);
});
test('2020 pandemic relief does not turn a reported wage into zero contribution base',()=>{
  const wages=career().earnings;Object.assign(wages.find(e=>e.start==='2020-01-01'),{end:'2020-08-31',regular:644000,paidPensionContribution:0});
  const r=get(career(wages)),p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');
  assert.equal(p.input.serviceDays,7183);assert.equal(p.input.amountServiceDays,7061);
  assert.equal(year(p,2020).row.days,244);assert.equal(year(p,2020).proportionalService.amountDays,122);
  const e=estimatePdfComparison(r);assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7183);
  assert.equal(e.result.simplified.serviceYears,19);assert.equal(e.result.simplified.final,261560);
});
for(const [a,b] of [['2020-01-01','2020-09-01'],['2020-09-01','2020-12-31'],['2020-01-01','2020-12-31']])test(`2020 contribution floor uncertainty preserves baseline for ${a}–${b}`,()=>{
  const wages=career().earnings;Object.assign(wages.find(e=>e.start==='2020-01-01'),{start:a,end:b,regular:10000});
  const p=prepareSimplifiedPdf(get(career(wages)));assert.equal(p.status,'prepared');
  assert.equal(p.input.serviceDays,p.input.amountServiceDays);assert.equal(year(p,2020).proportionalService,undefined);
});

// Statutory monthly minimum, not a 30% annual floor. The complete single
// month is the only supported source allocation in this phase.
function floorCareer(a,b,regular) {
  const wages=career().earnings;
  Object.assign(wages.find(e=>e.start.startsWith(a.slice(0,4))),{start:a,end:b,regular});
  return career(wages);
}
for(const [a,b,floor] of [
  ['2020-09-01','2020-09-30',48300],['2020-10-01','2020-10-31',48300],
  ['2021-01-01','2021-01-31',48300],['2021-02-01','2021-02-28',50220],
  ['2022-01-01','2022-01-31',60000],['2023-11-01','2023-11-30',69600],
  ['2023-12-01','2023-12-31',80040],['2024-02-01','2024-02-29',80040],
  ['2025-01-01','2025-01-31',87240],
])test(`complete monthly floor ${a}: statutory threshold and original record`,()=>{
  const y=Number(a.slice(0,4));
  for(const wage of [floor-1,floor,floor+1]) {
    const r=get(floorCareer(a,b,wage)),copy=structuredClone(r),p=prepareSimplifiedPdf(r);
    assert.equal(p.status,'prepared');const entry=year(p,y),t=entry.contributionFloor;
    assert.equal(t.reportedWage,wage);assert.equal(t.floor,floor);assert.equal(t.pensionBase,Math.max(wage,floor));
    assert.equal(entry.row.regular,t.pensionBase);assert.equal(entry.row.days,days(a,b));
    assert.equal(entry.proportionalService.amountDays,Math.ceil(days(a,b)*t.pensionBase/(floor/0.3)));
    assert.equal(p.input.amountServiceDays,p.input.serviceDays-days(a,b)+entry.proportionalService.amountDays);
    assert.ok(p.assumptions.includes('assumed-contribution-floor'));assert.equal(entry.contributionFloorUnresolved,undefined);
    assert.deepEqual(r,copy);
  }
});
test('August 2020 is not topped up, while September uses the assumed floor in both earnings and service',()=>{
  const a=prepareSimplifiedPdf(get(floorCareer('2020-08-01','2020-08-31',16100)));
  assert.equal(year(a,2020).contributionFloor,undefined);assert.equal(year(a,2020).row.regular,16100);assert.equal(year(a,2020).proportionalService.amountDays,4);
  const r=get(floorCareer('2020-09-01','2020-09-30',16100)),p=prepareSimplifiedPdf(r),e=estimatePdfComparison(r);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,6969);assert.equal(p.input.amountServiceDays,6948);
  assert.equal(year(p,2020).row.regular,48300);assert.equal(year(p,2020).proportionalService.amountDays,9);
  assert.equal(e.status,'calculated');assert.deepEqual(e.result.simplified,calculateEstimates(p.input).simplified);
  assert.equal(e.result.simplified.days,6969);
  const independent={start,historyConfirmed:true,pensionType:'partial',delayDays:0,serviceDays:6969,amountServiceDays:6948,
    earnings:Array.from({length:20},(_,i)=>({year:2006+i,regular:i===14?48300:3600000,bonus:0,exempt:0,days:i===14?30:(2006+i)%4===0?366:365}))};
  assert.deepEqual(e.result.simplified,calculateEstimates(independent).simplified);
  assert.equal(e.result.simplified.final,267025);
});
for(const [a,b] of [['2020-09-02','2020-09-30'],['2020-09-01','2020-10-31'],['2024-01-01','2024-12-31']])test(`unknown monthly allocation or partial month ${a}–${b} retains explicit fallback`,()=>{
  const y=Number(a.slice(0,4)),p=prepareSimplifiedPdf(get(floorCareer(a,b,10000)));
  assert.equal(p.status,'prepared');assert.equal(year(p,y).contributionFloor,undefined);assert.equal(year(p,y).row.regular,10000);
  assert.equal(year(p,y).contributionFloorUnresolved,true);assert.ok(p.assumptions.includes('unresolved-contribution-floor'));
});
test('monthly floor is not inferred for a bonus or sickness period',()=>{
  for(const kind of ['bonus','sickness']) {
    const l=floorCareer('2024-02-01','2024-02-29',20000),e=l.earnings.find(e=>e.start==='2024-02-01');
    if(kind==='bonus')e.bonus=1000;
    else l.earnings.push(wage(2024,{serial:99,category:'unpaid',sicknessBenefit:true,start:'2024-02-01',end:'2024-02-02',regular:null,unpaidDays:2}));
    const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,2024).contributionFloor,undefined);assert.equal(year(p,2024).row.regular,20000);
  }
});
test('2026 floor uses the 426/2025 decree, without assuming future earnings',()=>{
  const l=career(),w=wage(2026,{end:'2026-01-31',regular:30000});l.earnings.push(w);l.insurance.push(insurance(w));
  l.serviceStatements[0].end=w.end;l.serviceStatements[0].days+=31;
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,2026).contributionFloor.floor,96840);assert.equal(year(p,2026).row.regular,96840);
});
test('detailed mandate comparison shares the prepared contribution floor and reduced service',()=>{
  const l=baseCareer(2019,'contractor');
  const w=l.earnings.find(e=>e.start==='2020-01-01'),i=l.insurance.find(e=>e.start==='2020-01-01');
  Object.assign(w,{start:'2020-09-01',end:'2020-09-30',regular:16100});
  Object.assign(i,{start:w.start,end:w.end,recognisedDays:30});
  l.serviceStatements[0].years=19;l.serviceStatements[0].days=34;
  const r=get(l),p=prepareSimplifiedPdf(r),e=estimatePdfComparison(r);
  assert.equal(p.status,'prepared');assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'calculated');
  assert.equal(p.input.amountServiceDays,6948);
  assert.equal(e.result.detailed.years.find(y=>y.year===2020).status,'simplified');
  for(const result of [e.result.simplified,e.result.detailed.calculation]) {
    assert.equal(result.annual.find(a=>a.year===2020).eligibleGross,48300);
    assert.equal(result.serviceYears,19);assert.equal(result.days,6969);
  }
});

// Phase 76: hypothetical alternatives demonstrate the unresolved legal
// grouping issue; none is adopted as a statutory concurrent formula.
for(const [base,individual,combined,cappedSum] of [
  [894000,183,365,365], [600000,123,245,246],
])test(`coextensive low wage and mandate (${base} each): grouping unresolved`,()=>{
  const l=concurrentCareer(2019);
  l.earnings.find(w=>w.start==='2019-01-01').regular=base;
  const extra=l.earnings.at(-1),i=l.insurance.at(-1);
  extra.start=i.start='2019-01-01';extra.end=i.end='2019-12-31';
  extra.contributionBase=base;i.recognisedDays=365;
  const r=get(l),copy=structuredClone(r),p=prepareSimplifiedPdf(r);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);
  assert.equal(p.input.amountServiceDays,7305);
  assert.equal(year(p,2019).row.regular,2*base);assert.equal(year(p,2019).row.days,365);
  assert.equal(year(p,2019).trace.concurrentDays,365);
  assert.equal(year(p,2019).proportionalService,undefined);
  assert.ok(p.assumptions.includes('unresolved-concurrent-proportional-service'));
  // Pure single-period arithmetic only, not a legal rule for overlaps.
  const service=b=>wholeMonthService('2019-01-01','2019-12-31',b).amountDays;
  assert.equal(service(base),individual);assert.equal(service(2*base),combined);
  assert.equal(Math.min(365,2*service(base)),cappedSum);
  const e=estimatePdfComparison(r);assert.equal(e.status,'calculated');
  assert.equal(e.result.detailed.status,'calculated');
  assert.equal(e.result.simplified.percent,53);assert.equal(e.result.detailed.calculation.percent,53);
  const hypothetical=calculateEstimates({...p.input,amountServiceDays:7305-365+individual}).simplified;
  assert.equal(hypothetical.percent,51);assert.equal(hypothetical.days,e.result.simplified.days);
  assert.ok(hypothetical.final<e.result.simplified.final);
  assert.deepEqual(r,copy);
});
test('concurrent service warning survives independently supported proportional reduction',()=>{
  const l=concurrentCareer(2019);
  l.earnings.find(w=>w.start==='2017-01-01').regular=1250000;
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');
  assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7239);
  assert.equal(year(p,2017).proportionalService.amountDays,299);
  assert.equal(year(p,2019).proportionalService,undefined);
  assert.ok(p.assumptions.includes('unresolved-concurrent-proportional-service'));
  assert.ok(p.assumptions.includes('assumed-proportional-service'));
  assert.ok(!prepareSimplifiedPdf(normal()).assumptions.includes('unresolved-concurrent-proportional-service'));
});

test('unmatched contractual earnings never vanish from an automatic estimate',()=>{
 for(const category of ['contractor','other-work']) {
  const l=career();l.earnings.push(wage(2016,{serial:50,category,start:'2016-05-01',end:'2016-05-31',regular:null,contributionBase:24000,paidPensionContribution:0}));
  const result=withheld(get(l),'unresolved-years');
  assert.ok(year(result,2016).issues.includes('contractual-coverage-unconfirmed'));
 }
});

test('even fully matched broad work relationships cannot use the ordinary mandate regime',()=>{
 const l=career();Object.assign(l.earnings[10],{category:'other-work',regular:null,contributionBase:2400000});
 l.insurance[10].category='other-work';
 const r=get(l);assert.ok(!year(r,2016).issues.includes('contractual-coverage-unconfirmed'));
 assert.ok(year(withheld(r,'unresolved-years'),2016).issues.includes('unrecognised-category'));
});

test('EKHO never uses the ordinary or concurrent automatic baseline, regardless of the reported amount',()=>{
 for(const y of [2006,2007,2008,2016,2022]) {
  for(const table of ['insurance','earnings','both']) {
   const l=career();
   if(table!=='earnings')l.insurance.find(r=>r.start.startsWith(String(y))).category='ekho';
   if(table!=='insurance')Object.assign(l.earnings.find(r=>r.start.startsWith(String(y))),{category:'ekho',regular:null,contributionBase:610000});
   const result=withheld(get(l),'unresolved-years');assert.ok(year(result,y).issues.includes('ekho-unresolved'));
  }
 }
});

function partialLeaveCareer(y=2016) {
  const l=career(),i=l.insurance.find(r=>r.start.startsWith(String(y)));
  i.recognisedDays-=10;
  l.earnings.push(wage(y,{serial:50,category:'unpaid',unpaidLeave:true,start:`${y}-02-01`,end:`${y}-02-10`,regular:null,unpaidDays:10}));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
  return l;
}
for(const y of [2013,2016,2019])test(`reconciled unpaid leave ${y} uses the reported service and independently derived divisor`,()=>{
  const l=partialLeaveCareer(y),r=get(l),before=structuredClone(r),p=prepareSimplifiedPdf(r);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7295);assert.equal(p.input.amountServiceDays,7295);
  assert.equal(p.input.pensionType,'partial');const entry=year(p,y),n=y===2016?366:365;
  assert.equal(entry.status,'partial-insurance-baseline');assert.deepEqual(entry.row,{year:y,regular:3600000,bonus:0,exempt:0,days:n-10});
  assert.equal(entry.trace.calendarDays,n);assert.equal(entry.trace.recognisedDays,n-10);assert.equal(entry.trace.unpaidLeaveDays,10);
  assert.ok(p.assumptions.includes('reconciled-unpaid-leave'));assert.equal(entry.proportionalService,undefined);
  const e=estimatePdfComparison(r);assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7295);
  assert.equal(e.result.simplified.final,calculateEstimates({...p.input,earnings:p.input.earnings.map(row=>row.year===y?{year:y,regular:3600000,bonus:0,exempt:0,days:n-10}:row)}).simplified.final);
  assert.deepEqual(r,before);
});
for(const y of [2012,2020,2021])test(`partial leave ${y} stays outside the narrow audited scenario`,()=>withheld(get(partialLeaveCareer(y)),'unresolved-years'));
for(const [name,modify] of [
 ['generic absence',l=>delete l.earnings.at(-1).unpaidLeave],
 ['sickness',l=>{delete l.earnings.at(-1).unpaidLeave;l.earnings.at(-1).sicknessBenefit=true;}],
 ['short absence',l=>Object.assign(l.earnings.at(-1),{end:'2016-02-09',unpaidDays:9})],
 ['incorrect absence count',l=>l.earnings.at(-1).unpaidDays=9],
 ['duplicate absence',l=>l.earnings.push({...l.earnings.at(-1),serial:51})],
 ['paid absence',l=>l.earnings.at(-1).regular=100],
 ['zero wage',l=>l.earnings.find(w=>w.start==='2016-01-01').regular=0],
 ['bonus with unresolved low-pay service',l=>Object.assign(l.earnings.find(w=>w.start==='2016-01-01'),{regular:10000,bonus:100})],
 ['EKHO hint',l=>l.earnings.at(-1).ekhoEvidence=true],
 ['other insurance',l=>l.insurance.push({...l.insurance[10],serial:51,recognisedDays:0})],
 ['cross-year insurance',l=>l.insurance[10].start='2015-12-31'],
])test(`partial insurance refuses ${name}`,()=>{
 const l=partialLeaveCareer();modify(l);const r=get(l);const e=withheld(r,'unresolved-years');assert.ok(year(e,2016).issues.includes('partially-recognised-insurance'));
});
test('partial insurance does not override the authority total mismatch',()=>{
 const l=partialLeaveCareer();l.serviceStatements[0].days--;withheld(get(l),'service-unavailable');
});
test('two distinct explicit leave periods reconcile exactly without double subtraction',()=>{
 const l=partialLeaveCareer();Object.assign(l.earnings.at(-1),{end:'2016-02-05',unpaidDays:5});
 l.earnings.push({...l.earnings.at(-1),serial:51,start:'2016-06-01',end:'2016-06-05'});
 const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,2016).row.days,356);assert.equal(p.input.serviceDays,7295);
});

// MÁK published 2026 worked example p. 6 supplies the independent 1988
// annual net checkpoint, not a real person's registry row or whole career.
function historicBonusCareer(year,overrides={}) {
 const w=wage(year,{serial:40,regular:93000,bonus:0,exemptBonus:7000,...overrides});
 const l=career([w,...career().earnings]);l.serviceStatements[0].start=w.start;return l;
}
test('explicit 1988 exempt bonus reaches the published MÁK annual checkpoint through PDF preparation',()=>{
 const r=get(historicBonusCareer(1988)),p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');
 assert.equal(year(p,1988).status,'reported');assert.deepEqual(year(p,1988).row,{year:1988,regular:93000,bonus:0,exempt:7000,days:366});
 const e=estimateSimplifiedPdf(r);assert.equal(e.status,'calculated');
 const n=e.result.simplified.annual.find(x=>x.year===1988);
 assert.equal(n.ceiling,null);assert.equal(n.regularAfterContributions,83700);assert.equal(n.exemptAfterContributions,6300);assert.equal(n.taxBase,71700);assert.equal(n.tax,4825);assert.equal(n.net,85175);assert.equal(n.valorised,5859614);
 const b=estimateSimplifiedPdf(get(historicBonusCareer(1988,{exemptBonus:0})));assert.equal(b.status,'calculated');
 assert.equal(b.result.simplified.annual.find(x=>x.year===1988).tax,n.tax);assert.equal(b.result.simplified.days,e.result.simplified.days);assert.ok(e.result.simplified.final>b.result.simplified.final);
});
test('partial historical boundary year retains both exempt amounts without annualising or adding days for the bonus',()=>{
 const l=historicBonusCareer(1990,{start:'1990-07-01',regular:60000,bonus:10000,exemptRegular:2000,exemptBonus:5000});
 const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,1990).status,'reported-partial-year');assert.deepEqual(year(p,1990).row,{year:1990,regular:60000,bonus:10000,exempt:7000,days:184});
 const e=estimateSimplifiedPdf(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.simplified.annual.find(x=>x.year===1990).exemptAfterContributions,6300);
});
test('1991 exempt bonus withholds the complete automatic estimate',()=>{
 const e=withheld(get(historicBonusCareer(1991)),'unresolved-years');assert.ok(year(e,1991).issues.includes('exempt-bonus'));
});

for(const category of ['employee','contractor','self-employed','company-member'])test(`automatic comparison withholds identical-looking ${category} records without changing recognised service`,()=>{
 const l=career(),a=l.earnings[10];a.category=l.insurance[10].category=category;
 if(category!=='employee'){a.contributionBase=a.regular;a.regular=null;}
 l.earnings.push({...a,serial:99,page:3});const r=get(l),copy=structuredClone(r);
 assert.equal(r.recognisedDays,7305);assert.deepEqual(r.serviceIssues,[]);
 const e=withheld(r,'unresolved-years');assert.ok(year(e,2016).issues.includes('identical-looking-earnings'));
 const comparison=estimatePdfComparison(r);assert.equal(comparison.status,'unavailable');assert.deepEqual(r,copy);
});

test('historical profit sharing uses nonregular netting, including in a boundary year',()=>{
 const l=historicBonusCareer(1990,{start:'1990-07-01',regular:60000,bonus:10000,profitShare:5000,exemptBonus:0});
 const r=get(l),p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');assert.ok(p.assumptions.includes('historical-profit-share'));assert.equal(year(p,1990).profitShareGross,5000);
 assert.deepEqual(year(p,1990).row,{year:1990,regular:60000,bonus:15000,exempt:0,days:184});
 const e=estimateSimplifiedPdf(r);assert.equal(e.status,'calculated');const n=e.result.simplified.annual.find(x=>x.year===1990);
 assert.equal(n.regularAfterContributions,54000);assert.equal(n.bonusAfterContributions,13500);assert.equal(n.annualised,Math.round(54000*365/184)+13500);
 const reference=estimateSimplifiedPdf(get(historicBonusCareer(1990,{start:'1990-07-01',regular:60000,bonus:15000,profitShare:null,exemptBonus:0})));
 assert.deepEqual(e.result,reference.result);
});
test('historical standalone profit sharing cannot be silently included or dropped',()=>{
 const e=withheld(get(historicBonusCareer(1988,{regular:0,profitShare:5000,exemptBonus:0})),'unresolved-years');assert.ok(year(e,1988).issues.includes('profit-share'));
});

// Phase 85: recognised service and divisor are independently reconciled.
function mixedAbsenceCareer(y=2016) {
 const l=partialLeaveCareer(y);
 l.earnings.push(wage(y,{serial:51,category:'unpaid',sicknessBenefit:true,start:`${y}-03-01`,end:`${y}-03-20`,regular:null,unpaidDays:20}));
 return l;
}
for(const y of [2013,2016,2019])test(`mixed explicit sickness and unpaid leave ${y} retain sickness service`,()=>{
 const l=mixedAbsenceCareer(y),r=get(l),before=structuredClone(r),p=prepareSimplifiedPdf(r);
 assert.equal(p.status,'prepared');const entry=year(p,y),n=y===2016?366:365;
 assert.equal(entry.status,'partial-insurance-baseline');assert.deepEqual(entry.row,{year:y,regular:3600000,bonus:0,exempt:0,days:n-30});
 assert.equal(entry.trace.recognisedDays,n-10);assert.equal(entry.trace.unpaidLeaveDays,10);assert.equal(entry.trace.sicknessDays,20);
 assert.equal(p.input.serviceDays,7295);assert.equal(p.input.amountServiceDays,7295);
 const e=estimatePdfComparison(r);assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7275);assert.deepEqual(r,before);
});
for(const y of [2012,2020,2021])test(`mixed absences ${y} stay outside the supported partial insurance window`,()=>withheld(get(mixedAbsenceCareer(y)),'unresolved-years'));
for(const [name,modify] of [
 ['overlap',l=>Object.assign(l.earnings.at(-1),{start:'2016-02-05',end:'2016-02-24'})],
 ['duplicate',l=>l.earnings.push({...l.earnings.at(-1),serial:52})],
 ['unknown',l=>delete l.earnings.at(-1).sicknessBenefit],
 ['contradictory hints',l=>l.earnings.at(-1).unpaidLeave=true],
 ['reported benefit money',l=>l.earnings.at(-1).regular=20000],
 ['wrong day count',l=>l.earnings.at(-1).unpaidDays=19],
 ['zero wage',l=>l.earnings.find(w=>w.start==='2016-01-01').regular=0],
 ['service deficit includes sickness',l=>{l.insurance.find(w=>w.start==='2016-01-01').recognisedDays-=20;l.serviceStatements[0].days-=20;if(l.serviceStatements[0].days<0){l.serviceStatements[0].years--;l.serviceStatements[0].days+=365;}}],
 ['paid sick leave evidence',l=>l.earnings.at(-1).paidSickLeaveEvidence=true],
])test(`mixed absence preparation refuses ${name}`,()=>withheld(get((()=>{const l=mixedAbsenceCareer();modify(l);return l;})()),'unresolved-years'));
for(const table of ['insurance','earnings'])test(`separate paid sick leave hint in ${table} blocks automatic and partial preparation`,()=>{
 const l=career();l[table][10].paidSickLeaveEvidence=true;
 const r=get(l),entry=year(r,2016);assert.ok(entry.issues.includes('paid-sick-leave-unresolved'));assert.equal(entry.candidate,null);assert.equal(entry.partialCandidate,undefined);
 assert.equal(r.sourceRecords[table][10].paidSickLeaveEvidence,true);withheld(r,'unresolved-years');
});

test('MÁK divisor guide example 1: 87 sickness days in 2012 leave 279 divisor days',()=>{
 const l=career();l.earnings.find(w=>w.start==='2012-01-01').regular=1200000;
 l.earnings.push(wage(2012,{serial:99,category:'unpaid',sicknessBenefit:true,start:'2012-03-20',end:'2012-06-14',regular:null,unpaidDays:87}));
 const r=get(l);assert.equal(year(r,2012).candidate.days,279);const p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');assert.equal(year(p,2012).row.days,279);assert.equal(p.input.serviceDays,7305);
});

function fullSicknessCareer(y=2016,zeroWage=false){
  const l=career(),w=l.earnings.find(r=>r.start===`${y}-01-01`);
  l.earnings=l.earnings.filter(r=>r!==w);
  if(zeroWage)l.earnings.push({...w,regular:0});
  l.earnings.push(wage(y,{serial:99,category:'unpaid',sicknessBenefit:true,regular:null,unpaidDays:days(w.start,w.end)}));
  return l;
}
for(const y of [2013,2016,2019])for(const zero of [false,true])test(`full sickness year ${y}, explicit zero wage ${zero}`,()=>{
  const l=fullSicknessCareer(y,zero),r=get(l),copy=structuredClone(r),p=prepareSimplifiedPdf(r);
  assert.equal(p.status,'prepared');const n=days(`${y}-01-01`,`${y}-12-31`);
  assert.deepEqual(year(p,y),{year:y,status:'full-year-sickness',trace:{recognisedDays:n,sicknessDays:n,divisorDays:0,pensionEarnings:0,absenceRows:1,explicitZeroWage:zero}});
  assert.ok(p.assumptions.includes('full-year-sickness'));assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  assert.equal(p.input.earnings.length,19);assert.ok(!p.input.earnings.some(e=>e.year===y));
  const e=estimatePdfComparison(r);assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7305-n);assert.equal(e.result.simplified.percent,53);
  assert.deepEqual(e.result.simplified,calculateEstimates(p.input).simplified);assert.deepEqual(r,copy);
});
test('adjacent exact sickness rows can cover the entire year',()=>{
  const l=fullSicknessCareer();Object.assign(l.earnings.at(-1),{end:'2016-06-30',unpaidDays:182});
  l.earnings.push({...l.earnings.at(-1),serial:100,start:'2016-07-01',end:'2016-12-31',unpaidDays:184});
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,2016).trace.absenceRows,2);
});
for(const y of [2012,2020,2021])test(`full sickness year ${y} outside initial window`,()=>withheld(get(fullSicknessCareer(y)),'unresolved-years'));
for(const [name,change] of [
 ['no absence evidence',l=>l.earnings.pop()],
 ['generic absence',l=>delete l.earnings.at(-1).sicknessBenefit],
 ['conflicting leave hint',l=>l.earnings.at(-1).unpaidLeave=true],
 ['paid sick leave',l=>l.earnings.at(-1).paidSickLeaveEvidence=true],
 ['EKHO evidence',l=>l.earnings.at(-1).ekhoEvidence=true],
 ['short interval',l=>Object.assign(l.earnings.at(-1),{end:'2016-12-30',unpaidDays:365})],
 ['wrong day count',l=>l.earnings.at(-1).unpaidDays=365],
 ['duplicate absence',l=>l.earnings.push({...l.earnings.at(-1),serial:100})],
 ['cross-year absence',l=>Object.assign(l.earnings.at(-1),{start:'2015-12-31',unpaidDays:367})],
 ['positive contribution base',l=>l.earnings.at(-1).contributionBase=100],
 ['positive contribution',l=>l.earnings.at(-1).paidPensionContribution=100],
 ['negative money',l=>l.earnings.at(-1).regular=-1],
 ['standalone bonus',l=>l.earnings.push(wage(2016,{serial:101,regular:0,bonus:100}))],
 ['unrecognised insurance',l=>l.insurance.find(i=>i.start==='2016-01-01').category='other'],
 ['incomplete insurance',l=>{l.insurance.find(i=>i.start==='2016-01-01').recognisedDays--;l.serviceStatements[0].days--;}],
 ['missing explicit zero wage amount',l=>l.earnings.push(wage(2016,{serial:101,regular:null}))],
 ['gap between absences',l=>{Object.assign(l.earnings.at(-1),{end:'2016-06-30',unpaidDays:182});l.earnings.push({...l.earnings.at(-1),serial:100,start:'2016-07-02',end:'2016-12-31',unpaidDays:183});}],
 ['overlapping absences',l=>{Object.assign(l.earnings.at(-1),{end:'2016-06-30',unpaidDays:182});l.earnings.push({...l.earnings.at(-1),serial:100,start:'2016-06-30',end:'2016-12-31',unpaidDays:185});}],
])test(`full sickness rejects ${name}`,()=>{const l=fullSicknessCareer();change(l);withheld(get(l),'unresolved-years');});
test('full-year sickness retains service in a separate detailed mandate refinement',()=>{
  const l=fullSicknessCareer(),w=l.earnings.find(r=>r.start==='2019-01-01'),i=l.insurance.find(r=>r.start===w.start);
  Object.assign(w,{category:'contractor',regular:null,contributionBase:4800000});i.category='contractor';
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'calculated');
  assert.equal(e.result.detailed.calculation.days,6939);assert.equal(e.result.detailed.calculation.percent,53);
  assert.ok(!e.result.detailed.years.some(y=>y.year===2016));
});
test('full-year sickness retains half-coverage service requirement',()=>{
  const l=fullSicknessCareer();const old=insurance(wage(1980,{serial:99,end:'1987-12-31'}));
  // Use only pre-1988 service here; remove later ordinary earning years and
  // keep enough total service but too few actual divisor days.
  l.insurance=l.insurance.filter(i=>i.start>='2016-01-01');l.earnings=l.earnings.filter(e=>e.start>='2016-01-01');
  l.insurance.push(old);const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  // Add further pre-1988 service so actual nine earning years fail coverage.
  const earlier=insurance(wage(1970,{serial:98,end:'1979-12-31'}));l.insurance.push(earlier);
  const service=total+earlier.recognisedDays;l.serviceStatements=[{start:earlier.start,end:'2025-12-31',years:Math.floor(service/365),days:service%365}];
  const e=withheld(get(l),'insufficient-coverage');assert.equal(year(e,2016).status,'full-year-sickness');
});

// Phase 87: accident benefit keeps a separate lexical hint but shares
// the recognised noncontributory sickness-day preparation in 2013–19.
function accident(l){const a=l.earnings.at(-1);delete a.sicknessBenefit;a.accidentSicknessBenefit=true;return l;}
test('accident sickness uses the same proportional-service arithmetic as ordinary sickness',()=>{
 const r=get(accident(sicknessCareer())),p=prepareSimplifiedPdf(r);
 assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7237);
 assert.equal(year(p,2014).row.days,308);assert.equal(year(p,2014).proportionalService.amountDays,297);
 const a=r.sourceRecords.earnings.find(e=>e.serial===99);assert.equal(a.accidentSicknessBenefit,true);assert.equal(a.sicknessBenefit,undefined);
 assert.deepEqual(estimatePdfComparison(r).result,estimatePdfComparison(get(sicknessCareer())).result);
});
for(const y of [2013,2016,2019]) {
 test(`accident sickness with unpaid leave ${y}`,()=>{
  const p=prepareSimplifiedPdf(get(accident(mixedAbsenceCareer(y))));assert.equal(p.status,'prepared');
  const e=year(p,y);assert.equal(e.trace.sicknessDays,20);assert.equal(e.trace.unpaidLeaveDays,10);assert.equal(e.row.days,days(`${y}-01-01`,`${y}-12-31`)-30);assert.equal(p.input.serviceDays,7295);
 });
 for(const zero of [false,true])test(`full accident sickness ${y} zero wage ${zero}`,()=>{
  const r=get(accident(fullSicknessCareer(y,zero))),p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');assert.equal(year(p,y).status,'full-year-sickness');assert.equal(p.input.amountServiceDays,7305);assert.equal(year(p,y).trace.divisorDays,0);assert.equal(estimatePdfComparison(r).status,'calculated');
 });
}
for(const y of [2012,2020,2021]) {
 test(`full accident sickness outside window ${y}`,()=>withheld(get(accident(fullSicknessCareer(y))),'unresolved-years'));
 test(`mixed accident sickness outside window ${y}`,()=>withheld(get(accident(mixedAbsenceCareer(y))),'unresolved-years'));
}
test('ordinary and accident sickness can cover a full year together',()=>{
 const l=fullSicknessCareer();Object.assign(l.earnings.at(-1),{end:'2016-06-30',unpaidDays:182});
 l.earnings.push({...l.earnings.at(-1),serial:100,start:'2016-07-01',end:'2016-12-31',unpaidDays:184});accident(l);
 const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,2016).trace.absenceRows,2);
});
for(const [name,modify] of [
 ['contradictory ordinary hint',a=>a.sicknessBenefit=true],['unpaid leave hint',a=>a.unpaidLeave=true],['nonzero money',a=>a.regular=1],['wrong count',a=>a.unpaidDays--],['paid sick leave',a=>a.paidSickLeaveEvidence=true],
])test(`full accident sickness refuses ${name}`,()=>{const l=accident(fullSicknessCareer());modify(l.earnings.at(-1));withheld(get(l),'unresolved-years');});
for(const y of [2012,2021])test(`phase 279 accident sickness outside supported window ${y} cannot use generic fallback`,()=>{
 const l=career();l.earnings.find(e=>e.start===`${y}-01-01`).regular=800000;
 l.earnings.push(wage(y,{serial:99,category:'unpaid',accidentSicknessBenefit:true,start:`${y}-08-05`,end:`${y}-09-30`,regular:null,unpaidDays:57}));
 const r=get(l);withheld(r,'unresolved-years');assert.ok(year(r,y).issues.includes('absence-recognition-unresolved'));
});
test('accident sickness and ordinary sickness overlap cannot reconcile partial insurance',()=>{
 const l=accident(mixedAbsenceCareer());l.earnings.push({...l.earnings.at(-1),serial:52,accidentSicknessBenefit:undefined,sicknessBenefit:true});withheld(get(l),'unresolved-years');
});

function passiveCareer({y=2010,mixed=true,explicit=true}={}) {
 const l=career(),w=l.earnings.find(e=>e.start.startsWith(`${y}-`));
 const wages=l.earnings.filter(e=>e!==w);
 const insured=l.insurance.filter(e=>e.serial!==w.serial);
 const p=wage(y,{serial:99,category:'passive-sickness',passiveSicknessBenefit:true,start:`${y}-06-01`,end:`${y}-06-30`,regular:null,unpaidDays:30});
 if(mixed) {
  const salary={...w,end:`${y}-05-31`,regular:1500000};
  wages.push(salary);insured.push(insurance(salary));
 }
 if(explicit)wages.push(p);
 insured.push(insurance(p,{category:'passive-sickness',passiveSicknessBenefit:true}));
 return career(wages,{insurance:insured});
}
for(const y of [2006,2008,2010,2011])for(const mixed of [true,false])for(const explicit of [true,false])test(`passive sickness ${y}, mixed ${mixed}, earnings row ${explicit}`,()=>{
 const l=passiveCareer({y,mixed,explicit}),r=get(l),p=prepareSimplifiedPdf(r);
 assert.equal(p.status,'prepared');const a=p.years.find(e=>e.year===y);
 assert.equal(a.status,mixed?'mixed-passive-sickness':'passive-sickness');
 assert.equal(a.trace.passiveDays,30);assert.equal(a.trace.explicitBenefitRow,explicit);
 assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
 const row=p.input.earnings.find(e=>e.year===y);
 if(mixed)assert.deepEqual(row,{year:y,regular:1500000,bonus:0,exempt:0,days:days(`${y}-01-01`,`${y}-05-31`)});
 else assert.equal(row,undefined);
 assert.ok(p.assumptions.includes('passive-sickness'));assert.equal(year(r,y).partialCandidate,undefined);
 assert.equal(estimatePdfComparison(r).status,'calculated');
});
for(const [label,mutate] of [
 ['untrusted insurance',l=>delete l.insurance.at(-1).passiveSicknessBenefit],
 ['untrusted earnings',l=>delete l.earnings.at(-1).passiveSicknessBenefit],
 ['positive benefit money',l=>l.earnings.at(-1).regular=1],
 ['positive benefit contribution',l=>l.earnings.at(-1).paidPensionContribution=1],
 ['incorrect absence count',l=>l.earnings.at(-1).unpaidDays=29],
 ['unmatched benefit dates',l=>l.earnings.at(-1).start='2010-06-02'],
 ['partial service',l=>l.insurance.at(-1).recognisedDays--],
 ['duplicate benefit',l=>l.earnings.push({...l.earnings.at(-1),serial:100})],
 ['overlapping wages',l=>{l.earnings.at(-2).end='2010-06-01';l.insurance.at(-2).end='2010-06-01';l.insurance.at(-2).recognisedDays++;}],
 ['unmatched salary',l=>l.earnings.splice(-2,1)],
 ['low wages',l=>l.earnings.at(-2).regular=1000],
 ['over cap',l=>l.earnings.at(-2).regular=100000000],
 ['bonus',l=>l.earnings.at(-2).bonus=1],
 ['other benefit',l=>l.earnings.at(-1).benefitKind='gyed'],
 ['EKHO evidence',l=>l.earnings.at(-1).ekhoEvidence=true],
 ['service statement mismatch',l=>l.serviceStatements[0].days++],
])test(`passive sickness blocks ${label}`,()=>{
 const l=passiveCareer();mutate(l);const r=get(l);assert.equal(year(r,2010).partialCandidate,undefined);withheld(r,label==='service statement mismatch'?'service-unavailable':'unresolved-years');
});
test('passive sickness outside the pre-abolition window stays unresolved, not discarded',()=>{
 const l=passiveCareer({y:2011});l.earnings.at(-1).end='2011-07-01';l.insurance.at(-1).end='2011-07-01';l.earnings.at(-1).unpaidDays++;l.insurance.at(-1).recognisedDays++;
 const r=get(career(l.earnings,{insurance:l.insurance}));withheld(r,'unresolved-years');
 withheld(get(passiveCareer({y:2012})),'unresolved-years');
});

test('passive-only lower implementation boundary is explicit',()=>{
 for(const y of [1998,1999]) {
  const l=career(),p=wage(y,{serial:99,category:'passive-sickness',passiveSicknessBenefit:true,start:`${y}-06-01`,end:`${y}-06-30`,regular:null,unpaidDays:30});
  l.insurance.push(insurance(p,{category:'passive-sickness',passiveSicknessBenefit:true}));
  const s=career(l.earnings,{insurance:l.insurance});s.serviceStatements[0].start=`${y}-01-01`;
  const r=get(s);
  if(y===1998)withheld(r,'unresolved-years');
  else {const prepared=prepareSimplifiedPdf(r);assert.equal(prepared.status,'prepared');assert.equal(prepared.input.serviceDays,7335);assert.equal(prepared.input.amountServiceDays,7335);assert.equal(prepared.input.earnings.length,20);}
 }
});
test('passive sickness changes recognised service but does not change wage input',()=>{
 const l=passiveCareer({explicit:false}),p=prepareSimplifiedPdf(get(l));
 const without=prepareSimplifiedPdf(get(career(l.earnings,{insurance:l.insurance.slice(0,-1)})));
 assert.equal(p.status,'prepared');assert.equal(without.status,'prepared');
 assert.deepEqual(p.input.earnings,without.input.earnings);assert.equal(p.input.serviceDays-without.input.serviceDays,30);assert.equal(p.input.amountServiceDays-without.input.amountServiceDays,30);
});

// Phase 89: child-care sickness is a distinct source hint, not a new tax rule.
function childSickness(l){const a=l.earnings.at(-1);delete a.sicknessBenefit;a.childCareSicknessBenefit=true;return l;}
test('GYÁP preserves service and gives ordinary sickness proportional arithmetic',()=>{
 const r=get(childSickness(sicknessCareer())),p=prepareSimplifiedPdf(r);
 assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7237);
 assert.equal(year(p,2014).row.days,308);assert.equal(year(p,2014).proportionalService.amountDays,297);
 const a=r.sourceRecords.earnings.find(e=>e.serial===99);assert.equal(a.childCareSicknessBenefit,true);assert.equal(a.sicknessBenefit,undefined);
 assert.deepEqual(estimatePdfComparison(r).result,estimatePdfComparison(get(sicknessCareer())).result);
});
for(const y of [2013,2016,2019]) {
 test(`GYÁP with unpaid leave ${y}`,()=>{
  const p=prepareSimplifiedPdf(get(childSickness(mixedAbsenceCareer(y))));assert.equal(p.status,'prepared');
  assert.equal(year(p,y).trace.sicknessDays,20);assert.equal(year(p,y).trace.unpaidLeaveDays,10);assert.equal(p.input.serviceDays,7295);assert.equal(year(p,y).row.days,days(`${y}-01-01`,`${y}-12-31`)-30);
 });
 for(const zero of [false,true])test(`complete recognised sickness year with a GYÁP interval ${y}, zero wage ${zero}`,()=>{
  const l=fullSicknessCareer(y,zero);Object.assign(l.earnings.at(-1),{end:`${y}-01-10`,unpaidDays:10});childSickness(l);
  l.earnings.push(wage(y,{serial:100,category:'unpaid',sicknessBenefit:true,start:`${y}-01-11`,regular:null,unpaidDays:days(`${y}-01-11`,`${y}-12-31`)}));
  const r=get(l),p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');assert.equal(year(p,y).status,'full-year-sickness');assert.equal(p.input.amountServiceDays,7305);assert.equal(year(p,y).trace.divisorDays,0);assert.equal(estimatePdfComparison(r).status,'calculated');
 });
}
for(const y of [2012,2020,2021])test(`GYÁP outside supported window ${y}`,()=>withheld(get(childSickness(mixedAbsenceCareer(y))),'unresolved-years'));
for(const [label,mutate] of [
 ['ordinary sickness conflict',l=>l.earnings.at(-1).sicknessBenefit=true],['accident conflict',l=>l.earnings.at(-1).accidentSicknessBenefit=true],
 ['unpaid leave conflict',l=>l.earnings.at(-1).unpaidLeave=true],['nonzero money',l=>l.earnings.at(-1).regular=1],['wrong count',l=>l.earnings.at(-1).unpaidDays--],
 ['overlap',l=>l.earnings.push({...l.earnings.at(-1),serial:100})],['paid sick leave conflict',l=>l.earnings.at(-1).paidSickLeaveEvidence=true],
])test(`GYÁP ordinary preparation refuses ${label}`,()=>{const l=childSickness(sicknessCareer());mutate(l);const r=get(l);assert.equal(year(r,2014).partialCandidate,undefined);withheld(r,'unresolved-years');});
test('GYÁP plus unpaid leave refuses contradictory fully recognised service',()=>{
 const l=childSickness(sicknessCareer());l.earnings.push(wage(2014,{serial:100,category:'unpaid',unpaidLeave:true,start:'2014-01-01',end:'2014-01-10',regular:null,unpaidDays:10}));
 withheld(get(l),'unresolved-years');
});
test('GYÁP full-wage baseline refuses competing insurance',()=>{
 const l=childSickness(sicknessCareer());l.insurance.push(insurance(wage(2014,{serial:100}),{category:'contractor'}));
 const r=get(l);assert.ok(year(r,2014).issues.includes('unpaid-ambiguous'));assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
});

// Phase 90: only the paid-day shortfall reduces already recognised service.
const leave2016={start:'2016-02-01',end:'2016-02-10'};
const sick2016={start:'2016-03-01',end:'2016-03-20'};
test('combined proportional arithmetic excludes both absences but restores only sickness',()=>{
 const t=proportionalPeriodService('2016-01-01','2016-12-31',610500,[sick2016],[leave2016]);
 assert.deepEqual(t,{gross:610500,minimumWageTotal:1221000,months:10,insuredDays:356,amountDays:188,paidPeriod:{days:336,partialMonthDays:30,sicknessDays:20,amountDays:168}});
});
for(const [gross,amount] of [[610500,188],[610501,189],[1221000,356],[1221001,356],[1,21]])test(`mixed absences: exact service arithmetic for base ${gross}`,()=>{
 const l=mixedAbsenceCareer();l.earnings.find(w=>w.start==='2016-01-01').regular=gross;
 const r=get(l),before=structuredClone(r),p=prepareSimplifiedPdf(r),entry=year(p,2016);
 assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7295);assert.equal(p.input.amountServiceDays,7295-356+amount);
 assert.equal(entry.row.days,336);assert.equal(entry.row.regular,gross);assert.equal(entry.trace.paidPeriodMinimum,1221000);
 assert.equal(entry.proportionalService?.amountDays,amount===356?undefined:amount);
 assert.equal(p.assumptions.includes('assumed-proportional-service'),amount<356);
 assert.equal(p.assumptions.includes('amount-service-equals-entitlement'),amount===356);
 const e=estimatePdfComparison(r);assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7275);assert.deepEqual(r,before);
});
test('unpaid leave alone gets no full-value add-back',()=>{
 const l=partialLeaveCareer();l.earnings.find(w=>w.start==='2016-01-01').regular=645650;
 const p=prepareSimplifiedPdf(get(l)),t=year(p,2016).proportionalService;
 assert.equal(p.status,'prepared');assert.equal(t.minimumWageTotal,1291300);assert.equal(t.insuredDays,356);assert.equal(t.amountDays,178);assert.equal(t.paidPeriod.sicknessDays,0);assert.equal(p.input.amountServiceDays,7117);
});
for(const flag of ['accidentSicknessBenefit','childCareSicknessBenefit'])test(`mixed low pay supports ${flag}`,()=>{
 const l=mixedAbsenceCareer();delete l.earnings.at(-1).sicknessBenefit;l.earnings.at(-1)[flag]=true;l.earnings.find(w=>w.start==='2016-01-01').regular=610500;
 const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,2016).proportionalService.amountDays,188);assert.equal(p.input.amountServiceDays,7127);
});
for(const y of [2013,2019])test(`mixed low pay supported boundary ${y}`,()=>{
 const l=mixedAbsenceCareer(y);l.earnings.find(w=>w.start===`${y}-01-01`).regular=500000;
 const p=prepareSimplifiedPdf(get(l)),t=year(p,y).proportionalService;assert.equal(p.status,'prepared');assert.equal(t.insuredDays,355);assert.equal(t.paidPeriod.days,335);assert.equal(p.input.amountServiceDays,7295-355+t.amountDays);
});
for(const y of [2012,2020,2021])test(`mixed low pay unsupported boundary ${y}`,()=>{
 const l=mixedAbsenceCareer(y);l.earnings.find(w=>w.start===`${y}-01-01`).regular=500000;withheld(get(l),'unresolved-years');
});
for(const [label,sick,leave] of [
 ['overlap',[sick2016],[sick2016]],['duplicate leave',[],[leave2016,leave2016]],
 ['outside',[],[{start:'2015-12-31',end:'2016-01-01'}]],['invalid date',[],[{start:'2016-02-30',end:'2016-03-01'}]],
 ['all days',[],[{start:'2016-01-01',end:'2016-12-31'}]],
])test(`proportional arithmetic refuses ${label}`,()=>assert.equal(proportionalPeriodService('2016-01-01','2016-12-31',610500,sick,leave),undefined));
test('partial insurance reduction accumulates with another independently proportional year',()=>{
 const l=mixedAbsenceCareer();l.earnings.find(w=>w.start==='2016-01-01').regular=610500;l.earnings.find(w=>w.start==='2017-01-01').regular=1250000;
 const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,7295-168-66);assert.equal(p.input.serviceDays,7295);
});
test('mixed low pay and detailed mandate refinement use the same service and divisor',()=>{
 const l=mixedAbsenceCareer();l.earnings.find(w=>w.start==='2016-01-01').regular=610500;
 const w=l.earnings.find(w=>w.start==='2019-01-01');Object.assign(w,{category:'contractor',regular:null,contributionBase:6000000});l.insurance.find(i=>i.start===w.start).category='contractor';
 const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'calculated');
 for(const c of [e.result.simplified,e.result.detailed.calculation]){assert.equal(c.days,7275);assert.equal(c.serviceYears,19);assert.equal(c.percent,51);}
});
test('fractional reference and partial month retain exact thirtieths',()=>{
 const t=proportionalPeriodService('2014-08-01','2014-08-10',10150,[{start:'2014-08-03',end:'2014-08-05'}],[{start:'2014-08-06',end:'2014-08-07'}]);
 assert.equal(t.minimumWageTotal,101500*5/30);assert.equal(t.insuredDays,8);assert.equal(t.amountDays,6);assert.deepEqual(t.paidPeriod,{days:5,partialMonthDays:5,sicknessDays:3,amountDays:3});
});

// Phase 92: mandate insurance recognition and amount service are independent.
for(const [base,amount] of [[536400,110],[894000,183],[1788000,365],[2000000,365]])test(`single insured 2019 mandate: reported base ${base}`,()=>{
  const r=get(baseCareer(2019,'contractor',{contributionBase:base})),before=structuredClone(r),p=prepareSimplifiedPdf(r),e=year(p,2019);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305-365+amount);
  assert.equal(e.row.regular,base);assert.equal(e.row.days,365);assert.equal(e.proportionalService.gross,base);assert.equal(e.proportionalService.minimumWageTotal,1788000);assert.equal(e.proportionalService.amountDays,amount);
  assert.ok(p.assumptions.includes('assumed-mandate-service'));assert.ok(!p.assumptions.includes('unresolved-mandate-service'));assert.equal(p.assumptions.includes('assumed-proportional-service'),amount<365);
  const c=estimatePdfComparison(r);assert.equal(c.status,'calculated');assert.equal(c.result.detailed.status,'calculated');
  for(const a of [c.result.simplified,c.result.detailed.calculation]){assert.equal(a.days,7305);assert.equal(a.serviceYears,amount===365?20:19);assert.equal(a.percent,amount===365?53:51);}
  assert.equal(c.result.detailed.years.find(y=>y.year===2019).row.assumedMandateBase,base);assert.deepEqual(r,before);
});
for(const [y,base,amount] of [[2013,588000,183],[2016,666000,183]])test(`single mandate supported year ${y}`,()=>{
  const p=prepareSimplifiedPdf(get(baseCareer(y,'contractor',{contributionBase:base}))),e=year(p,y);assert.equal(p.status,'prepared');assert.equal(e.proportionalService.amountDays,amount);assert.equal(p.input.amountServiceDays,7305-e.row.days+amount);
});
test('below aggregate mandate plausibility threshold preserves explicit fallback, not an eligibility decision',()=>{
  const p=prepareSimplifiedPdf(get(baseCareer(2019,'contractor',{contributionBase:536399}))),e=year(p,2019);assert.equal(p.status,'prepared');assert.equal(e.row.regular,536399);assert.equal(e.proportionalService,undefined);assert.equal(e.mandateServiceUnresolved,true);assert.equal(p.input.serviceDays,p.input.amountServiceDays);
});
test('partial-month mandate uses daily reference without changing reported service',()=>{
  const l=baseCareer(2019,'contractor',{start:'2019-02-11',end:'2019-02-20',contributionBase:25000});
  const p=prepareSimplifiedPdf(get(l)),e=year(p,2019);assert.equal(p.status,'prepared');assert.equal(e.row.days,10);assert.equal(e.proportionalService.minimumWageTotal,149000/3);assert.equal(e.proportionalService.amountDays,6);assert.equal(p.input.amountServiceDays,p.input.serviceDays-4);
});
test('split same-year mandate bases retain explicit unresolved service fallback',()=>{
  const l=baseCareer(2019,'contractor',{end:'2019-06-30',contributionBase:447000}),w=l.earnings[13];
  const next={...w,serial:50,start:'2019-07-01',end:'2019-12-31'};l.earnings.push(next);l.insurance.push(insurance(next,{category:'contractor'}));l.serviceStatements[0].days+=184;l.serviceStatements[0].years+=Math.floor(l.serviceStatements[0].days/365);l.serviceStatements[0].days%=365;
  const p=prepareSimplifiedPdf(get(l)),e=year(p,2019);assert.equal(p.status,'prepared');assert.equal(e.row.regular,894000);assert.equal(e.proportionalService,undefined);assert.equal(e.mandateServiceUnresolved,true);assert.equal(p.input.amountServiceDays,p.input.serviceDays);
});
test('ordinary and mandate reductions accumulate in both estimates',()=>{
  const l=baseCareer(2019,'contractor',{contributionBase:894000});l.earnings[11].regular=1250000;
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,7305-182-66);assert.equal(p.input.serviceDays,7305);
  const c=estimatePdfComparison(get(l));assert.equal(c.status,'calculated');assert.equal(c.result.detailed.status,'calculated');assert.equal(c.result.simplified.serviceYears,19);assert.equal(c.result.detailed.calculation.serviceYears,19);
});
for(const category of ['company-member','primary-company-member'])test(`mandate rule does not extend to ${category}`,()=>{
  const p=prepareSimplifiedPdf(get(baseCareer(2019,category,{contributionBase:894000})));assert.equal(p.status,'prepared');assert.equal(year(p,2019).proportionalService,undefined);assert.equal(p.input.amountServiceDays,p.input.serviceDays);assert.ok(!p.assumptions.includes('assumed-mandate-service'));
});
for(const [label,change] of [
  ['EKHO',l=>l.earnings[13].ekhoEvidence=true],['unpaid days',l=>l.earnings[13].unpaidDays=10],['mixed wage',l=>l.earnings[13].regular=100],['wrong category',l=>l.insurance[13].category='employee'],['unrecognised days',l=>l.insurance[13].recognisedDays--],['overlapping mandate',l=>l.earnings.push({...l.earnings[13],serial:50})],
])test(`mandate proportional service cannot bypass existing ${label} guard`,()=>{
  const l=baseCareer(2019,'contractor',{contributionBase:894000});change(l);const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'unavailable');assert.equal(year(p,2019)?.proportionalService,undefined);
});

// Phase 93: company entrepreneur is a distinct insurance category, not a mandate.
for(const category of ['company-member','primary-company-member'])for(const [y,base] of [[2013,588000],[2016,666000],[2019,894000],[2019,2000000]])test(`ordinary company service trace ${category} ${y} ${base}`,()=>{
  const r=get(baseCareer(y,category,{contributionBase:base})),before=structuredClone(r),p=prepareSimplifiedPdf(r),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.ordinaryCompanyService,true);assert.ok(p.assumptions.includes('ordinary-company-service'));
  assert.equal(e.proportionalService,undefined);assert.equal(e.row.regular,base);assert.equal(p.input.amountServiceDays,7305);assert.equal(p.input.serviceDays,7305);
  const c=estimatePdfComparison(r);assert.equal(c.status,'calculated');assert.equal(c.result.simplified.serviceYears,20);assert.equal(c.result.simplified.percent,53);assert.deepEqual(r,before);
});
for(const y of [2012,2020,2021,2025])test(`company service trace outside audited preparation window ${y}`,()=>{
  const p=prepareSimplifiedPdf(get(baseCareer(y,'company-member',{contributionBase:900000})));assert.equal(p.status,'prepared');assert.equal(year(p,y).ordinaryCompanyService,undefined);assert.ok(!p.assumptions.includes('ordinary-company-service'));assert.equal(p.input.amountServiceDays,p.input.serviceDays);
});
test('partial-month company service retains all recognised days',()=>{
  const p=prepareSimplifiedPdf(get(baseCareer(2019,'company-member',{start:'2019-02-11',end:'2019-02-20',contributionBase:25000}))),e=year(p,2019);
  assert.equal(p.status,'prepared');assert.equal(e.ordinaryCompanyService,true);assert.equal(e.row.days,10);assert.equal(p.input.amountServiceDays,p.input.serviceDays);
});
test('company service trace coexists with mandate proportional reduction',()=>{
  const l=baseCareer(2019,'company-member',{contributionBase:894000}),w=l.earnings.find(w=>w.start==='2017-01-01');Object.assign(w,{category:'contractor',regular:null,contributionBase:765000});l.insurance.find(i=>i.start===w.start).category='contractor';
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,2019).ordinaryCompanyService,true);assert.equal(year(p,2017).proportionalService.amountDays,183);assert.equal(p.input.amountServiceDays,7123);assert.ok(p.assumptions.includes('assumed-mandate-service'));
  const e=estimatePdfComparison(get(l));assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'calculated');for(const c of [e.result.simplified,e.result.detailed.calculation]){assert.equal(c.days,7305);assert.equal(c.serviceYears,19);}
});
for(const [label,change] of [
  ['EKHO',l=>l.earnings[13].ekhoEvidence=true],['unpaid days',l=>l.earnings[13].unpaidDays=10],['wrong category',l=>l.insurance[13].category='employee'],['unrecognised days',l=>l.insurance[13].recognisedDays--],['overlapping company',l=>l.earnings.push({...l.earnings[13],serial:50})],['special category',l=>{l.earnings[13].category='other';l.insurance[13].category='other';}],
])test(`company service trace cannot bypass ${label} guard`,()=>{
  const l=baseCareer(2019,'company-member',{contributionBase:894000});change(l);const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'unavailable');assert.equal(year(p,2019)?.ordinaryCompanyService,undefined);
});

// Phase 94: ordinary pre-KATA sole proprietorship is not a mandate.
for(const y of [1997,1998,2006,2008,2012])test(`pre-KATA sole proprietor service trace ${y}`,()=>{
  const r=cappedBaseReview(y,{category:'self-employed',contributionBase:600000}),before=structuredClone(r),p=prepareSimplifiedPdf(r),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.ordinarySoleProprietorService,true);assert.ok(p.assumptions.includes('ordinary-sole-proprietor-service'));
  assert.equal(e.proportionalService,undefined);assert.equal(e.row.regular,600000);assert.equal(p.input.amountServiceDays,p.input.serviceDays);assert.deepEqual(r,before);
  assert.equal(estimatePdfComparison(r).status,'calculated');
});
test('1996 sole proprietor retains historical scenario without new service trace',()=>{
  const p=prepareSimplifiedPdf(cappedBaseReview(1996,{category:'self-employed',contributionBase:600000}));assert.equal(p.status,'prepared');assert.equal(year(p,1996).ordinarySoleProprietorService,undefined);assert.ok(!p.assumptions.includes('ordinary-sole-proprietor-service'));
});
for(const y of [2013,2019,2020,2022,2025])test(`generic sole proprietor ${y} has explicit regime blocker`,()=>{
  const r=get(baseCareer(y,'self-employed',{contributionBase:4800000}));assert.ok(year(r,y).issues.includes('sole-proprietor-regime-unresolved'));assert.equal(year(r,y).partialCandidate,undefined);const p=prepareSimplifiedPdf(r);assert.equal(p.status,'unavailable');assert.equal(year(p,y).ordinarySoleProprietorService,undefined);
});
test('sole proprietor no-reduction trace does not cancel separate mandate reduction',()=>{
  const l=baseCareer(2019,'contractor',{contributionBase:894000}),w=l.earnings.find(w=>w.start==='2012-01-01');Object.assign(w,{category:'self-employed',regular:null,contributionBase:600000});l.insurance.find(i=>i.start===w.start).category='self-employed';
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,2012).ordinarySoleProprietorService,true);assert.equal(p.input.amountServiceDays,7123);assert.equal(p.input.serviceDays,7305);
});

for(const table of ['insurance','earnings'])for(const y of [2012,2013,2019,2022,2025])test(`explicit KATA in ${table}, ${y}, blocks both calculations`,()=>{
 const l=career();l[table].find(r=>r.start.startsWith(String(y))).kataEvidence=true;
 const r=get(l),entry=year(r,y);assert.ok(entry.issues.includes('kata-unresolved'));assert.equal(entry.candidate,null);assert.equal(entry.partialCandidate,undefined);
 assert.equal(r.sourceRecords[table].find(r=>r.start.startsWith(String(y))).kataEvidence,true);
 withheld(r,'unresolved-years');assert.equal(estimatePdfComparison(r).status,'unavailable');
});

for(const table of ['insurance','earnings'])for(const y of [2007,2008,2019,2020,2025])test(`agricultural producer evidence in ${table}, ${y}, blocks both calculations`,()=>{
 const l=career();l[table].find(r=>r.start.startsWith(String(y))).agriculturalProducerEvidence=true;
 const r=get(l),entry=year(r,y);assert.ok(entry.issues.includes('agricultural-producer-unresolved'));assert.equal(entry.candidate,null);assert.equal(entry.partialCandidate,undefined);
 assert.equal(r.sourceRecords[table].find(r=>r.start.startsWith(String(y))).agriculturalProducerEvidence,true);
 withheld(r,'unresolved-years');assert.equal(estimatePdfComparison(r).status,'unavailable');
});
test('agricultural contribution base and recognised period are retained but not used as ordinary wages',()=>{
 const l=career(),w=l.earnings.find(r=>r.start==='2019-01-01');Object.assign(w,{category:'agricultural-producer',regular:null,contributionBase:894000});l.insurance.find(r=>r.start===w.start).category='agricultural-producer';
 const r=get(l);assert.equal(r.recognisedDays,7305);assert.equal(r.sourceRecords.earnings.find(r=>r.start===w.start).contributionBase,894000);assert.ok(year(r,2019).issues.includes('agricultural-producer-unresolved'));withheld(r,'unresolved-years');
});

for(const table of ['insurance','earnings'])for(const y of [2007,2010,2019,2022,2025])test(`casual employment evidence in ${table}, ${y}, blocks both calculations`,()=>{
 const l=career();l[table].find(r=>r.start.startsWith(String(y))).casualEmploymentEvidence=true;
 const r=get(l),entry=year(r,y);assert.ok(entry.issues.includes('casual-employment-unresolved'));assert.equal(entry.candidate,null);assert.equal(entry.partialCandidate,undefined);
 assert.equal(r.sourceRecords[table].find(r=>r.start.startsWith(String(y))).casualEmploymentEvidence,true);
 withheld(r,'unresolved-years');assert.equal(estimatePdfComparison(r).status,'unavailable');
});
test('casual employment category alone blocks preparation and preserves amounts',()=>{
 const l=career(),w=l.earnings.find(r=>r.start==='2019-01-01');Object.assign(w,{category:'casual-employment',regular:null,contributionBase:27400});l.insurance.find(r=>r.start===w.start).category='casual-employment';
 const r=get(l);assert.equal(r.recognisedDays,7305);assert.equal(r.sourceRecords.earnings.find(r=>r.start===w.start).contributionBase,27400);assert.ok(year(r,2019).issues.includes('casual-employment-unresolved'));withheld(r,'unresolved-years');
});

// Historical GYES exclusion only: independently invented, sequential records.
function historicalGyesCareer(y=2000) {
  const b=wage(y,{serial:101,end:`${y}-03-31`,category:'conditional-benefit',benefitKind:'gyes',regular:null,contributionBase:60000});
  const w=wage(y,{serial:102,start:`${y}-04-01`,regular:500000});
  const l=career([b,w,...career().earnings],{insurance:[insurance(b,{category:'conditional-benefit',benefitKind:'gyes'}),insurance(w),...career().insurance]});
  l.serviceStatements[0].start=`${y}-01-01`;
  return l;
}
for(const y of [1998,1999,2000])test(`historical GYES ${y}: baseline only, wages and recognised service retained`,()=>{
  const r=get(historicalGyesCareer(y)),before=structuredClone(r),p=prepareSimplifiedPdf(r),e=estimatePdfComparison(r),a=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(a.status,'mixed-benefit-baseline');assert.equal(a.trace.exclusionOnly,true);
  assert.deepEqual(a.row,{year:y,regular:500000,bonus:0,exempt:0,days:275,capAlreadyApplied:true});
  assert.equal(p.input.serviceDays,7305+(y===2000?366:365));assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  assert.ok(p.assumptions.includes('historical-gyes-exclusion'));assert.ok(!p.assumptions.includes('mixed-benefit'));
  assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7580);assert.equal(e.result.detailed.status,'favourable-unavailable');assert.deepEqual(r,before);
});
for(const y of [1997,2001])test(`historical GYES boundary ${y} stays unresolved`,()=>withheld(get(historicalGyesCareer(y)),'unresolved-years'));
for(const [name,mutate] of [
 ['unknown benefit',l=>delete l.earnings[0].benefitKind],
 ['other benefit',l=>{l.earnings[0].benefitKind=l.insurance[0].benefitKind='gyed';}],
 ['missing benefit base',l=>l.earnings[0].contributionBase=null],
 ['unmatched wage',l=>l.earnings[1].start='2000-04-02'],
 ['overlapping wage',l=>l.earnings[1].start='2000-03-30'],
 ['above ceiling',l=>l.earnings[1].regular=2000000],
 ['unreported wage',l=>l.earnings.splice(1,1)],
 ['additional bonus',l=>l.earnings[1].bonus=1000],
])test(`historical GYES refuses ${name}`,()=>{const l=historicalGyesCareer();mutate(l);withheld(get(l),'unresolved-years');});

// Historical benefit exclusion-only cases: fictional dates and amounts.
function benefitOnlyHistory(insuranceRows,earnings) {
  const l=career([...earnings,...career().earnings],{insurance:[...insuranceRows,...career().insurance]});
  l.serviceStatements[0].start=insuranceRows.map(i=>i.start).sort()[0];
  return l;
}
function oldBenefit(y,kind,overrides={}) {
  return wage(y,{serial:101,category:'conditional-benefit',benefitKind:kind,regular:null,contributionBase:20000,...overrides});
}
function benefitInsurance(w,overrides={}) {
  return insurance(w,{category:'conditional-benefit',benefitKind:w.benefitKind,...overrides});
}
function unemploymentHistory() {
  const a=oldBenefit(1990,'unemploymentAllowance',{start:'1990-09-01',end:'1991-04-30'});
  const b=oldBenefit(1991,'unemploymentAllowance',{serial:102,start:'1991-05-01',end:'1991-12-31'});
  const c=oldBenefit(1992,'unemploymentAllowance',{serial:103,end:'1992-03-31'});
  return benefitOnlyHistory([a,b,c].map(w=>benefitInsurance(w)),[{...a,start:'1991-01-01'},b]);
}
test('historical unemployment: cross-year recognition, split amounts and absent benefit earnings',()=>{
  const r=get(unemploymentHistory()),before=structuredClone(r),p=prepareSimplifiedPdf(r),e=estimatePdfComparison(r);
  assert.equal(p.status,'prepared');assert.equal(p.input.earnings.length,20);assert.equal(p.input.serviceDays,7305+122+365+91);
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  for(const [y,n,g,missing] of [[1990,122,0,true],[1991,365,40000,undefined],[1992,91,0,true]]) {
    const a=year(p,y);assert.equal(a.status,'benefit-baseline');assert.equal(a.trace.days,n);assert.equal(a.trace.gross,g);assert.equal(a.trace.reportedBaseIncomplete,missing);assert.equal(a.trace.exclusionOnly,true);
  }
  assert.ok(p.assumptions.includes('historical-benefit-only-exclusion'));assert.ok(!p.assumptions.includes('isolated-benefit'));
  assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7305);assert.equal(e.result.detailed.status,'favourable-unavailable');assert.deepEqual(r,before);
});
test('1997 disjoint GYED service and GYES service with contained benefit earnings',()=>{
  const a=oldBenefit(1997,'gyed',{end:'1997-02-28'}),b=oldBenefit(1997,'gyes',{serial:102,start:'1997-03-01'});
  const p=prepareSimplifiedPdf(get(benefitOnlyHistory([a,b].map(w=>benefitInsurance(w)),[{...b,end:'1997-10-31'}])));
  assert.equal(p.status,'prepared');const t=year(p,1997).trace;assert.deepEqual(t.kinds,['gyed','gyes']);assert.equal(t.days,365);assert.equal(t.reportedBaseIncomplete,true);
});
for(const y of [1998,1999,2000])test(`GYES earnings exactly explain full employment without wages in ${y}`,()=>{
  const b=oldBenefit(y,'gyes');const p=prepareSimplifiedPdf(get(benefitOnlyHistory([insurance(b)],[b])));
  assert.equal(p.status,'prepared');assert.equal(year(p,y).trace.days,days(b.start,b.end));assert.equal(p.input.earnings.length,20);
});
for(const [label,mutate] of [
 ['unknown subtype',l=>delete l.insurance[0].benefitKind],
 ['contradictory subtype',l=>l.earnings[0].benefitKind='gyes'],
 ['other wages',l=>l.earnings.push(wage(1991,{serial:999,regular:10000}))],
 ['partial service',l=>{l.insurance[0].recognisedDays--;l.serviceStatements[0].days--;}],
 ['duplicate payment',l=>l.earnings.push({...l.earnings[0],serial:999})],
 ['non-benefit earnings field',l=>l.earnings[0].regular=100],
 ['conflicting regime',l=>l.earnings[0].ekhoEvidence=true],
 ['cross-year payment',l=>l.earnings[0].start='1990-12-31'],
])test(`historical unemployment guard refuses ${label}`,()=>{const l=unemploymentHistory();mutate(l);withheld(get(l),'unresolved-years');});
test('employment with incomplete benefit coverage remains blocked',()=>{
  const b=oldBenefit(1999,'gyes');withheld(get(benefitOnlyHistory([insurance(b)],[{...b,end:'1999-12-30'}])),'unresolved-years');
});
test('employment without any earnings is still not presumed benefit-only',()=>{
  const b=oldBenefit(1999,'gyes');withheld(get(benefitOnlyHistory([insurance(b)],[])),'unresolved-years');
});
for(const y of [1989,1993,2024])test(`historical unemployment label outside scope ${y} stays blocked`,()=>{
  const b=oldBenefit(y,'unemploymentAllowance');withheld(get(benefitOnlyHistory([benefitInsurance(b)],[b])),'unresolved-years');
});
for(const y of [1994,1995,1996])test(`partial sole proprietor period ${y}: daily and monthly guard`,()=>{
  const opts={category:'self-employed',start:`${y}-02-02`,end:`${y}-02-20`,contributionBase:47500};
  const p=prepareSimplifiedPdf(cappedBaseReview(y,opts));assert.equal(p.status,'prepared');const a=year(p,y);
  assert.equal(a.row.days,19);assert.equal(a.row.regular,47500);assert.equal(a.trace.earlyCeiling.amount,47500);
  withheld(cappedBaseReview(y,{...opts,contributionBase:47501}),'unresolved-years');
});
test('partial sole proprietor with a full 31-day month retains tighter monthly ceiling',()=>{
  const opts={category:'self-employed',start:'1995-01-01',end:'1995-02-10',contributionBase:100000};
  assert.equal(prepareSimplifiedPdf(cappedBaseReview(1995,opts)).status,'prepared');
  withheld(cappedBaseReview(1995,{...opts,contributionBase:100001}),'unresolved-years');
});

// Phase 105: wholly absent historical wages, confirmed scenario only.
function missingWageHistory() {
  const i=insurance(wage(1994,{serial:101,start:'1994-04-15',end:'1995-02-10'}));
  return benefitOnlyHistory([i],[]);
}
test('missing historical wages stay blocked by default and require per-year confirmation',()=>{
  const r=get(missingWageHistory()),before=structuredClone(r);
  withheld(r,'unresolved-years');
  const one=prepareSimplifiedPdf(r,[1994]);assert.equal(one.status,'unavailable');
  assert.equal(year(one,1994).status,'missing-earnings-scenario');assert.equal(year(one,1995).status,'unavailable');
  const p=prepareSimplifiedPdf(r,[1994,1995]);assert.equal(p.status,'prepared');
  assert.equal(year(p,1994).recognisedDays,261);assert.equal(year(p,1995).recognisedDays,41);
  assert.equal(p.input.serviceDays,7607);assert.equal(p.input.amountServiceDays,7607);
  assert.deepEqual(p.input.earnings,prepareSimplifiedPdf(normal()).input.earnings);
  assert.ok(p.assumptions.includes('confirmed-missing-earnings-scenario'));
  const e=estimateSimplifiedPdf(r,[1994,1995]);assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7305);
  assert.equal(e.result.detailed.status,'not-prepared');assert.deepEqual(r,before);withheld(r,'unresolved-years');
});
for(const [label,modify] of [
 ['unknown benefit',l=>l.insurance[0].category='conditional-benefit'],
 ['partial recognition',l=>{l.insurance[0].recognisedDays--;l.serviceStatements[0].days--;}],
 ['reported earnings',l=>l.earnings.push(wage(1994,{serial:101,start:'1994-05-01',end:'1994-05-31',regular:10000}))],
 ['special regime',l=>l.insurance[0].ekhoEvidence=true],
 ['other unresolved year',l=>l.earnings.at(-1).regular=null],
 ['structural issue',l=>l.issues.push({page:1,code:'invalid-row'})],
])test(`confirmed missing wages cannot bypass ${label}`,()=>{
 const l=missingWageHistory();modify(l);const e=estimateSimplifiedPdf(get(l),[1994,1995,2025]);assert.equal(e.status,'unavailable');assert.ok(!('result' in e));
});
test('missing wages scenario cannot bypass half coverage',()=>{
 const missing=Array.from({length:9},(_,i)=>insurance(wage(1988+i,{serial:101+i})));
 const actual=Array.from({length:6},(_,i)=>wage(2010+i));
 const l=career(actual,{insurance:[...missing,...actual.map(w=>insurance(w))]});
 l.serviceStatements[0].start='1988-01-01';l.serviceStatements[0].end='2015-12-31';
 const p=prepareSimplifiedPdf(get(l),missing.map(i=>Number(i.start.slice(0,4))));
 assert.equal(p.status,'unavailable');assert.ok(p.blockers.includes('insufficient-coverage'));
});

test('broad unemployment service label supports exclusion without asserting the allowance subtype',()=>{
 const l=unemploymentHistory();l.insurance[0].benefitKind='historicalUnemploymentBenefit';
 const r=get(l),before=structuredClone(r),p=prepareSimplifiedPdf(r),e=estimatePdfComparison(r);
 assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305+122+365+91);assert.equal(p.input.amountServiceDays,p.input.serviceDays);
 const a=year(p,1990).trace,b=year(p,1991).trace;
 assert.equal(a.kind,'historicalUnemploymentBenefit');assert.equal(a.days,122);assert.equal(a.reportedBaseIncomplete,true);assert.equal(a.exclusionOnly,true);
 assert.deepEqual(b.kinds,['historicalUnemploymentBenefit','unemploymentAllowance']);assert.equal(b.gross,40000);assert.equal(b.days,365);assert.equal(b.exclusionOnly,true);
 assert.equal(e.status,'calculated');assert.equal(e.result.simplified.days,7305);assert.equal(e.result.detailed.status,'favourable-unavailable');assert.deepEqual(r,before);
});
for(const [label,mutate] of [
 ['unknown payment subtype',l=>l.earnings[0].benefitKind='historicalUnemploymentBenefit'],
 ['conflicting payment subtype',l=>l.earnings[0].benefitKind='gyes'],
 ['ordinary earnings',l=>l.earnings[0].regular=100],
 ['unexplained service deficit',l=>{l.insurance[0].recognisedDays--;l.serviceStatements[0].days--;}],
 ['overlapping payment',l=>l.earnings.push({...l.earnings[0],serial:999})],
])test(`broad unemployment exclusion rejects ${label}`,()=>{const l=unemploymentHistory();l.insurance[0].benefitKind='historicalUnemploymentBenefit';mutate(l);withheld(get(l),'unresolved-years');});
for(const y of [1989,1993,2024])test(`broad unemployment service label stays unresolved outside window ${y}`,()=>{
 const b=oldBenefit(y,'historicalUnemploymentBenefit');withheld(get(benefitOnlyHistory([benefitInsurance(b)],[])),'unresolved-years');
});

// Phase 107: independently invented, sequential 1996 records. The shorter
// JEL earnings interval must not silently resolve the uncovered insurance.
function sequentialHistory() {
 const salary=wage(1996,{serial:71,category:'mixed-insured',start:'1996-02-01',end:'1996-03-31',regular:90000,bonus:10000});
 const jel=wage(1996,{serial:72,category:'primary-company-member',start:'1996-08-01',end:'1996-10-31',regular:null,contributionBase:180000});
 const l=career();l.earnings.push(salary,jel);
 l.insurance.push(insurance(salary,{category:'mixed-insured'}),insurance(jel,{category:'company-member',start:'1996-07-01',end:'1996-11-30',recognisedDays:153}));
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
 l.serviceStatements=[{start:'1996-02-01',end:'2025-12-31',years:Math.floor(total/365),days:total%365}];return l;
}
test('1996 sequential scenario requires explicit selection and preserves all reported amounts and recognised service',()=>{
 const r=get(sequentialHistory()),copy=structuredClone(r);
 withheld(r,'unresolved-years');
 const p=prepareSimplifiedPdf(r,[1996]),entry=year(p,1996);
 assert.equal(p.status,'prepared');assert.equal(entry.status,'sequential-1996-scenario');
 assert.deepEqual(entry.row,{year:1996,regular:270000,bonus:10000,exempt:0,days:152,capAlreadyApplied:true});
 assert.deepEqual(entry.trace,{salary:90000,bonus:10000,reportedBase:180000,salaryDays:60,baseDays:92,recognisedDays:213,uncoveredDays:61,dailyLimit:2500});
 assert.equal(p.input.serviceDays,7518);assert.equal(p.input.amountServiceDays,7518);
 assert.ok(p.assumptions.includes('confirmed-sequential-1996-scenario'));
 assert.equal(estimateSimplifiedPdf(r,[1996]).status,'calculated');assert.equal(estimatePdfComparison(r).status,'unavailable');assert.deepEqual(r,copy);
});
test('1996 scenario works alongside separately confirmed missing wages',()=>{
 const l=sequentialHistory();const missing=insurance(wage(1994,{serial:73}));l.insurance.push(missing);
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{start:'1994-01-01',years:Math.floor(total/365),days:total%365});
 const r=get(l);assert.equal(prepareSimplifiedPdf(r,[1996]).status,'unavailable');
 const p=prepareSimplifiedPdf(r,[1994,1996]);assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7883);assert.equal(p.input.earnings.reduce((n,w)=>n+w.days,0),7457);
});
test('1996 scenario accepts exact JEL interval without adding gap days',()=>{
 const l=sequentialHistory(),w=l.earnings.at(-1),i=l.insurance.at(-1);Object.assign(i,{start:w.start,end:w.end,recognisedDays:92});
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
 const p=prepareSimplifiedPdf(get(l),[1996]);assert.equal(p.status,'prepared');assert.equal(year(p,1996).trace.uncoveredDays,0);
});
for(const [label,modify] of [
 ['salary above own ceiling',l=>l.earnings.at(-2).regular=150001],
 ['base above own ceiling',l=>l.earnings.at(-1).contributionBase=230001],
 ['additional earnings',l=>l.earnings.push({...l.earnings.at(-1),serial:999})],
 ['unmatched JENYI dates',l=>l.earnings.at(-2).start='1996-02-02'],
 ['JEL outside recognised interval',l=>l.earnings.at(-1).end='1996-12-01'],
 ['mixed money fields',l=>l.earnings.at(-1).regular=100],
 ['unpaid days',l=>l.earnings.at(-1).unpaidDays=1],
 ['special regime',l=>l.earnings.at(-1).ekhoEvidence=true],
 ['overlapping insurance',l=>l.insurance.at(-1).start='1996-03-01'],
 ['unresolved other year',l=>l.earnings[0].regular=null],
 ['structural issue',l=>l.issues.push({page:1,code:'invalid-row'})],
])test(`1996 sequential scenario refuses ${label}`,()=>{
 const l=sequentialHistory();modify(l);const e=estimateSimplifiedPdf(get(l),[1996]);assert.equal(e.status,'unavailable');assert.ok(!('result' in e));
});

// Phase 108: independent synthetic full-year service with GYES around wages,
// and an additional mandate wholly inside the paid wage interval.
function mixed1998History() {
 const g1=wage(1998,{serial:81,category:'conditional-benefit',benefitKind:'gyes',start:'1998-01-01',end:'1998-04-30',regular:null,contributionBase:60000,paidPensionContribution:4200});
 const w=wage(1998,{serial:82,start:'1998-05-01',end:'1998-09-30',regular:300000,paidPensionContribution:21000});
 const m=wage(1998,{serial:83,category:'contractor',start:'1998-07-01',end:'1998-07-05',regular:null,contributionBase:80000,paidPensionContribution:5600});
 const g2=wage(1998,{serial:84,category:'conditional-benefit',benefitKind:'gyes',start:'1998-10-01',end:'1998-12-31',regular:null,contributionBase:45000,paidPensionContribution:3150});
 const l=career();l.earnings.push(g1,w,m,g2);l.insurance.push(insurance(wage(1998,{serial:81})));
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);l.serviceStatements=[{start:'1998-01-01',end:'2025-12-31',years:Math.floor(total/365),days:total%365}];return l;
}
test('1998 scenario uses contained mandate and one combined ceiling, with no added divisor',()=>{
 const r=get(mixed1998History()),before=structuredClone(r);withheld(r,'unresolved-years');
 const p=prepareSimplifiedPdf(r,[1998]),e=year(p,1998);assert.equal(p.status,'prepared');assert.equal(e.status,'mixed-1998-scenario');
 assert.deepEqual(e.row,{year:1998,regular:380000,bonus:0,exempt:0,days:153,capAlreadyApplied:true});
 assert.deepEqual(e.trace,{salary:300000,mandateBase:80000,benefitBase:105000,benefitDays:212,mandateDays:5,recognisedDays:365,dailyLimit:4290,combinedLimit:656370,excludedByCeiling:0});
 assert.equal(p.input.serviceDays,7670);assert.equal(p.input.amountServiceDays,7670);assert.ok(p.assumptions.includes('confirmed-mixed-1998-scenario'));
 assert.equal(estimateSimplifiedPdf(r,[1998]).status,'calculated');assert.equal(estimatePdfComparison(r).status,'unavailable');assert.deepEqual(r,before);
});
for(const [base,excluded] of [[356370,0],[356371,1],[500000,143630]])test(`1998 conditional aggregate cap for base ${base}`,()=>{
 const l=mixed1998History();l.earnings.at(-2).contributionBase=base;const p=prepareSimplifiedPdf(get(l),[1998]);assert.equal(p.status,'prepared');
 assert.equal(year(p,1998).row.regular,656370);assert.equal(year(p,1998).trace.excludedByCeiling,excluded);
});
test('1998 scenario combines with the two earlier independent confirmations',()=>{
 const l=sequentialHistory(),mix=mixed1998History();l.earnings.push(...mix.earnings.slice(-4));l.insurance.push(mix.insurance.at(-1),insurance(wage(1994,{serial:99})));
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{start:'1994-01-01',years:Math.floor(total/365),days:total%365});
 const r=get(l);for(const selected of [[1994,1996],[1994,1998],[1996,1998]])assert.equal(estimateSimplifiedPdf(r,selected).status,'unavailable');
 const p=prepareSimplifiedPdf(r,[1994,1996,1998]);assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,8248);assert.equal(p.input.earnings.reduce((n,w)=>n+w.days,0),7610);assert.equal(estimateSimplifiedPdf(r,[1994,1996,1998]).status,'calculated');
});
for(const [label,modify] of [
 ['gap',l=>l.earnings.at(-1).start='1998-10-02'],
 ['benefit overlap',l=>l.earnings.at(-1).start='1998-09-30'],
 ['mandate outside wages',l=>l.earnings.at(-2).start='1998-04-30'],
 ['unknown benefit',l=>delete l.earnings.at(-1).benefitKind],
 ['missing mandate contribution evidence',l=>l.earnings.at(-2).paidPensionContribution=null],
 ['mixed money fields',l=>l.earnings.at(-2).regular=100],
 ['bonus',l=>l.earnings.at(-3).bonus=100],
 ['special regime',l=>l.earnings.at(-2).ekhoEvidence=true],
 ['additional earnings',l=>l.earnings.push({...l.earnings.at(-2),serial:999})],
 ['partial recognition',l=>{l.insurance.at(-1).recognisedDays--;l.serviceStatements[0].years--;l.serviceStatements[0].days=364;}],
 ['another unresolved year',l=>l.earnings[0].regular=null],
 ['structural issue',l=>l.issues.push({page:1,code:'invalid-row'})],
])test(`1998 scenario refuses ${label}`,()=>{const l=mixed1998History();modify(l);const e=estimateSimplifiedPdf(get(l),[1998]);assert.equal(e.status,'unavailable');assert.ok(!('result' in e));});

test('1998 probe discloses only availability and combined cap comparison',()=>{
 const l=mixed1998History();const probe=()=>year(blockedYearProbe(get(l)),1998);
 assert.equal(probe().mixed1998ScenarioAvailable,true);assert.equal(probe().mixed1998CombinedWithinLimit,true);
 l.earnings.at(-2).contributionBase=500000;assert.equal(probe().mixed1998CombinedWithinLimit,false);
 l.earnings.at(-1).start='1998-10-02';assert.equal(probe().mixed1998ScenarioAvailable,false);assert.equal(probe().mixed1998CombinedWithinLimit,undefined);
});

// Phase 109: read-only audit of the exact simplified inputs, never a new scenario.
test('local audit withholds inputs for an unavailable result',()=>{
 assert.equal(baselineAuditRows(estimatePdfComparison(get(mixed1998History()))),undefined);
});
test('local audit follows confirmed rows and sums to the calculated divisor and valorised earnings',()=>{
 const l=sequentialHistory(),mix=mixed1998History();l.earnings.push(...mix.earnings.slice(-4));l.insurance.push(mix.insurance.at(-1),insurance(wage(1994,{serial:99})));
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{start:'1994-01-01',years:Math.floor(total/365),days:total%365});
 const r=get(l),selected=[1994,1996,1998],p=prepareSimplifiedPdf(r,selected),e=estimateSimplifiedPdf(r,selected),before=structuredClone(e),rows=baselineAuditRows(e);
 assert.deepEqual(rows.map(({year,regular,bonus,exempt,days})=>({year,regular,bonus,exempt,days})),p.input.earnings.map(({year,regular,bonus,exempt,days})=>({year,regular,bonus,exempt,days})));
 assert.ok(!rows.some(row=>row.year===1994));assert.equal(rows.find(row=>row.year===1998).regular,380000);assert.equal(rows.find(row=>row.year===1996).bonus,10000);
 assert.equal(rows.reduce((n,row)=>n+row.days,0),e.result.simplified.days);assert.equal(rows.reduce((n,row)=>n+row.valorised,0),e.result.simplified.total);assert.deepEqual(e,before);
});

// Phase 110: local private console expression must mirror the prepared baseline.
function privateFillRows(fill) {
  // Capture literal arguments without running the DOM helper.
  const args=fill.snippet.slice(fill.snippet.lastIndexOf('})([')+2);
  return vm.runInNewContext(`((...args)=>JSON.stringify(args))${args}`);
}
test('private MÁK expression exports exact prepared inputs, not net or valorised earnings',()=>{
 const l=sequentialHistory(),mix=mixed1998History();l.earnings.push(...mix.earnings.slice(-4));l.insurance.push(mix.insurance.at(-1),insurance(wage(1994,{serial:99})));
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{start:'1994-01-01',years:Math.floor(total/365),days:total%365});
 const r=get(l),selected=[1994,1996,1998],before=structuredClone(r),p=prepareSimplifiedPdf(r,selected),e=estimateSimplifiedPdf(r,selected),fill=privateMakFill(r,selected);
 const [rows,end,years,privateInput]=JSON.parse(privateFillRows(fill));
 assert.deepEqual(rows,p.input.earnings.map(({year,regular,bonus,exempt,days})=>({period:`${year}-01-01`,regular,bonus,exempt,days})));
 assert.equal(end,'2026-11-30');assert.equal(years,e.result.simplified.serviceYears);assert.equal(privateInput,true);assert.equal(fill.final,e.result.simplified.final);assert.equal(fill.days,e.result.simplified.days);
 assert.ok(!rows.some(row=>row.period==='1994-01-01'));assert.deepEqual(r,before);
 for(const c of [[],[1994,1996],[1994,1996,1998,1998],[1994,1996,1998,2001]])assert.throws(()=>privateMakFill(r,c));
});
test('private MÁK expression supports normal prepared careers and rejects unrelated confirmations',()=>{
 const r=normal(),fill=privateMakFill(r);assert.equal(fill.final,274490);assert.equal(fill.years,20);assert.equal(fill.days,7305);
 assert.throws(()=>privateMakFill(r,[1996]),/Unmatched confirmation/);
});
test('private MÁK expression refuses to invent the two 1992 form periods',()=>{
 const r=get(earlyJenyi1992());assert.equal(prepareSimplifiedPdf(r).status,'prepared');
 assert.throws(()=>privateMakFill(r),/Annual input not representable/);
});

// Phase 112: independently invented conditional histories. No private inputs.
function conditionalComparisonHistory(refine=false) {
 const l=sequentialHistory(),mix=mixed1998History();
 l.earnings.push(...mix.earnings.slice(-4));l.insurance.push(mix.insurance.at(-1),insurance(wage(1994,{serial:99})));
 if(refine) {
   const w=l.earnings.find(w=>w.start==='2019-01-01');Object.assign(w,{category:'contractor',regular:null,contributionBase:894000});l.insurance.find(i=>i.start===w.start).category='contractor';
 }
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{start:'1994-01-01',years:Math.floor(total/365),days:total%365});return l;
}
const conditionalSelection=[1994,1996,1998];
test('conditional comparison with a JEL refinement retains the whole simplified result',()=>{
 const r=get(conditionalComparisonHistory()),before=structuredClone(r),p=prepareSimplifiedPdf(r,conditionalSelection),e=estimatePdfComparison(r,conditionalSelection),b=estimateSimplifiedPdf(r,conditionalSelection);
 assert.equal(e.status,'calculated');assert.deepEqual(e.result.simplified,b.result.simplified);assert.deepEqual(e.years,b.years);assert.deepEqual(e.assumptions,b.assumptions);
 const d=e.result.detailed;assert.equal(d.status,'conditional-calculated');assert.ok(d.difference>0);assert.deepEqual(d.deferredBenefitYears,[1998]);
 assert.equal(d.years.length,p.input.earnings.length);assert.deepEqual(d.years.filter(y=>y.status==='estimated').map(y=>y.year),[1996,1998]);assert.ok(!d.years.some(y=>y.year===1994));assert.match(year(d,1996).reason,/JEL/);assert.match(year(d,1998).reason,/GYES/);assert.deepEqual(r,before);
});
test('conditional comparison applies supported mandate netting and keeps common service and earnings days',()=>{
 const r=get(conditionalComparisonHistory(true)),before=structuredClone(r),p=prepareSimplifiedPdf(r,conditionalSelection),e=estimatePdfComparison(r,conditionalSelection),b=estimateSimplifiedPdf(r,conditionalSelection),d=e.result.detailed;
 assert.equal(d.status,'conditional-calculated');assert.deepEqual(e.result.simplified,b.result.simplified);assert.deepEqual(baselineAuditRows(e),baselineAuditRows(b));
 assert.deepEqual(e.years,b.years);assert.deepEqual(e.assumptions,b.assumptions);assert.equal(p.input.serviceDays-p.input.amountServiceDays,182);
 assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);assert.equal(d.calculation.percent,b.result.simplified.percent);
 assert.equal(year(d,2019).row.assumedMandateBase,894000);assert.equal(d.years.filter(y=>y.status==='estimated').length,3);assert.equal(d.calculation.annual.find(a=>a.year===2019).assumedMandateContribution.rate,17);
 assert.equal(d.difference,d.calculation.final-b.result.simplified.final);assert.ok(d.difference>0);
 const fill=privateMakFill(r,conditionalSelection);assert.equal(fill.final,e.result.simplified.final);assert.equal(fill.days,e.result.simplified.days);assert.deepEqual(r,before);
});
test('conditional comparison defers all favourable years including missing historical bases and the mixed 1998 row',()=>{
 const l=conditionalComparisonHistory(true),u=unemploymentHistory(),h=historicalGyesCareer(2000),modern=gyesCareer();
 l.earnings.push(...u.earnings.filter(w=>w.start<'2006'),...h.earnings.slice(0,2));l.insurance.push(...u.insurance.filter(w=>w.start<'2006'),...h.insurance.slice(0,2));
 Object.assign(l.earnings.find(w=>w.start==='2024-01-01'),modern.earnings.find(w=>w.start==='2024-01-01'));Object.assign(l.insurance.find(w=>w.start==='2024-01-01'),modern.insurance.find(w=>w.start==='2024-01-01'));
 for(const records of [l.insurance,l.earnings])records.forEach((row,i)=>row.serial=i+1);
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{start:'1990-09-01',years:Math.floor(total/365),days:total%365});
 const r=get(l),p=prepareSimplifiedPdf(r,conditionalSelection),e=estimatePdfComparison(r,conditionalSelection),b=estimateSimplifiedPdf(r,conditionalSelection);
 assert.equal(p.status,'prepared',JSON.stringify({blockers:p.blockers,issues:r.serviceIssues,years:p.years.filter(y=>y.status==='unavailable')}));const d=e.result.detailed;assert.equal(d.status,'conditional-calculated');assert.deepEqual(d.deferredBenefitYears,[1990,1991,1992,1998,2000,2024]);assert.equal(year(p,1990).trace.reportedBaseIncomplete,true);
 assert.deepEqual(e.result.simplified,b.result.simplified);assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);assert.equal(d.years.length,p.input.earnings.length);assert.ok(!d.years.some(y=>[1990,1991,1992,2024].includes(y.year)));assert.equal(year(d,2019).status,'estimated');assert.equal(year(d,2000).status,'simplified');
 const bound=d.benefitUpperBound;assert.deepEqual(bound.annual.map(a=>a.year),d.deferredBenefitYears);
 assert.equal(bound.annual[0].bound,null);assert.equal(bound.annual[2].bound,null);assert.equal(bound.all,null);
 assert.equal(bound.annual[1].grossUpper,40000);assert.ok(bound.annual[1].bound);
 assert.deepEqual(bound.unresolved.years,bound.annual.filter(a=>a.bound===null).map(a=>a.year));
 assert.ok(bound.annual[0].grossThreshold>0);assert.ok(bound.knownOnly);
 assert.equal(bound.unresolved.additionalDays,bound.annual.filter(a=>a.bound===null).reduce((n,a)=>n+a.additionalDays,0));
 const [unemployment,childcare]=bound.familyScenarios;
 assert.equal(unemployment.family,'unemployment');assert.deepEqual(unemployment.years,[1990,1991,1992]);
 assert.equal(childcare.family,'childcare');assert.deepEqual(childcare.years,[1998,2000,2024]);
 assert.equal(unemployment.grossSingleMissing,null);assert.equal(unemployment.contribution,null);
 assert.ok(childcare.contribution);assert.ok(childcare.contribution.all.monthlyUpper<childcare.gross.all.monthlyUpper);
});
test('conditional comparison does not bypass unconfirmed or unrelated unresolved years',()=>{
 const r=get(conditionalComparisonHistory(true));for(const selected of [[],[1994,1996],[1994,1998],[1996,1998],[1989]])assert.deepEqual(estimatePdfComparison(r,selected),estimateSimplifiedPdf(r,selected));
 const l=conditionalComparisonHistory(true);l.earnings[0].regular=null;const invalid=get(l);assert.equal(estimatePdfComparison(invalid,conditionalSelection).status,'unavailable');
});
test('unused confirmation alone never changes a normal detailed result or marks it conditional',()=>{
 const r=get(baseCareer(2019,'contractor'));assert.deepEqual(estimatePdfComparison(r,[1996]),estimatePdfComparison(r));
 const g=get(gyesCareer());assert.deepEqual(estimatePdfComparison(g,[1996]),estimatePdfComparison(g));
});
test('conditional baseline engine failure withholds both results',()=>{
 const r=get(conditionalComparisonHistory(true));year(r,2016).candidate.regular=-1;
 const e=estimatePdfComparison(r,conditionalSelection);assert.equal(e.status,'unavailable');assert.deepEqual(e.blockers,['engine-rejected']);assert.ok(!('result' in e));
});

test('failed conditional detailed refinement retains the exact baseline and reports no detailed amount',()=>{
 const r=get(conditionalComparisonHistory(true)),p=prepareSimplifiedPdf(r,conditionalSelection),before=structuredClone(p),b=estimateSimplifiedPdf(r,conditionalSelection);
 const plan=prepareDetailedPlan(p.years,true,true).map(y=>y.year===2019?{...y,row:{...y.row,assumedMandateBase:y.row.regular+1}}:y);
 const e=calculatePreparedOrdinaryPdf(p,plan);assert.equal(e.status,'calculated');assert.deepEqual(e.result.simplified,b.result.simplified);assert.equal(e.result.detailed.status,'unavailable');assert.equal(year(e.result.detailed,2019).status,'unavailable');assert.ok(!('calculation' in e.result.detailed));assert.deepEqual(p,before);
});

// Phase 113: historical standard entrepreneur rate, not reviewed payments.
for(const [start,end,enabled] of [['1995-03-01','1995-03-31',false],['1995-03-31','1995-04-30',false],['1995-04-01','1995-04-30',true],['1995-04-12','1995-06-18',true],['1995-12-01','1995-12-31',true]])test(`1995 sole proprietor detailed window ${start}–${end}`,()=>{
 const r=cappedBaseReview(1995,{category:'self-employed',start,end,contributionBase:30000}),p=prepareSimplifiedPdf(r),b=estimateSimplifiedPdf(r),e=estimatePdfComparison(r);
 assert.equal(p.status,'prepared');assert.deepEqual(e.result.simplified,b.result.simplified);
 assert.equal(e.result.detailed.status,enabled?'calculated':'not-prepared');
 if(enabled){const a=e.result.detailed.calculation.annual.find(a=>a.year===1995);assert.deepEqual(a.assumedEarlyEntrepreneurContribution,{gross:30000,rate:10,afterContributions:27000,contributions:3000});assert.equal(a.eligibleGross,30000);assert.equal(a.days,days(start,end));assert.equal(year(e.result.detailed,1995).row.ordinaryInsuredIncome,undefined);}
});
test('1996 sequential JEL refinement leaves employee earnings and bonus at baseline rate',()=>{
 const r=get(sequentialHistory()),p=prepareSimplifiedPdf(r,[1996]),b=estimateSimplifiedPdf(r,[1996]),e=estimatePdfComparison(r,[1996]);
 const d=e.result.detailed,a=d.calculation.annual.find(a=>a.year===1996),old=b.result.simplified.annual.find(a=>a.year===1996);
 assert.deepEqual(e.result.simplified,b.result.simplified);assert.equal(d.status,'conditional-calculated');
 assert.deepEqual(a.assumedEarlyEntrepreneurContribution,{gross:180000,rate:10,afterContributions:162000,contributions:18000});
 assert.equal(a.regularAfterContributions,79650+162000);assert.equal(a.regularAfterContributions-old.regularAfterContributions,2700);assert.equal(a.bonusAfterContributions,8850);assert.equal(a.eligibleGross,280000);assert.equal(a.days,152);assert.equal(a.net,171835);
 assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);assert.equal(year(p,1996).trace.uncoveredDays,61);
});
test('early entrepreneur assumed engine agrees with independently reviewed arithmetic for a synthetic 1996 split',()=>{
 const base={year:1996,regular:270000,bonus:10000,exempt:0,days:152,capAlreadyApplied:true};
 const a=netEarnings({...base,assumedEarlyEntrepreneurBase:180000});
 const b=netEarnings({...base,regular:90000,ordinaryInsuredIncome:{kind:'primary-company-member',paymentFrom:'1996-08-01',paymentTo:'1996-10-31',gross:180000,regimeConfirmed:true}});
 for(const field of ['eligibleGross','regularAfterContributions','bonusAfterContributions','annualised','tax','net','valorised','days'])assert.equal(a[field],b[field]);
});
for(const [label,extra] of [['unsupported year',{year:1994}],['zero',{assumedEarlyEntrepreneurBase:0}],['larger than regular',{assumedEarlyEntrepreneurBase:270001}],['fraction',{assumedEarlyEntrepreneurBase:10.1}],['unresolved cap',{capAlreadyApplied:undefined}],['separate cap days',{capDays:153}],['clipped base',{regular:500000}],['1995 mixed',{year:1995}],['other assumption',{assumedMandateBase:100}],['reviewed component',{ordinaryInsuredIncome:{kind:'primary-company-member',paymentFrom:'1996-01-01',paymentTo:'1996-02-01',gross:100,regimeConfirmed:true}}]])test(`early entrepreneur assumed engine rejects ${label}`,()=>{
 assert.throws(()=>netEarnings({year:1996,regular:270000,bonus:10000,exempt:0,days:152,capAlreadyApplied:true,assumedEarlyEntrepreneurBase:180000,...extra}),RangeError);
});
test('assumed entrepreneur cannot enter simplified calculation',()=>{
 const p=prepareSimplifiedPdf(get(sequentialHistory()),[1996]);
 assert.throws(()=>calculateEstimates({...p.input,earnings:p.input.earnings.map(row=>row.year===1996?{...row,assumedEarlyEntrepreneurBase:180000}:row)}),/Simplified baseline/);
});
test('conditional missing earnings alone still has identical results when no refinement applies',()=>{
 const r=get(missingWageHistory()),p=prepareSimplifiedPdf(r,[1994,1995]),e=estimatePdfComparison(r,[1994,1995]);
 assert.equal(p.status,'prepared');assert.equal(e.result.detailed.status,'conditional-calculated');assert.deepEqual(e.result.detailed.calculation,e.result.simplified);assert.equal(e.result.detailed.difference,0);
});
test('1995 sole proprietor and sequential 1996 JEL coexist with the three conditional confirmations',()=>{
 const l=conditionalComparisonHistory(),w=wage(1995,{serial:123,category:'self-employed',start:'1995-05-10',end:'1995-07-14',regular:null,contributionBase:100000});
 l.earnings.push(w);l.insurance.push(insurance(w,{category:'self-employed'}));
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
 const r=get(l),copy=structuredClone(r),p=prepareSimplifiedPdf(r,conditionalSelection),e=estimatePdfComparison(r,conditionalSelection),b=estimateSimplifiedPdf(r,conditionalSelection),d=e.result.detailed;
 assert.equal(p.status,'prepared');assert.equal(d.status,'conditional-calculated');assert.deepEqual(e.result.simplified,b.result.simplified);
 assert.deepEqual(d.years.filter(y=>y.status==='estimated').map(y=>y.year),[1995,1996,1998]);assert.deepEqual(d.deferredBenefitYears,[1998]);
 assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);assert.ok(d.difference>0);
 const fill=privateMakFill(r,conditionalSelection);assert.equal(fill.final,b.result.simplified.final);assert.equal(fill.days,b.result.simplified.days);assert.deepEqual(r,copy);
});

// Phase 114: standard 1998 mandate deduction; no inference of working hours.
test('1998 detailed mandate refinement leaves wages and the simplified export unchanged',()=>{
 const r=get(mixed1998History()),before=structuredClone(r),p=prepareSimplifiedPdf(r,[1998]),b=estimateSimplifiedPdf(r,[1998]),e=estimatePdfComparison(r,[1998]),d=e.result.detailed;
 assert.equal(d.status,'conditional-calculated');assert.deepEqual(e.result.simplified,b.result.simplified);assert.deepEqual(e.years,b.years);assert.deepEqual(e.assumptions,b.assumptions);
 const a=d.calculation.annual.find(a=>a.year===1998),old=b.result.simplified.annual.find(a=>a.year===1998);
 assert.deepEqual(a.assumedMandateContribution,{gross:80000,rate:10,afterContributions:72000,contributions:8000});
 assert.equal(old.regularAfterContributions,336300);assert.equal(a.regularAfterContributions,337500);assert.equal(old.net,265689);assert.equal(a.net,266442);assert.equal(a.eligibleGross,380000);assert.equal(a.days,153);
 assert.equal(a.ceiling,old.ceiling);assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);assert.deepEqual(d.deferredBenefitYears,[1998]);
 assert.match(year(d,1998).reason,/36 órás/);assert.match(year(d,1998).reason,/munkaidő nem ismert/);assert.match(year(d,1998).reason,/7% lehetne/);
 assert.equal(year(d,1998).row.assumedMandatePeriod,'1998-standard');assert.equal(year(d,1998).row.ordinaryInsuredIncome,undefined);
 const fill=privateMakFill(r,[1998]);assert.equal(fill.final,b.result.simplified.final);assert.deepEqual(JSON.parse(privateFillRows(fill))[0],p.input.earnings.map(({year,regular,bonus,exempt,days})=>({period:`${year}-01-01`,regular,bonus,exempt,days})));assert.deepEqual(r,before);
});
for(const [base,enabled] of [[356370,true],[356371,false],[500000,false]])test(`1998 detailed cap allocation boundary ${base}`,()=>{
 const l=mixed1998History();l.earnings.at(-2).contributionBase=base;const r=get(l),b=estimateSimplifiedPdf(r,[1998]),e=estimatePdfComparison(r,[1998]),d=e.result.detailed;
 assert.equal(d.status,'conditional-calculated');assert.deepEqual(e.result.simplified,b.result.simplified);assert.equal(year(d,1998).status,enabled?'estimated':'simplified');
 const a=d.calculation.annual.find(a=>a.year===1998);assert.equal(a.eligibleGross,656370);assert.equal(a.assumedMandateContribution?.gross,enabled?base:undefined);assert.equal(a.days,153);assert.deepEqual(d.deferredBenefitYears,[1998]);
 if(!enabled){assert.deepEqual(d.calculation,b.result.simplified);assert.match(year(d,1998).reason,/megosztása/);}
});
test('1998 assumed standard engine matches existing reviewed rate arithmetic, not reviewed eligibility',()=>{
 const row={year:1998,regular:380000,bonus:0,exempt:0,days:153,capAlreadyApplied:true};
 const a=netEarnings({...row,assumedMandateBase:80000,assumedMandatePeriod:'1998-standard'});
 const b=netEarnings({...row,regular:300000,ordinaryInsuredIncome:{kind:'standard-insured-mandate',paymentFrom:'1998-07-01',paymentTo:'1998-07-05',gross:80000,regimeConfirmed:true}});
 for(const field of ['eligibleGross','regularAfterContributions','annualised','credit','tax','net','valorised','days'])assert.equal(a[field],b[field]);
});
for(const [label,extra] of [
 ['wrong year',{year:1997}],['next year',{year:1999}],['no marker',{assumedMandatePeriod:undefined}],['wrong marker',{assumedMandatePeriod:'2020-H1'}],['no base',{assumedMandateBase:undefined}],['zero base',{assumedMandateBase:0}],['fraction',{assumedMandateBase:1.5}],['no wages',{assumedMandateBase:380000}],['too much',{assumedMandateBase:380001}],['unresolved cap',{capAlreadyApplied:undefined}],['false cap',{capAlreadyApplied:false}],['separate cap days',{capDays:153}],['above ceiling',{regular:656371}],['bonus',{bonus:1}],['exempt',{exempt:1}],['other assumption',{assumedEarlyEntrepreneurBase:100}],['reviewed component',{ordinaryInsuredIncome:{kind:'standard-insured-mandate',paymentFrom:'1998-07-01',paymentTo:'1998-07-05',gross:100,regimeConfirmed:true}}],
])test(`1998 standard assumed engine rejects ${label}`,()=>{
 assert.throws(()=>netEarnings({year:1998,regular:380000,bonus:0,exempt:0,days:153,capAlreadyApplied:true,assumedMandateBase:80000,assumedMandatePeriod:'1998-standard',...extra}),RangeError);
});
test('1998 assumed mandate cannot enter the simplified calculation',()=>{
 const p=prepareSimplifiedPdf(get(mixed1998History()),[1998]);assert.throws(()=>calculateEstimates({...p.input,earnings:p.input.earnings.map(row=>row.year===1998?{...row,assumedMandateBase:80000,assumedMandatePeriod:'1998-standard'}:row)}),/Simplified baseline/);
});

// Phase 115: annual GYES research alternatives are never used to choose a pension.
test('conditional 1998 GYES research uses detailed mandate netting without altering either result',()=>{
 const r=get(mixed1998History()),e=estimatePdfComparison(r,[1998]),b=estimateSimplifiedPdf(r,[1998]),d=e.result.detailed;
 assert.equal(d.status,'conditional-calculated');assert.deepEqual(e.result.simplified,b.result.simplified);
 assert.equal(d.historicalGyesReferences.length,1);const ref=d.historicalGyesReferences[0];
 assert.equal(ref.excluded.net,d.calculation.annual.find(a=>a.year===1998).net);assert.equal(ref.included.net,390268);assert.equal(ref.included.days,365);
 assert.equal(d.calculation.days,b.result.simplified.days);assert.deepEqual(d.deferredBenefitYears,[1998]);assert.equal(privateMakFill(r,[1998]).final,b.result.simplified.final);
});
test('clipped 1998 wage ceiling withholds GYES research alternative',()=>{
 const l=mixed1998History();l.earnings.at(-2).contributionBase=500000;const d=estimatePdfComparison(get(l),[1998]).result.detailed;
 assert.equal(d.status,'conditional-calculated');assert.deepEqual(d.historicalGyesReferences,[]);
});
test('complete isolated GYES and mixed GYES generate references, missing or different benefits do not',()=>{
 const l=conditionalComparisonHistory(),h=historicalGyesCareer(2000),g=oldBenefit(1999,'gyes',{contributionBase:240000});
 l.earnings.push(g,...h.earnings.slice(0,2));l.insurance.push(insurance(g),...h.insurance.slice(0,2));
 for(const records of [l.insurance,l.earnings])records.forEach((row,i)=>row.serial=i+1);
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
 const r=get(l),before=structuredClone(r),d=estimatePdfComparison(r,conditionalSelection).result.detailed;
 assert.equal(d.status,'conditional-calculated');assert.deepEqual(d.historicalGyesReferences.map(a=>a.year),[1998,1999,2000]);
 assert.equal(d.historicalGyesReferences[1].excluded,null);assert.equal(d.historicalGyesReferences[1].included.net,203136);
 assert.equal(d.historicalGyesReferences[2].excluded.days,275);assert.equal(d.historicalGyesReferences[2].included.days,366);
 assert.deepEqual(d.deferredBenefitYears,[1998,1999,2000]);assert.deepEqual(r,before);
 const bound=d.benefitUpperBound,tight=bound.contributionOnly;
 assert.deepEqual(tight.annual.map(a=>a.year),[1998,1999,2000]);
 assert.equal(tight.annual[1].afterContributionsUpper,220800);
 assert.ok(tight.all.monthlyUpper<bound.all.monthlyUpper);
 const payment=l.earnings.find(w=>w.start==='1999-01-01');payment.contributionBase=null;
 const missing=estimatePdfComparison(get(l),conditionalSelection).result.detailed;
 assert.deepEqual(missing.historicalGyesReferences.map(a=>a.year),[1998,2000]);
 assert.equal(missing.benefitUpperBound.contributionOnly.annual[1].bound,null);
 assert.equal(missing.benefitUpperBound.contributionOnly.all,null);
 assert.ok(missing.benefitUpperBound.contributionOnly.unresolved.maxCombinedIncludedValorised>missing.benefitUpperBound.unresolved.maxCombinedIncludedValorised);
});

// Phase 116: an upper bound is a diagnostic only, never a new pension result.
test('conditional mixed 1998 upper bound uses whole annual gross and unchanged baseline',()=>{
 const r=get(mixed1998History()),e=estimatePdfComparison(r,[1998]),d=e.result.detailed;
 assert.equal(d.status,'conditional-calculated');const b=d.benefitUpperBound;
 assert.equal(b.annual.length,1);assert.equal(b.annual[0].grossUpper,485000);
 assert.equal(b.annual[0].additionalDays,212);assert.equal(b.baselineMonthly,d.calculation.monthly);
 const tight=b.contributionOnly;assert.ok(tight);assert.equal(tight.annual[0].grossUpper,485000);
 assert.equal(tight.annual[0].afterContributionsUpper,435150);
 assert.equal(tight.annual[0].afterContributionsUpper,d.historicalGyesReferences[0].included.afterContributions);
 assert.ok(tight.all.monthlyUpper<b.all.monthlyUpper);
 assert.equal(tight.annual[0].grossThreshold,b.annual[0].grossThreshold);
 assert.deepEqual(d.deferredBenefitYears,[1998]);assert.deepEqual(e.result.simplified,estimateSimplifiedPdf(r,[1998]).result.simplified);
});
test('clipped mixed 1998 has no assumed complete bound',()=>{
 const l=mixed1998History();l.earnings.at(-2).contributionBase=500000;
 const b=estimatePdfComparison(get(l),[1998]).result.detailed.benefitUpperBound;
 assert.equal(b.annual[0].grossUpper,null);assert.equal(b.all,null);assert.equal(b.contributionOnly,null);
});

test('historical benefit financial coverage distinguishes absent rows, missing bases and reported contributions',()=>{
 const l=unemploymentHistory();
 l.earnings[0].start='1991-02-01';l.earnings[0].paidPensionContribution=1800;
 l.earnings[1].contributionBase=null;l.earnings[1].paidPensionContribution=null;
 const r=get(l),p=prepareSimplifiedPdf(r);
 assert.equal(p.status,'prepared');const t=year(p,1991).trace;
 assert.equal(t.reportedBaseIncomplete,true);assert.equal(t.gross,20000);
 assert.deepEqual(t.financialCoverage,{recordDays:334,baseDays:89,contributionDays:89,recordedContribution:1800,contributionObservations:[{start:'1991-02-01',end:'1991-04-30',kind:'unemploymentAllowance',base:20000,contribution:1800,ratio:0.09}],missingIntervals:[
  {start:'1991-01-01',end:'1991-01-31',days:31,reason:'no-financial-row'},
  {start:'1991-05-01',end:'1991-12-31',days:245,reason:'empty-base'}]});
 assert.deepEqual(year(p,1990).trace.financialCoverage,{recordDays:0,baseDays:0,contributionDays:0,recordedContribution:null,contributionObservations:[],missingIntervals:[{start:'1990-09-01',end:'1990-12-31',days:122,reason:'no-financial-row'}]});
 const zero=structuredClone(l);zero.earnings[1].contributionBase=0;zero.earnings[1].paidPensionContribution=0;
 const z=year(prepareSimplifiedPdf(get(zero)),1991).trace;
 assert.equal(z.reportedBaseIncomplete,true);assert.equal(z.financialCoverage.baseDays,89);assert.equal(z.financialCoverage.contributionDays,334);
 assert.equal(z.financialCoverage.recordedContribution,1800);
 assert.equal(z.financialCoverage.missingIntervals[1].reason,'zero-base');
 assert.equal(z.financialCoverage.missingIntervals.reduce((sum,g)=>sum+g.days,0),z.days-z.financialCoverage.baseDays);
 assert.deepEqual(year(prepareSimplifiedPdf(get(unemploymentHistory())),1991).trace.financialCoverage.missingIntervals,[]);
});

// Non-recognised dates are not missing financial coverage; sorting is independent of row order.
test('historical missing intervals do not bridge a non-recognised gap',()=>{
 const a=oldBenefit(1997,'gyed',{start:'1997-01-01',end:'1997-01-31'}),b=oldBenefit(1997,'gyed',{serial:102,start:'1997-03-01',end:'1997-03-31'});
 const l=benefitOnlyHistory([b,a].map(w=>benefitInsurance(w)),[]);
 const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');
 const c=year(p,1997).trace.financialCoverage;
 assert.deepEqual(c.missingIntervals,[{start:'1997-01-01',end:'1997-01-31',days:31,reason:'no-financial-row'},{start:'1997-03-01',end:'1997-03-31',days:31,reason:'no-financial-row'}]);
 assert.equal(c.baseDays,0);
});

// Phase 127: compare amounts only within a single source row, not annual totals
// when the base and the contribution may cover different dates.
test('historical contribution observations preserve row pairs without inferring a rate',()=>{
 const l=unemploymentHistory();
 l.earnings[0].contributionBase=12500;l.earnings[0].paidPensionContribution=1250;
 l.earnings[1].contributionBase=35000;l.earnings[1].paidPensionContribution=1750;
 const c=year(prepareSimplifiedPdf(get(l)),1991).trace.financialCoverage;
 assert.deepEqual(c.contributionObservations,[
  {start:'1991-01-01',end:'1991-04-30',kind:'unemploymentAllowance',base:12500,contribution:1250,ratio:0.1},
  {start:'1991-05-01',end:'1991-12-31',kind:'unemploymentAllowance',base:35000,contribution:1750,ratio:0.05}]);
 const before=estimatePdfComparison(get(l)).result.simplified;
 l.earnings[0].paidPensionContribution=0;l.earnings[1].paidPensionContribution=null;
 assert.equal(year(prepareSimplifiedPdf(get(l)),1991).trace.financialCoverage.contributionObservations.length,1);
 assert.equal(year(prepareSimplifiedPdf(get(l)),1991).trace.financialCoverage.contributionObservations[0].ratio,0);
 assert.deepEqual(estimatePdfComparison(get(l)).result.simplified,before);
 l.earnings[0].contributionBase=0;l.earnings[0].paidPensionContribution=500;
 assert.deepEqual(year(prepareSimplifiedPdf(get(l)),1991).trace.financialCoverage.contributionObservations,[]);
 l.earnings[0].contributionBase=null;
 assert.deepEqual(year(prepareSimplifiedPdf(get(l)),1991).trace.financialCoverage.contributionObservations,[]);
});

// Phase 128: reuse documented full-year standard nonemployee rates in isolated
// reported-base years. Independent arithmetic, not an authority award example.
for(const [y,category,kind,rate,ordinary] of [
 [1997,'contractor','standard-insured-mandate',10,11.5],
 [1999,'company-member','standard-entrepreneur',11,12.5],
 [2004,'contractor','standard-insured-mandate',12.5,13.5],
 [2005,'self-employed','standard-entrepreneur',16.5,13.5],
 [2006,'self-employed','standard-entrepreneur',17.1,14.2],
 [2006,'company-member','standard-entrepreneur',17.1,14.2],
 [2007,'company-member','standard-entrepreneur',19.5,17],
 [2008,'self-employed','standard-entrepreneur',19.5,17],
 [2005,'contractor','standard-insured-mandate',12.5,13.5],
 [2006,'contractor','standard-insured-mandate',13.1,14.2],
 [2007,'contractor','standard-insured-mandate',15.5,17],
 [2008,'contractor','standard-insured-mandate',15.5,17],
 [2009,'contractor','standard-insured-mandate',15.5,17],
 [2011,'contractor','standard-insured-mandate',16,17.5],
 [2012,'contractor','standard-insured-mandate',17,18.5],
])test(`isolated historical ${category} ${y}: assumed ${rate}% instead of ${ordinary}%`,()=>{
 const gross=600000,r=cappedBaseReview(y,{category,contributionBase:gross,paidPensionContribution:123}),copy=structuredClone(r);
 const b=estimateSimplifiedPdf(r),e=estimatePdfComparison(r),d=e.result.detailed;
 assert.equal(d.status,'calculated');assert.deepEqual(e.result.simplified,b.result.simplified);
 const old=b.result.simplified.annual.find(a=>a.year===y),a=d.calculation.annual.find(a=>a.year===y);
 assert.equal(old.contributionRate,ordinary);assert.equal(old.regularAfterContributions,Math.round(gross*(100-ordinary)/100));
 assert.deepEqual(a.assumedHistoricalContribution,{kind,gross,rate,afterContributions:Math.round(gross*(100-rate)/100),contributions:Math.round(gross*rate/100)});
 assert.equal(a.eligibleGross,old.eligibleGross);assert.equal(a.days,old.days);assert.equal(a.ceiling,old.ceiling);
 assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);
 assert.equal(d.calculation.percent,b.result.simplified.percent);
 assert.equal(year(d,y).row.assumedHistoricalRegime,kind);assert.equal(year(d,y).row.ordinaryInsuredIncome,undefined);
 const reviewed=netEarnings({year:y,regular:0,bonus:0,exempt:0,days:a.days,capAlreadyApplied:true,ordinaryInsuredIncome:{kind,paymentFrom:`${y}-01-01`,paymentTo:`${y}-12-31`,gross,regimeConfirmed:true}});
 for(const field of ['regularAfterContributions','tax','net','valorised'])assert.equal(a[field],reviewed[field]);
 assert.equal(Math.sign(d.difference),Math.sign(ordinary-rate));assert.deepEqual(r,copy);
 if(y===2006){const fill=privateMakFill(r);assert.equal(fill.final,b.result.simplified.final);assert.equal(fill.days,b.result.simplified.days);assert.match(year(d,y).reason,/4,6%/);}
 const p=prepareSimplifiedPdf(r);assert.throws(()=>calculateEstimates({...p.input,earnings:p.input.earnings.map(row=>row.year===y?{...row,assumedHistoricalRegime:kind}:row)}),/Simplified baseline/);
});
test('isolated historical partial year and split matched source rows can refine without payment-date inference',()=>{
 const r=cappedBaseReview(1999,{category:'company-member',start:'1999-07-01',contributionBase:600000}),p=prepareSimplifiedPdf(r),entry=year(p,1999);
 const e=estimatePdfComparison(r);assert.equal(e.result.detailed.status,'calculated');assert.equal(e.result.detailed.calculation.annual.find(a=>a.year===1999).days,184);
 const s=entry.trace.sources[0];const split={...entry,trace:{...entry.trace,sources:[{...s,end:'1999-09-30',base:300000},{...s,start:'1999-10-01',base:300000}]}};
 assert.equal(year({years:prepareDetailedPlan([split])},1999).row.assumedHistoricalRegime,'standard-entrepreneur');
 const mixed={...split,trace:{...split.trace,sources:[split.trace.sources[0],{...split.trace.sources[1],category:'contractor'}]}};
 assert.equal(prepareDetailedPlan([mixed],true)[0].row.assumedHistoricalRegime,'standard-sequential-nonemployee');
});
for(const [label,extra] of [
 ['early year',{year:1996}],['modern year',{year:2013}],['unknown kind',{assumedHistoricalRegime:'bogus'}],
 ['transition 2009',{year:2009}],['transition 2010',{year:2010}],['equal-rate entrepreneur',{year:2012}],
 ['unverified cap',{capAlreadyApplied:undefined}],['separate cap days',{capDays:365}],['above ceiling',{regular:999999999}],['bonus',{bonus:1}],['exempt',{exempt:1}],['zero',{regular:0}],
 ['other assumption',{assumedMandateBase:100}],['reviewed component',{ordinaryInsuredIncome:{kind:'standard-entrepreneur',paymentFrom:'1999-01-01',paymentTo:'1999-01-01',gross:100,regimeConfirmed:true}}],
])test(`isolated historical assumption rejects ${label}`,()=>{
 assert.throws(()=>netEarnings({year:1999,regular:600000,bonus:0,exempt:0,days:365,capAlreadyApplied:true,assumedHistoricalRegime:'standard-entrepreneur',...extra}),RangeError);
});
test('new historical refinement participates in conditional comparison without changing MÁK export or benefit deferral',()=>{
 const l=conditionalComparisonHistory(),w=l.earnings.find(w=>w.start==='2011-01-01');
 Object.assign(w,{category:'contractor',regular:null,contributionBase:600000});l.insurance.find(i=>i.start===w.start).category='contractor';
 const r=get(l),b=estimateSimplifiedPdf(r,conditionalSelection),e=estimatePdfComparison(r,conditionalSelection),d=e.result.detailed;
 assert.equal(d.status,'conditional-calculated');assert.deepEqual(e.result.simplified,b.result.simplified);assert.deepEqual(d.deferredBenefitYears,[1998]);
 assert.deepEqual(d.years.filter(y=>y.status==='estimated').map(y=>y.year),[1996,1998,2011]);
 assert.equal(d.calculation.annual.find(a=>a.year===2011).assumedHistoricalContribution.rate,16);
 assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);
 const fill=privateMakFill(r,conditionalSelection);assert.equal(fill.final,b.result.simplified.final);assert.equal(fill.days,b.result.simplified.days);
});

// Phase 129: explicitly assumed payment window, not a reconstruction of payroll.
for(const [y,category,kind,from,to,window,rate] of [
 [2009,'self-employed','standard-entrepreneur','2009-01-01','2009-06-30','2009-H1',19.5],
 [2009,'company-member','standard-entrepreneur','2009-01-01','2009-06-30','2009-H1',19.5],
 [2010,'contractor','standard-insured-mandate','2010-01-11','2010-12-31','2010-after-jan10',15.5],
])test(`partial historical ${category} ${window} uses ${rate}% on complete matched source`,()=>{
 const gross=600000,r=cappedBaseReview(y,{category,start:from,end:to,contributionBase:gross,paidPensionContribution:123}),copy=structuredClone(r);
 const b=estimateSimplifiedPdf(r),e=estimatePdfComparison(r),d=e.result.detailed;
 assert.equal(d.status,'calculated');assert.deepEqual(e.result.simplified,b.result.simplified);
 const old=b.result.simplified.annual.find(a=>a.year===y),a=d.calculation.annual.find(a=>a.year===y);
 assert.equal(old.contributionRate,17);assert.equal(a.assumedHistoricalContribution.rate,rate);
 assert.equal(a.regularAfterContributions,Math.round(gross*(100-rate)/100));assert.equal(a.eligibleGross,old.eligibleGross);assert.equal(a.days,old.days);assert.equal(a.ceiling,old.ceiling);
 const row=year(d,y).row;assert.equal(row.assumedHistoricalRegime,kind);assert.equal(row.assumedHistoricalPartialWindow,window);assert.equal(row.ordinaryInsuredIncome,undefined);
 const reviewed=netEarnings({year:y,regular:0,bonus:0,exempt:0,days:a.days,capAlreadyApplied:true,ordinaryInsuredIncome:{kind,paymentFrom:from,paymentTo:to,gross,regimeConfirmed:true}});
 for(const field of ['regularAfterContributions','tax','net','valorised'])assert.equal(a[field],reviewed[field]);
 assert.equal(Math.sign(d.difference),Math.sign(17-rate));assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);assert.deepEqual(r,copy);
 const p=prepareSimplifiedPdf(r);assert.throws(()=>calculateEstimates({...p.input,earnings:p.input.earnings.map(x=>x.year===y?row:x)}),/Simplified baseline/);
});
for(const [y,category,from,to] of [
 [2009,'company-member','2009-01-01','2009-07-01'],
 [2009,'company-member','2009-07-01','2009-12-31'],
 [2010,'contractor','2010-01-10','2010-12-31'],
 [2010,'contractor','2010-01-01','2010-01-10'],
 [2010,'self-employed','2010-01-11','2010-12-31'],
])test(`partial historical fallback ${category} ${from}–${to}`,()=>{
 const r=cappedBaseReview(y,{category,start:from,end:to,contributionBase:100000}),p=prepareSimplifiedPdf(r);
 assert.equal(year(p,y).status,'reported-base-baseline');assert.equal(year({years:prepareDetailedPlan(p.years,true)},y).status,'simplified');
});
test('partial historical window supports separated rows only when every source lies within the same supported window',()=>{
 const r=cappedBaseReview(2009,{category:'company-member',end:'2009-06-30',contributionBase:600000}),entry=year(prepareSimplifiedPdf(r),2009),s=entry.trace.sources[0];
 const split={...entry,trace:{...entry.trace,sources:[{...s,end:'2009-03-31',base:300000},{...s,start:'2009-04-01',base:300000}]}};
 assert.equal(prepareDetailedPlan([split],true)[0].row.assumedHistoricalPartialWindow,'2009-H1');
 for(const change of [{end:'2009-07-01'},{category:'contractor'},{base:299999}]){
  const mixed={...split,trace:{...split.trace,sources:[split.trace.sources[0],{...split.trace.sources[1],...change}]}};
  assert.equal(prepareDetailedPlan([mixed],true)[0].status,'simplified');
 }
});
test('partial historical engine requires explicit compatible window and feasible divisor days',()=>{
 const row={year:2009,regular:600000,bonus:0,exempt:0,days:181,capAlreadyApplied:true,assumedHistoricalRegime:'standard-entrepreneur',assumedHistoricalPartialWindow:'2009-H1'};
 assert.equal(netEarnings(row).regularAfterContributions,483000);
 for(const extra of [{days:182},{assumedHistoricalPartialWindow:undefined},{assumedHistoricalPartialWindow:'2010-after-jan10'},{assumedHistoricalPartialWindow:'bogus'},{assumedHistoricalRegime:undefined},{year:2008},{bonus:1},{capAlreadyApplied:undefined}])assert.throws(()=>netEarnings({...row,...extra}),RangeError);
 const mandate={...row,year:2010,days:355,assumedHistoricalRegime:'standard-insured-mandate',assumedHistoricalPartialWindow:'2010-after-jan10'};
 assert.equal(netEarnings(mandate).regularAfterContributions,507000);assert.throws(()=>netEarnings({...mandate,days:356}),RangeError);
});

// Phase 130: same-rate, sequential company member and insured mandate.
function sequentialHistoricalLayout(y,first={},second={}) {
 const records=career().earnings.filter(r=>!r.start.startsWith(String(y)));
 records.push(wage(y,{serial:80,category:'company-member',end:`${y}-06-30`,regular:null,contributionBase:240000,...first}),
   wage(y,{serial:81,category:'contractor',start:`${y}-07-01`,regular:null,contributionBase:360000,...second}));
 const l=career(records,{insurance:records.map(r=>insurance(r,{category:r.category}))});
 l.serviceStatements[0].start=records.map(r=>r.start).sort()[0];return l;
}
for(const [y,rate] of [[1997,10],[1998,10],[1999,11],[2000,11],[2001,11],[2002,11],[2003,11.5],[2004,12.5]])test(`sequential company and mandate ${y} share ${rate}%`,()=>{
 const r=get(sequentialHistoricalLayout(y)),copy=structuredClone(r),p=prepareSimplifiedPdf(r),b=estimateSimplifiedPdf(r),e=estimatePdfComparison(r),d=e.result.detailed;
 const entry=year(p,y);assert.equal(entry.status,'reported-base-baseline');assert.equal(entry.row.regular,600000);
 assert.deepEqual(entry.trace.sources.map(s=>s.standardRate),[rate,rate]);assert.equal(d.status,'calculated');
 const row=year(d,y).row;assert.equal(row.assumedHistoricalRegime,'standard-sequential-nonemployee');assert.equal(row.ordinaryInsuredIncomes,undefined);
 const a=d.calculation.annual.find(a=>a.year===y),old=b.result.simplified.annual.find(a=>a.year===y);
 assert.deepEqual(a.assumedHistoricalContribution,{kind:'standard-sequential-nonemployee',gross:600000,rate,afterContributions:600000*(100-rate)/100,contributions:600000*rate/100});
 const reference=netEarnings({...entry.row,assumedHistoricalRegime:'standard-entrepreneur'});
 for(const field of ['regularAfterContributions','tax','net','valorised'])assert.equal(a[field],reference[field]);
 for(const field of ['eligibleGross','days','ceiling'])assert.equal(a[field],old[field]);
 assert.deepEqual(e.result.simplified,b.result.simplified);assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);assert.deepEqual(r,copy);
 const fill=privateMakFill(r);assert.equal(fill.final,b.result.simplified.final);assert.equal(fill.days,b.result.simplified.days);
 assert.throws(()=>calculateEstimates({...p.input,earnings:p.input.earnings.map(x=>x.year===y?row:x)}),/Simplified baseline/);
});
test('sequential partial year with a real gap and reverse source order uses the combined base once',()=>{
 const l=sequentialHistoricalLayout(2002,{category:'contractor',start:'2002-02-01',end:'2002-04-30',contributionBase:200004},{category:'primary-company-member',start:'2002-08-01',end:'2002-11-30',contributionBase:300004});
 l.earnings.reverse();const p=prepareSimplifiedPdf(get(l)),entry=year(p,2002),plan=prepareDetailedPlan(p.years,true),row=year({years:plan},2002).row;
 assert.equal(entry.status,'reported-base-baseline');assert.equal(row.days,211);assert.equal(row.assumedHistoricalRegime,'standard-sequential-nonemployee');
 const a=netEarnings(row);assert.equal(a.regularAfterContributions,445007); // one annual half-up, not per source
});
for(const y of [2009,2010])test(`sequential ${y} retains fallback for unsupported full-year windows`,()=>{
 const p=prepareSimplifiedPdf(get(sequentialHistoricalLayout(y)));assert.equal(year(p,y).status,'reported-base-baseline');
 assert.equal(year({years:prepareDetailedPlan(p.years,true)},y).status,'simplified');
});
test('sequential detailed source guard rejects overlapping, unreconciled and invalid evidence',()=>{
 const entry=year(prepareSimplifiedPdf(get(sequentialHistoricalLayout(2002))),2002),[first,second]=entry.trace.sources;
 for(const change of [{start:'2002-06-30'},{start:'2002-07-02'},{base:359999},{standardRate:null},{standardRate:10},{category:'self-employed'},{start:'2002-02-30'},{end:'2003-01-01'}]){
  const modified={...entry,trace:{...entry.trace,sources:[first,{...second,...change}]}};
  assert.equal(prepareDetailedPlan([modified],true)[0].status,'simplified');
 }
 for(const row of [{...entry.row,capAlreadyApplied:undefined},{...entry.row,bonus:1},{...entry.row,exempt:1},{...entry.row,regular:599999}])
  assert.equal(prepareDetailedPlan([{...entry,row}],true)[0].status,'simplified');
});
test('sequential PDF refinement does not enable concurrent or mixed sole-proprietor baseline',()=>{
 for(const l of [sequentialHistoricalLayout(2002,{}, {start:'2002-06-30'}),sequentialHistoricalLayout(2002,{category:'self-employed'})]){
  const p=prepareSimplifiedPdf(get(l)),entry=year(p,2002);
  assert.notEqual(entry.status,'reported-base-baseline');
  assert.ok(!prepareDetailedPlan(p.years,true).some(x=>x.row?.assumedHistoricalRegime==='standard-sequential-nonemployee'));
 }
});
test('engine rejects sequential marker for unsupported year, partial window or incompatible input',()=>{
 const row={year:2002,regular:600000,bonus:0,exempt:0,days:365,capAlreadyApplied:true,assumedHistoricalRegime:'standard-sequential-nonemployee'};
 assert.equal(netEarnings(row).regularAfterContributions,534000);
 for(const y of [1996,2005,2006,2007,2008,2009,2010,2011,2012,2013])assert.throws(()=>netEarnings({...row,year:y}),RangeError);
 for(const extra of [{assumedHistoricalPartialWindow:'2009-H1'},{bonus:1},{exempt:1},{capAlreadyApplied:undefined},{capDays:365},{regular:0},{regular:999999999},{assumedMandateBase:100}])assert.throws(()=>netEarnings({...row,...extra}),RangeError);
});

// Phases 131 and 137: different-rate sequential company-member and mandate assumptions.
for(const [y,companyRate,mandateRate,companyNet,mandateNet,delta] of [[2005,16.5,12.5,200400,315000,-3600],[2006,17.1,13.1,198960,312840,-3000],[2007,19.5,15.5,193200,304200,-600],[2008,19.5,15.5,193200,304200,-600],[2011,17.5,16,198000,302400,5400],[2012,18.5,17,195600,298800,5400]])test(`sequential ${y} uses separate standard deductions and one annual tax`,()=>{
 const r=get(sequentialHistoricalLayout(y)),copy=structuredClone(r),p=prepareSimplifiedPdf(r),b=estimateSimplifiedPdf(r),e=estimatePdfComparison(r),d=e.result.detailed;
 const entry=year(p,y);assert.equal(entry.status,'reported-base-baseline');assert.deepEqual(entry.trace.sources.map(s=>s.standardRate),[companyRate,mandateRate]);
 assert.equal(d.status,'calculated');const row=year(d,y).row;
 assert.equal(row.assumedSequentialHistoricalMandateBase,360000);assert.equal(row.regular,600000);assert.equal(row.ordinaryInsuredIncomes,undefined);
 const a=d.calculation.annual.find(a=>a.year===y),old=b.result.simplified.annual.find(a=>a.year===y);
 assert.deepEqual(a.assumedSequentialHistoricalContributions,[{kind:'standard-entrepreneur',gross:240000,rate:companyRate,afterContributions:companyNet,contributions:240000-companyNet},{kind:'standard-insured-mandate',gross:360000,rate:mandateRate,afterContributions:mandateNet,contributions:360000-mandateNet}]);
 assert.equal(a.regularAfterContributions,companyNet+mandateNet);assert.equal(a.regularAfterContributions-old.regularAfterContributions,delta);
 const reference=netEarnings({...entry.row,regular:0,capDays:entry.row.days,ordinaryAggregationConfirmed:true,ordinaryInsuredIncomes:[
   {kind:'standard-entrepreneur',gross:240000,paymentFrom:`${y}-01-01`,paymentTo:`${y}-06-30`,regimeConfirmed:true},
   {kind:'standard-insured-mandate',gross:360000,paymentFrom:`${y}-07-01`,paymentTo:`${y}-12-31`,regimeConfirmed:true}]});
 for(const field of ['regularAfterContributions','annualised','supplement','taxBase','tax','net','valorised'])assert.equal(a[field],reference[field]);
 for(const field of ['eligibleGross','days','ceiling'])assert.equal(a[field],old[field]);
 assert.deepEqual(e.result.simplified,b.result.simplified);assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);assert.deepEqual(r,copy);
 const fill=privateMakFill(r);assert.equal(fill.final,b.result.simplified.final);assert.equal(fill.days,b.result.simplified.days);
 assert.throws(()=>calculateEstimates({...p.input,earnings:p.input.earnings.map(x=>x.year===y?row:x)}),/Simplified baseline/);
});
test('different-rate partial periods aggregate repeated company rows once, even in reverse order',()=>{
 const l=sequentialHistoricalLayout(2011,{category:'contractor',start:'2011-02-01',end:'2011-04-30',contributionBase:360003},{category:'primary-company-member',start:'2011-08-01',end:'2011-09-30',contributionBase:120001});
 const extra=wage(2011,{serial:82,category:'company-member',start:'2011-11-01',end:'2011-12-31',regular:null,contributionBase:120002});
 l.earnings.push(extra);l.insurance.push(insurance(extra,{category:extra.category}));
 const service=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{years:Math.floor(service/365),days:service%365});
 l.earnings.reverse();const p=prepareSimplifiedPdf(get(l)),entry=year(p,2011),row=year({years:prepareDetailedPlan(p.years,true)},2011).row;
 assert.equal(entry.status,'reported-base-baseline');assert.equal(row.days,211);assert.equal(row.assumedSequentialHistoricalMandateBase,360003);
 const a=netEarnings(row);assert.equal(a.assumedSequentialHistoricalContributions[0].afterContributions,198002);assert.equal(a.assumedSequentialHistoricalContributions[1].afterContributions,302403);assert.equal(a.regularAfterContributions,500405);
});
test('2012 different-rate case re-evaluates the annual tax-base supplement above its threshold',()=>{
 const p=prepareSimplifiedPdf(get(sequentialHistoricalLayout(2012,{contributionBase:2000000},{contributionBase:2000000}))),entry=year(p,2012),row=year({years:prepareDetailedPlan(p.years,true)},2012).row;
 assert.equal(entry.status,'reported-base-baseline');const a=netEarnings(row);assert.equal(a.regularAfterContributions,3290000);assert.equal(a.supplement,233820);assert.equal(a.taxBase,3523820);assert.equal(a.tax,563811);
});
for(const y of [2005,2006,2007,2008,2011,2012])test(`different-rate ${y} guard refuses invalid allocation evidence`,()=>{
 const entry=year(prepareSimplifiedPdf(get(sequentialHistoricalLayout(y))),y),[first,second]=entry.trace.sources;
 for(const change of [{start:`${y}-06-30`},{start:`${y}-07-02`},{base:359999},{standardRate:null},{standardRate:first.standardRate},{category:'self-employed'},{start:`${y}-02-30`},{end:`${y+1}-01-01`},{base:0}]){
  const modified={...entry,trace:{...entry.trace,sources:[first,{...second,...change}]}};
  assert.equal(prepareDetailedPlan([modified],true)[0].status,'simplified');
 }
 for(const change of [{capAlreadyApplied:undefined},{bonus:1},{exempt:1},{regular:599999},{capDays:entry.row.days}])assert.equal(prepareDetailedPlan([{...entry,row:{...entry.row,...change}}],true)[0].status,'simplified');
 for(const layout of [sequentialHistoricalLayout(y,{}, {start:`${y}-06-30`}),sequentialHistoricalLayout(y,{category:'self-employed'})]){
  const p=prepareSimplifiedPdf(get(layout));assert.notEqual(year(p,y).status,'reported-base-baseline');
  assert.ok(!prepareDetailedPlan(p.years,true).some(x=>x.row?.assumedSequentialHistoricalMandateBase!==undefined));
 }
});
test('different-rate engine rejects invalid subset, year, cap and incompatible assumptions',()=>{
 const row={year:2011,regular:600000,bonus:0,exempt:0,days:365,capAlreadyApplied:true,assumedSequentialHistoricalMandateBase:360000};
 for(const year of [1996,1997,2004,2009,2010,2013,2020])assert.throws(()=>netEarnings({...row,year}),RangeError);
 for(const extra of [{assumedSequentialHistoricalMandateBase:0},{assumedSequentialHistoricalMandateBase:600000},{assumedSequentialHistoricalMandateBase:600001},{assumedSequentialHistoricalMandateBase:1.5},{assumedSequentialHistoricalMandateBase:null},{days:1},{capAlreadyApplied:undefined},{capDays:365},{regular:999999999},{bonus:1},{exempt:1},{assumedHistoricalRegime:'standard-entrepreneur'},{assumedHistoricalPartialWindow:'2009-H1'},{assumedMandateBase:100},{assumedEarlyEntrepreneurBase:100},{ordinaryInsuredIncome:{kind:'standard-insured-mandate',gross:100,paymentFrom:'2011-01-01',paymentTo:'2011-01-01',regimeConfirmed:true}}])assert.throws(()=>netEarnings({...row,...extra}),RangeError);
});

for(const [y,wageRate,mandateRate,wageNet,mandateNet] of [[2011,17.5,16,2970000,2016000],[2012,18.5,17,2934000,1992000]])test(`historical concurrent wage and mandate ${y}: one divisor and one annual tax`,()=>{
  const l=concurrentCareer(y),r=get(l),copy=structuredClone(r),p=prepareSimplifiedPdf(r),entry=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(entry.status,'concurrent-baseline');assert.equal(entry.row.days,days(`${y}-01-01`,`${y}-12-31`));assert.equal(entry.trace.concurrentDays,183);
  const decision=year({years:prepareDetailedPlan(p.years,true)},y),row=decision.row;
  assert.equal(decision.status,'estimated');assert.equal(row.assumedMandatePeriod,'2011-2012-concurrent-standard');assert.equal(row.assumedMandateBase,2400000);
  assert.equal(row.regular,6000000);assert.equal(row.capAlreadyApplied,true);assert.equal(entry.trace.rate,wageRate);
  assert.match(decision.reason,y===2011?/36 órás.*14%/:/január 10/);
  const b=estimateSimplifiedPdf(r),e=estimatePdfComparison(r),d=e.result.detailed;
  assert.equal(e.status,'calculated');assert.equal(d.status,'calculated');
  const a=d.calculation.annual.find(a=>a.year===y),old=b.result.simplified.annual.find(a=>a.year===y);
  assert.deepEqual(a.assumedMandateContribution,{gross:2400000,rate:mandateRate,afterContributions:mandateNet,contributions:2400000-mandateNet});
  assert.equal(a.regularAfterContributions,wageNet+mandateNet);assert.equal(a.regularAfterContributions-old.regularAfterContributions,36000);
  const reference=netEarnings({...entry.row,regular:3600000,ordinaryInsuredIncome:{kind:'standard-insured-mandate',gross:2400000,paymentFrom:`${y}-04-01`,paymentTo:`${y}-09-30`,regimeConfirmed:true}});
  for(const field of ['regularAfterContributions','annualised','supplement','taxBase','tax','net','valorised','eligibleGross','days','ceiling'])assert.equal(a[field],reference[field]);
  assert.deepEqual(e.result.simplified,b.result.simplified);assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);assert.deepEqual(r,copy);
  const fill=privateMakFill(r);assert.equal(fill.final,b.result.simplified.final);assert.equal(fill.days,b.result.simplified.days);
  assert.throws(()=>calculateEstimates({...p.input,earnings:p.input.earnings.map(x=>x.year===y?row:x)}),/Simplified baseline/);
});
test('historical concurrent company member and mandate remains on baseline',()=>{
  const l=concurrentCareer(2012),w=l.earnings.find(w=>w.start==='2012-01-01');w.category='company-member';w.contributionBase=w.regular;w.regular=null;l.insurance.find(w=>w.start==='2012-01-01').category='company-member';
  const p=prepareSimplifiedPdf(get(l)),entry=year(p,2012);assert.equal(entry.status,'concurrent-baseline');assert.equal(prepareDetailedPlan([entry],true)[0].status,'simplified');
});
test('historical concurrent refinement refuses inconsistent or clipped trace',()=>{
  const entry=year(prepareSimplifiedPdf(get(concurrentCareer(2012))),2012);
  for(const change of [{reportedBase:2400001},{reportedRegular:0},{mandateBase:0},{concurrentDays:0},{excludedDays:1},{insuredDays:365},{ceiling:undefined},{ceiling:{...entry.trace.ceiling,amount:5999999}}])
    assert.equal(prepareDetailedPlan([{...entry,trace:{...entry.trace,...change}}],true)[0].status,'simplified');
  for(const change of [{regular:5999999},{days:365},{capAlreadyApplied:false},{capDays:366},{bonus:1}])
    assert.equal(prepareDetailedPlan([{...entry,row:{...entry.row,...change}}],true)[0].status,'simplified');
});
test('historical concurrent mandate aggregates disjoint financial rows before deduction',()=>{
  const l=concurrentCareer(2012),m=l.earnings.at(-1),second={...m,serial:82,start:'2012-07-01',contributionBase:1200003};
  m.end='2012-06-30';m.contributionBase=1200003;l.earnings.push(second);l.earnings.reverse();
  const p=prepareSimplifiedPdf(get(l)),entry=year(p,2012);assert.equal(entry.status,'concurrent-baseline');
  const row=prepareDetailedPlan([entry],true)[0].row,a=netEarnings(row);assert.equal(row.assumedMandateBase,2400006);assert.equal(a.assumedMandateContribution.afterContributions,1992005);
});

for(const [y,wageRate,mandateRate,wageNet,mandateNet,exemptRate] of [
  [1997,11.5,10,354000,360000,6],[1998,11.5,10,354000,360000,7],
  [1999,12.5,11,350000,356000,8],[2000,12.5,11,350000,356000,8],
  [2001,12.5,11,350000,356000,8],[2002,12.5,11,350000,356000,8],
  [2003,12.5,11.5,350000,354000,8.5],[2004,13.5,12.5,346000,350000,8.5],
])test(`early historical concurrent wage and mandate ${y}: standard assumptions only`,()=>{
  const l=cappedConcurrentCareer(y),w=l.earnings.find(w=>w.start===`${y}-01-01`);
  w.regular=400000;l.earnings.at(-1).contributionBase=400000;
  const r=get(l),copy=structuredClone(r),p=prepareSimplifiedPdf(r),entry=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(entry.status,'concurrent-baseline');
  assert.equal(entry.row.days,days(`${y}-01-01`,`${y}-12-31`));assert.equal(entry.trace.concurrentDays,183);
  const decision=year({years:prepareDetailedPlan(p.years,true)},y),row=decision.row;
  assert.equal(decision.status,'estimated');assert.equal(row.assumedMandatePeriod,'1997-2004-concurrent-standard');
  assert.equal(row.assumedMandateBase,400000);assert.equal(entry.trace.rate,wageRate);
  assert.ok(decision.reason.includes('36 órás'));assert.ok(decision.reason.includes(`${String(exemptRate).replace('.',',')}% lehetne`));
  const b=estimateSimplifiedPdf(r),e=estimatePdfComparison(r),d=e.result.detailed;
  assert.equal(e.status,'calculated');assert.equal(d.status,'calculated');
  const a=d.calculation.annual.find(a=>a.year===y),old=b.result.simplified.annual.find(a=>a.year===y);
  assert.deepEqual(a.assumedMandateContribution,{gross:400000,rate:mandateRate,afterContributions:mandateNet,contributions:400000-mandateNet});
  assert.equal(a.regularAfterContributions,wageNet+mandateNet);
  assert.equal(a.regularAfterContributions-old.regularAfterContributions,400000*(wageRate-mandateRate)/100);
  const reference=netEarnings({...entry.row,regular:400000,ordinaryInsuredIncome:{kind:'standard-insured-mandate',gross:400000,paymentFrom:`${y}-04-01`,paymentTo:`${y}-09-30`,regimeConfirmed:true}});
  for(const field of ['regularAfterContributions','annualised','supplement','taxBase','tax','net','valorised','eligibleGross','days','ceiling'])assert.equal(a[field],reference[field]);
  assert.deepEqual(e.result.simplified,b.result.simplified);assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);assert.deepEqual(r,copy);
  const fill=privateMakFill(r);assert.equal(fill.final,b.result.simplified.final);assert.equal(fill.days,b.result.simplified.days);
  assert.throws(()=>calculateEstimates({...p.input,earnings:p.input.earnings.map(x=>x.year===y?row:x)}),/Simplified baseline/);
});
test('early historical concurrent refinement refuses other bases, incomplete coverage and clipped trace',()=>{
  const entry=year(prepareSimplifiedPdf(get(cappedConcurrentCareer(2004))),2004);
  for(const change of [{reportedBase:entry.trace.reportedBase+1},{reportedRegular:0},{mandateBase:0},{concurrentDays:0},{excludedDays:1},{insuredDays:364},{ceiling:undefined},{ceiling:{...entry.trace.ceiling,amount:entry.row.regular-1}}])
    assert.equal(prepareDetailedPlan([{...entry,trace:{...entry.trace,...change}}],true)[0].status,'simplified');
  const l=cappedConcurrentCareer(2004),w=l.earnings.find(w=>w.start==='2004-01-01');w.category='company-member';w.contributionBase=w.regular;w.regular=null;l.insurance.find(w=>w.start==='2004-01-01').category='company-member';
  const member=year(prepareSimplifiedPdf(get(l)),2004);assert.equal(member.status,'concurrent-baseline');assert.equal(prepareDetailedPlan([member],true)[0].status,'simplified');
  const missing=cappedConcurrentCareer(2004);missing.earnings.pop();withheld(get(missing),'unresolved-years');
});

// Phase 134: isolated mandate source periods spanning or on either side of
// the payroll health / entrepreneur levy changes, with unchanged baseline.
for(const [y,from,to,rate] of [[2006,'01-01','08-31',13.1],[2006,'09-01','12-31',13.1],[2006,'08-31','09-01',13.1],[2009,'01-01','06-30',15.5],[2009,'07-01','12-31',15.5],[2009,'06-30','07-01',15.5]])test(`isolated mandate ${y}-${from}–${to} retains pension rate ${rate}%`,()=>{
 const gross=10000,r=cappedBaseReview(y,{category:'contractor',start:`${y}-${from}`,end:`${y}-${to}`,contributionBase:gross});
 const p=prepareSimplifiedPdf(r),entry=year(p,y),d=prepareDetailedPlan([entry],true)[0];
 assert.equal(entry.status,'reported-base-baseline');assert.equal(d.status,'estimated');
 assert.equal(d.row.assumedHistoricalRegime,'standard-insured-mandate');assert.equal(d.row.assumedHistoricalPartialWindow,undefined);
 const a=netEarnings(d.row);assert.equal(a.assumedHistoricalContribution.rate,rate);assert.equal(a.regularAfterContributions,Math.round(gross*(100-rate)/100));
 assert.equal(d.row.days,entry.row.days);assert.equal(d.row.regular,entry.row.regular);
 if(y===2006)assert.match(d.reason,/4,6%/);
});

// Phase 135: independently specified contribution arithmetic, annual tax
// equivalence with the reviewed-component path, and baseline isolation.
for(const [y,wageRate,mandateRate,wageNet,mandateNet] of [
  [2005,13.5,12.5,346000,350000],[2006,14.2,13.1,343200,347600],
  [2007,17,15.5,332000,338000],[2008,17,15.5,332000,338000],[2009,17,15.5,332000,338000],
])test(`middle historical concurrent wage and mandate ${y}: standard assumptions only`,()=>{
  const l=cappedConcurrentCareer(y),w=l.earnings.find(w=>w.start===`${y}-01-01`);
  w.regular=400000;l.earnings.at(-1).contributionBase=400000;
  const r=get(l),copy=structuredClone(r),p=prepareSimplifiedPdf(r),entry=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(entry.status,'concurrent-baseline');
  assert.equal(entry.row.days,days(`${y}-01-01`,`${y}-12-31`));assert.equal(entry.trace.concurrentDays,183);
  const decision=year({years:prepareDetailedPlan(p.years,true)},y),row=decision.row;
  assert.equal(decision.status,'estimated');assert.equal(row.assumedMandatePeriod,'2005-2009-concurrent-standard');
  assert.equal(row.assumedMandateBase,400000);assert.equal(entry.trace.rate,wageRate);
  assert.match(decision.reason,/36 órás/);
  if(y===2006)assert.match(decision.reason,/4,6%.*január–augusztusában.*szeptembertől/);
  const b=estimateSimplifiedPdf(r),e=estimatePdfComparison(r),d=e.result.detailed;
  assert.equal(e.status,'calculated');assert.equal(d.status,'calculated');
  const a=d.calculation.annual.find(a=>a.year===y),old=b.result.simplified.annual.find(a=>a.year===y);
  assert.deepEqual(a.assumedMandateContribution,{gross:400000,rate:mandateRate,afterContributions:mandateNet,contributions:400000-mandateNet});
  assert.equal(a.regularAfterContributions,wageNet+mandateNet);
  assert.equal(a.regularAfterContributions-old.regularAfterContributions,Math.round(400000*(wageRate-mandateRate)/100));
  const reference=netEarnings({...entry.row,regular:400000,ordinaryInsuredIncome:{kind:'standard-insured-mandate',gross:400000,paymentFrom:`${y}-04-01`,paymentTo:`${y}-09-30`,regimeConfirmed:true}});
  for(const field of ['regularAfterContributions','annualised','supplement','taxBase','tax','net','valorised','eligibleGross','days','ceiling'])assert.equal(a[field],reference[field]);
  assert.deepEqual(e.result.simplified,b.result.simplified);assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);assert.deepEqual(r,copy);
  const fill=privateMakFill(r);assert.equal(fill.final,b.result.simplified.final);assert.equal(fill.days,b.result.simplified.days);
  assert.throws(()=>calculateEstimates({...p.input,earnings:p.input.earnings.map(x=>x.year===y?row:x)}),/Simplified baseline/);
});
test('middle historical concurrent refinement refuses other bases, incomplete coverage and clipped trace',()=>{
  const entry=year(prepareSimplifiedPdf(get(cappedConcurrentCareer(2006))),2006);
  for(const change of [{reportedBase:entry.trace.reportedBase+1},{reportedRegular:0},{mandateBase:0},{concurrentDays:0},{excludedDays:1},{insuredDays:364},{ceiling:undefined},{ceiling:{...entry.trace.ceiling,amount:entry.row.regular-1}}])
    assert.equal(prepareDetailedPlan([{...entry,trace:{...entry.trace,...change}}],true)[0].status,'simplified');
  const l=cappedConcurrentCareer(2009),w=l.earnings.find(w=>w.start==='2009-01-01');w.category='company-member';w.contributionBase=w.regular;w.regular=null;l.insurance.find(w=>w.start==='2009-01-01').category='company-member';
  const member=year(prepareSimplifiedPdf(get(l)),2009);assert.equal(member.status,'concurrent-baseline');assert.equal(prepareDetailedPlan([member],true)[0].status,'simplified');
  const missing=cappedConcurrentCareer(2006);missing.earnings.pop();withheld(get(missing),'unresolved-years');
  const transition=year(prepareSimplifiedPdf(get(cappedConcurrentCareer(2010))),2010);assert.equal(prepareDetailedPlan([transition],true)[0].status,'simplified');
});

test('concurrent 2006 and 2009 source periods on both sides of payroll transitions retain annual mandate rate',()=>{
  for(const [y,from,to,rate] of [[2006,'01-01','08-31',13.1],[2006,'09-01','12-31',13.1],[2006,'08-31','09-01',13.1],[2009,'01-01','06-30',15.5],[2009,'07-01','12-31',15.5],[2009,'06-30','07-01',15.5]]) {
    const l=cappedConcurrentCareer(y),w=l.earnings.find(w=>w.start===`${y}-01-01`),m=l.earnings.at(-1),i=l.insurance.at(-1);
    w.regular=400000;m.contributionBase=10000;m.start=i.start=`${y}-${from}`;m.end=i.end=`${y}-${to}`;i.recognisedDays=days(m.start,m.end);
    const p=prepareSimplifiedPdf(get(l)),entry=year(p,y),d=prepareDetailedPlan([entry],true)[0];
    assert.equal(entry.status,'concurrent-baseline');assert.equal(d.status,'estimated');assert.equal(entry.trace.concurrentDays,i.recognisedDays);
    assert.equal(netEarnings(d.row).assumedMandateContribution.rate,rate);assert.equal(d.row.days,entry.row.days);
  }
});

// Phase 136: the annual pension override covers either side of the historical payroll change.
for(const [from,to] of [['01-01','08-31'],['09-01','12-31'],['08-31','09-01']])test(`isolated entrepreneur 2006-${from}–${to} uses 17.1%`,()=>{
 const r=cappedBaseReview(2006,{category:'self-employed',start:`2006-${from}`,end:`2006-${to}`,contributionBase:10000});
 const p=prepareSimplifiedPdf(r),entry=year(p,2006),d=prepareDetailedPlan([entry],true)[0];
 assert.equal(entry.status,'reported-base-baseline');assert.equal(d.status,'estimated');
 assert.equal(d.row.assumedHistoricalRegime,'standard-entrepreneur');assert.equal(d.row.assumedHistoricalPartialWindow,undefined);
 assert.match(d.reason,/4,6%/);
 const a=netEarnings(d.row);assert.equal(a.assumedHistoricalContribution.rate,17.1);assert.equal(a.regularAfterContributions,8290);
 assert.equal(d.row.days,entry.row.days);assert.equal(d.row.regular,entry.row.regular);
 const b=estimateSimplifiedPdf(r),e=estimatePdfComparison(r);assert.deepEqual(e.result.simplified,b.result.simplified);
});

// Phase 137: do not split the 2006 pension-specific rate at September 1.
test('2006 sequential mandate and company records crossing payroll transition retain pension-specific rates',()=>{
 const l=sequentialHistoricalLayout(2006,{category:'contractor',end:'2006-08-31',contributionBase:360003},{category:'primary-company-member',start:'2006-09-01',contributionBase:120001});
 const extra=wage(2006,{serial:82,category:'company-member',start:'2006-11-01',end:'2006-12-31',regular:null,contributionBase:120002});
 l.earnings.find(r=>r.serial===81).end='2006-10-31';
 l.insurance.find(r=>r.serial===81).end='2006-10-31';
 l.insurance.find(r=>r.serial===81).recognisedDays=61;
 l.earnings.push(extra);l.insurance.push(insurance(extra,{category:extra.category}));l.earnings.reverse();
 const p=prepareSimplifiedPdf(get(l)),entry=year(p,2006),decision=prepareDetailedPlan([entry],true)[0];
 assert.equal(entry.status,'reported-base-baseline');assert.equal(decision.status,'estimated');assert.match(decision.reason,/4,6%/);
 const a=netEarnings(decision.row);assert.equal(a.days,365);assert.equal(a.assumedSequentialHistoricalContributions[0].gross,240003);assert.equal(a.assumedSequentialHistoricalContributions[0].afterContributions,198962);assert.equal(a.assumedSequentialHistoricalContributions[1].afterContributions,312843);
});

// Phase 138: complete disjoint wage and mandate periods were previously
// blocked in automatic preparation. Neither an earnings subset nor an
// independently reviewed mandate confirmation may enter the baseline.
for(const [y,wageRate,mandateRate] of [
 [1997,11.5,10],[1998,11.5,10],[1999,12.5,11],[2000,12.5,11],
 [2001,12.5,11],[2002,12.5,11],[2003,12.5,11.5],[2004,13.5,12.5],
 [2005,13.5,12.5],[2006,14.2,13.1],[2007,17,15.5],[2008,17,15.5],
 [2009,17,15.5],[2011,17.5,16],[2012,18.5,17],
])test(`sequential wage and mandate ${y}: separate standard deductions`,()=>{
 const l=sequentialHistoricalLayout(y,{category:'employee',regular:240000,contributionBase:null});
 const r=get(l),copy=structuredClone(r),p=prepareSimplifiedPdf(r),entry=year(p,y);
 assert.equal(p.status,'prepared');assert.equal(entry.status,'sequential-wage-mandate-baseline');
 assert.equal(entry.row.regular,600000);assert.equal(entry.row.days,days(`${y}-01-01`,`${y}-12-31`));
 assert.equal(entry.trace.concurrentDays,0);assert.equal(entry.trace.mandateBase,360000);
 assert.ok(p.assumptions.includes('sequential-wage-mandate'));assert.ok(!p.assumptions.includes('concurrent-ordinary'));
 const monthly={1999:22500,2000:25500,2001:40000,2002:50000,2003:50000,2004:53000,2005:57000,2006:62500,2007:65500,2008:69000,2009:71500,2011:78000,2012:93000}[y];
 const wageDays=days(`${y}-01-01`,`${y}-06-30`),mandateDays=184;
 const amount=monthly?Math.min(wageDays,Math.ceil(wageDays*240000/(6*monthly)))+Math.min(mandateDays,Math.ceil(mandateDays*360000/(6*monthly))):entry.row.days;
 assert.equal(p.input.amountServiceDays,p.input.serviceDays-entry.row.days+amount);
 assert.equal(entry.sequentialService?.amountDays,monthly?amount:undefined);
 assert.equal(p.assumptions.includes('assumed-sequential-service'),!!monthly);
 assert.equal(p.assumptions.includes('unresolved-sequential-service'),!monthly);
 const b=estimateSimplifiedPdf(r),e=estimatePdfComparison(r),d=e.result.detailed;
 assert.equal(e.status,'calculated');assert.equal(d.status,'calculated');assert.deepEqual(e.result.simplified,b.result.simplified);
 const decision=year(d,y),row=decision.row;
 assert.equal(decision.status,'estimated');assert.equal(row.assumedMandatePeriod,'1997-2012-sequential-standard');
 assert.equal(row.assumedMandateBase,360000);assert.equal(row.ordinaryInsuredIncome,undefined);
 const a=netEarnings(row),old=netEarnings(entry.row);
 assert.equal(old.regularAfterContributions,600000*(100-wageRate)/100);
 assert.equal(a.regularAfterContributions,Math.round(240000*(100-wageRate)/100)+Math.round(360000*(100-mandateRate)/100));
 const reference=netEarnings({...entry.row,regular:240000,ordinaryInsuredIncome:{kind:'standard-insured-mandate',gross:360000,paymentFrom:`${y}-07-01`,paymentTo:`${y}-12-31`,regimeConfirmed:true}});
 for(const field of ['regularAfterContributions','annualised','supplement','taxBase','tax','net','valorised','eligibleGross','days','ceiling'])assert.equal(a[field],reference[field]);
 assert.equal(d.calculation.days,b.result.simplified.days);assert.equal(d.calculation.serviceYears,b.result.simplified.serviceYears);
 const fill=privateMakFill(r);assert.equal(fill.final,b.result.simplified.final);assert.equal(fill.days,b.result.simplified.days);
 assert.deepEqual(r,copy);assert.throws(()=>calculateEstimates({...p.input,earnings:p.input.earnings.map(x=>x.year===y?row:x)}),/Simplified baseline/);
});
test('sequential wage and mandate allow uncovered gaps outside insurance and preserve annual regime rounding',()=>{
 const y=2006,l=sequentialHistoricalLayout(y,{category:'contractor',end:'2006-08-31',contributionBase:360003},{category:'employee',start:'2006-10-01',regular:120001,contributionBase:null});
 const extra=wage(y,{serial:82,start:'2006-12-01',end:'2006-12-31',regular:120002});
 l.earnings.find(r=>r.serial===81).end='2006-11-30';const i=l.insurance.find(r=>r.serial===81);i.end='2006-11-30';i.recognisedDays=61;
 l.earnings.push(extra);l.insurance.push(insurance(extra));
 l.earnings.reverse();const p=prepareSimplifiedPdf(get(l)),entry=year(p,y),d=prepareDetailedPlan([entry],true)[0];
 assert.equal(entry.status,'sequential-wage-mandate-baseline');assert.equal(entry.row.days,335);assert.equal(d.status,'estimated');
 assert.equal(entry.sequentialService,undefined);assert.ok(p.assumptions.includes('unresolved-sequential-service'));assert.equal(p.input.amountServiceDays,p.input.serviceDays);
 assert.match(d.reason,/4,6%/);assert.equal(netEarnings(d.row).regularAfterContributions,Math.round(240003*0.858)+Math.round(360003*0.869));
});
test('sequential wage and mandate exact aggregate ceiling, excess and incomplete records',()=>{
 const y=2006,cap=annualCaps[y-1994],w=Math.floor(cap/365)*181;
 const layout=(excess=0)=>sequentialHistoricalLayout(y,{category:'employee',regular:w,contributionBase:null},{contributionBase:cap-w+excess});
 const p=prepareSimplifiedPdf(get(layout()));assert.equal(p.status,'prepared');assert.equal(year(p,y).row.regular,cap);
 withheld(get(layout(1)),'unresolved-years');
 for(const mutate of [l=>l.earnings.pop(),l=>l.earnings.at(-1).contributionBase=null,l=>l.earnings.at(-1).bonus=1,l=>l.earnings.at(-1).unpaidDays=1,l=>l.earnings.at(-1).start='2006-07-02',l=>l.earnings.at(-1).ekhoEvidence=true]){
  const l=layout();mutate(l);withheld(get(l),'unresolved-years');
 }
 const transition=sequentialHistoricalLayout(2010,{category:'employee',regular:240000,contributionBase:null});withheld(get(transition),'unresolved-years');
 const entry=year(p,y);for(const change of [{concurrentDays:1},{excludedDays:1},{insuredDays:364},{reportedBase:entry.trace.reportedBase+1},{ceiling:{...entry.trace.ceiling,amount:cap-1}}])assert.equal(prepareDetailedPlan([{...entry,trace:{...entry.trace,...change}}],true)[0].status,'simplified');
 assert.throws(()=>netEarnings({...entry.row,year:2010,assumedMandateBase:100,assumedMandatePeriod:'1997-2012-sequential-standard'}),/Unexpected assumed mandate period/);
});

// Phase 139: the amount-service multiplier changes, never the earnings divisor.
test('separate wage and mandate service: above-minimum wage cannot offset below-minimum mandate',()=>{
 const y=2006,l=sequentialHistoricalLayout(y,{category:'employee',regular:450000,contributionBase:null},{contributionBase:120000});
 const r=get(l),p=prepareSimplifiedPdf(r),entry=year(p,y),t=entry.sequentialService;
 assert.equal(entry.status,'sequential-wage-mandate-baseline');
 assert.deepEqual(t.periods.map(p=>[p.category,p.service.gross,p.service.minimumWageTotal,p.service.insuredDays,p.service.amountDays]),[
  ['employee',450000,375000,181,181],['contractor',120000,375000,184,59]]);
 assert.equal(t.amountDays,240);assert.equal(t.insuredDays,365);assert.equal(entry.row.days,365);assert.equal(entry.row.regular,570000);
 assert.equal(p.input.amountServiceDays,p.input.serviceDays-125);assert.ok(p.assumptions.includes('assumed-proportional-service'));
 const e=estimatePdfComparison(r),b=e.result.simplified,d=e.result.detailed.calculation;
 assert.equal(b.serviceYears,19);assert.equal(d.serviceYears,19);assert.equal(b.days,p.input.earnings.reduce((n,r)=>n+r.days,0));assert.equal(d.days,b.days);
 const full=calculateEstimates({...p.input,amountServiceDays:p.input.serviceDays});
 assert.equal(full.simplified.serviceYears,20);assert.equal(full.simplified.monthly,b.monthly);assert.ok(full.simplified.final>b.final);
 const fill=privateMakFill(r);assert.equal(fill.years,19);assert.equal(fill.final,b.final);assert.equal(fill.days,b.days);
 l.insurance.reverse();l.earnings.reverse();assert.deepEqual(year(prepareSimplifiedPdf(get(l)),y).sequentialService,t);
});
test('separate sequential service with leap February, partial month and a gap',()=>{
 const y=2012,l=sequentialHistoricalLayout(y,{category:'employee',start:'2012-01-16',end:'2012-02-29',regular:71300,contributionBase:null},{start:'2012-04-01',end:'2012-06-30',contributionBase:139500});
 const p=prepareSimplifiedPdf(get(l)),entry=year(p,y),t=entry.sequentialService;
 assert.equal(entry.status,'sequential-wage-mandate-baseline');assert.equal(entry.row.days,136);
 assert.deepEqual(t.periods.map(p=>[p.service.minimumWageTotal,p.service.insuredDays,p.service.amountDays]),[[142600,45,23],[279000,91,46]]);
 assert.equal(t.amountDays,69);assert.equal(p.input.amountServiceDays,p.input.serviceDays-67);
});
test('implausibly low reported mandate base retains explicit service fallback, not invented eligibility',()=>{
 const p=prepareSimplifiedPdf(get(sequentialHistoricalLayout(2006,{category:'employee',regular:240000,contributionBase:null},{contributionBase:112499}))),entry=year(p,2006);
 assert.equal(entry.status,'sequential-wage-mandate-baseline');assert.equal(entry.sequentialService,undefined);assert.equal(p.input.amountServiceDays,p.input.serviceDays);
 assert.ok(p.assumptions.includes('unresolved-sequential-service'));assert.ok(!p.assumptions.includes('assumed-sequential-service'));
 const q=prepareSimplifiedPdf(get(sequentialHistoricalLayout(2006,{category:'employee',regular:240000,contributionBase:null},{contributionBase:112500})));
 assert.equal(year(q,2006).sequentialService.periods[1].service.amountDays,56);
});

// Phase 140: isolated historical mandate service, independent of netting windows.
for(const [y,minimum] of [[1998,19500],[1999,22500],[2000,25500],[2001,40000],[2002,50000],[2003,50000],[2004,53000],[2005,57000],[2006,62500],[2007,65500],[2008,69000],[2009,71500],[2010,73500],[2011,78000],[2012,93000]])test(`isolated historical mandate ${y}: half minimum`,()=>{
 const base=minimum*6,r=cappedBaseReview(y,{contributionBase:base}),copy=structuredClone(r),p=prepareSimplifiedPdf(r),e=year(p,y);
 const recognised=days(`${y}-01-01`,`${y}-12-31`);
 assert.equal(p.status,'prepared');assert.equal(e.status,'reported-base-baseline');assert.equal(e.row.regular,base);assert.equal(e.row.days,recognised);
 assert.deepEqual(e.proportionalService,{gross:base,minimumWageTotal:minimum*12,months:12,insuredDays:recognised,amountDays:183});
 assert.equal(p.input.amountServiceDays,p.input.serviceDays-recognised+183);
 assert.ok(p.assumptions.includes('assumed-mandate-service'));assert.ok(!p.assumptions.includes('unresolved-mandate-service'));
 const c=estimatePdfComparison(r);assert.equal(c.status,'calculated');
 const full=calculateEstimates({...p.input,amountServiceDays:p.input.serviceDays}).simplified;
 assert.deepEqual(c.result.simplified.annual,full.annual);assert.equal(c.result.simplified.days,full.days);
 assert.equal(c.result.simplified.serviceYears,Math.floor(p.input.amountServiceDays/365));assert.equal(c.result.simplified.serviceYears,full.serviceYears-1);
 if(y===2010)assert.equal(c.result.detailed.status,'not-prepared');
 else {assert.equal(c.result.detailed.status,'calculated');assert.equal(c.result.detailed.calculation.serviceYears,c.result.simplified.serviceYears);assert.equal(c.result.detailed.calculation.days,full.days);}
 assert.equal(privateMakFill(r).years,c.result.simplified.serviceYears);assert.deepEqual(r,copy);
});
// Phase 143: 1998 general minimum is now directly verified (sector assumption remains).
for(const [base,amount] of [[70199,null],[70200,110],[120000,188],[234000,365],[235000,365]])test(`1998 mandate general-reference boundary ${base}`,()=>{
 const p=prepareSimplifiedPdf(cappedBaseReview(1998,{contributionBase:base})),e=year(p,1998);
 assert.equal(p.status,'prepared');assert.equal(e.proportionalService?.amountDays??null,amount);
 assert.equal(!!e.mandateServiceUnresolved,amount===null);assert.equal(p.input.amountServiceDays,p.input.serviceDays-365+(amount??365));
});
test('1998 ordinary mandate spanning February sector boundary uses disclosed general reference',()=>{
 const p=prepareSimplifiedPdf(cappedBaseReview(1998,{start:'1998-02-20',end:'1998-03-10',contributionBase:6500})),e=year(p,1998);
 assert.equal(p.status,'prepared');assert.equal(e.row.days,19);assert.equal(e.proportionalService.minimumWageTotal,12350);assert.equal(e.proportionalService.amountDays,10);
 assert.equal(p.input.amountServiceDays,p.input.serviceDays-9);
 assert.ok(p.assumptions.includes('assumed-mandate-service'));
});
for(const [base,amount] of [[225000,110],[224999,null],[750000,365],[800000,365]])test(`historical mandate 2006 annual boundary ${base}`,()=>{
 const p=prepareSimplifiedPdf(cappedBaseReview(2006,{contributionBase:base})),e=year(p,2006);assert.equal(p.status,'prepared');
 assert.equal(e.proportionalService?.amountDays??null,amount);assert.equal(!!e.mandateServiceUnresolved,amount===null);assert.equal(p.input.amountServiceDays,p.input.serviceDays-365+(amount??365));
});
test('isolated 2012 mandate partial leap February: exact daily reference',()=>{
 const p=prepareSimplifiedPdf(cappedBaseReview(2012,{start:'2012-02-20',end:'2012-02-29',contributionBase:15500})),e=year(p,2012);
 assert.equal(p.status,'prepared');assert.equal(e.row.days,10);assert.equal(e.proportionalService.minimumWageTotal,31000);assert.equal(e.proportionalService.amountDays,5);assert.equal(p.input.amountServiceDays,p.input.serviceDays-5);
});
test('isolated 2010 mandate after January transition retains independent service and detailed deductions',()=>{
 const r=cappedBaseReview(2010,{start:'2010-02-01',end:'2010-12-31',contributionBase:404250}),p=prepareSimplifiedPdf(r),e=year(p,2010),c=estimatePdfComparison(r);
 assert.equal(p.status,'prepared');assert.equal(e.proportionalService.minimumWageTotal,808500);assert.equal(e.proportionalService.amountDays,167);
 assert.equal(c.result.detailed.status,'calculated');assert.equal(year(c.result.detailed,2010).row.assumedHistoricalPartialWindow,'2010-after-jan10');assert.equal(c.result.detailed.calculation.serviceYears,c.result.simplified.serviceYears);
});

// Phase 141: ordinary mandates do not use the employment contribution floor.
for(const [y,reference] of [[2020,1932000],[2021,2002400],[2022,2400000],[2023,2818800],[2024,3201600],[2025,3489600]])test(`ordinary mandate ${y}: half of period minimum`,()=>{
 const base=reference/2,r=get(baseCareer(y,'contractor',{contributionBase:base})),before=structuredClone(r),p=prepareSimplifiedPdf(r),e=year(p,y);
 const recognised=days(`${y}-01-01`,`${y}-12-31`);
 assert.equal(p.status,'prepared');assert.equal(e.status,'reported-base-baseline');assert.equal(e.row.regular,base);assert.equal(e.row.days,recognised);
 assert.deepEqual(e.proportionalService,{gross:base,minimumWageTotal:reference,months:12,insuredDays:recognised,amountDays:183});
 assert.equal(p.input.amountServiceDays,p.input.serviceDays-recognised+183);
 assert.ok(p.assumptions.includes('assumed-mandate-service'));assert.ok(!p.assumptions.includes('unresolved-mandate-service'));assert.equal(e.contributionFloor,undefined);assert.equal(e.contributionFloorUnresolved,undefined);
 const c=estimatePdfComparison(r);assert.equal(c.status,'calculated');const full=calculateEstimates({...p.input,amountServiceDays:p.input.serviceDays}).simplified;
 assert.deepEqual(c.result.simplified.annual,full.annual);assert.equal(c.result.simplified.days,full.days);assert.equal(c.result.simplified.serviceYears,full.serviceYears-1);
 assert.equal(privateMakFill(r).years,c.result.simplified.serviceYears);assert.deepEqual(r,before);
});
for(const [from,to,base,reference,amount] of [
 ['2020-01-01','2020-06-30',483000,966000,91],
 ['2020-07-01','2020-08-31',161000,322000,31],
 ['2020-09-01','2020-12-31',322000,644000,61],
 ['2020-06-15','2020-07-15',83183,161000*31/30,16],
 ['2021-01-01','2021-02-28',164200,328400,30],
 ['2023-11-01','2023-12-31',249400,498800,31],
])test(`ordinary mandate service across ${from}/${to}`,()=>{
 const y=Number(from.slice(0,4)),r=get(baseCareer(y,'contractor',{start:from,end:to,contributionBase:base})),p=prepareSimplifiedPdf(r),e=year(p,y);
 assert.equal(p.status,'prepared');assert.equal(e.row.regular,base);assert.equal(e.row.days,days(from,to));assert.equal(e.proportionalService.minimumWageTotal,reference);assert.equal(e.proportionalService.amountDays,amount);assert.equal(e.contributionFloor,undefined);
 assert.equal(p.input.amountServiceDays,p.input.serviceDays-e.row.days+amount);
});
for(const [base,amount] of [[1046879,null],[1046880,110],[3489600,365],[4000000,365]])test(`2025 mandate service plausibility and full recognition ${base}`,()=>{
 const p=prepareSimplifiedPdf(get(baseCareer(2025,'contractor',{contributionBase:base}))),e=year(p,2025);
 assert.equal(p.status,'prepared');assert.equal(e.proportionalService?.amountDays??null,amount);assert.equal(!!e.mandateServiceUnresolved,amount===null);assert.equal(p.input.amountServiceDays,p.input.serviceDays-365+(amount??365));
});
test('2020 split mandate retains explicit unresolved service fallback',()=>{
 const p=prepareSimplifiedPdf(get(transitionCareer())),e=year(p,2020);assert.equal(p.status,'prepared');assert.equal(e.proportionalService,undefined);assert.equal(e.mandateServiceUnresolved,true);
});
// Phase 144: ordinary 2026 mandate, not the separately registered long-term regime.
function mandate2026(base,overrides={},category='contractor',historicalRefinement=false) {
 const l=historicalRefinement?baseCareer(2011,'contractor',{contributionBase:3600000}):career(),w=wage(2026,{category,regular:null,contributionBase:base,end:'2026-03-31',...overrides});
 l.earnings.push(w);l.insurance.push(insurance(w,{category}));l.serviceStatements[0].end=w.end;l.serviceStatements[0].days+=days(w.start,w.end);
 return get(l,'2026-04-01');
}
test('2026 ordinary mandate: both modes reduce amount service without changing earnings',()=>{
 const r=mandate2026(484200,{},'contractor',true),copy=structuredClone(r),p=prepareSimplifiedPdf(r),e=year(p,2026);
 assert.equal(p.status,'prepared');assert.equal(e.status,'reported-base-baseline');assert.equal(e.row.regular,484200);assert.equal(e.row.days,90);
 assert.deepEqual(e.proportionalService,{gross:484200,minimumWageTotal:968400,months:3,insuredDays:90,amountDays:45});
 assert.equal(p.input.amountServiceDays,p.input.serviceDays-45);assert.equal(e.contributionFloor,undefined);assert.equal(e.contributionFloorUnresolved,undefined);
 assert.ok(p.assumptions.includes('assumed-mandate-service'));assert.ok(!p.assumptions.includes('unresolved-mandate-service'));
 const c=estimatePdfComparison(r),full=calculateEstimates({...p.input,amountServiceDays:p.input.serviceDays}).simplified;
 assert.equal(c.status,'calculated');assert.deepEqual(c.result.simplified.annual,full.annual);assert.equal(c.result.simplified.days,full.days);
 assert.equal(c.result.detailed.status,'calculated');assert.equal(c.result.detailed.calculation.serviceYears,c.result.simplified.serviceYears);
 assert.equal(privateMakFill(r).years,c.result.simplified.serviceYears);assert.deepEqual(r,copy);
});
for(const [base,amount] of [[290519,null],[290520,27],[968400,90],[1000000,90]])test(`2026 ordinary mandate: plausibility/full reference ${base}`,()=>{
 const p=prepareSimplifiedPdf(mandate2026(base)),e=year(p,2026);
 assert.equal(p.status,'prepared');assert.equal(e.row.regular,base);assert.equal(e.proportionalService?.amountDays??null,amount);
 assert.equal(!!e.mandateServiceUnresolved,amount===null);assert.equal(p.input.amountServiceDays,p.input.serviceDays-90+(amount??90));
 assert.equal(e.contributionFloor,undefined);
});
test('2026 ordinary mandate: partial February uses 1/30 of general minimum',()=>{
 const p=prepareSimplifiedPdf(mandate2026(80700,{start:'2026-02-11',end:'2026-02-25'})),e=year(p,2026);
 assert.equal(p.status,'prepared');assert.equal(e.row.days,15);assert.equal(e.proportionalService.minimumWageTotal,161400);assert.equal(e.proportionalService.amountDays,8);
 assert.equal(p.input.amountServiceDays,p.input.serviceDays-7);
});
test('2026 unknown/explicit long-term category cannot enter ordinary preparation',()=>{
 const r=mandate2026(484200,{},'other');const e=withheld(r,'unresolved-years');assert.equal(year(e,2026).status,'unavailable');
});

// Phase 142: already recognised ordinary mandates under the pre-Tbj 1997 regime.
test('1997 ordinary mandate: both modes reduce amount service without changing earnings',()=>{
 const r=cappedBaseReview(1997,{contributionBase:120000}),copy=structuredClone(r),p=prepareSimplifiedPdf(r),e=year(p,1997);
 assert.equal(p.status,'prepared');assert.equal(e.status,'reported-base-baseline');assert.equal(e.row.regular,120000);assert.equal(e.row.days,365);
 assert.deepEqual(e.proportionalService,{gross:120000,minimumWageTotal:204000,months:12,insuredDays:365,amountDays:215});
 assert.equal(p.input.amountServiceDays,p.input.serviceDays-150);
 assert.ok(p.assumptions.includes('assumed-mandate-service'));assert.ok(!p.assumptions.includes('unresolved-mandate-service'));
 const c=estimatePdfComparison(r),full=calculateEstimates({...p.input,amountServiceDays:p.input.serviceDays}).simplified;
 assert.equal(c.status,'calculated');assert.deepEqual(c.result.simplified.annual,full.annual);assert.equal(c.result.simplified.days,full.days);
 assert.equal(c.result.detailed.status,'calculated');assert.equal(c.result.detailed.calculation.serviceYears,c.result.simplified.serviceYears);
 assert.equal(privateMakFill(r).years,c.result.simplified.serviceYears);assert.deepEqual(r,copy);
});
test('1997 ordinary mandate: partial June uses general daily minimum',()=>{
 const p=prepareSimplifiedPdf(cappedBaseReview(1997,{start:'1997-06-11',end:'1997-06-25',contributionBase:6000})),e=year(p,1997);
 assert.equal(p.status,'prepared');assert.equal(e.row.days,15);assert.equal(e.proportionalService.minimumWageTotal,8500);assert.equal(e.proportionalService.amountDays,11);
 assert.equal(p.input.amountServiceDays,p.input.serviceDays-4);
});
for(const [base,amount] of [[61199,null],[61200,110],[204000,365],[205000,365]])test(`1997 mandate general-reference plausibility and recognition ${base}`,()=>{
 const p=prepareSimplifiedPdf(cappedBaseReview(1997,{contributionBase:base})),e=year(p,1997);
 assert.equal(p.status,'prepared');assert.equal(e.proportionalService?.amountDays??null,amount);
 assert.equal(!!e.mandateServiceUnresolved,amount===null);assert.equal(p.input.amountServiceDays,p.input.serviceDays-365+(amount??365));
});

// Phase 154: renderer structure with a minimal element double, not a browser
// accessibility/layout test. Reuse independently invented calculation cases.
class PreviewElement {
  constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.className='';this.open=false;}
  append(...children){this.children.push(...children);}
  get childElementCount(){return this.children.length;}
  addEventListener(event,action){if(event==='click')this.click=action;else if(event==='input')this.oninput=action;}
  setAttribute(){}
  replaceChildren(...children){this.children=children;}
  replaceWith(next){this.replacement=next;}
  querySelector(tag){return previewFind(this,n=>n.tag===tag);}
  focus(){this.focused=true;}
}
const previewText=node=>[node.textContent,...node.children.map(previewText)].join(' ');
const previewFind=(node,predicate)=>predicate(node)?node:node.children.map(n=>previewFind(n,predicate)).find(Boolean);
async function renderPreview(review,years=[]){
  const {renderBaseline}=await import('../dist/pdf/review-ui.js');
  const previous=globalThis.document;
  globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try{return renderBaseline(review,years);}finally{
    if(previous===undefined)delete globalThis.document;else globalThis.document=previous;
  }
}
test('PDF overview keeps ordinary result visible and annual details closed',async()=>{
  const view=await renderPreview(normal());
  const comparison=view.children.find(n=>n.className==='pdf-estimate-comparison');
  assert.ok(comparison);assert.match(previewText(comparison),/274\s490 Ft/);
  const optional=previewFind(comparison,n=>n.className==='pdf-amount-details');assert.equal(optional.open,false);assert.equal(comparison.children.filter(n=>n.tag==='div').length,1);
  assert.ok(view.children.some(n=>n.className==='notice'));
  const details=view.children.find(n=>n.className==='pdf-calculation-details');
  assert.equal(details.open,false);assert.ok(view.children.indexOf(comparison)<view.children.indexOf(details));
  assert.ok(previewFind(details,n=>n.tag==='table'));
  assert.equal(view.children.some(n=>n.className==='pdf-expert-details'),false);
});
test('blocked PDF shows blockers before optional closed conditional controls',async()=>{
  const view=await renderPreview(get(missingWageHistory()));
  assert.equal(view.children.some(n=>n.className==='pdf-estimate-comparison'),false);
  assert.ok(view.children.some(n=>n.tag==='p'&&n.textContent.includes('Nem előkészíthető évek: 1994, 1995')));
  const scenarios=view.children.find(n=>n.className==='pdf-scenario-tools');
  assert.equal(scenarios.open,false);assert.match(previewText(scenarios),/1994: igazolhatatlan kereset/);
  assert.match(previewText(scenarios),/1995: igazolhatatlan kereset/);
});
test('conditional result keeps selected years, reset and deferred benefits visible, research separate',async()=>{
  const view=await renderPreview(get(mixed1998History()),[1998]);
  assert.ok(view.children.some(n=>n.className==='notice'&&n.textContent.includes('1998')));
  assert.ok(view.children.some(n=>n.tag==='button'&&n.textContent.includes('Vissza')));
  const comparison=view.children.find(n=>n.className==='pdf-estimate-comparison');
  assert.match(previewText(comparison),/az ellátások kedvezőbb beszámítása még nem teljes/);
  assert.match(previewText(view.children.find(n=>n.className==='pdf-calculation-details')),/Kedvezőbb ellátásszámítás még nem készült: 1998/);
  const expert=view.children.find(n=>n.className==='pdf-expert-details');
  assert.equal(expert.open,false);assert.match(previewText(expert),/matematikai felső korlát/);
  assert.match(previewText(expert),/Történeti GYES/);
});

// Phase 155: grouped consent uses the same narrow per-year scenarios and
// existing calculation gates. Synthetic fixtures only.
test('blocked overview offers all supported scenarios together with one-click consent',async()=>{
  const l=sequentialHistory(),mix=mixed1998History();l.earnings.push(...mix.earnings.slice(-4));l.insurance.push(mix.insurance.at(-1),insurance(wage(1994,{serial:99})));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{start:'1994-01-01',years:Math.floor(total/365),days:total%365});
  const r=get(l),before=structuredClone(r),view=await renderPreview(r);
  const offer=view.children.find(n=>n.className==='pdf-scenario-offer');assert.ok(offer);
  assert.match(previewText(offer),/1994:.*1996:.*1998:/);
  assert.ok(view.children.some(n=>n.className==='pdf-blocked-heading'));
  assert.ok(!view.children.some(n=>n.className==='pdf-estimate-comparison'));
  const action=previewFind(offer,n=>n.tag==='button'),previousDocument=globalThis.document,previousWindow=globalThis.window;
  assert.match(previewText(offer),/A hiányzó kereset nem tekinthető nullának/);
  assert.match(previewText(offer),/A gombra kattintva elfogadja a felsorolt feltételezéseket/);
  globalThis.document={createElement:tag=>new PreviewElement(tag)};globalThis.window={confirm:()=>assert.fail('Grouped action must not prompt again')};
  try {
    action.click();const next=view.replacement;assert.ok(next);
    assert.ok(next.children.some(n=>n.className==='pdf-estimate-comparison'));
    assert.match(previewText(next),/Feltételes számítás: 1994, 1996, 1998/);
    assert.ok(next.children.some(n=>n.className==='pdf-favourable-notice'));
    assert.ok(next.children.some(n=>n.className==='notice'&&n.textContent.includes('Számítási bizonytalanság')));
    next.children.find(n=>n.tag==='button'&&n.textContent.includes('Vissza')).click();
    assert.ok(next.replacement.children.some(n=>n.className==='pdf-scenario-offer'));
  } finally {
    if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;
    if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;
  }
  assert.deepEqual(r,before);
});
test('grouped offer cannot bypass unsupported years or structural problems',async()=>{
  for(const modify of [l=>l.earnings.at(-1).regular=null,l=>l.issues.push({page:1,code:'invalid-row'})]) {
    const l=missingWageHistory();modify(l);const view=await renderPreview(get(l));
    assert.ok(!view.children.some(n=>n.className==='pdf-scenario-offer'));
    assert.ok(!view.children.some(n=>n.className==='pdf-estimate-comparison'));
  }
});
test('overview distinguishes reported service and uncovered tail before any result',async()=>{
  const view=await renderPreview(get(missingWageHistory()));
  assert.match(previewText(view),/A dokumentumban elismert szolgálati idő:/);
  const full=await renderPreview(normal());
  assert.ok(full.children.some(n=>n.tag==='p'&&n.textContent.includes('A PDF-alapösszeg a')));
});

// Phase 156: independently invented records; the PDF-only path stays immutable.
const recentPeriod=(from,to,monthlyGross=420000,dailyHours=8)=>({from,to,monthlyGross,dailyHours});
function careerThrough2024(){
 const l=career(Array.from({length:20},(_,i)=>wage(2005+i)));
 Object.assign(l.serviceStatements[0],{start:'2005-01-01',end:'2024-12-31'});return get(l);
}
test('recent employment: annual aggregation across a wage/hour change, separate service and divisor',()=>{
 const r=careerThrough2024(),copy=structuredClone(r),p=prepareSimplifiedPdf(r),before=estimatePdfComparison(r);
 const periods=[recentPeriod('2025-01','2025-12'),recentPeriod('2026-01','2026-09',390000),recentPeriod('2026-10','2026-11',195000,4)];
 const {supplement:s,result}=estimateSupplementedPdf(r,periods);
 assert.deepEqual(s.annual.map(a=>[a.row.year,a.row.regular,a.row.days,a.service.amountDays]),[[2025,5040000,365,365],[2026,3900000,334,334]]);
 assert.equal(s.addedServiceDays,699);assert.equal(s.addedAmountDays,699);assert.equal(s.uncoveredDays,0);
 const expected={...p.input,serviceDays:p.input.serviceDays+699,amountServiceDays:p.input.amountServiceDays+699,earnings:[...p.input.earnings,{year:2025,regular:5040000,bonus:0,exempt:0,days:365},{year:2026,regular:3900000,bonus:0,exempt:0,days:334}]};
 assert.deepEqual(result.simplified,calculateEstimates(expected).simplified);
 assert.deepEqual(estimatePdfComparison(r),before);assert.deepEqual(r,copy);
});
test('recent employment: below-minimum ordinary part-time base reduces amount days only',()=>{
 const r=normal(),p=prepareSimplifiedPdf(r),{supplement:s,result}=estimateSupplementedPdf(r,[recentPeriod('2026-01','2026-11',161400,4)]);
 assert.equal(s.addedServiceDays,334);assert.equal(s.addedAmountDays,167);assert.equal(s.input.serviceDays,p.input.serviceDays+334);assert.equal(s.input.amountServiceDays,p.input.amountServiceDays+167);
 assert.equal(result.simplified.annual.at(-1).days,334);
});
test('recent employment: gap is disclosed, no fabricated earnings or service',()=>{
 const {supplement:s}=estimateSupplementedPdf(normal(),[recentPeriod('2026-02','2026-04')]);
 assert.equal(s.addedServiceDays,89);assert.equal(s.uncoveredDays,245);
});
test('recent employment: supported conditional detail still reruns using new annual rows',()=>{
 const r=get(mixed1998History()),p=prepareSimplifiedPdf(r,[1998]);
 assert.equal(p.status,'prepared');const before=estimatePdfComparison(r,[1998]);assert.equal(before.result.detailed.status,'conditional-calculated');
 const {supplement:s,result}=estimateSupplementedPdf(r,[recentPeriod('2026-01','2026-11')],[1998]);
 assert.equal(result.detailed.status,'conditional-calculated');assert.equal(result.detailed.calculation.days,before.result.detailed.calculation.days+s.addedServiceDays);
 assert.ok(result.detailed.deferredBenefitYears.includes(1998));assert.deepEqual(result.detailed.calculation.annual.at(-1),result.simplified.annual.at(-1));
 assert.throws(()=>estimateSupplementedPdf(r,[recentPeriod('2026-01','2026-11')]),/Előbb/);
});
test('recent employment: award boundary, same-year coverage, malformed and unsupported inputs fail closed',()=>{
 assert.deepEqual(recentEmploymentWindow('2024-12-31','2026-12-01'),{from:'2025-01',to:'2026-11'});
 assert.deepEqual(recentEmploymentWindow('2025-03-31','2026-12-15'),{from:'2026-01',to:'2026-11'});
 assert.equal(recentEmploymentWindow('2026-01-31','2026-12-01'),undefined);
 assert.equal(recentEmploymentWindow('2024-12-31','2027-06-22'),undefined);
 const p=prepareSimplifiedPdf(normal()).input;
 for(const periods of [[],[recentPeriod('2025-12','2026-01')],[recentPeriod('2026-11','2026-12')],[recentPeriod('2026-02','2026-01')],[recentPeriod('2026-02-01','2026-02')],[recentPeriod('2026-01','2026-01',0)],[recentPeriod('2026-01','2026-01',96839,1)],[recentPeriod('2026-01','2026-01',161400,8)],[recentPeriod('2026-01','2026-01',420000,9)],[recentPeriod('2026-01','2026-03'),recentPeriod('2026-03','2026-05')],[recentPeriod('2026-01','2026-03'),recentPeriod('2026-05','2026-06')]])assert.throws(()=>prepareRecentEmployment(p,'2025-12-31',periods),RangeError);
 assert.throws(()=>prepareRecentEmployment(p,'2024-12-31',[recentPeriod('2025-01','2025-12')]),/azonos kereseti év/);
});
test('recent employment UI: visible only after a valid baseline, no stale result after input edit',async()=>{
 const view=await renderPreview(normal()),panel=view.children.find(n=>n.className==='pdf-recent-employment');assert.ok(panel);
 assert.equal((await renderPreview(get(missingWageHistory()))).children.some(n=>n.className==='pdf-recent-employment'),false);
 const row=previewFind(panel,n=>n.className==='pdf-recent-row'),inputs=row.children.filter(n=>n.tag==='label').map(n=>n.children[0]);
 assert.deepEqual(inputs.map(i=>i.value),['2026-01','2026-11','','8']);inputs[2].value='420000';
 const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
 try {
  previewFind(panel,n=>n.tag==='button'&&n.textContent==='Kiegészített tesztszámítás').click();
  assert.match(previewText(panel),/További szolgálati idő: 334 nap/);assert.match(previewText(panel),/Kiegészített egyszerűsített teszt/);
  inputs[2].value='';inputs[2].oninput();assert.doesNotMatch(previewText(panel),/Kiegészített egyszerűsített teszt/);
 } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('recent employment: supported favourable comparison recomputes both alternatives',()=>{
 const r=get(gyesCareer()),before=estimatePdfComparison(r),{supplement:s,result}=estimateSupplementedPdf(r,[recentPeriod('2026-01','2026-11')]);
 assert.equal(result.detailed.status,'favourable-calculated');const c=result.detailed.comparison;
 assert.equal(c.included.days,before.result.detailed.comparison.included.days+s.addedServiceDays);
 assert.equal(c.excluded.days,before.result.detailed.comparison.excluded.days+s.addedServiceDays);
 assert.equal(c.excluded.final,result.simplified.final);assert.equal(c.included.serviceYears,c.excluded.serviceYears);
 assert.deepEqual(c.commonAnnual.find(a=>a.year===2026),result.simplified.annual.find(a=>a.year===2026));
});
test('recent employment: split rate changes do not create separate proportional-service rounding',()=>{
 const r=normal(),periods=[recentPeriod('2026-01','2026-02',161400,4),recentPeriod('2026-03','2026-03',161400,4)];
 const {supplement:s}=estimateSupplementedPdf(r,periods);assert.equal(s.addedServiceDays,90);assert.equal(s.addedAmountDays,45);
});

// Hypothetical 2027 scenario: independently invented records only.
test('forecast through December uses annual 2026 service and scales through 2025 only',async()=>{
 const {forecastPdf2027}=await import('../dist/pdf/simplified-estimate.js');
 const r=careerThrough2024(), before=structuredClone(r);
 const periods=[recentPeriod('2025-01','2025-12'),recentPeriod('2026-01','2026-09',390000),recentPeriod('2026-10','2026-12',195000,4)];
 const scenario={start:'2027-07-01',growthTenths:100,extraServiceDays:90};
 const f=forecastPdf2027(r,periods,scenario), zero=forecastPdf2027(r,periods,{...scenario,growthTenths:0,extraServiceDays:0});
 assert.equal(f.supplement.addedServiceDays,730);assert.equal(f.supplement.addedAmountDays,730);
 assert.equal(f.supplement.uncoveredDays,0);assert.equal(f.simplified.serviceDays,zero.simplified.serviceDays+90);
 assert.equal(f.simplified.days,zero.simplified.days);
 assert.equal(f.simplified.annual.find(a=>a.year===2025).forecastFactorThousandths,1100);
 assert.equal(f.simplified.annual.find(a=>a.year===2026).forecastFactorThousandths,1000);
 assert.equal(f.simplified.annual.find(a=>a.year===2026).valorised,zero.simplified.annual.find(a=>a.year===2026).valorised);
 assert.ok(f.simplified.final>zero.simplified.final);assert.deepEqual(r,before);
 assert.throws(()=>estimateSupplementedPdf(r,periods),/teljes hónapokra/);
 for(const change of [{start:'2026-12-31'},{start:'2027-02-29'},{extraServiceDays:182},{growthTenths:100.1}])assert.throws(()=>forecastPdf2027(r,periods,{...scenario,...change}),RangeError);
});
test('forecast UI shares wage rows and clears stale forecast on edits',async()=>{
 const view=await renderPreview(normal()),panel=view.children.find(n=>n.className==='pdf-recent-employment');
 const forecast=previewFind(panel,n=>n.className==='pdf-retirement-forecast');assert.ok(forecast);
 const row=previewFind(panel,n=>n.className==='pdf-recent-row'),inputs=row.children.filter(n=>n.tag==='label').map(n=>n.children[0]);
 inputs[1].value='2026-12';inputs[2].value='420000';
 const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
 try {
  previewFind(forecast,n=>n.tag==='button'&&n.textContent==='2027. évi előrejelzés').click();
  assert.match(previewText(forecast),/Egyszerűsített előrejelzés/);assert.match(previewText(forecast),/Ez előrejelzés, nem hivatalos nyugdíjszámítás/);
  inputs[2].oninput();assert.doesNotMatch(previewText(forecast),/Egyszerűsített előrejelzés/);
 } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('forecast re-evaluates both supported favourable branches instead of carrying the old selection',async()=>{
 const {forecastPdf2027}=await import('../dist/pdf/simplified-estimate.js');
 const {forecast2027}=await import('../dist/pdf/retirement-forecast.js');
 const r=get(gyesCareer()),before=estimatePdfComparison(r);
 assert.equal(before.result.detailed.status,'favourable-calculated');
 const scenario={start:'2027-07-01',growthTenths:120,extraServiceDays:60};
 const f=forecastPdf2027(r,[recentPeriod('2026-01','2026-12')],scenario);
 const c=before.result.detailed.comparison,extra=f.supplement.annual.map(a=>netEarnings(a.row));
 const branch=k=>forecast2027([...c.commonAnnual,...c[k].annual,...extra],f.supplement.serviceDays,f.supplement.amountServiceDays,scenario);
 assert.equal(f.detailed.final,Math.max(branch('included').final,branch('excluded').final));
});
test('forecast rejects insufficient coverage and does not invent wage supplementation',async()=>{
 const {forecast2027}=await import('../dist/pdf/retirement-forecast.js');
 assert.throws(()=>forecast2027([{year:2026,net:250000,days:30,factorThousandths:1000}],20*365,20*365,{start:'2027-07-01',growthTenths:100,extraServiceDays:0}),/lefedettség/);
});

// Phase 159: illustrative parameter sensitivity, no personal fixtures.
test('forecast sensitivity preserves central result and exactly reconciles simplified attribution',async()=>{
 const {forecastPdf2027,forecastPdf2027Sensitivity}=await import('../dist/pdf/simplified-estimate.js');
 const {pensionAmount}=await import('../dist/pension.js');
 const r=careerThrough2024(),snapshot=structuredClone(r),periods=[recentPeriod('2025-01','2026-11')];
 const scenario={start:'2027-07-01',growthTenths:100,extraServiceDays:90};
 const s=forecastPdf2027Sensitivity(r,periods,scenario),p=prepareSimplifiedPdf(r).input;
 assert.deepEqual(s.rates,{lower:80,central:100,upper:120});
 for(const k of ['lower','central','upper']) assert.deepEqual(s[k],forecastPdf2027(r,periods,{...scenario,growthTenths:s.rates[k]}));
 assert.ok(s.lower.simplified.final<s.central.simplified.final&&s.central.simplified.final<s.upper.simplified.final);
 const zero=forecastPdf2027(r,periods,{...scenario,growthTenths:0}),b=s.breakdown;
 assert.equal(b.baseline,estimatePdfComparison(r).result.simplified.final);
 assert.equal(b.baseline+b.earnings,pensionAmount(zero.simplified.total,zero.simplified.days,p.amountServiceDays,p.pensionType,0,p.serviceDays).final);
 assert.equal(b.baseline+b.earnings+b.service,zero.simplified.final);
 assert.equal(b.baseline+b.earnings+b.service+b.valorisation,b.final);
 assert.equal(b.final,s.central.simplified.final);assert.equal(s.central.supplement.uncoveredDays,31);assert.deepEqual(r,snapshot);
});
test('forecast sensitivity clips rates at bounds and handles zero or negative growth',async()=>{
 const {forecastSensitivityRates}=await import('../dist/pdf/retirement-forecast.js');
 const {forecastPdf2027Sensitivity}=await import('../dist/pdf/simplified-estimate.js');
 assert.deepEqual(forecastSensitivityRates(-500),{lower:-500,central:-500,upper:-480});
 assert.deepEqual(forecastSensitivityRates(1000),{lower:980,central:1000,upper:1000});
 for(const invalid of [-501,1001,10.5,NaN])assert.throws(()=>forecastSensitivityRates(invalid),RangeError);
 const r=normal(),periods=[recentPeriod('2026-01','2026-12')],scenario={start:'2027-01-01',extraServiceDays:0};
 const zero=forecastPdf2027Sensitivity(r,periods,{...scenario,growthTenths:0});assert.equal(zero.breakdown.valorisation,0);
 const negative=forecastPdf2027Sensitivity(r,periods,{...scenario,growthTenths:-100});assert.ok(negative.breakdown.valorisation<0);
});
test('forecast sensitivity reassesses supported benefit alternatives at each rate',async()=>{
 const {forecastPdf2027,forecastPdf2027Sensitivity}=await import('../dist/pdf/simplified-estimate.js');
 const r=get(gyesCareer()),periods=[recentPeriod('2026-01','2026-12')],scenario={start:'2027-07-01',growthTenths:100,extraServiceDays:60};
 const s=forecastPdf2027Sensitivity(r,periods,scenario);
 for(const k of ['lower','central','upper'])assert.deepEqual(s[k].detailed,forecastPdf2027(r,periods,{...scenario,growthTenths:s.rates[k]}).detailed);
});
test('forecast UI displays uncovered days before central result and three scenarios with separate uncertainty',async()=>{
 const view=await renderPreview(normal()),panel=view.children.find(n=>n.className==='pdf-recent-employment'),forecast=previewFind(panel,n=>n.className==='pdf-retirement-forecast');
 const row=previewFind(panel,n=>n.className==='pdf-recent-row'),inputs=row.children.filter(n=>n.tag==='label').map(n=>n.children[0]);
 inputs[1].value='2026-11';inputs[2].value='420000';
 const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
 try {
  previewFind(forecast,n=>n.tag==='button'&&n.textContent==='2027. évi előrejelzés').click();
  const cards=previewFind(forecast,n=>n.className==='pdf-estimate-comparison'),parent=previewFind(forecast,n=>n.children.includes(cards));
  const gap=parent.children.find(n=>n.className==='notice'&&n.textContent.includes('31 nap nincs lefedve'));
  assert.ok(gap);assert.ok(parent.children.indexOf(gap)<parent.children.indexOf(cards));
  assert.equal(cards.children.length,1);assert.match(previewText(cards),/8–12% bérnövekedéssel/);assert.doesNotMatch(previewText(cards),/Részletes előrejelzés/);
  const {forecastPdf2027Sensitivity}=await import('../dist/pdf/simplified-estimate.js');
  const expected=forecastPdf2027Sensitivity(normal(),[recentPeriod('2026-01','2026-11')],{start:'2027-01-01',growthTenths:100,extraServiceDays:0});
  const format=n=>new Intl.NumberFormat('hu-HU').format(n);
  assert.equal(previewFind(cards,n=>n.className==='amount').textContent,`${format(expected.central.simplified.final)} Ft/hó`);
  assert.ok(parent.children.some(n=>n.className==='notice'&&n.textContent.includes('A jogosultságot nem vizsgáljuk.')));
  const sensitivity=previewFind(forecast,n=>n.className==='pdf-forecast-sensitivity');
  assert.match(previewText(sensitivity),/8%.*10%.*12%/);assert.ok(previewText(sensitivity).includes(`Részletes előrejelzés: ${expected.central.detailed?format(expected.central.detailed.final)+'/hó':'nem érhető el'}`));assert.equal(sensitivity.open,false);assert.match(previewText(sensitivity),/Csak a bérnövekedés változik/);assert.doesNotMatch(previewText(forecast),/nem valószínűségi tartomány/);
  const breakdown=previewFind(forecast,n=>n.className==='pdf-forecast-breakdown');assert.equal(breakdown.open,false);assert.match(previewText(breakdown),/További szolgálati idő hatása/);
  inputs[2].oninput();assert.equal(previewFind(forecast,n=>n.className==='pdf-forecast-sensitivity'),undefined);
 } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});


test('planning UI prioritises forecast, keeps scope visible and prevents the 2026 cutoff error',async()=>{
 const view=await renderPreview(normal()),panel=view.children.find(n=>n.className==='pdf-recent-employment');
 const forecast=previewFind(panel,n=>n.className==='pdf-retirement-forecast'),optional=previewFind(panel,n=>n.className==='pdf-recent-test');
 assert.ok(panel.children.indexOf(forecast)<panel.children.indexOf(optional));assert.equal(optional.open,false);
 const row=previewFind(panel,n=>n.className==='pdf-recent-row'),inputs=row.children.filter(n=>n.tag==='label').map(n=>n.children[0]);
 const compare=previewFind(optional,n=>n.tag==='button'),action=previewFind(forecast,n=>n.tag==='button');
 assert.equal(action.className,'primary');assert.equal(compare.disabled,false);
 inputs[1].value='2026-12';inputs[1].oninput();assert.equal(compare.disabled,true);assert.match(previewText(optional),/csak 2026-11-ig/);
 inputs[2].value='420000';const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
 try {
  action.click();assert.match(previewText(forecast),/Egyszerűsített előrejelzés/);assert.match(previewText(forecast),/8–12% bérnövekedéssel/);
  compare.click();assert.doesNotMatch(previewText(optional),/Kiegészített egyszerűsített teszt/);assert.match(previewText(forecast),/Egyszerűsített előrejelzés/);
  inputs[1].value='2026-11';inputs[1].oninput();assert.equal(compare.disabled,false);assert.doesNotMatch(previewText(forecast),/Egyszerűsített előrejelzés/);
  compare.click();assert.match(previewText(optional),/Kiegészített egyszerűsített teszt/);
  const fields=previewFind(forecast,n=>n.className==='pdf-forecast-fields');fields.children[1].children[0].oninput();
  assert.match(previewText(optional),/Kiegészített egyszerűsített teszt/);
 } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 164: independently invented records; no authentic payroll values.
function ekhoCareer(y=2021) {
  const l=career(),w=l.earnings.find(r=>r.start.startsWith(String(y)));
  w.paidPensionContribution=360000;
  const extra=wage(y,{serial:90,category:'ekho',ekhoEvidence:true,start:`${y}-02-01`,end:`${y}-09-30`,regular:null,contributionBase:1000000,paidPensionContribution:39000});
  l.earnings.push(extra);return l;
}
test('EKHO stays blocked by default; opt-in preserves service and counts only wage days, with one notional tax',()=>{
  const r=get(ekhoCareer()),p=prepareSimplifiedPdf(r,ekhoAcceptance(r,2021));
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
  assert.equal(blockedYearProbe(r).years.find(y=>y.year===2021).ekhoScenarioAvailable,true);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  const e=year(p,2021);assert.equal(e.status,'ekho-scenario');assert.equal(e.row.regular,4210000);assert.equal(e.row.days,365);
  assert.equal(e.trace.afterContributions,576450);assert.ok(p.assumptions.includes('confirmed-composed-ekho-scenario'));
  const n=netEarnings(e.row);assert.equal(n.eligibleGross,4210000);assert.equal(n.regularAfterContributions,3510450);assert.equal(n.tax,526568);assert.equal(n.net,2983882);
  assert.equal(n.assumedEkhoContribution.contributions,33550);
  const result=estimatePdfComparison(r,ekhoAcceptance(r,2021));assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.equal(result.result.detailed.calculation.annual.find(a=>a.year===2021).net,n.net);
  assert.throws(()=>privateMakFill(r,ekhoAcceptance(r,2021)),/EKHO scenario not representable/);
});
test('EKHO accepts both reporting patterns and a bounded rounding deviation, across the supported years',()=>{
  for(let y=2015;y<=2021;y++) {
    const l=ekhoCareer(y),e=l.earnings.at(-1);
    e.paidPensionContribution=y%2?150000:39002;
    const r=get(l),p=prepareSimplifiedPdf(r,ekhoAcceptance(r,y));assert.equal(p.status,'prepared',String(y));
    const a=netEarnings(year(p,y).row);assert.equal(a.assumedEkhoContribution.afterContributions,576450);
    assert.equal(a.tax, y===2015?561672:526568);
  }
});
test('split wage periods, bonus and overlapping distinct EKHO payments are included without duplicate days',()=>{
  const l=ekhoCareer(2020),w=l.earnings.find(r=>r.start==='2020-01-01'),i=l.insurance.find(r=>r.start===w.start);
  w.end='2020-06-30';w.regular=1800000;w.bonus=100000;i.end=w.end;i.recognisedDays=182;
  const w2={...w,serial:91,start:'2020-07-01',end:'2020-12-31',bonus:200000};l.earnings.push(w2);l.insurance.push(insurance(w2));
  l.earnings.push({...l.earnings.find(r=>r.category==='ekho'),serial:92,start:'2020-04-01',end:'2020-11-30',contributionBase:200000,paidPensionContribution:30000});
  const r=get(l),p=prepareSimplifiedPdf(r,ekhoAcceptance(r,2020));assert.equal(p.status,'prepared');const e=year(p,2020);assert.equal(e.row.days,366);assert.equal(e.row.bonus,300000);assert.equal(e.trace.originalBase,1200000);assert.equal(e.trace.gross,732000);assert.equal(e.trace.records,2);
  assert.ok(p.assumptions.includes('confirmed-ekho-ordinary-floor'));
});
test('EKHO fails closed on unknown ratio, unsupported year, missing contribution, mixed field, duplicate, and other regime',()=>{
  for(const mutate of [l=>l.earnings.at(-1).paidPensionContribution=95000,l=>l.earnings.at(-1).paidPensionContribution=39004,l=>l.earnings.at(-1).paidPensionContribution=null,l=>l.earnings.at(-1).regular=1,l=>l.earnings.push({...l.earnings.at(-1),serial:91}),l=>l.earnings.at(-1).kataEvidence=true,l=>l.earnings.at(-1).end='2022-01-01',l=>l.insurance.find(r=>r.start==='2021-01-01').recognisedDays--]) {
    const l=ekhoCareer();mutate(l);const p=prepareSimplifiedPdf(get(l),[2021]);assert.equal(p.status,'unavailable');assert.equal(year(p,2021).status,'unavailable');
  }
  for(const y of [2014,2022])assert.equal(year(prepareSimplifiedPdf(get(ekhoCareer(y)),[y]),y).status,'unavailable');
  const l=ekhoCareer();const w=l.earnings.find(r=>r.start==='2021-01-01'),i=l.insurance.find(r=>r.start===w.start);w.end='2021-06-30';i.end=w.end;i.recognisedDays=181;
  l.serviceStatements[0].years--;l.serviceStatements[0].days+=181;
  assert.equal(year(prepareSimplifiedPdf(get(l),[2021]),2021).status,'unavailable');
});
test('EKHO engine refuses invalid or conflicting assumptions',()=>{
  const row={year:2021,regular:4210000,days:365,bonus:0,exempt:0,assumedEkhoBase:1000000};
  for(const change of [{year:2012},{year:2027},{assumedEkhoBase:0},{assumedEkhoBase:10000000},{assumedEkhoBase:1.5},{capAlreadyApplied:true},{assumedMandateBase:10000},{minimumWageSupplement:{gross:1000,days:1},days:364}])assert.throws(()=>netEarnings({...row,...change}),RangeError);
});
test('EKHO batch action is available even while an unrelated year remains unresolved',async()=>{
  const l=ekhoCareer();l.earnings.find(r=>r.start==='2010-01-01').category='other';
  const r=get(l),view=await renderPreview(r);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2021: EKHO feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(view.replacement);assert.match(previewText(view.replacement),/Feltételes számítás: 2021/);assert.match(previewText(view.replacement),/Nem előkészíthető évek: 2010/);assert.match(previewText(view.replacement),/EKHO \(feltételes\)/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 165: synthetic disjoint insurance, distinct-looking overlapping wages.
function overlapWageCareer(y=2002) {
  const l=career();
  const a=wage(y,{serial:80,regular:900000,paidPensionContribution:72000,end:`${y}-06-30`});
  const b=wage(y,{serial:81,regular:1100000,paidPensionContribution:88000,start:`${y}-07-01`});
  const extra=wage(y,{serial:82,regular:300000,paidPensionContribution:24000,start:y===2002?`${y}-05-01`:a.start,end:y===2002?`${y}-12-31`:a.end});
  l.earnings.push(a,b,extra);l.insurance.push(insurance(a),insurance(b));
  l.serviceStatements[0].start=`${y}-01-01`;l.serviceStatements[0].years++;
  return l;
}
test('overlapping ordinary wages remain blocked by default; opt-in sums distinct rows and counts unique days',()=>{
  for(const y of [2002,2003]) {
    const r=get(overlapWageCareer(y)),original=structuredClone(r);
    assert.deepEqual(year(r,y).issues,['overlapping-earnings']);
    assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
    assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).overlappingWageScenarioAvailable,true);
    const a=wageConfirmation(r,y),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');
    const e=year(p,y);assert.equal(e.status,'overlapping-wage-scenario');assert.equal(e.row.regular,2300000);assert.equal(e.row.days,365);
    assert.equal(e.trace.overlapDays,y===2002?245:181);assert.equal(e.trace.records,3);
    assert.equal(p.input.serviceDays,7670);assert.equal(p.input.amountServiceDays,7670);
    assert.ok(p.assumptions.includes('confirmed-overlapping-wage-scenario'));
    const result=estimatePdfComparison(r,a);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
    assert.equal(result.result.simplified.annual.find(a=>a.year===y).net,netEarnings(e.row).net);
    assert.throws(()=>privateMakFill(r,a),/Overlapping wage scenario/);assert.deepEqual(r,original);
  }
});
test('overlapping wage scenario refuses duplicate amounts, missing contribution, special fields and uncovered intervals',()=>{
  for(const modify of [l=>{Object.assign(l.earnings.at(-1),{start:l.earnings.at(-3).start,end:l.earnings.at(-3).end,regular:l.earnings.at(-3).regular});},l=>l.earnings.at(-1).paidPensionContribution=null,l=>l.earnings.at(-1).bonus=-1,l=>l.earnings.at(-1).ekhoEvidence=true,l=>l.earnings.at(-1).unpaidDays=1,l=>l.insurance.at(-1).recognisedDays--,l=>l.earnings.at(-2).start='2002-07-02',l=>l.earnings.at(-1).regular=4000000]) {
    const l=overlapWageCareer();modify(l);const r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2002)),undefined);assert.equal(year(prepareSimplifiedPdf(r,[2002]),2002).status,'unavailable');
  }
});
test('overlapping wages cannot exceed combined historical cap even if each separate row is below its own cap',()=>{
  const l=overlapWageCareer();l.earnings.at(-3).regular=2500000;l.earnings.at(-2).regular=2500000;l.earnings.at(-1).regular=3000000;
  const r=get(l);assert.equal(blockedYearProbe(r).years.find(e=>e.year===2002).overlappingWageScenarioAvailable,false);
  assert.equal(year(prepareSimplifiedPdf(r,[2002]),2002).status,'unavailable');
});
test('composed overlap is available beyond legacy years and can be activated alongside EKHO',async()=>{
  const other=get(distinctWageCareer(2006));assert.ok(composedOverlappingWagePreparation(other,year(other,2006)));assert.equal(year(prepareSimplifiedPdf(other,[2006]),2006).status,'unavailable');
  const l=overlapWageCareer();const ekho=ekhoCareer();l.earnings.find(r=>r.start==='2021-01-01').paidPensionContribution=360000;l.earnings.push(ekho.earnings.at(-1));
  const r=get(l),view=await renderPreview(r);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2002: átfedő munkabérek – külön kifizetések');assert.ok(action);
  assert.ok(!previewFind(view,n=>n.tag==='button'&&n.textContent==='Átfedő munkabérek feltételes számítása'));
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();const next=view.replacement;assert.match(previewText(next),/Feltételes számítás: 2002/);assert.match(previewText(next),/Nem előkészíthető évek: 2021/);
    previewFind(next,n=>n.tag==='button'&&n.textContent==='2021: EKHO feltételes számítása').click();assert.match(previewText(next.replacement),/Feltételes számítás: 2002, 2021/);assert.match(previewText(next.replacement),/Átfedő munkabér \(feltételes\)/);
  } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 167: full-year ordinary employment plus distinct base-only mandates.
function concurrentMandateCareer(y=1998) {
  const l=career();
  let w=l.earnings.find(r=>r.start===`${y}-01-01`);
  if(!w) {
    w=wage(y,{serial:80});l.earnings.push(w);l.insurance.push(insurance(w));
    l.serviceStatements[0].start=w.start;l.serviceStatements[0].years++;
  }
  Object.assign(w,{regular:600000,paidPensionContribution:42000});
  l.earnings.push(wage(y,{serial:81,category:'contractor',start:`${y}-02-01`,end:`${y}-04-30`,regular:null,contributionBase:60000,paidPensionContribution:4200}),
    wage(y,{serial:82,category:'contractor',start:`${y}-03-01`,end:`${y}-05-31`,regular:null,contributionBase:90000,paidPensionContribution:6300}));
  return l;
}
test('conditional concurrent mandates preserve annual days, use both reported bases and separate standard rates',()=>{
  for(const y of [1997,1998,2006]) {
    const r=get(concurrentMandateCareer(y)),original=structuredClone(r);
    assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
    assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).concurrentMandateScenarioAvailable,true);
    const p=prepareSimplifiedPdf(r,mandateAcceptance(r,y));assert.equal(p.status,'prepared');assertRetiredMandateAcceptance(r,y);const e=year(p,y);
    assert.equal(e.status,'composed-mandate-scenario');assert.equal(e.row.regular,750000);assert.equal(e.row.days,365);
    assert.equal(e.trace.mandateBase,150000);assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
    assert.ok(p.assumptions.includes('confirmed-composed-mandate-scenario'));
    const plan=prepareDetailedPlan(p.years,true,true).find(e=>e.year===y);assert.equal(plan.status,'estimated');assert.equal(plan.row.assumedMandateBase,150000);
    const n=netEarnings(plan.row);assert.equal(n.net>0,true);assert.equal(n.assumedMandateContribution.rate,y===2006?13.1:10);assert.equal(n.assumedMandateContribution.afterContributions,y===2006?130350:135000);
    const result=estimatePdfComparison(r,mandateAcceptance(r,y));assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
    assert.throws(()=>privateMakFill(r,mandateAcceptance(r,y)),/Concurrent mandate scenario/);assert.deepEqual(r,original);
  }
});
test('conditional mandates reject ambiguous duplicate, unsupported fields, incomplete insurance and excessive shared cap',()=>{
  for(const modify of [l=>Object.assign(l.earnings.at(-1),{start:l.earnings.at(-2).start,end:l.earnings.at(-2).end,contributionBase:l.earnings.at(-2).contributionBase}),l=>l.earnings.at(-1).paidPensionContribution=null,l=>l.earnings.at(-1).regular=1,l=>l.earnings.at(-1).category='other-work',l=>l.earnings.at(-1).ekhoEvidence=true,l=>l.earnings.at(-1).unpaidDays=1,l=>l.insurance.at(-1).recognisedDays--,l=>l.earnings.find(r=>r.start==='1998-01-01').regular=1415851,l=>l.earnings.at(-1).start='1997-12-01']) {
    const l=concurrentMandateCareer();modify(l);assert.equal(year(prepareSimplifiedPdf(get(l),[1998]),1998).status,'unavailable');
  }
  assert.equal(year(prepareSimplifiedPdf(get(concurrentMandateCareer(1999)),[1999]),1999).status,'unavailable');
});
test('conditional mandate batch action remains available alongside other unresolved years',async()=>{
  const l=concurrentMandateCareer();l.earnings.find(r=>r.start==='2010-01-01').category='other';
  const view=await renderPreview(get(l)),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='1998: megbízás feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/Feltételes számítás: 1998/);assert.match(previewText(view.replacement),/Nem előkészíthető évek: 2010/);assert.match(previewText(view.replacement),/Megbízás \(feltételes\)/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Use only offered record-scoped acceptance, including for negative controls.
function historicalLeaveConfirmation(r,y) {
  const scope=ordinaryAbsenceScope(r,year(r,y));
  return scope?accepted(r,scope):{confirmations:[]};
}
// Phase 168: exact unpaid leave in a capped 2009 wage-only year.
function historicalLeaveCareer(gross=3600000) {
  const l=partialLeaveCareer(2009);
  Object.assign(l.earnings.find(w=>w.start==='2009-01-01'),{regular:gross,paidPensionContribution:300000});
  return l;
}
test('2009 conditional unpaid leave preserves gross and recognised service, excluding leave from divisor and ceiling',()=>{
  const r=get(historicalLeaveCareer()),original=structuredClone(r);
  assert.equal(year(prepareSimplifiedPdf(r),2009).status,'unavailable');
  assert.equal(blockedYearProbe(r).years.find(y=>y.year===2009).historicalUnpaidLeaveScenarioAvailable,true);
  const p=prepareSimplifiedPdf(r,historicalLeaveConfirmation(r,2009));assert.equal(p.status,'prepared');
  const e=year(p,2009);assert.equal(e.status,'partial-insurance-baseline');
  assert.deepEqual(e.row,{year:2009,regular:3600000,bonus:0,exempt:0,days:355,capAlreadyApplied:true,capDays:355});
  assert.equal(e.trace.historicalCeiling,7242000);assert.equal(e.trace.recognisedDays,355);
  assert.equal(p.input.serviceDays,7295);assert.equal(p.input.amountServiceDays,7295);
  assert.ok(p.assumptions.includes('confirmed-capped-ordinary-absence'));
  const result=estimatePdfComparison(r,historicalLeaveConfirmation(r,2009));assert.equal(result.status,'calculated');
  assert.equal(result.result.simplified.days,7295);assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.throws(()=>privateMakFill(r,historicalLeaveConfirmation(r,2009)),/Historical unpaid leave scenario/);
  assert.deepEqual(r,original);
});
test('2009 leave scenario accepts reduced ceiling exactly but rejects above it and low base',()=>{
  for(const [gross,accepted] of [[7242000,true],[7242001,false],[100000,false]]) {
    const r=get(historicalLeaveCareer(gross));
    assert.equal(blockedYearProbe(r).years.find(y=>y.year===2009).historicalUnpaidLeaveScenarioAvailable,accepted);
    assert.equal(year(prepareSimplifiedPdf(r,historicalLeaveConfirmation(r,2009)),2009).status,accepted?'partial-insurance-baseline':'unavailable');
  }
});
test('2009 leave scenario rejects conflicting or incomplete evidence and does not expand adjacent capped years',()=>{
  for(const modify of [l=>l.earnings.at(-1).unpaidDays--,l=>l.earnings.at(-1).regular=1,l=>Object.assign(l.earnings.at(-1),{unpaidLeave:false,paidSickLeaveEvidence:true}),
    l=>l.earnings.push({...l.earnings.at(-1),serial:51}),l=>l.earnings.find(w=>w.start==='2009-01-01').paidPensionContribution=null,
    l=>l.serviceStatements[0].days--]) {
    const l=historicalLeaveCareer();modify(l);const r=get(l);assert.equal(year(prepareSimplifiedPdf(r,historicalLeaveConfirmation(r,2009)),2009).status,'unavailable');
  }
  for(const y of [2008,2010,2012,2020])assert.equal(year(prepareSimplifiedPdf(get(partialLeaveCareer(y)),[y]),y).status,'unavailable');
});
test('2009 leave opt-in is available while other years remain blocked',async()=>{
  const l=historicalLeaveCareer();l.earnings.find(r=>r.start==='2010-01-01').category='other';
  const view=await renderPreview(get(l)),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2009: távollét és történeti plafon – feltételes számítás');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/Feltételes számítás: 2009/);assert.match(previewText(view.replacement),/Nem előkészíthető évek: 2010/);assert.match(previewText(view.replacement),/Feltételes történeti plafon/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 169: independently invented, uncapped 2014 combined scenario.
function overlappingEkhoCareer() {
  const l=ekhoCareer(2014),w=l.earnings.find(r=>r.start==='2014-01-01'),i=l.insurance.find(r=>r.start===w.start);
  w.end='2014-06-30';w.regular=1800000;i.end=w.end;i.recognisedDays=181;
  const second=wage(2014,{serial:91,start:'2014-07-01',regular:1800000,paidPensionContribution:180000});
  l.earnings.push(second);l.insurance.push(insurance(second));
  l.earnings.push(wage(2014,{serial:92,start:'2014-04-01',end:'2014-09-30',regular:400000,paidPensionContribution:40000}));
  l.earnings.push(wage(2014,{serial:93,category:'ekho',ekhoEvidence:true,start:'2014-02-01',end:'2014-09-30',regular:null,contributionBase:200000,paidPensionContribution:30000}));
  return l;
}
test('2014 combined EKHO and overlapping wages require opt-in and share a single annual tax and unique days',()=>{
  const r=get(overlappingEkhoCareer()),p=prepareSimplifiedPdf(r,ekhoAcceptance(r,2014));
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
  assert.equal(blockedYearProbe(r).years.find(y=>y.year===2014).ekhoScenarioAvailable,true);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  const e=year(p,2014);assert.equal(e.status,'ekho-scenario');assert.equal(e.trace.salary,4000000);
  assert.equal(e.trace.originalBase,1200000);assert.equal(e.trace.gross,732000);assert.equal(e.trace.afterContributions,691740);
  assert.equal(e.row.days,365);assert.equal(e.trace.overlapDays,183);
  const n=netEarnings(e.row);assert.equal(n.regularAfterContributions,3951740);assert.equal(n.tax,632278);assert.equal(n.net,3319462);
  const comparison=estimatePdfComparison(r,ekhoAcceptance(r,2014));assert.equal(comparison.status,'calculated');assert.equal(comparison.result.detailed.calculation.annual.find(a=>a.year===2014).net,n.net);
  assert.throws(()=>privateMakFill(r,ekhoAcceptance(r,2014)),/EKHO scenario not representable/);
});
test('2014 combined scenario rejects duplicate wages, uncovered periods, and special or partial insurance',()=>{
  for(const mutate of [
    l=>l.earnings.push({...l.earnings.find(r=>r.serial===92),serial:94,paidPensionContribution:39999}),
    l=>l.earnings.push({...l.earnings.find(r=>r.serial===93),serial:94,paidPensionContribution:7800}),
    l=>{l.earnings.find(r=>r.serial===91).start='2014-07-02';},
    l=>{l.earnings.find(r=>r.serial===92).unpaidDays=1;},
    l=>{l.insurance.find(r=>r.serial===91).recognisedDays--;},
  ]) {const l=overlappingEkhoCareer();mutate(l);assert.equal(year(prepareSimplifiedPdf(get(l),[2014]),2014).status,'unavailable');}
});
test('2014 combined scenario discloses separate-payment assumption before and after acceptance',async()=>{
  const view=await renderPreview(get(overlappingEkhoCareer()));
  assert.match(previewText(view),/Az átfedő munkabérsorokat külön kifizetésnek tekintjük/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2014: EKHO feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/külön kifizetésnek tekintve/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 170: hypothetical non-recognised absence, not a new parser category.
function unidentifiedAbsenceCareer(gross=3600000) {
  const l=partialLeaveCareer(2007);
  Object.assign(l.earnings.find(w=>w.start==='2007-01-01'),{regular:gross,paidPensionContribution:300000});
  l.earnings.push(wage(2007,{serial:51,category:'other',start:'2007-04-01',end:'2007-04-05',regular:null,unpaidDays:5}));
  l.earnings.push(wage(2007,{serial:52,category:'unpaid',unpaidLeave:true,start:'2007-09-01',end:'2007-09-05',regular:null,unpaidDays:5}));
  l.insurance.find(w=>w.start==='2007-01-01').recognisedDays-=10;
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
  return l;
}
test('2007 conditional unknown absence reconciles exactly without changing the source or service',()=>{
  const r=get(unidentifiedAbsenceCareer()),original=structuredClone(r);
  assert.equal(year(prepareSimplifiedPdf(r),2007).status,'unavailable');
  assert.equal(blockedYearProbe(r).years.find(y=>y.year===2007).historicalUnpaidLeaveScenarioAvailable,true);
  const p=prepareSimplifiedPdf(r,historicalLeaveConfirmation(r,2007)),e=year(p,2007);
  assert.equal(p.status,'prepared');assert.equal(e.status,'partial-insurance-baseline');
  assert.deepEqual(e.row,{year:2007,regular:3600000,bonus:0,exempt:0,days:345,capAlreadyApplied:true,capDays:345});
  assert.equal(e.trace.historicalCeiling,6379050);assert.equal(e.trace.assumedUnidentifiedAbsenceDays,5);
  assert.equal(p.input.serviceDays,7285);assert.equal(p.input.amountServiceDays,7285);
  assert.ok(p.assumptions.includes('confirmed-capped-ordinary-absence'));
  const result=estimatePdfComparison(r,historicalLeaveConfirmation(r,2007));assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.throws(()=>privateMakFill(r,historicalLeaveConfirmation(r,2007)),/Historical unpaid leave scenario/);assert.deepEqual(r,original);
});
test('2007 unknown absence remains blocked on mismatch, overlapping, payment or explicit competing flag',()=>{
  for(const modify of [l=>l.earnings.at(-2).unpaidDays--,l=>l.earnings.at(-2).regular=1,l=>l.earnings.at(-2).paidPensionContribution=1,l=>l.earnings.at(-2).sicknessBenefit=true,l=>l.earnings.at(-2).category='ambiguous',l=>l.earnings.at(-2).ekhoEvidence=true,l=>Object.assign(l.earnings.at(-2),{start:'2007-02-01',end:'2007-02-05'}),l=>l.earnings.push({...l.earnings.at(-2),serial:53}),l=>{l.insurance.find(w=>w.start==='2007-01-01').recognisedDays++;l.serviceStatements[0].days++;}]) {
    const l=unidentifiedAbsenceCareer();modify(l);const r=get(l);assert.equal(year(prepareSimplifiedPdf(r,historicalLeaveConfirmation(r,2007)),2007).status,'unavailable');
  }
  for(const [gross,accepted] of [[6379050,true],[6379051,false],[100000,false]]) {
    const r=get(unidentifiedAbsenceCareer(gross));assert.equal(blockedYearProbe(r).years.find(y=>y.year===2007).historicalUnpaidLeaveScenarioAvailable,accepted);
  }
});
test('2007 unknown absence action and trace disclose the assumption',async()=>{
  const l=unidentifiedAbsenceCareer();l.earnings.find(r=>r.start==='2010-01-01').category='other';
  const view=await renderPreview(get(l)),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2007: nem azonosított távollét – feltételes számítás');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/Feltételes számítás: 2007/);assert.match(previewText(view.replacement),/5 nap nem azonosított távollét/);assert.match(previewText(view.replacement),/18\s490 Ft/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 171: independent synthetic wages, mandate and unidentified absence.
function partialMandateCareer(gross=1200000) {
  const w=wage(2004,{serial:70,regular:gross,paidPensionContribution:102000});
  const l=career();l.earnings.push(w,
    wage(2004,{serial:71,category:'other',start:'2004-02-01',end:'2004-02-10',regular:null,unpaidDays:10}),
    wage(2004,{serial:72,category:'contractor',start:'2004-05-01',end:'2004-06-30',regular:null,contributionBase:100000,paidPensionContribution:8500}));
  l.insurance.push(insurance(w,{recognisedDays:356}));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{start:w.start,years:Math.floor(total/365),days:total%365});
  return l;
}
test('2004 conditional mandate and absence use reduced shared cap, unique days and separate rates',()=>{
  const r=get(partialMandateCareer()),original=structuredClone(r);
  assert.equal(year(prepareSimplifiedPdf(r),2004).status,'unavailable');
  assert.equal(blockedYearProbe(r).years.find(y=>y.year===2004).concurrentMandateScenarioAvailable,true);
  const p=prepareSimplifiedPdf(r,mandateAcceptance(r,2004)),e=year(p,2004);
  assertRetiredMandateAcceptance(r,2004);assert.equal(p.status,'prepared');assert.equal(e.status,'composed-mandate-scenario');
  assert.deepEqual(e.row,{year:2004,regular:1300000,bonus:0,exempt:0,days:356,capAlreadyApplied:true,capDays:356});
  assert.equal(e.trace.historicalCeiling,5162000);assert.equal(e.trace.assumedUnidentifiedAbsenceDays,10);
  assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  const plan=prepareDetailedPlan(p.years,true,true).find(y=>y.year===2004);
  assert.equal(plan.status,'estimated');assert.equal(plan.row.assumedMandateBase,100000);
  const n=netEarnings(plan.row);assert.equal(n.assumedMandateContribution.rate,12.5);assert.equal(n.regularAfterContributions,1125500);
  const comparison=estimatePdfComparison(r,mandateAcceptance(r,2004));assert.equal(comparison.status,'calculated');assert.equal(comparison.result.detailed.status,'conditional-calculated');
  assert.throws(()=>privateMakFill(r,mandateAcceptance(r,2004)),/Concurrent mandate scenario/);assert.deepEqual(r,original);
});
test('2004 conditional combined scenario rejects ambiguity, unpaid overlap, low wage and above-cap income',()=>{
  for(const modify of [l=>l.earnings.at(-2).unpaidDays--,l=>l.earnings.at(-2).paidPensionContribution=1,l=>l.earnings.at(-2).sicknessBenefit=true,l=>l.earnings.at(-2).regular=1,l=>l.earnings.at(-1).start='2004-02-01',l=>l.earnings.at(-1).category='other-work',l=>l.earnings.push({...l.earnings.at(-2),serial:73}),l=>{l.insurance.at(-1).recognisedDays++;l.serviceStatements[0].days++;}]) {
    const l=partialMandateCareer();modify(l);assert.equal(year(prepareSimplifiedPdf(get(l),[2004]),2004).status,'unavailable');
  }
  for(const [gross,accepted] of [[5062000,true],[5062001,false],[100000,false]]) {
    const r=get(partialMandateCareer(gross));assert.equal(blockedYearProbe(r).years.find(y=>y.year===2004).concurrentMandateScenarioAvailable,accepted);
  }
});
test('2004 mandate action explains unidentified absence before and after acceptance',async()=>{
  const l=partialMandateCareer();l.earnings.find(r=>r.start==='2010-01-01').category='other';
  const view=await renderPreview(get(l)),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2004: megbízás feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/nem azonosított.*távollét/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/Feltételes számítás: 2004/);assert.match(previewText(view.replacement),/10 nap nem azonosított távollét/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 172: synthetic 2010 with explicit leave and a broad contractual period.
function mixed2010Career() {
  const l=career(),w=l.earnings.find(r=>r.start==='2010-01-01');
  Object.assign(w,{regular:1800000,bonus:100000,paidPensionContribution:180500});
  l.insurance.find(r=>r.start===w.start).recognisedDays-=10;
  l.serviceStatements[0].days-=10; // normal synthetic career has five residual days
  if(l.serviceStatements[0].days<0){l.serviceStatements[0].years--;l.serviceStatements[0].days+=365;}
  l.earnings.push(wage(2010,{serial:80,category:'unpaid',start:'2010-04-01',end:'2010-04-10',regular:null,unpaidDays:10,unpaidLeave:true}),
    wage(2010,{serial:81,category:'other-work',start:'2010-01-11',end:'2010-08-31',regular:null,contributionBase:200000,paidPensionContribution:19000}),
    wage(2010,{serial:82,start:'2010-06-01',end:'2010-06-30',regular:150000,paidPensionContribution:14250}));
  return l;
}
test('2010 conditional combined income keeps bonus, reconciled days and explicit payment-window assumption',()=>{
  const r=get(mixed2010Career()),copy=structuredClone(r);
  assert.equal(year(prepareSimplifiedPdf(r),2010).status,'unavailable');
  const diagnostic=blockedYearProbe(r).years.find(y=>y.year===2010);
  assert.equal(diagnostic.mandate2010SourceAfterJan10,true);assert.equal(diagnostic.concurrentMandateScenarioAvailable,true);
  const p=prepareSimplifiedPdf(r,mandateAcceptance(r,2010)),e=year(p,2010);assert.equal(p.status,'prepared');assert.equal(e.status,'composed-mandate-scenario');
  assert.deepEqual(e.row,{year:2010,regular:2150000,bonus:100000,exempt:0,days:355,capAlreadyApplied:true,capDays:355});
  assert.equal(e.trace.historicalCeiling,7249100);assert.equal(e.trace.wageAbsences.leaveDays,10);assert.equal(e.trace.specialAbsenceEnvelope,true);
  assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  const plan=prepareDetailedPlan(p.years,true,true).find(y=>y.year===2010),n=netEarnings(plan.row);
  assert.equal(plan.row.assumedMandatePeriod,'1997-2012-composed-standard');assert.equal(n.assumedMandateContribution.rate,15.5);
  assert.equal(n.regularAfterContributions,1787500);assert.equal(n.bonusAfterContributions,83000);
  assert.equal(estimatePdfComparison(r,mandateAcceptance(r,2010)).result.detailed.status,'conditional-calculated');
  assert.throws(()=>privateMakFill(r,mandateAcceptance(r,2010)),/Concurrent mandate scenario/);assert.deepEqual(r,copy);
});
test('2010 conditional mixed path rejects transition crossing, unreconciled leave, unsupported rows, duplicate wages and reduced cap excess',()=>{
  for(const modify of [l=>l.earnings.at(-2).start='2010-01-10',l=>l.earnings.at(-3).unpaidDays--,l=>l.earnings.at(-3).sicknessBenefit=true,l=>l.earnings.at(-3).paidPensionContribution=1,l=>l.earnings.at(-1).start='2010-04-01',l=>l.earnings.at(-2).category='other',l=>l.earnings.at(-2).regular=1,l=>l.earnings.push({...l.earnings.at(-1),serial:83}),l=>l.earnings.find(r=>r.start==='2010-01-01').regular=7000000,l=>l.earnings.find(r=>r.start==='2010-01-01').regular=100000]) {
    const l=mixed2010Career();modify(l);assert.equal(year(prepareSimplifiedPdf(get(l),[2010]),2010).status,'unavailable');
  }
  const l=mixed2010Career();l.earnings.at(-2).start='2010-01-10';assert.equal(blockedYearProbe(get(l)).years.find(y=>y.year===2010).mandate2010SourceAfterJan10,false);
});
test('2010 mixed explicit marker allows wage bonus only in its own partial-day scenario',()=>{
  const row={year:2010,regular:2150000,bonus:100000,exempt:0,days:355,capAlreadyApplied:true,assumedMandateBase:200000,assumedMandatePeriod:'2010-after-jan10-concurrent-standard'};
  assert.equal(netEarnings(row).regularAfterContributions,1787500);
  for(const invalid of [{year:2011},{days:365},{assumedMandatePeriod:undefined},{assumedMandatePeriod:'2011-2012-concurrent-standard'},{capAlreadyApplied:undefined},{assumedMandateBase:2150000},{regular:7249100},{exempt:1},{capDays:365}])assert.throws(()=>netEarnings({...row,...invalid}),RangeError);
});
test('2010 action discloses the payment boundary and no earning days during leave',async()=>{
  const view=await renderPreview(get(mixed2010Career())),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2010: megbízás feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/január 10\. utáni/);assert.match(previewText(view),/távolléti napok.*(?:kizárjuk|kimaradnak)/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/Feltételes számítás: 2010/);assert.match(previewText(view.replacement),/10 nap nem elismert távollét/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 173: diagnose the same conditional guard, never emit monetary or date data.
test('2010 probe reports the first failed preparation check consistently',()=>{
  const cases=[
    ['available',()=>{}],
    ['review-issues',l=>l.earnings.at(-3).unpaidDays--],
    ['review-issues',l=>l.earnings.at(-3).paidPensionContribution=1],
    ['recognised-days',l=>{l.insurance.find(r=>r.start==='2010-01-01').recognisedDays++;l.serviceStatements[0].days++;}],
    ['primary-wage-minimum',l=>l.earnings.find(r=>r.start==='2010-01-01').regular=100000],
    ['review-issues',l=>l.earnings.at(-1).start='2010-04-01',true],
    ['mandate-window',l=>l.earnings.at(-2).start='2010-01-10'],
    ['mandate-reduced-cap',l=>l.earnings.at(-2).contributionBase=4800000],
    ['review-issues',l=>l.earnings.find(r=>r.start==='2010-01-01').regular=7000000],
  ];
  for(const [expected,modify,composedOnly=false] of cases){
    const l=mixed2010Career();modify(l);const r=get(l),copy=structuredClone(r);
    const d=blockedYearProbe(r).years.find(y=>y.year===2010);
    assert.equal(d.composedMandateCheck,expected==='available'||composedOnly?'available':expected==='mandate-reduced-cap'?'mandate-contribution-unresolved':'unresolved',expected);
    assert.equal(d.concurrentMandateScenarioAvailable,expected==='available'||composedOnly);
    if(composedOnly) {
      const c=composedMandatePreparation(r,year(r,2010));assert.ok(c);assert.equal(c.trace.wageAbsences.spanningPayments,1);
      assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
    }
    assert.equal(year(prepareSimplifiedPdf(r,mandateAcceptance(r,2010)),2010).status,expected==='available'||composedOnly?'composed-mandate-scenario':'unavailable');
    assert.deepEqual(r,copy);
    assert.doesNotMatch(JSON.stringify(d),/2010-\d\d-\d\d|4800000|7000000|1800000/);
  }
});

// Phase 174: deliberately synthetic unresolved day count; no inferred dates.
function mixed2010UnexplainedCareer(extra=4) {
  const l=mixed2010Career();
  l.insurance.find(r=>r.start==='2010-01-01').recognisedDays-=extra;
  l.serviceStatements[0].days-=extra;
  if(l.serviceStatements[0].days<0){l.serviceStatements[0].years--;l.serviceStatements[0].days+=365;}
  return l;
}
test('2010 conditional unexplained deficit preserves recognised service and does not subtract leave twice',()=>{
  const r=get(mixed2010UnexplainedCareer()),copy=structuredClone(r);
  assert.equal(year(prepareSimplifiedPdf(r),2010).status,'unavailable');
  const d=blockedYearProbe(r).years.find(y=>y.year===2010);
  assert.equal(d.composedMandateCheck,'available');
  assert.equal(d.concurrentMandateScenarioAvailable,true);
  assert.ok(!('unexplainedExcludedDays' in d)); // private local trace only
  const p=prepareSimplifiedPdf(r,mandateAcceptance(r,2010)),e=year(p,2010);
  assert.equal(p.status,'prepared');assert.equal(e.status,'composed-mandate-scenario');
  assert.equal(e.row.days,351);assert.equal(e.trace.wageAbsences.leaveDays,10);
  assert.equal(e.trace.unexplainedExcludedDays,4);assert.equal(e.trace.historicalCeiling,7167420);
  assert.equal(e.row.regular,2150000);assert.equal(e.row.bonus,100000);
  assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.equal(estimatePdfComparison(r,mandateAcceptance(r,2010)).result.detailed.status,'conditional-calculated');
  assert.throws(()=>privateMakFill(r,mandateAcceptance(r,2010)),/Concurrent mandate scenario/);
  assert.deepEqual(r,copy);
});
test('2010 unexplained deficit retains stricter minimum and conservative mandate and annual ceiling checks',()=>{
  const cases=[
    ['mandate-reduced-cap',l=>{l.earnings.at(-2).contributionBase=4500000;}],
    ['annual-reduced-cap',l=>{l.earnings.find(r=>r.start==='2010-01-01').regular=6800000;}],
    ['primary-wage-minimum',l=>{l.earnings.find(r=>r.start==='2010-01-01').regular=850000;}],
  ];
  for(const [expected,modify] of cases){
    const l=mixed2010UnexplainedCareer();modify(l);const r=get(l);
    assert.equal(blockedYearProbe(r).years.find(y=>y.year===2010).composedMandateCheck,expected==='mandate-reduced-cap'?'mandate-contribution-unresolved':'unresolved');
    assert.equal(year(prepareSimplifiedPdf(r,mandateAcceptance(r,2010)),2010).status,'unavailable');
  }
});
test('2010 unexplained deficit is disclosed before and after the conditional action',async()=>{
  const view=await renderPreview(get(mixed2010UnexplainedCareer())),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2010: megbízás feltételes számítása');assert.ok(action);
  const explanation=/4 további, nem elismert napot kereset nélkülinek feltételezünk; az ok és a dátumok ismeretlenek/;
  assert.match(previewText(view),explanation);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),explanation);assert.match(previewText(view.replacement),/351 osztónap/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 175: synthetic full recognised year, separate overlapping earnings,
// explicitly documented unpaid leave; no inferred reduction in service time.
function ekhoLeaveCareer() {
  const l=ekhoCareer(2013);
  l.earnings.push(wage(2013,{serial:91,regular:400000,paidPensionContribution:40000}));
  l.earnings.push(wage(2013,{serial:92,category:'ekho',ekhoEvidence:true,regular:null,contributionBase:200000,paidPensionContribution:30000}));
  l.earnings.push(wage(2013,{serial:93,category:'unpaid',unpaidLeave:true,start:'2013-04-08',end:'2013-04-12',regular:null,unpaidDays:5}));
  l.earnings.push(wage(2013,{serial:94,category:'unpaid',unpaidLeave:true,start:'2013-09-11',end:'2013-09-13',regular:null,unpaidDays:3}));
  return l;
}
test('2013 EKHO and overlapping wages exclude documented leave only once and preserve recognised service',()=>{
  const r=get(ekhoLeaveCareer()),original=structuredClone(r),p=prepareSimplifiedPdf(r,ekhoAcceptance(r,2013));
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
  assert.equal(blockedYearProbe(r).years.find(y=>y.year===2013).ekhoScenarioAvailable,true);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  const e=year(p,2013);assert.equal(e.status,'ekho-scenario');assert.equal(e.trace.salary,4000000);
  assert.equal(e.trace.originalBase,1200000);assert.equal(e.trace.gross,732000);assert.equal(e.trace.afterContributions,691740);
  assert.equal(e.row.days,357);assert.equal(e.trace.overlapDays,365);assert.equal(e.trace.wageAbsences.leaveDays,8);
  const n=netEarnings(e.row);assert.equal(n.regularAfterContributions,3951740);assert.equal(n.tax,632278);assert.equal(n.net,3319462);
  const comparison=estimatePdfComparison(r,ekhoAcceptance(r,2013));assert.equal(comparison.status,'calculated');assert.equal(comparison.result.detailed.calculation.annual.find(a=>a.year===2013).net,n.net);
  assert.throws(()=>privateMakFill(r,ekhoAcceptance(r,2013)),/EKHO scenario not representable/);
  assert.deepEqual(r,original);
});
test('2013 EKHO leave scenario rejects incomplete, contradictory or unsupported records',()=>{
  for(const mutate of [
    l=>{l.earnings.find(r=>r.serial===93).unpaidDays=4;},
    l=>{l.earnings.find(r=>r.serial===94).start='2013-04-09';l.earnings.find(r=>r.serial===94).end='2013-04-11';},
    l=>{l.earnings.find(r=>r.serial===93).paidPensionContribution=100;},
    l=>{l.earnings.find(r=>r.serial===93).sicknessBenefit=true;},
    l=>{l.earnings.find(r=>r.serial===93).unpaidLeave=false;},
    l=>{l.insurance.find(r=>r.start==='2013-01-01').recognisedDays--;},
    l=>{l.earnings.find(r=>r.start==='2013-01-01'&&r.category==='employee').regular=500000;},
    l=>{l.earnings.push({...l.earnings.find(r=>r.serial===92),serial:95,paidPensionContribution:7800});},
    l=>{l.earnings.push({...l.earnings.find(r=>r.serial===91),serial:95});},
  ]) {const l=ekhoLeaveCareer();mutate(l);assert.equal(year(prepareSimplifiedPdf(get(l),[2013]),2013).status,'unavailable',String(mutate));}
});
test('2013 EKHO explicitly discloses leave assumption before and after opt-in',async()=>{
  const view=await renderPreview(get(ekhoLeaveCareer()));
  assert.match(previewText(view),/A közölt elismert szolgálati idő és a fizetés nélküli szabadság napjai eltérnek/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2013: EKHO feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/8 nap eltérés/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 176: independently invented, capped 2012 example with partial and full
// recognised employment, separate wages, EKHO and non-earning day reports.
function cappedEkhoCareer() {
  const l=career(),w=l.earnings.find(r=>r.start==='2012-01-01'),i=l.insurance.find(r=>r.start===w.start);
  w.end='2012-06-30';w.regular=1800000;w.paidPensionContribution=180000;
  i.end=w.end;i.recognisedDays=177;
  const w2=wage(2012,{serial:201,start:'2012-07-01',regular:1800000,paidPensionContribution:180000});
  l.earnings.push(w2);l.insurance.push(insurance(w2));l.serviceStatements[0].days-=5;
  l.earnings.push(wage(2012,{serial:202,start:'2012-08-01',end:'2012-10-31',regular:400000,paidPensionContribution:40000}));
  l.earnings.push(wage(2012,{serial:203,category:'ekho',ekhoEvidence:true,start:'2012-08-01',end:'2012-11-30',regular:null,contributionBase:1000000,paidPensionContribution:39000}));
  l.earnings.push(wage(2012,{serial:204,category:'ekho',ekhoEvidence:true,start:'2012-08-01',end:'2012-11-30',regular:null,contributionBase:200000,paidPensionContribution:30000}));
  l.earnings.push(wage(2012,{serial:205,category:'unpaid',unpaidLeave:true,start:'2012-02-01',end:'2012-02-03',regular:null,unpaidDays:3}));
  l.earnings.push(wage(2012,{serial:206,category:'unpaid',start:'2012-04-04',end:'2012-04-05',regular:null,unpaidDays:2}));
  l.earnings.push(wage(2012,{serial:207,category:'unpaid',unpaidLeave:true,start:'2012-09-11',end:'2012-09-13',regular:null,unpaidDays:3}));
  return l;
}
test('2012 conditional EKHO reconciles partial insurance separately, uses original base cap and shared supplemented tax',()=>{
  const r=get(cappedEkhoCareer()),p=prepareSimplifiedPdf(r,ekhoAcceptance(r,2012));
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
  const probe=blockedYearProbe(r).years.find(y=>y.year===2012);
  assert.equal(probe.ekho2012ScenarioCheck,'available');assert.equal(probe.ekhoScenarioAvailable,true);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7300);assert.equal(p.input.amountServiceDays,7300);
  const e=year(p,2012);assert.equal(e.status,'ekho-scenario');assert.equal(e.row.days,358);assert.equal(e.trace.recognitionPreservedLeaveDays,3);
  assert.equal(e.trace.wageAbsences.leaveDays,8);assert.equal(e.trace.assumedUnidentifiedAbsenceDays,2);assert.equal(e.trace.historicalCeiling,7768600);
  assert.equal(e.row.regular,4732000);assert.equal(e.row.capAlreadyApplied,true);
  const n=netEarnings(e.row);assert.equal(n.regularAfterContributions,3951740);
  assert.equal(n.annualised,4040047);assert.equal(n.supplement,436333);assert.equal(n.tax,700566);assert.equal(n.net,3251174);
  const c=estimatePdfComparison(r,ekhoAcceptance(r,2012));assert.equal(c.status,'calculated');assert.equal(c.result.detailed.calculation.annual.find(a=>a.year===2012).net,n.net);
  assert.throws(()=>privateMakFill(r,ekhoAcceptance(r,2012)),/EKHO scenario not representable/);
});
test('2012 EKHO rejects unsupported absence and original-base cap allocation, with safe failure diagnostics',()=>{
  for(const [mutate,reason] of [
    [l=>{l.insurance.find(i=>i.start==='2012-01-01').recognisedDays--;l.serviceStatements[0].days--;},'recognised-days'],
    [l=>{l.earnings.find(r=>r.serial===202).regular=2800000; l.earnings.find(r=>r.serial===203).contributionBase=2000000;l.earnings.find(r=>r.serial===203).paidPensionContribution=78000;},'annual-original-base-cap'],
    [l=>{const e=l.earnings.find(r=>r.serial===203);e.end='2012-08-10';},'ekho-period-cap'],
    [l=>{l.earnings.find(r=>r.serial===206).unpaidDays=1;},'review-issues'],
  ]) {
    const l=cappedEkhoCareer();mutate(l);const r=get(l),probe=blockedYearProbe(r).years.find(y=>y.year===2012);
    assert.equal(probe.composedEkhoCheck,'composed-evidence-unresolved');assert.equal(probe.ekhoScenarioAvailable,false);
    assert.equal(year(prepareSimplifiedPdf(r,[2012]),2012).status,'unavailable');
  }
  const r=get(cappedEkhoCareer()),row=year(prepareSimplifiedPdf(r,ekhoAcceptance(r,2012)),2012).row;
  for(const change of [{capAlreadyApplied:undefined},{regular:7600000},{capDays:366}])assert.throws(()=>netEarnings({...row,...change}),RangeError);
});
test('2012 EKHO confirmation discloses original base ceiling and absence assumptions',async()=>{
  const view=await renderPreview(get(cappedEkhoCareer()));assert.match(previewText(view),/A közölt elismert szolgálati idő és a fizetés nélküli szabadság napjai eltérnek/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2012: EKHO feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/2 nap nem azonosított távollét/);assert.match(previewText(view.replacement),/az eredeti EKHO-alappal ellenőrizve/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 177: synthetic distinct wages, other-work bases, EKHO and leave.
function mixedEkho2011Career() {
  const l=career(),w=l.earnings.find(r=>r.start==='2011-01-01'),i=l.insurance.find(r=>r.start===w.start);
  w.end='2011-04-30';w.regular=1200000;w.paidPensionContribution=120000;
  i.end=w.end;i.recognisedDays=120;
  const w2=wage(2011,{serial:301,start:'2011-04-15',regular:2400000,paidPensionContribution:240000});
  l.earnings.push(w2);l.insurance.push(insurance(w2,{start:'2011-05-01',recognisedDays:245}));
  l.earnings.push(wage(2011,{serial:302,category:'other-work',start:'2011-02-01',end:'2011-08-31',regular:null,contributionBase:240000,paidPensionContribution:24000}));
  l.earnings.push(wage(2011,{serial:303,category:'other-work',start:'2011-03-01',end:'2011-07-31',regular:null,contributionBase:160000,paidPensionContribution:16000}));
  l.earnings.push(wage(2011,{serial:304,category:'ekho',ekhoEvidence:true,start:'2011-02-01',end:'2011-03-31',regular:null,contributionBase:400000,paidPensionContribution:60000}));
  l.earnings.push(wage(2011,{serial:305,category:'ekho',ekhoEvidence:true,start:'2011-08-01',end:'2011-10-31',regular:null,contributionBase:600000,paidPensionContribution:23400}));
  l.earnings.push(wage(2011,{serial:306,category:'unpaid',unpaidLeave:true,start:'2011-02-11',end:'2011-02-13',regular:null,unpaidDays:3}));
  l.earnings.push(wage(2011,{serial:307,category:'unpaid',unpaidLeave:true,start:'2011-03-04',end:'2011-03-05',regular:null,unpaidDays:2}));
  return l;
}
function acceptMixed2011(r) {
  const c=composedMixedRegimePreparation(r,year(r,2011));assert.ok(c);return accepted(r,...c.scopes);
}
test('2011 mixed EKHO opts in with separate mandate netting and one reduced original-base ceiling',()=>{
  const r=get(mixedEkho2011Career()),a=acceptMixed2011(r),p=prepareSimplifiedPdf(r,a);
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
  const probe=blockedYearProbe(r).years.find(y=>y.year===2011);
  assert.equal(probe.ekho2011ScenarioCheck,'available');assert.equal(probe.ekhoScenarioAvailable,true);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  const e=year(p,2011);assert.equal(e.status,'mixed-regime-scenario');assert.equal(e.row.days,360);assert.equal(e.trace.recognitionPreservedLeaveDays,5);
  assert.equal(e.trace.historicalCeiling,7560000);assert.equal(e.trace.mandateBase,400000);assert.equal(e.row.regular,4610000);
  const n=netEarnings(e.row);assert.equal(n.regularAfterContributions,3876450);
  const plan=prepareDetailedPlan(p.years,true,true).find(y=>y.year===2011);assert.equal(plan.status,'estimated');
  const d=netEarnings(plan.row);assert.equal(d.regularAfterContributions,3882450);assert.equal(d.assumedMandateContribution.rate,16);
  assert.equal(d.annualised,3936373);assert.equal(d.supplement,1062821);assert.equal(d.tax,645703);assert.equal(d.net,3236747);
  const c=estimatePdfComparison(r,a);assert.equal(c.status,'calculated');assert.equal(c.result.detailed.calculation.annual.find(a=>a.year===2011).net,d.net);
  assert.throws(()=>privateMakFill(r,a),/EKHO scenario not representable/);
});
test('2011 mixed EKHO rejects cap allocation, duplicate mandate, unsupported days and incompatible netting',()=>{
  for(const [mutate,reason] of [
    [l=>{l.earnings.find(r=>r.serial===301).regular=6500000;},'review-issues'],
    [l=>{l.earnings.find(r=>r.serial===302).contributionBase=5000000;},'annual-original-base-cap'],
    [l=>{l.earnings.find(r=>r.serial===302).start='2011-08-29';},'mandate-period-cap'],
    [l=>{l.earnings.push({...l.earnings.find(r=>r.serial===302),serial:308});},'review-issues'],
    [l=>{l.earnings.find(r=>r.serial===306).unpaidDays=2;},'review-issues'],
  ]) {
    const l=mixedEkho2011Career();mutate(l);const r=get(l),probe=blockedYearProbe(r).years.find(y=>y.year===2011);
    // Phase 264 already supports the above-reporting-window hypothesis with
    // separate scoped consent, provided the shared annual ceiling is met.
    if(reason==='mandate-period-cap') {
      const c=composedMixedRegimePreparation(r,year(r,2011));assert.ok(c);
      assert.equal(probe.composedEkhoCheck,'available');assert.equal(probe.ekhoScenarioAvailable,true);
      const scope=c.scopes.find(s=>s.rule==='mandate-reporting-window-ceiling');assert.ok(scope);
      assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),2011).status,'unavailable');
      assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
    } else {
      assert.equal(probe.composedEkhoCheck,'composed-evidence-unresolved',reason);assert.equal(probe.ekhoScenarioAvailable,false);
      assert.equal(composedMixedRegimePreparation(r,year(r,2011)),undefined);
    }
    assertRetiredEkhoAcceptance(r,2011);
  }
  const r=get(mixedEkho2011Career()),p=prepareSimplifiedPdf(r,acceptMixed2011(r));
  const row=prepareDetailedPlan(p.years,true,true).find(y=>y.year===2011).row;
  const old=frozenEkhoObservation(r,year(r,2011));assert.ok(old);
  const legacyRow={...old.row,assumedMandateBase:old.trace.mandateBase,assumedMandatePeriod:'2011-2012-concurrent-standard'};
  for(const change of [{capAlreadyApplied:undefined},{regular:7600000},{assumedMandateBase:4200000},{assumedMandatePeriod:'1997-2012-sequential-standard'},{year:2012}])assert.throws(()=>netEarnings({...legacyRow,...change}),RangeError);
  assert.throws(()=>netEarnings({...row,capAlreadyApplied:undefined}),RangeError);
});
test('2011 EKHO confirmation discloses the mandate and absence assumptions',async()=>{
  const view=await renderPreview(get(mixedEkho2011Career()));assert.match(previewText(view),/A munkavégzésre irányuló egyéb jogviszony közölt alapját/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2011: vegyes keresetek feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/A munkavégzésre irányuló egyéb jogviszony közölt alapját/);assert.match(previewText(view.replacement),/5 nap eltérés/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 178: independently invented small payments with exact whole-HUF rounding.
test('2011 mixed EKHO accepts exact rounded contributions even outside relative aggregate tolerance',()=>{
  const l=mixedEkho2011Career();
  Object.assign(l.earnings.find(r=>r.serial===304),{contributionBase:10003,paidPensionContribution:1500});
  Object.assign(l.earnings.find(r=>r.serial===305),{contributionBase:10011,paidPensionContribution:390});
  const r=get(l),probe=blockedYearProbe(r).years.find(y=>y.year===2011);
  assert.equal(probe.ekho2011ScenarioCheck,'available');
  assert.equal(probe.ekhoScenarioAvailable,true);
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
  const a=acceptMixed2011(r),p=prepareSimplifiedPdf(r,a),e=year(p,2011);
  assert.equal(p.status,'prepared');assert.equal(e.trace.ekhoOriginalBase,20014);
  assert.equal(e.trace.ekhoGross,12209);assert.equal(e.row.days,360);
  assert.equal(p.input.amountServiceDays,7305);
  assert.equal(estimatePdfComparison(r,a).status,'calculated');
});
test('EKHO small-base rounding does not admit off-rounding amounts outside the aggregate tolerance',()=>{
  for(const [base,paid] of [[10003,1501],[10011,391],[1000000,150004],[1000000,39004]]) {
    const l=mixedEkho2011Career();
    Object.assign(l.earnings.find(r=>r.serial===304),{contributionBase:base,paidPensionContribution:paid});
    const r=get(l),probe=blockedYearProbe(r).years.find(y=>y.year===2011);
    assert.equal(probe.composedEkhoCheck,'composed-evidence-unresolved');
    assert.equal(probe.ekhoScenarioAvailable,false);
    assert.equal(year(prepareSimplifiedPdf(r,[2011]),2011).status,'unavailable');
  }
});

function jenyiSickness1993Career() {
  const l=jenyiCareer(1993,[wage(1993,{category:'mixed-insured',serial:50,regular:600000,bonus:50000,paidPensionContribution:65000})]);
  for(const [serial,start,end] of [[51,'1993-04-01','1993-04-05'],[52,'1993-10-01','1993-10-03']])l.earnings.push(wage(1993,{serial,start,end,category:'unpaid',sicknessBenefit:true,regular:null,unpaidDays:days(start,end)}));
  return l;
}
test('1993 JENYI sickness requires opt-in, preserves wages and service and uses reduced hybrid ceiling',()=>{
  const r=get(jenyiSickness1993Career());withheld(r,'unresolved-years');
  const probe=year(blockedYearProbe(r),1993);assert.equal(probe.jenyi1993ScenarioCheck,'available');assert.equal(probe.jenyi1993ScenarioAvailable,true);
  const p=prepareSimplifiedPdf(r,[1993]),e=year(p,1993);assert.equal(p.status,'prepared');assert.equal(e.status,'jenyi-baseline');assert.equal(e.trace.assumedSicknessDays,8);assert.equal(e.trace.ceiling,895000);assert.equal(e.row.days,357);assert.equal(e.row.regular,600000);assert.equal(e.row.bonus,50000);assert.equal(p.input.serviceDays,7670);assert.equal(p.input.amountServiceDays,7670);assert.ok(p.assumptions.includes('confirmed-1993-jenyi-sickness'));assert.equal(estimatePdfComparison(r,[1993]).status,'calculated');assert.throws(()=>privateMakFill(r,[1993]),/1993 JENYI/);
});
test('1993 JENYI sickness refuses excess and invalid absences',()=>{
  for(const change of [l=>{l.earnings.at(-3).regular=900000;},l=>{l.earnings.at(-1).unpaidDays++;},l=>{Object.assign(l.earnings.at(-1),{start:'1993-04-01',end:'1993-04-03'});},l=>{l.earnings.at(-1).paidPensionContribution=1;},l=>{delete l.earnings.at(-1).sicknessBenefit;}]) {
    const l=jenyiSickness1993Career();change(l);const r=get(l);assert.equal(prepareSimplifiedPdf(r,[1993]).status,'unavailable');assert.equal(year(blockedYearProbe(r),1993).jenyi1993ScenarioAvailable,false);
  }
});
test('1993 JENYI sickness permits fully recognised cross-year employment',()=>{
  const l=jenyiSickness1993Career(),i=l.insurance.at(-1);
  i.end='1994-12-31';i.recognisedDays=730;
  l.earnings.push(wage(1994,{category:'mixed-insured',serial:53,regular:650000}));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
  const r=get(l),p=prepareSimplifiedPdf(r,[1993]);assert.equal(p.status,'prepared');assert.equal(year(p,1993).row.days,357);assert.equal(year(p,1994).row.days,365);assert.equal(p.input.serviceDays,8035);
});
test('1993 JENYI sickness appears in the complete one-click conditional offer',async()=>{
  const view=await renderPreview(get(jenyiSickness1993Career()));
  assert.match(previewText(view),/1993: a JENYI keresetet|1993: A JENYI keresetet/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='Feltételes tesztszámítás indítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/8 táppénzes napot/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 180: independently invented sickness intervals in both capped months.
test('1993 conditional JENYI screens partial January and February without clipping',()=>{
  const l=jenyiSickness1993Career();
  Object.assign(l.earnings.at(-2),{start:'1993-01-01',end:'1993-01-05'});
  Object.assign(l.earnings.at(-1),{start:'1993-02-01',end:'1993-02-03'});
  const r=get(l);withheld(r,'unresolved-years');
  const p=prepareSimplifiedPdf(r,[1993]),e=year(p,1993);
  assert.equal(p.status,'prepared');assert.equal(e.row.days,357);
  assert.equal(e.trace.earlyLimit.cappedPeriodMonths,0);
  assert.equal(e.trace.earlyLimit.partialMonthDays,51);
  assert.equal(e.trace.earlyLimit.partialMonthCeiling,125000);
  assert.equal(e.trace.ceiling,890000);assert.equal(e.row.regular,600000);
  assert.equal(p.input.serviceDays,7670);assert.equal(p.input.amountServiceDays,7670);
  assert.equal(estimatePdfComparison(r,[1993]).status,'calculated');
  assert.equal(year(blockedYearProbe(r),1993).jenyi1993ScenarioCheck,'available');
});
test('1993 partial-month aggregate cap accepts equality but rejects one forint excess',()=>{
  for(const [gross,expected] of [[890000,'available'],[890001,'aggregate-ceiling']]) {
    const l=jenyiSickness1993Career();
    Object.assign(l.earnings.at(-2),{start:'1993-01-01',end:'1993-01-05'});
    Object.assign(l.earnings.at(-1),{start:'1993-02-01',end:'1993-02-03'});
    Object.assign(l.earnings.at(-3),{regular:gross-50000});
    const r=get(l);assert.equal(year(blockedYearProbe(r),1993).jenyi1993ScenarioCheck,expected);
    const p=prepareSimplifiedPdf(r,[1993]);assert.equal(p.status,expected==='available'?'prepared':'unavailable');
    if(expected==='available')assert.equal(year(p,1993).row.regular,gross-50000);
  }
});

// Phase 181: compare existing calculation traces without changing any rules.
test('private mode audit reconciles contribution savings, tax and valorisation with the actual comparison',()=>{
  const r=get(mixedEkho2011Career()),before=structuredClone(r),a1=acceptMixed2011(r),report=privateModeComparison(r,a1);
  const result=estimatePdfComparison(r,a1).result;
  assert.equal(report.simplified.final,result.simplified.final);assert.equal(report.detailed.final,result.detailed.calculation.final);
  assert.deepEqual(report.changedYears,[2011]);const a=year({years:report.annual},2011);
  assert.equal(a.delta.gross,0);assert.equal(a.delta.days,0);assert.equal(a.delta.contributions,-6000);
  assert.equal(a.delta.afterContributions,6000);assert.equal(a.delta.tax,1219);assert.equal(a.delta.net,4781);
  assert.equal(a.delta.valorised,report.delta.total);assert.equal(report.delta.final,result.detailed.difference);
  assert.deepEqual(report.makForm.ekhoYears,[2011]);assert.equal(report.makForm.status,'not-supported-by-private-helper');
  assert.deepEqual(r,before);assert.ok(!JSON.stringify(report).includes('snippet'));
});
test('private mode audit rejects absent, duplicate or unused confirmations and preserves strict export guard',()=>{
  const r=get(mixedEkho2011Career());for(const years of [[],[2011,2011],[2011,2012]])assert.throws(()=>privateModeComparison(r,years));
  assert.throws(()=>privateMakFill(r,[2011]),/Preparation unavailable/);
  assert.throws(()=>privateMakFill(r,acceptMixed2011(r)),/EKHO scenario not representable/);
  assert.throws(()=>privateModeComparison(normal()),/detailed comparison unavailable/);
});

for(const table of ['insurance','earnings'])test(`cooperative hint in ${table} blocks calculation, partial preparation and confirmation`,()=>{
 const l=career();l[table][0].agriculturalCooperativeEvidence=true;
 const r=get(l),entry=year(r,2006);assert.ok(entry.issues.includes('agricultural-cooperative-unresolved'));assert.equal(entry.candidate,null);assert.equal(entry.partialCandidate,undefined);
 assert.equal(r.sourceRecords[table][0].agriculturalCooperativeEvidence,true);
 withheld(r,'unresolved-years');assert.equal(estimatePdfComparison(r).status,'unavailable');assert.equal(prepareSimplifiedPdf(r,[2006]).status,'unavailable');
});
test('positive historical workdays are not a service-day or divisor replacement',()=>{
 const l=career();l.insurance[0].tenHourWorkdays=175;
 const r=get(l),entry=year(r,2006);assert.equal(r.recognisedDays,7305);assert.equal(r.sourceRecords.insurance[0].recognisedDays,365);assert.equal(r.sourceRecords.insurance[0].tenHourWorkdays,175);
 assert.ok(entry.issues.includes('agricultural-cooperative-unresolved'));assert.equal(entry.candidate,null);assert.equal(entry.partialCandidate,undefined);withheld(r,'unresolved-years');
 const probe=blockedYearProbe(r).years.find(y=>y.year===2006);assert.equal(probe.insurance[0].tenHourWorkdays,'positive');
 for(const v of [0,null]) {l.insurance[0].tenHourWorkdays=v;assert.equal(prepareSimplifiedPdf(get(l)).status,'prepared');}
});

// Phase 201: date buckets are source geometry, never a legal eligibility or
// monetary split. In particular, 1992 has two different historical boundaries.
for(const [from,to,periods] of [
 ['1992-01-01','1992-02-29',['before-march-1992']],
 ['1992-03-01','1992-12-31',['march-december-1992']],
 ['1992-02-29','1992-03-01',['before-march-1992','march-december-1992']],
 ['1992-12-31','1993-01-01',['march-december-1992','1993-onward']],
 ['1991-01-01','1993-12-31',['before-march-1992','march-december-1992','1993-onward']],
 ['1993-01-01','1993-12-31',['1993-onward']],
]) test(`cooperative probe identifies source interval regimes ${from} to ${to}`,()=>{
 const w=wage(1992,{serial:50,start:from,end:to,category:'agricultural-cooperative',regular:123456});
 const l=career([w,...career().earnings]);l.insurance[0].category='agricultural-cooperative';l.insurance[0].tenHourWorkdays=150;
 l.serviceStatements[0].start=from;
 const r=get(l),before=structuredClone(r),probe=blockedYearProbe(r),entry=year(probe,Number(from.slice(0,4)));
 assert.deepEqual(entry.insurance[0].cooperativeSourcePeriods,periods);
 assert.deepEqual(entry.earnings[0].cooperativeSourcePeriods,periods);
 assert.equal(entry.insurance[0].tenHourWorkdays,'positive');
 assert.ok(entry.issues.includes('agricultural-cooperative-unresolved'));
 assert.ok(!JSON.stringify(probe).includes(from));assert.ok(!JSON.stringify(probe).includes(to));
 assert.ok(!JSON.stringify(probe).includes('123456'));assert.deepEqual(r,before);withheld(r,'unresolved-years');
});
test('cooperative probe preserves ambiguous label and positive workday evidence independently',()=>{
 const l=career();l.insurance[0].tenHourWorkdays=175;
 let e=year(blockedYearProbe(get(l)),2006);
 assert.deepEqual(e.insurance[0].cooperativeSourcePeriods,['1993-onward']);assert.equal(e.insurance[0].category,'employee');
 assert.equal(e.earnings[0].cooperativeSourcePeriods,undefined);
 l.insurance[0].tenHourWorkdays=0;l.earnings[0].agriculturalCooperativeEvidence=true;
 e=year(blockedYearProbe(get(l)),2006);
 assert.equal(e.insurance[0].cooperativeSourcePeriods,undefined);assert.deepEqual(e.earnings[0].cooperativeSourcePeriods,['1993-onward']);
});

// Phase 205: only an explicit opt-in can use the corroborated cooperative
// income. The source remains a cooperative record, not an employee record.
function cooperativeCareer(y,overrides={},iOverrides={}) {
 const w=wage(y,{serial:90,category:'agricultural-cooperative',regular:240000,contributionBase:240000,paidPensionContribution:14400,...overrides});
 const wages=[w,...career().earnings],l=career(wages,{insurance:[insurance(w,{category:'agricultural-cooperative',...iOverrides}),...career().insurance]});
 l.serviceStatements[0].start=`${y}-01-01`;
 return l;
}
for(const y of [1994,1995,1996])test(`conditional cooperative ordinary baseline ${y}`,()=>{
 const r=get(cooperativeCareer(y)),before=structuredClone(r),p=prepareSimplifiedPdf(r,[y]);
 withheld(r,'unresolved-years');
 assert.equal(year(blockedYearProbe(r),y).cooperativeScenarioAvailable,true);
 assert.equal(p.status,'prepared');assert.equal(year(p,y).status,'cooperative-scenario');
 assert.deepEqual(year(p,y).row,{year:y,regular:240000,bonus:0,exempt:0,days:days(`${y}-01-01`,`${y}-12-31`),capAlreadyApplied:true});
 assert.equal(p.input.amountServiceDays,r.recognisedDays);assert.ok(p.assumptions.includes('confirmed-cooperative-scenario'));
 const result=estimatePdfComparison(r,[y]);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
 assert.equal(year({years:result.result.detailed.years},y).status,'simplified');
 const audit=privateModeComparison(r,[y]);assert.deepEqual(audit.makForm.unverifiedScenarioYears,[y]);assert.equal(audit.makForm.status,'not-supported-by-private-helper');
 assert.throws(()=>privateMakFill(r,[y]),/Cooperative scenario not independently verified/);
 assert.deepEqual(r,before);
});
test('cooperative scenario partial interval and exact daily ceiling',()=>{
 const from='1996-02-01',to='1996-02-29',base=72500;
 const r=get(cooperativeCareer(1996,{start:from,end:to,regular:base,contributionBase:base,paidPensionContribution:4350}));
 const p=prepareSimplifiedPdf(r,[1996]);assert.equal(p.status,'prepared');assert.equal(year(p,1996).row.days,29);assert.equal(year(p,1996).trace.ceiling,base);
 const over=get(cooperativeCareer(1996,{start:from,end:to,regular:base+1,contributionBase:base+1,paidPensionContribution:4350}));
 assert.equal(prepareSimplifiedPdf(over,[1996]).status,'unavailable');
});
for(const [y,e,i] of [
 [1993,{},{}],[1997,{},{}],[1996,{contributionBase:239999},{}],[1996,{paidPensionContribution:null},{}],
 [1996,{paidPensionContribution:14399},{}],[1996,{bonus:100},{}],[1996,{profitShare:100},{}],
 [1996,{regular:null},{}],[1996,{unpaidDays:1},{}],[1996,{paidSickLeaveEvidence:true},{}],
 [1996,{}, {tenHourWorkdays:100}],[1996,{}, {recognisedDays:365}],[1996,{}, {category:'employee',agriculturalCooperativeEvidence:true}],
 [1996,{}, {start:'1996-01-02',recognisedDays:365}],
])test(`cooperative scenario rejects ${y} ${JSON.stringify(e)} ${JSON.stringify(i)}`,()=>{
 const r=get(cooperativeCareer(y,e,i));assert.equal(prepareSimplifiedPdf(r,[y]).status,'unavailable');
 assert.equal(year(blockedYearProbe(r),y).cooperativeScenarioAvailable,false);
});
test('cooperative scenario rejects a second relationship even if disjoint',()=>{
 const l=cooperativeCareer(1996,{start:'1996-01-01',end:'1996-06-30'});
 const w=wage(1996,{serial:91,start:'1996-07-01',regular:90000});l.earnings.push(w);l.insurance.push(insurance(w));
 const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
 const r=get(l);assert.equal(prepareSimplifiedPdf(r,[1996]).status,'unavailable');assert.equal(year(blockedYearProbe(r),1996).cooperativeScenarioAvailable,false);
});

// Phase 211: generic cooperative evidence cannot be used as ordinary salary
// even when a competing layout hint says employee.
for(const table of ['insurance','earnings'])for(const subtype of ['employment','enterprise-like',undefined])test(`generic cooperative evidence blocks ${table} ${subtype}`,()=>{
 const l=career();Object.assign(l[table][0],{cooperativeEvidence:true,...(subtype?{cooperativeSubtype:subtype}:{})});
 const r=get(l),entry=year(r,2006);assert.ok(entry.issues.includes('agricultural-cooperative-unresolved'));assert.equal(entry.candidate,null);assert.equal(entry.partialCandidate,undefined);
 assert.equal(r.sourceRecords[table][0].cooperativeEvidence,true);assert.equal(r.sourceRecords[table][0].cooperativeSubtype,subtype);
 const probe=year(blockedYearProbe(r),2006);assert.equal(probe[table][0].cooperativeSubtype,subtype);assert.ok(probe[table][0].flags.includes('cooperativeEvidence'));assert.equal(probe.cooperativeScenarioAvailable,false);
 withheld(r,'unresolved-years');assert.equal(prepareSimplifiedPdf(r,[2006]).status,'unavailable');
});

test('unmatched payment in the same year cannot create earning days or bypass scenario guards',()=>{
 for(const [regular,bonus] of [[40000,0],[0,40000]]) {
  const wages=career().earnings;
  wages[10]={...wages[10],end:'2016-09-30'};
  const layout=career(wages);
  layout.earnings.push(wage(2016,{serial:80,start:'2016-11-01',end:'2016-11-01',regular,bonus}));
  const r=get(layout),before=structuredClone(r);
  assert.ok(year(r,2016).issues.includes('insurance-coverage'));
  assert.equal(year(r,2016).candidate,null);
  for(const selected of [[],[2016]]) {
   const p=prepareSimplifiedPdf(r,selected);
   assert.equal(p.status,'unavailable');
   assert.equal(year(p,2016).status,'unavailable');
   assert.ok(!('row' in year(p,2016)));
  }
  assert.deepEqual(blockedYearProbe(r).years.find(y=>y.year===2016).earningsInsuranceCalendarCoverage,['full','none']);
  assert.deepEqual(r,before);
 }
});

test('payment-only later year is not treated as an empty year or a new insurance period',()=>{
 const layout=career();
 layout.earnings=layout.earnings.filter(w=>!w.start.startsWith('2017'));
 layout.insurance=layout.insurance.filter(i=>!i.start.startsWith('2017'));
 const total=layout.insurance.reduce((n,r)=>n+r.recognisedDays,0);
 Object.assign(layout.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
 layout.earnings.push(wage(2017,{serial:81,start:'2017-02-01',end:'2017-02-01',regular:0,bonus:60000}));
 const r=get(layout),before=structuredClone(r);
 assert.equal(r.recognisedDays,total);
 assert.equal(year(r,2017).candidate,null);
 assert.equal(blockedYearProbe(r).preparedRowsMeetHalfCoverage,true);
 for(const selected of [[],[2017]]) {
  const p=prepareSimplifiedPdf(r,selected);
  assert.equal(p.status,'unavailable');
  assert.equal(year(p,2017).status,'unavailable');
  assert.ok(!('row' in year(p,2017)));
 }
 assert.deepEqual(r,before);
});

// A source-shape match is not an entitlement to merge two payments.
function lateBonusCareer() {
 const wages=career().earnings;
 wages.at(-1).end='2025-06-30';
 const l=career(wages);
 l.earnings.push(wage(2025,{serial:80,start:'2025-08-01',end:'2025-08-01',regular:0,bonus:600000}));
 return l;
}
test('isolated later bonus shape is diagnostic only and never adds service or divisor days',()=>{
 const r=get(lateBonusCareer()),before=structuredClone(r);
 const probe=blockedYearProbe(r),entry=year(probe,2025);
 assert.equal(entry.lateBonusSourceShape,'isolated-later-bonus-shape-unverified');
 assert.deepEqual(entry.earningsInsuranceCalendarCoverage,['full','none']);
 for(const selected of [[],[2025]])assert.equal(prepareSimplifiedPdf(r,selected).status,'unavailable');
 assert.deepEqual(r,before);
 for(const value of ['600000','2025-08-01','"serial"','"page"'])assert.ok(!JSON.stringify(entry).includes(value));
});
for(const [label,mutate] of [
 ['regular payment',l=>{l.earnings.at(-1).regular=1;}],
 ['overlap',l=>{l.earnings.at(-1).start='2025-06-30';}],
 ['cross year',l=>{l.earnings.at(-1).end='2026-01-01';}],
 ['other regime',l=>{l.earnings.at(-1).category='contractor';}],
 ['competing base',l=>{l.earnings.at(-1).contributionBase=600000;}],
 ['extra row',l=>{l.earnings.push({...l.earnings.at(-1),serial:81});}],
 ['special evidence',l=>{l.earnings.at(-1).ekhoEvidence=true;}],
])test(`later bonus diagnostic excludes ${label}`,()=>{
 const l=lateBonusCareer();mutate(l);const r=get(l);
 assert.equal(year(blockedYearProbe(r),2025)?.lateBonusSourceShape,undefined);
});

// Phase 219: compare the actual calculation gates, not raw annual issues.
test('coverage audit distinguishes normal and conditional calculations without changing input',()=>{
 const clean=coverageAudit(normal());
 assert.equal(clean.automatic.status,'calculated');
 assert.deepEqual(clean.automatic,clean.allExistingScenarios);
 assert.equal(clean.newlyPreparedYearCount,0);
 const r=get(missingWageHistory()),before=structuredClone(r),audit=coverageAudit(r);
 assert.equal(audit.automatic.status,'unavailable');
 assert.equal(audit.automatic.blockedYearCount,2);
 assert.equal(audit.allExistingScenarios.status,'calculated');
 assert.equal(audit.allExistingScenarios.missingWageScenarioCount,2);
 assert.equal(audit.allExistingScenarios.detailedStatus,'conditional-calculated');
 assert.equal(audit.newlyPreparedYearCount,2);
 assert.deepEqual(r,before);
 assert.equal(estimatePdfComparison(r).status,'unavailable');
 const json=JSON.stringify(audit);
 for(const forbidden of ['1994','1995','1994-04-15','3600000','7305','"year"','"final"','"serial"','"row"'])assert.ok(!json.includes(forbidden),forbidden);
});
test('coverage audit retains remaining blockers after existing scenarios are tried',()=>{
 const l=missingWageHistory();
 l.earnings.find(w=>w.start.startsWith('2016')).regular=null;
 const audit=coverageAudit(get(l));
 assert.equal(audit.automatic.blockedYearCount,3);
 assert.equal(audit.newlyPreparedYearCount,2);
 assert.equal(audit.allExistingScenarios.status,'unavailable');
 assert.equal(audit.allExistingScenarios.blockedYearCount,1);
 assert.equal(audit.allExistingScenarios.blockedYearIssueCounts['missing-regular'],1);
 assert.equal(audit.allExistingScenarios.detailedStatus,'not-reached');
});
test('coverage audit distinguishes completed and deferred favourable comparisons',()=>{
 const l=gyesCareer();
 const one=coverageAudit(get(l));
 assert.equal(one.automatic.detailedStatus,'favourable-calculated');
 assert.equal(one.automatic.benefitYearCount,1);
 assert.equal(one.automatic.deferredBenefitCount,null);
 const other=gyesCareer(2023);l.earnings[17]=other.earnings[17];l.insurance[17]=other.insurance[17];
 const two=coverageAudit(get(l));
 assert.equal(two.automatic.status,'calculated');
 assert.equal(two.automatic.blockedYearCount,0);
 assert.equal(two.automatic.detailedStatus,'favourable-unavailable');
 assert.equal(two.automatic.deferredBenefitCount,2);
});
test('coverage audit retains service blockers rather than treating zero blocked years as success',()=>{
 const l=career();l.serviceStatements=[];
 const audit=coverageAudit(get(l));
 assert.equal(audit.automatic.status,'unavailable');
 assert.ok(audit.automatic.blockers.includes('service-unavailable'));
 assert.equal(audit.allExistingScenarios.status,'unavailable');
});

// Phase 222: an invented leap-year ordinary wage, bonus and exact unpaid leave.
function leave2000Career(regular=600000,bonus=25000) {
  const l=career(Array.from({length:20},(_,i)=>wage(2000+i,{serial:i+1})));
  Object.assign(l.earnings[0],{regular,bonus,paidPensionContribution:50000});
  l.insurance[0].recognisedDays-=7;
  l.earnings.push(wage(2000,{serial:50,category:'unpaid',unpaidLeave:true,start:'2000-06-11',end:'2000-06-17',regular:null,unpaidDays:7}));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{start:'2000-01-01',end:'2019-12-31',years:Math.floor(total/365),days:total%365});
  // Ordinary capped wages must fit the applicable limits in the synthetic history.
  for(const w of l.earnings.slice(1,13))w.regular=1200000;
  return l;
}
test('2000 exact unpaid leave opt-in preserves separate bonus, recognised service and reduced cap',()=>{
  const r=get(leave2000Career()),copy=structuredClone(r);
  assert.equal(year(prepareSimplifiedPdf(r),2000).status,'unavailable');
  assert.equal(blockedYearProbe(r).years.find(y=>y.year===2000).historicalUnpaidLeaveScenarioAvailable,true);
  const p=prepareSimplifiedPdf(r,historicalLeaveConfirmation(r,2000)),e=year(p,2000);
  assert.equal(p.status,'prepared');assert.deepEqual(e.row,{year:2000,regular:600000,bonus:25000,exempt:0,days:359,capAlreadyApplied:true,capDays:359});
  assert.equal(e.trace.historicalCeiling,1981680);assert.equal(e.trace.recognisedDays,359);
  assert.equal(p.input.serviceDays,7298);assert.equal(p.input.amountServiceDays,7298);
  assert.ok(p.assumptions.includes('confirmed-capped-ordinary-absence'));
  const result=estimatePdfComparison(r,historicalLeaveConfirmation(r,2000));assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.throws(()=>privateMakFill(r,historicalLeaveConfirmation(r,2000)),/Historical unpaid leave scenario/);
  assert.deepEqual(r,copy);
});
test('2000 unpaid leave checks combined cap and minimum using regular wage alone',()=>{
  for(const [regular,bonus,accepted] of [[1900000,81680,true],[1900000,81681,false],[100000,500000,false],[600000,-1,false],[600000,0,true]]) {
    const r=get(leave2000Career(regular,bonus));
    assert.equal(year(prepareSimplifiedPdf(r,historicalLeaveConfirmation(r,2000)),2000).status,accepted?'partial-insurance-baseline':'unavailable');
  }
});
test('2000 unpaid leave rejects inconsistent absences or other monetary components',()=>{
  for(const modify of [l=>l.earnings.at(-1).unpaidDays--,l=>l.earnings.at(-1).bonus=1,l=>Object.assign(l.earnings.at(-1),{unpaidLeave:false,paidSickLeaveEvidence:true}),l=>l.earnings[0].profitShare=1,l=>l.earnings[0].contributionBase=1,l=>l.earnings[0].paidPensionContribution=null,l=>l.earnings.push({...l.earnings.at(-1),serial:51}),l=>l.serviceStatements[0].days--]) {
    const l=leave2000Career();modify(l);const r=get(l);assert.equal(year(prepareSimplifiedPdf(r,historicalLeaveConfirmation(r,2000)),2000).status,'unavailable');
  }
});

function concurrentEfoFixture(y=2021) {
  const layout=career();
  const efo={...wage(y,{serial:70,start:`${y}-03-01`,end:`${y}-03-02`,category:'casual-employment',casualEmploymentEvidence:true,
    regular:null,contributionBase:5480,paidPensionContribution:548})};
  Object.assign(layout.earnings.find(w=>w.start===`${y}-01-01`),{bonus:40000,paidPensionContribution:364000});
  layout.earnings.push(efo);
  return {layout,efo};
}
function efoConfirmation(r,y) {
  const c=composedEfoPreparation(r,year(r,y));assert.ok(c,'composed EFO available');
  return accepted(r,...c.scopes);
}
for(const y of [2017,2021,2022])test(`EFO pension base and ordinary wage use the same calendar days in ${y} only by explicit confirmation`,()=>{
  const {layout}=concurrentEfoFixture(y),r=get(layout);
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).concurrentEfoScenarioAvailable,true);
  const acceptance=efoConfirmation(r,y),p=prepareSimplifiedPdf(r,acceptance),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.status,'concurrent-efo-scenario');
  assert.deepEqual(e.row,{year:y,regular:3605480,bonus:40000,exempt:0,days:365});
  assert.equal(e.trace.efoBase,5480);assert.equal(e.trace.efoDays,2);
  assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  assert.ok(p.assumptions.includes('confirmed-concurrent-efo-scenario'));
  const estimate=estimatePdfComparison(r,acceptance);assert.equal(estimate.status,'calculated');
  assert.equal(estimate.result.detailed.status,'conditional-calculated');
  assert.equal(estimate.result.detailed.years.find(e=>e.year===y).status,'simplified');
  assert.throws(()=>privateMakFill(r,acceptance),/EFO scenario/);
});
test('EFO accepts the 1370 daily base and checks inclusive dates separately from contributions',()=>{
  const {layout,efo}=concurrentEfoFixture(2022);
  Object.assign(efo,{start:'2022-06-29',end:'2022-06-30',contributionBase:2740,paidPensionContribution:274});
  const r=get(layout),e=year(prepareSimplifiedPdf(r,efoConfirmation(r,2022)),2022);
  assert.equal(e.status,'concurrent-efo-scenario');assert.equal(e.trace.efoBase,2740);assert.equal(e.trace.efoDays,2);
});
for(const [name,mutate] of [
  ['July transition',({efo})=>Object.assign(efo,{start:'2022-06-30',end:'2022-07-01'})],
  ['nonstatutory base',({efo})=>Object.assign(efo,{contributionBase:5000,paidPensionContribution:500})],
  ['unreconciled contribution',({efo})=>efo.paidPensionContribution=549],
  ['extra remuneration',({efo})=>efo.regular=1000],
  ['ambiguous label',({efo})=>efo.category='ambiguous'],
  ['duplicate EFO row',({layout,efo})=>layout.earnings.push({...efo,serial:71})],
  ['uncovered EFO days',({layout})=>{layout.insurance.find(i=>i.start==='2022-01-01').start='2022-04-01';}],
  ['low ordinary wage',({layout})=>layout.earnings.find(w=>w.start==='2022-01-01').regular=1000000],
])test(`EFO conditional scenario rejects ${name}`,()=>{
  const f=concurrentEfoFixture(2022);mutate(f);const r=get(f.layout);
  assert.equal(composedEfoPreparation(r,year(r,2022)),undefined);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,[2022]),2022).status,'unavailable');
});
test('2020 full-year EFO requires scoped confirmation, never a year-only permission',()=>{
  const {layout}=concurrentEfoFixture(2020),r=get(layout);
  assert.equal(year(prepareSimplifiedPdf(r,[2020]),2020).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(r,efoConfirmation(r,2020)).status,'prepared');
});
test('previously legacy-rejected nonoverlapping exact sickness is handled by the existing EFO composition',()=>{
  const {layout}=concurrentEfoFixture(2022);
  layout.earnings.push(wage(2022,{serial:72,category:'unpaid',sicknessBenefit:true,start:'2022-04-01',end:'2022-04-01',regular:null,unpaidDays:1}));
  const r=get(layout),p=prepareSimplifiedPdf(r,efoConfirmation(r,2022));
  assert.equal(p.status,'prepared');assert.equal(year(p,2022).row.days,364);
  assert.equal(p.input.serviceDays,7305);
  assert.equal(year(prepareSimplifiedPdf(r,[2022]),2022).status,'unavailable');
});

// Phase 224: invented values, nested uncapped wage record and two exact anchors.
function nested2019Career() {
  const l=career();
  l.earnings=l.earnings.filter(r=>!r.start.startsWith('2019'));
  l.insurance=l.insurance.filter(r=>!r.start.startsWith('2019'));
  const a=wage(2019,{serial:80,end:'2019-04-30',regular:800000,paidPensionContribution:80000});
  const b=wage(2019,{serial:81,start:'2019-05-01',regular:2400000,paidPensionContribution:240000});
  const extra=wage(2019,{serial:82,end:'2019-02-28',regular:400000,paidPensionContribution:40000});
  l.earnings.push(a,b,extra);l.insurance.push(insurance(a),insurance(b));return l;
}
test('2019 nested wage is conditional only, uncapped and has no additional divisor or service days',()=>{
  const r=get(nested2019Career()),original=structuredClone(r);
  assert.deepEqual(year(r,2019).issues,['overlapping-earnings']);
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===2019).overlappingWageScenarioAvailable,true);
  const a=wageConfirmation(r,2019),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');
  const e=year(p,2019);assert.equal(e.status,'overlapping-wage-scenario');
  assert.deepEqual(e.row,{year:2019,regular:3600000,bonus:0,exempt:0,days:365});
  assert.deepEqual({...e.trace,monetaryCells:undefined},{regular:3600000,bonus:0,records:3,days:365,overlapDays:59,dailyLimit:null,annualLimit:null,assumedOrdinaryFloor:false,monetaryCells:undefined});assert.equal(e.trace.monetaryCells.length,21);
  assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  assert.equal(estimatePdfComparison(r,a).result.detailed.status,'conditional-calculated');
  assert.throws(()=>privateMakFill(r,a),/Overlapping wage scenario/);assert.deepEqual(r,original);
});
test('2019 composed wages retain monetary and insurance evidence guards',()=>{
  for(const modify of [
    l=>{l.earnings.at(-3).regular=500000;},
    l=>{l.earnings.at(-1).bonus=-100;},
    l=>{l.earnings.at(-1).paidPensionContribution=null;},
    l=>{l.insurance.at(-1).start='2019-05-02';},
  ]) {const l=nested2019Career();modify(l);const r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2019)),undefined);}
});
test('2019 composed wages allow previously excluded distinct payment geometries',()=>{
  for(const modify of [
    l=>{l.earnings.at(-1).end='2019-05-01';},
    l=>{l.earnings.at(-1).end='2019-04-30';},
    l=>{l.earnings.push({...l.earnings.at(-1),serial:83,regular:12345});},
    l=>{l.earnings.at(-3).end=l.insurance.at(-2).end='2019-04-29';l.earnings.at(-2).start=l.insurance.at(-1).start='2019-04-30';l.insurance.at(-2).recognisedDays--;l.insurance.at(-1).recognisedDays++;}
  ]) {const l=nested2019Career();modify(l);const r=get(l),c=composedOverlappingWagePreparation(r,year(r,2019));assert.ok(c);assert.equal(c.row.days,365);assert.equal(prepareSimplifiedPdf(r,wageConfirmation(r,2019)).status,'prepared');}
});

// Phase 226: scope acceptance to independent assumptions, not a calendar year.
const scope=(review,year,rule,sources=annualSourceRefs(review,year))=>({year,rule,sources});
const accepted=(review,...scopes)=>({confirmations:scopes.map(s=>confirmPreparationAssumption(review,s))});
function wageConfirmation(r,y) {const c=composedOverlappingWagePreparation(r,year(r,y));assert.ok(c);return accepted(r,...c.scopes);}
test('scoped EFO and composed overlapping-wage confirmations are independently enforced through the annual preparer',()=>{
  const a=concurrentEfoFixture(2021).layout,b=nested2019Career();
  a.earnings=a.earnings.filter(r=>!r.start.startsWith('2019')).concat(b.earnings.filter(r=>r.start.startsWith('2019')));
  a.insurance=a.insurance.filter(r=>!r.start.startsWith('2019')).concat(b.insurance.filter(r=>r.start.startsWith('2019')));
  const r=get(a),efo=composedEfoPreparation(r,year(r,2021)).scopes,overlap=composedOverlappingWagePreparation(r,year(r,2019)).scopes;
  const onlyEfo=prepareSimplifiedPdf(r,accepted(r,...efo)),onlyOverlap=prepareSimplifiedPdf(r,accepted(r,...overlap));
  assert.equal(onlyEfo.status,'unavailable');assert.equal(year(onlyEfo,2021).status,'concurrent-efo-scenario');assert.equal(year(onlyEfo,2019).status,'unavailable');
  assert.equal(onlyOverlap.status,'unavailable');assert.equal(year(onlyOverlap,2021).status,'unavailable');assert.equal(year(onlyOverlap,2019).status,'overlapping-wage-scenario');
  const combined=accepted(r,...efo,...overlap);
  assert.equal(prepareSimplifiedPdf(r,combined).status,'prepared');
  assert.equal(prepareSimplifiedPdf(r,{...accepted(r,...efo),legacyYears:[2019]}).status,'unavailable');
  assert.equal(estimatePdfComparison(r,combined).status,'calculated');
  assert.equal(prepareSimplifiedPdf(r,[2019,2021]).status,'unavailable');
});
test('same-year unrelated assumption does not unlock EFO or overlapping wages',()=>{
  const r=get(concurrentEfoFixture(2021).layout),efo=composedEfoPreparation(r,year(r,2021)).scopes,overlap=scope(r,2021,'overlapping-wages');
  const acceptance=accepted(r,overlap);
  assert.equal(prepareSimplifiedPdf(r,acceptance).status,'unavailable');
  assert.deepEqual(missingPreparationAssumptions(r,[...efo,overlap],acceptance),efo);
  assert.deepEqual(missingPreparationAssumptions(r,[...efo,overlap],accepted(r,...efo)),[overlap]);
  assert.deepEqual(missingPreparationAssumptions(r,[...efo,overlap],accepted(r,...efo,overlap)),[]);
  const both=get({...concurrentEfoFixture(2021).layout,earnings:[...concurrentEfoFixture(2021).layout.earnings,wage(2021,{serial:81,start:'2021-01-01',end:'2021-02-28',regular:240000,paidPensionContribution:24000})]});
  const refs=annualSourceRefs(both,2021),hypothetical=efo.map(s=>scope(both,2021,s.rule,refs));
  const combined=composedEfoPreparation(both,year(both,2021));assert.ok(combined);
  assert.equal(prepareSimplifiedPdf(both,accepted(both,...combined.scopes)).status,'prepared');
  assert.equal(prepareSimplifiedPdf(both,accepted(both,...hypothetical)).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(both,accepted(both,scope(both,2021,'overlapping-wages'))).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(both,accepted(both,...hypothetical,scope(both,2021,'overlapping-wages'))).status,'unavailable');
});
test('scope includes the exact table-specific source set and belongs to one review session',()=>{
  const r=get(concurrentEfoFixture(2021).layout),[full,floor]=composedEfoPreparation(r,year(r,2021)).scopes;
  const partial={...full,sources:full.sources.filter(s=>s.table==='earnings')};
  assert.equal(prepareSimplifiedPdf(r,accepted(r,partial,floor)).status,'unavailable');
  const a=accepted(r,{...full,sources:[...full.sources].reverse()},floor);
  assert.equal(prepareSimplifiedPdf(r,a).status,'prepared');
  assert.equal(prepareSimplifiedPdf(structuredClone(r),a).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(r,structuredClone(a)).status,'unavailable');
  assert.throws(()=>accepted(r,{...full,sources:[...full.sources,full.sources[0]]}),/Invalid preparation assumption scope/);
  assert.throws(()=>accepted(r,{...full,sources:[{table:'insurance',page:999,serial:1}]}),/Invalid preparation assumption scope/);
  assert.throws(()=>accepted(r,{...full,sources:[]}),/Invalid preparation assumption scope/);
});
function efoAccountingFixture() {
  const r=get(concurrentEfoFixture(2021).layout),rows=sourceRecordsForYear(r,2021).earnings;
  const decisions=rows.flatMap(row=>monetaryFields.map(field=>({source:{table:'earnings',page:row.page,serial:row.serial,field},
    role:row[field]===null?'absent':row[field]===0?'zero':field==='paidPensionContribution'?'corroborating':field==='bonus'?'bonus':'regular',reason:'Invented EFO fallback accounting example'})));
  return {r,rows,decisions};
}
test('field ledger accounts for wages, bonus, statutory base and theoretical contribution separately',()=>{
  const {r,rows,decisions}=efoAccountingFixture(),ledger=accountMonetaryCells(rows,decisions);
  assert.equal(ledger.status,'complete');assert.equal(ledger.cells.length,14);
  assert.deepEqual(ledger.totals,{regular:3605480,bonus:40000,exempt:0,deduction:0});
  const p=prepareSimplifiedPdf(r,efoConfirmation(r,2021)),row=year(p,2021).row;
  assert.deepEqual(row,{year:2021,regular:ledger.totals.regular,bonus:ledger.totals.bonus,exempt:ledger.totals.exempt,days:365});
  assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  assert.deepEqual(accountMonetaryCells([...rows].reverse(),[...decisions].reverse()).totals,ledger.totals);
});
test('field ledger rejects duplicate, omitted, foreign, malformed and misclassified monetary cells',()=>{
  const {rows,decisions}=efoAccountingFixture();
  assert.deepEqual(accountMonetaryCells(rows,[...decisions,decisions[0]]),{status:'invalid',reason:'duplicate-cell'});
  assert.deepEqual(accountMonetaryCells(rows,decisions.slice(1)),{status:'invalid',reason:'missing-decision'});
  assert.deepEqual(accountMonetaryCells(rows,[...decisions,{...decisions[0],source:{...decisions[0].source,page:999}}]),{status:'invalid',reason:'invalid-cell'});
  assert.deepEqual(accountMonetaryCells([...rows,rows[0]],decisions),{status:'invalid',reason:'duplicate-cell'});
  assert.deepEqual(accountMonetaryCells([{...rows[0],regular:NaN},rows[1]],decisions),{status:'invalid',reason:'invalid-cell'});
  assert.deepEqual(accountMonetaryCells(rows,decisions.map(d=>d.source.field==='paidPensionContribution'?{...d,role:'regular'}:d)),{status:'invalid',reason:'invalid-decision'});
  assert.deepEqual(accountMonetaryCells(rows,decisions.map(d=>d.role==='absent'?{...d,role:'zero'}:d)),{status:'invalid',reason:'invalid-decision'});
  assert.deepEqual(accountMonetaryCells(rows,decisions.map(d=>d.role==='regular'?{...d,reason:''}:d)),{status:'invalid',reason:'invalid-decision'});
});
test('unresolved monetary source blocks complete totals; alternatives are accounted independently',()=>{
  const {rows,decisions}=efoAccountingFixture();
  const unknown=accountMonetaryCells(rows,decisions.map(d=>d.source.field==='contributionBase'&&d.role==='regular'?{...d,role:'unresolved'}:d));
  assert.equal(unknown.status,'unresolved');assert.ok(!('totals' in unknown));
  const other=accountMonetaryCells(rows,decisions.map(d=>d.source.field==='contributionBase'&&d.role==='regular'?{...d,role:'excluded',reason:'Invented alternative for accounting test, not legal eligibility'}:d));
  assert.equal(other.status,'complete');assert.equal(other.totals.regular,3600000);
  assert.equal(accountMonetaryCells(rows,decisions).totals.regular,3605480);
});

test('two instances of one rule in one year require distinct record scopes',()=>{
  const r=get(concurrentEfoFixture(2021).layout),refs=annualSourceRefs(r,2021).filter(s=>s.table==='earnings');
  const a=scope(r,2021,'hypothetical-payment-identity',[refs[0]]),b=scope(r,2021,'hypothetical-payment-identity',[refs[1]]);
  assert.deepEqual(missingPreparationAssumptions(r,[a,b],accepted(r,a)),[b]);
  assert.deepEqual(missingPreparationAssumptions(r,[a,b],accepted(r,b)),[a]);
  assert.deepEqual(missingPreparationAssumptions(r,[a,b],accepted(r,a,b)),[]);
});
test('field ledger distinguishes absent, explicit zero, reported deduction and unresolved cells',()=>{
  const row=wage(2016,{regular:500000,bonus:0,paidPensionContribution:50000});
  const decisions=monetaryFields.map(field=>({source:{table:'earnings',page:row.page,serial:row.serial,field},role:row[field]===null?'absent':row[field]===0?'zero':field==='paidPensionContribution'?'deduction':'regular',reason:'Invented field role'}));
  const result=accountMonetaryCells([row],decisions);
  assert.equal(result.status,'complete');assert.deepEqual(result.totals,{regular:500000,bonus:0,exempt:0,deduction:50000});
  assert.equal(result.cells.find(c=>c.source.field==='bonus').value,0);
  assert.equal(result.cells.find(c=>c.source.field==='exemptRegular').value,null);
  const missing=accountMonetaryCells([row],decisions.map(d=>d.source.field==='exemptRegular'?{...d,role:'unresolved'}:d));
  assert.equal(missing.status,'unresolved');assert.ok(!('totals' in missing));
});

// Phase 227: independently invented histories, through review, annual
// preparation and the complete 2026 estimation pipeline. No authentic fixtures.
function absenceCareer(y,kind,mode,{regular=4800000,bonus=25000,partial=false}={}) {
  const l=career(),w=l.earnings.find(r=>r.start===`${y}-01-01`),i=l.insurance.find(r=>r.start===w.start);
  if(partial) {w.start=i.start=`${y}-02-14`;w.end=i.end=`${y}-11-17`;}
  Object.assign(w,{regular,bonus,paidPensionContribution:123456});
  i.recognisedDays=days(i.start,i.end)-(kind==='leave'?7:0);
  l.earnings.push(wage(y,{serial:999,category:'unpaid',regular:null,
    ...(kind==='leave'?{unpaidLeave:true}:{sicknessBenefit:true}),
    start:mode==='count'?w.start:`${y}-03-05`,end:mode==='count'?w.end:`${y}-03-11`,unpaidDays:7}));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
  return l;
}
for(const y of [2013,2014,2015,2016,2017,2018,2019])for(const kind of ['leave','sickness'])for(const partial of [false,true])test(`count-only ${kind} in ${y}, partial=${partial}, uses count and not invented dates`,()=>{
  const l=absenceCareer(y,kind,'count',{partial}),r=get(l),before=structuredClone(r),p=prepareSimplifiedPdf(r);
  assert.equal(p.status,'prepared');const e=year(p,y),i=l.insurance.find(r=>r.start.startsWith(String(y)));
  const n=days(i.start,i.end);assert.deepEqual(e.row,{year:y,regular:4800000,bonus:25000,exempt:0,days:n-7});
  assert.equal(e.trace.countOnlyAbsenceDays,7);assert.equal(e.trace.minimumIsUpperBound,true);
  assert.equal(e.trace.recognisedDays,n-(kind==='leave'?7:0));assert.equal(e.proportionalService,undefined);
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  assert.equal(p.input.serviceDays,total);assert.equal(p.input.amountServiceDays,total);
  assert.equal(p.input.earnings.reduce((n,row)=>n+row.days,0),total-(kind==='sickness'?7:0));
  const compared=estimatePdfComparison(r);assert.equal(compared.status,'calculated');
  const exact=get(absenceCareer(y,kind,'exact',{partial})),exactResult=estimatePdfComparison(exact);
  assert.equal(exactResult.status,'calculated');assert.deepEqual(compared.result,exactResult.result);
  assert.deepEqual(r,before);
});
for(const y of [2013,2014,2015,2016,2017,2018,2019])test(`exact leave and bonus ${y} retain each cell and service once`,()=>{
  const l=absenceCareer(y,'leave','exact'),r=get(l),p=prepareSimplifiedPdf(r),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.row.regular,4800000);assert.equal(e.row.bonus,25000);
  const cells=e.trace.monetaryCells;assert.equal(cells.length,14);
  assert.deepEqual(cells.filter(c=>c.value>0).map(c=>[c.source.field,c.role,c.value]),[['regular','regular',4800000],['bonus','bonus',25000],['paidPensionContribution','corroborating',123456]]);
  assert.equal(p.input.serviceDays,7298);assert.equal(p.input.amountServiceDays,7298);
  assert.equal(e.row.days,days(`${y}-01-01`,`${y}-12-31`)-7);assert.equal(estimatePdfComparison(r).status,'calculated');
});
for(const y of [2013,2014,2015,2016,2017,2018,2019])test(`legacy exact leave parity ${y}`,()=>{
  const r=get(partialLeaveCareer(y)),entry=year(r,y),legacy=partialInsuranceBaseline(r,entry),next=ordinaryAbsencePreparation(r,entry);
  assert.equal(next.status,'prepared');const {monetaryCells,...trace}=next.trace;assert.deepEqual({...next,trace,status:undefined},{...legacy,status:undefined});
});
for(const y of [2012,2020,2021])test(`count-only sickness ${y} outside migrated income interval`,()=>{
  const r=get(absenceCareer(y,'sickness','count'));withheld(r,'unresolved-years');
});
test('count-only sickness below full-interval minimum withholds service inference',()=>{
  const r=get(absenceCareer(2018,'sickness','count',{regular:200000,bonus:0})),p=withheld(r,'unresolved-years');
  assert.equal(year(p,2018).absenceFailure,'missing-date-for-minimum');
});
test('count-only absence with multiple concurrent wage relationships has no unique owner',()=>{
  const l=absenceCareer(2015,'sickness','count');
  l.earnings.push(wage(2015,{serial:1000,start:'2015-03-01',end:'2015-03-31',regular:200000}));
  l.insurance.push(insurance(l.earnings.at(-1),{serial:1000}));
  const p=withheld(get(l),'unresolved-years');assert.equal(year(p,2015).absenceFailure,'ambiguous-owner');
});
for(const [name,mutate] of [
  ['count exceeds envelope',l=>l.earnings.at(-1).unpaidDays=367],
  ['count not integer',l=>l.earnings.at(-1).unpaidDays=1.5],
  ['missing count',l=>l.earnings.at(-1).unpaidDays=null],
  ['missing regular',l=>l.earnings.find(w=>w.start==='2016-01-01').regular=null],
  ['nonzero absence money',l=>l.earnings.at(-1).paidPensionContribution=100],
  ['invalid calendar date',l=>l.earnings.at(-1).start='2016-02-30'],
  ['multiple unlocated counts',l=>l.earnings.push({...l.earnings.at(-1),serial:1000})],
  ['cross-year envelope',l=>l.earnings.at(-1).start='2015-12-01'],
  ['contradictory service',l=>{l.earnings.at(-1).unpaidDays=8;}],
])test(`count-only leave rejects ${name}`,()=>withheld(get((()=>{const l=absenceCareer(2016,'leave','count');mutate(l);return l;})()),'unresolved-years'));
test('reusable absence geometry is independent of historical income regime',()=>{
  const period={start:'1988-01-01',end:'1988-12-31'};
  const result=reconcileOrdinaryAbsences(period,366,[{...period,kind:'sickness',days:4}]);
  assert.equal(result.status,'reconciled');assert.equal(result.divisorDays,362);assert.equal(result.recognisedDays,366);
  assert.deepEqual(result.exactSickness,[]);
});

// Phase 228: invented pre-ceiling employment, rather than applicant-derived
// fixtures. Each calendar year is exercised with both exact and count-only
// evidence, without proportional-service or ceiling rules from later years.
function earlyAbsenceCareer(y,kind,mode,{partial=false,...money}={}) {
  const l=historicBonusCareer(y,{regular:72000,bonus:6000,profitShare:3500,
    exemptRegular:y<=1990?1700:0,exemptBonus:y<=1990?2300:0,paidPensionContribution:9000,
    ...(partial?{start:`${y}-02-14`,end:`${y}-11-17`}:{}),...money});
  const w=l.earnings[0],i=l.insurance[0];
  i.recognisedDays-=kind==='leave'?7:0;
  l.earnings.push(wage(y,{serial:999,category:'unpaid',regular:null,
    ...(kind==='leave'?{unpaidLeave:true}:{sicknessBenefit:true}),
    start:mode==='count'?w.start:`${y}-03-05`,end:mode==='count'?w.end:`${y}-03-11`,unpaidDays:7}));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
  return l;
}
for(const y of [1988,1989,1990,1991])for(const kind of ['leave','sickness'])for(const partial of [false,true])test(`pre-ceiling ${y} ${kind}, partial=${partial}: annual count and exact dates agree`,()=>{
  const l=earlyAbsenceCareer(y,kind,'count',{partial}),r=get(l),p=prepareSimplifiedPdf(r),e=year(p,y),i=l.insurance[0];
  const n=days(i.start,i.end),total=l.insurance.reduce((a,b)=>a+b.recognisedDays,0);
  assert.equal(p.status,'prepared');assert.deepEqual(e.row,{year:y,regular:72000,bonus:9500,exempt:y<=1990?4000:0,days:n-7});
  assert.equal(e.trace.countOnlyAbsenceDays,7);assert.equal(e.trace.recognisedDays,n-(kind==='leave'?7:0));
  assert.equal(e.trace.paidPeriodMinimum,undefined);assert.equal(e.proportionalService,undefined);
  assert.equal(p.input.serviceDays,total);assert.equal(p.input.amountServiceDays,total);
  assert.ok(p.assumptions.includes('historical-profit-share'));
  assert.equal(e.trace.monetaryCells.length,14);
  assert.deepEqual(e.trace.monetaryCells.filter(c=>c.value>0).map(c=>[c.source.field,c.role]),[
    ['regular','regular'],['bonus','bonus'],['profitShare','bonus'],
    ...(y<=1990?[['exemptRegular','exempt'],['exemptBonus','exempt']]:[]),['paidPensionContribution','corroborating']]);
  const comparison=estimatePdfComparison(r),exact=estimatePdfComparison(get(earlyAbsenceCareer(y,kind,'exact',{partial})));
  assert.equal(comparison.status,'calculated');assert.equal(exact.status,'calculated');
  assert.deepEqual(comparison.result,exact.result);
});
function multiYearEarlySickness() {
  const w1=wage(1989,{serial:41,start:'1989-04-15',regular:63000}),w2=wage(1990,{serial:42,end:'1990-10-12',regular:78000});
  const i=insurance(w1,{end:w2.end,recognisedDays:days(w1.start,w2.end)});
  const l=career([w1,w2,...career().earnings],{insurance:[i,...career().insurance]});
  l.serviceStatements[0].start=w1.start;
  for(const w of [w1,w2])l.earnings.push({...w,serial:w.serial+100,category:'unpaid',regular:null,sicknessBenefit:true,unpaidDays:9});
  return l;
}
test('fully recognised multi-year insurance is clipped independently into annual earnings periods',()=>{
  const l=multiYearEarlySickness(),r=get(l),p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');
  for(const y of [1989,1990]) {
    const w=l.earnings.find(e=>e.category==='employee'&&e.start.startsWith(String(y))),e=year(p,y);
    assert.equal(e.row.days,days(w.start,w.end)-9);assert.equal(e.trace.recognisedDays,days(w.start,w.end));
  }
  assert.equal(p.input.serviceDays,p.input.amountServiceDays);assert.equal(estimatePdfComparison(r).status,'calculated');
});
test('multi-year service deficit cannot be allocated to an individual year',()=>{
  const l=multiYearEarlySickness();l.insurance[0].recognisedDays--;const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
  const p=withheld(get(l),'unresolved-years');assert.equal(year(p,1989).status,'unavailable');assert.equal(year(p,1990).status,'unavailable');
});
for(const [name,y,mutate] of [
  ['post-1990 exempt regular',1991,l=>l.earnings[0].exemptRegular=1],
  ['post-1990 exempt bonus',1991,l=>l.earnings[0].exemptBonus=1],
  ['transition to capped year',1992,l=>{l.earnings[0].profitShare=0;}],
  ['unclassified contribution base',1989,l=>l.earnings[0].contributionBase=72000],
  ['missing wages',1990,l=>l.earnings[0].regular=null],
  ['absence money',1989,l=>l.earnings.at(-1).paidPensionContribution=100],
  ['multiple unlocated absences',1990,l=>l.earnings.push({...l.earnings.at(-1),serial:1000})],
  ['second relationship',1989,l=>l.insurance.push({...l.insurance[0],serial:1000,recognisedDays:0})],
  ['missing days',1990,l=>l.earnings.at(-1).unpaidDays=null],
])test(`early count-only sickness rejects ${name}`,()=>{
  const l=earlyAbsenceCareer(y,'sickness','count');mutate(l);withheld(get(l),'unresolved-years');
});
test('fully recognised cross-year insurance also supports count-only sickness in the later uncapped regime',()=>{
  const l=absenceCareer(2016,'sickness','count');
  const i=l.insurance.find(r=>r.start==='2016-01-01'),next=l.insurance.find(r=>r.start==='2017-01-01');
  i.end=next.end;i.recognisedDays+=next.recognisedDays;l.insurance=l.insurance.filter(r=>r!==next);
  const r=get(l),p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');assert.equal(year(p,2016).row.days,359);
  assert.equal(year(p,2016).trace.recognisedDays,366);assert.equal(p.input.serviceDays,7305);
  assert.equal(estimatePdfComparison(r).status,'calculated');
});

// Phase 229: deliberately invented careers for every daily-ceiling income
// year, not a list of years found in the private documents. The literal cap
// table below is the existing ORD-08 reference, not a new verification.
const dailyLimits229=[2500,2500,2500,3300,4290,5080,5520,6020,6490,10700,14500,16440,17330,18490,19500,20400,20420,21000,21700];
function cappedAbsenceCareer(y,kind,mode,{partial=false,regular,bonus=25000}={}) {
  const a=partial?`${y}-02-14`:`${y}-01-01`,b=partial?`${y}-11-17`:`${y}-12-31`;
  const n=days(a,b),limit=dailyLimits229[y-1994]??2500;
  const w=wage(y,{serial:80,start:a,end:b,regular:regular??Math.floor(limit*(n-7)/2),bonus,paidPensionContribution:17000});
  const i=insurance(w,{recognisedDays:n-(kind==='leave'?7:0)});
  const later=career().earnings.filter(e=>!e.start.startsWith(String(y)));
  const earnings=[...later,w].sort((a,b)=>a.start.localeCompare(b.start));
  const l=career(earnings,{insurance:earnings.map(e=>e===w?i:insurance(e))});
  l.serviceStatements[0].start=earnings[0].start;
  l.earnings.push(wage(y,{serial:999,category:'unpaid',regular:null,
    ...(kind==='leave'?{unpaidLeave:true}:{sicknessBenefit:true}),
    start:mode==='count'?a:`${y}-03-05`,end:mode==='count'?b:`${y}-03-11`,unpaidDays:7}));
  return l;
}
const cappedConfirmation=(r,y)=>{
  const scope=cappedOrdinaryAbsenceScope(r,year(r,y));assert.ok(scope);
  return {confirmations:[confirmPreparationAssumption(r,scope)]};
};
for(let y=1994;y<=2012;y++)for(const kind of ['leave','sickness'])for(const partial of [false,true])test(`capped ordinary ${y} ${kind}, partial=${partial}: independent scoped count and exact reconciliation`,()=>{
  const l=cappedAbsenceCareer(y,kind,'count',{partial}),r=get(l),copy=structuredClone(r),w=l.earnings.find(e=>e.serial===80),i=l.insurance.find(e=>e.serial===80);
  const n=days(w.start,w.end),cap=dailyLimits229[y-1994]*(n-7),total=l.insurance.reduce((a,b)=>a+b.recognisedDays,0);
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable'); // new rule never activated by year alone
  const accepted=cappedConfirmation(r,y),p=prepareSimplifiedPdf(r,accepted),e=year(p,y);
  assert.equal(p.status,'prepared');assert.deepEqual(e.row,{year:y,regular:w.regular,bonus:25000,exempt:0,days:n-7,capAlreadyApplied:true,capDays:n-7});
  assert.equal(e.trace.historicalCeiling,cap);assert.equal(e.trace.ceilingDays,n-7);
  assert.equal(e.trace.recognisedDays,i.recognisedDays);assert.equal(e.trace.countOnlyAbsenceDays,7);
  assert.equal(p.input.serviceDays,total);assert.equal(p.input.amountServiceDays,total);
  assert.equal(e.trace.monetaryCells.length,14);
  assert.deepEqual(e.trace.monetaryCells.filter(c=>c.value>0).map(c=>[c.source.field,c.role]),[['regular','regular'],['bonus','bonus'],['paidPensionContribution','corroborating']]);
  assert.ok(p.assumptions.includes('confirmed-capped-ordinary-absence'));
  const comparison=estimatePdfComparison(r,accepted);assert.equal(comparison.status,'calculated');assert.equal(comparison.result.detailed.status,'conditional-calculated');
  const exact=get(cappedAbsenceCareer(y,kind,'exact',{partial}));
  // Clean exact sickness may already have the legacy automatic candidate.
  const exactScope=cappedOrdinaryAbsenceScope(exact,year(exact,y));
  const exactResult=estimatePdfComparison(exact,exactScope?{confirmations:[confirmPreparationAssumption(exact,exactScope)]}:[]);
  assert.equal(exactResult.status,'calculated');
  assert.equal(comparison.result.simplified.final,exactResult.result.simplified.final);
  assert.deepEqual(comparison.result.simplified.annual,exactResult.result.simplified.annual);
  assert.equal(comparison.result.detailed.calculation.final,exactResult.result.detailed.status==='conditional-calculated'||exactResult.result.detailed.status==='calculated'?exactResult.result.detailed.calculation.final:exactResult.result.simplified.final);
  assert.deepEqual(r,copy);
});
test('capped component refuses above-ceiling allocation, retains exactly-at-ceiling bonus',()=>{
  const cap=10700*(365-7);
  for(const [delta,expected] of [[0,true],[1,false]]) {
    const r=get(cappedAbsenceCareer(2003,'leave','count',{regular:cap-25000+delta}));
    assert.equal(!!cappedOrdinaryAbsenceScope(r,year(r,2003)),expected);
    if(expected)assert.equal(year(prepareSimplifiedPdf(r,cappedConfirmation(r,2003)),2003).row.regular+25000,cap);
    else assert.equal(ordinaryAbsencePreparation(r,year(r,2003)).reason,'above-daily-ceiling');
  }
});
test('capped component requires correct scoped confirmation and preserves local audit',()=>{
  const r=get(cappedAbsenceCareer(2005,'leave','count')),scope=cappedOrdinaryAbsenceScope(r,year(r,2005));assert.ok(scope);
  for(const wrong of [{...scope,rule:'concurrent-efo'},{...scope,sources:scope.sources.slice(1)}]) {
    const acceptance={confirmations:[confirmPreparationAssumption(r,wrong)],legacyYears:[2005]};
    assert.equal(year(prepareSimplifiedPdf(r,acceptance),2005).status,'unavailable');
  }
  const another=get(cappedAbsenceCareer(2005,'leave','count'));
  assert.equal(year(prepareSimplifiedPdf(another,cappedConfirmation(r,2005)),2005).status,'unavailable');
  assert.equal(year(blockedYearProbe(r),2005).cappedOrdinaryAbsenceAvailable,true);
  const audit=coverageAudit(r);assert.equal(audit.automatic.status,'unavailable');assert.equal(audit.allExistingScenarios.status,'calculated');assert.equal(audit.newlyPreparedYearCount,1);
  assert.throws(()=>privateMakFill(r,cappedConfirmation(r,2005)),/Historical unpaid leave scenario/);
});
for(const [label,mutate] of [
  ['missing contribution',l=>l.earnings.find(e=>e.serial===80).paidPensionContribution=null],
  ['missing wage',l=>l.earnings.find(e=>e.serial===80).regular=null],
  ['competing base',l=>l.earnings.find(e=>e.serial===80).contributionBase=100],
  ['nonzero absence money',l=>l.earnings.at(-1).bonus=1],
  ['ambiguous concurrent ownership',l=>{l.earnings.push({...l.earnings.find(e=>e.serial===80),serial:81});l.insurance.push({...l.insurance.find(e=>e.serial===80),serial:81,recognisedDays:0});}],
  ['contradictory absence days',l=>l.earnings.at(-1).unpaidDays=8],
  ['malformed date',l=>l.earnings.at(-1).start='2004-02-30'],
  ['multiple unlocated absences',l=>l.earnings.push({...l.earnings.at(-1),serial:1000})],
  ['low-pay proportional service',l=>l.earnings.find(e=>e.serial===80).regular=10000],
])test(`capped ordinary absence rejects ${label}`,()=>{
  const l=cappedAbsenceCareer(2004,'leave','count');mutate(l);const r=get(l);
  assert.equal(cappedOrdinaryAbsenceScope(r,year(r,2004)),undefined);assert.equal(year(prepareSimplifiedPdf(r),2004).status,'unavailable');
});
test('daily-ceiling component rejects early transitions and uncapped years',()=>{
  for(const y of [1991,1992,1993,2013,2020])assert.equal(ordinaryDailyCeiling(y,365,7,500000),undefined);
  assert.equal(ordinaryDailyCeiling(2012,366,7,1).ceiling,21700*359);
  assert.equal(ordinaryDailyCeiling(2011,366,7,1),undefined);
  assert.equal(ordinaryDailyCeiling(2012,366,366,1),undefined);
});
test('capped exact leave plus sickness reconciles all three day measures independently',()=>{
  const l=cappedAbsenceCareer(2004,'leave','exact');
  l.earnings.push(wage(2004,{serial:1000,category:'unpaid',sicknessBenefit:true,start:'2004-04-01',end:'2004-04-05',regular:null,unpaidDays:5}));
  const r=get(l),p=prepareSimplifiedPdf(r,cappedConfirmation(r,2004)),e=year(p,2004);
  assert.equal(p.status,'prepared');assert.equal(e.row.days,354);assert.equal(e.row.capDays,354);assert.equal(e.trace.recognisedDays,359);
  assert.equal(e.trace.historicalCeiling,14500*354);assert.equal(e.trace.monetaryCells.length,21);
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);
});
test('scoped capped component and composed overlap in a different year can be accepted independently',()=>{
  const l=cappedAbsenceCareer(2008,'leave','count'),nested=nested2019Career();
  l.earnings=l.earnings.filter(e=>!e.start.startsWith('2019')).concat(nested.earnings.filter(e=>e.start.startsWith('2019')).map(e=>({...e,serial:e.serial+100})));
  l.insurance=l.insurance.filter(e=>!e.start.startsWith('2019')).concat(nested.insurance.filter(e=>e.start.startsWith('2019')).map(e=>({...e,serial:e.serial+100})));
  const r=get(l),accepted=cappedConfirmation(r,2008),wages=wageConfirmation(r,2019);
  for(const [a,unresolved] of [[accepted,2019],[wages,2008]]) {
    const p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'unavailable');assert.equal(year(p,unresolved).status,'unavailable');
  }
  assert.equal(estimatePdfComparison(r,{confirmations:[...accepted.confirmations,...wages.confirmations]}).status,'calculated');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
});
test('capped component review UI accepts only the new scoped assumption and can reset it',async()=>{
  const view=await renderPreview(get(cappedAbsenceCareer(2005,'leave','count')));
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2005: távollét és történeti plafon – feltételes számítás');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {
    action.click();const accepted=view.replacement;assert.match(previewText(accepted),/Feltételes számítás: 2005/);
    assert.ok(previewFind(accepted,n=>n.className==='pdf-estimate-comparison'));
    assert.match(previewText(accepted),/plafonnap/);
    const reset=previewFind(accepted,n=>n.tag==='button'&&n.textContent==='Vissza az automatikus tesztszámításhoz');assert.ok(reset);reset.click();
    assert.match(previewText(accepted.replacement),/Nem előkészíthető évek: 2005/);
  } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Independently invented careers, with the same absence geometry exercised
// on each side of both March transitions. No private source records.
function transitionAbsenceCareer(y,a,b,from,to,n,{regular=45000,bonus=2500,kind='sickness'}={}) {
  const w=wage(y,{serial:80,start:a,end:b,regular,bonus,paidPensionContribution:2700});
  const i=insurance(w,{recognisedDays:days(a,b)-(kind==='leave'?n:0)});
  const earnings=[w,...career().earnings];
  const l=career(earnings,{insurance:earnings.map(e=>e===w?i:insurance(e))});
  l.serviceStatements[0].start=a;
  l.earnings.push(wage(y,{serial:999,category:'unpaid',regular:null,
    ...(kind==='leave'?{unpaidLeave:true}:{sicknessBenefit:true}),start:from,end:to,unpaidDays:n}));
  return l;
}
for(const kind of ['leave','sickness'])for(const [y,a,b,from,to,n,months,daily,cap] of [
  [1992,'01-01','02-29','01-12','01-18',7,0,0,null],
  [1992,'02-01','05-31','03-01','03-31',31,2,0,75000],
  [1992,'03-01','05-31','04-01','04-30',30,2,0,75000],
  [1993,'01-01','02-28','01-01','01-31',31,1,0,75000],
  [1993,'01-01','04-30','02-01','02-28',28,1,61,75000],
  [1993,'03-10','07-21','04-01','04-07',7,0,127,317500],
])test(`transition ordinary ${y} ${a}–${b} ${kind}: full pipeline`,()=>{
  const l=transitionAbsenceCareer(y,`${y}-${a}`,`${y}-${b}`,`${y}-${from}`,`${y}-${to}`,n,{kind}),r=get(l),entry=year(r,y);
  const scope=cappedOrdinaryAbsenceScope(r,entry);
  assert.ok(scope,JSON.stringify({issues:entry.issues,preparation:ordinaryAbsencePreparation(r,entry)}));assert.equal(scope.rule,'transition-ordinary-absence');
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  const accepted={confirmations:[confirmPreparationAssumption(r,scope)]},p=prepareSimplifiedPdf(r,accepted),e=year(p,y);
  assert.equal(p.status,'prepared');assert.deepEqual(e.row,{year:y,regular:45000,bonus:2500,exempt:0,days:days(`${y}-${a}`,`${y}-${b}`)-n,capAlreadyApplied:true});
  assert.equal(e.trace.transitionCeiling.cappedPeriodMonths,months);assert.equal(e.trace.transitionCeiling.dailyPeriodDays,daily);assert.equal(e.trace.transitionCeiling.allocationSafeCeiling,cap);
  const service=l.insurance.reduce((s,i)=>s+i.recognisedDays,0);assert.equal(p.input.serviceDays,service);assert.equal(p.input.amountServiceDays,service);
  assert.deepEqual(e.trace.monetaryCells.filter(c=>c.value>0).map(c=>[c.source.field,c.role]),[['regular','regular'],['bonus','bonus'],['paidPensionContribution','corroborating']]);
  assert.ok(p.assumptions.includes('confirmed-transition-ordinary-absence'));
  const result=estimatePdfComparison(r,accepted);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,accepted),/Historical unpaid leave scenario/);
  if(months===0) {
    const count=get(transitionAbsenceCareer(y,`${y}-${a}`,`${y}-${b}`,`${y}-${a}`,`${y}-${b}`,n,{kind}));
    const c=estimatePdfComparison(count,cappedConfirmation(count,y));assert.equal(c.status,'calculated');assert.deepEqual(c.result.simplified,result.result.simplified);
    assert.deepEqual(c.result.detailed.calculation,result.result.detailed.calculation);
  }
});
test('1992–93 aggregate ceiling is not proof of monthly allocation',()=>{
  const p={start:'1992-03-01',end:'1992-12-31'},a=[{start:'1992-04-01',end:'1992-04-30'}];
  const at=ordinaryTransitionCeiling(1992,p,a,0,75000);assert.equal(at.ceiling,675000);assert.equal(at.withinCeiling,true);
  assert.equal(ordinaryTransitionCeiling(1992,p,a,0,75001).withinCeiling,false);
  const r=get(transitionAbsenceCareer(1992,p.start,p.end,a[0].start,a[0].end,30,{regular:75001,bonus:0}));
  assert.equal(ordinaryAbsencePreparation(r,year(r,1992)).reason,'early-ceiling-allocation');assert.equal(cappedOrdinaryAbsenceScope(r,year(r,1992)),undefined);
});
for(const [label,y,a,b,from,to,n] of [
  ['count crosses uncapped/monthly',1992,'01-01','12-31','01-01','12-31',7],
  ['count crosses monthly/daily',1993,'01-01','12-31','01-01','12-31',7],
  ['count in monthly regime',1992,'03-01','12-31','03-01','12-31',7],
  ['partial monthly paid days',1993,'01-01','12-31','01-15','01-21',7],
])test(`transition absence refuses ${label}`,()=>{
  const r=get(transitionAbsenceCareer(y,`${y}-${a}`,`${y}-${b}`,`${y}-${from}`,`${y}-${to}`,n));
  assert.equal(cappedOrdinaryAbsenceScope(r,year(r,y)),undefined);
  assert.equal(ordinaryAbsencePreparation(r,year(r,y)).reason,'early-ceiling-period-unresolved');
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
});
test('transition component rejects malformed dates and wrong scoped assumption',()=>{
  assert.equal(ordinaryTransitionCeiling(1993,{start:'1993-03-01',end:'1993-03-32'},[],1,1),undefined);
  const r=get(transitionAbsenceCareer(1993,'1993-03-01','1993-12-31','1993-04-01','1993-04-07',7)),scope=cappedOrdinaryAbsenceScope(r,year(r,1993));assert.ok(scope);
  const wrong=confirmPreparationAssumption(r,{...scope,rule:'capped-ordinary-absence'});
  assert.equal(year(prepareSimplifiedPdf(r,{confirmations:[wrong],legacyYears:[1993]}),1993).status,'unavailable');
});

// Phase 231: independently invented modern histories; preserve the distinction
// between exact one-month evidence and an explicit aggregate no-uplift assumption.
function modernAbsenceCareer(y,kind,mode,{regular=4800000,bonus=25000,from=`${y}-02-01`,to=`${y}-10-31`,absenceStart=`${y}-03-05`,absenceEnd=`${y}-03-11`}={}) {
  const l=career();
  l.earnings=l.earnings.filter(w=>!w.start.startsWith(String(y)));
  l.insurance=l.insurance.filter(i=>!i.start.startsWith(String(y)));
  const w=wage(y,{start:from,end:to,regular,bonus,paidPensionContribution:123456});
  const absent=days(absenceStart,absenceEnd);
  l.earnings.push(w,wage(y,{serial:999,category:'unpaid',regular:null,
    ...(kind==='leave'?{unpaidLeave:true}:{sicknessBenefit:true}),
    start:mode==='count'?from:absenceStart,end:mode==='count'?to:absenceEnd,unpaidDays:absent}));
  l.insurance.push(insurance(w,{recognisedDays:days(from,to)-(kind==='leave'?absent:0)}));
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{end:y===2026?to:'2025-12-31',years:Math.floor(total/365),days:total%365});
  return l;
}
for(let y=2020;y<=2026;y++)for(const kind of ['leave','sickness'])test(`modern ${kind} ${y}: scoped exact and count-only histories agree`,()=>{
  const r=get(modernAbsenceCareer(y,kind,'count')),entry=year(r,y),scope=ordinaryAbsenceScope(r,entry);
  assert.ok(scope,JSON.stringify({issues:entry.issues,preparation:ordinaryAbsencePreparation(r,entry)}));assert.equal(scope.rule,'modern-ordinary-absence');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  const acceptance={confirmations:[confirmPreparationAssumption(r,scope)]};
  const p=prepareSimplifiedPdf(r,acceptance);assert.equal(p.status,'prepared');const e=year(p,y);
  assert.equal(e.row.regular,4800000);assert.equal(e.row.bonus,25000);assert.equal(e.row.days,days(`${y}-02-01`,`${y}-10-31`)-7);
  assert.equal(e.trace.modernFloor.mode,'assumed-no-monthly-uplift');assert.equal(e.trace.monetaryCells.length,14);
  assert.equal(e.trace.recognisedDays,days(`${y}-02-01`,`${y}-10-31`)-(kind==='leave'?7:0));
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);assert.ok(p.assumptions.includes('confirmed-modern-ordinary-absence'));
  const exact=get(modernAbsenceCareer(y,kind,'exact')),exactScope=ordinaryAbsenceScope(exact,year(exact,y));
  const exactResult=estimatePdfComparison(exact,exactScope?{confirmations:[confirmPreparationAssumption(exact,exactScope)]}:[]);
  const result=estimatePdfComparison(r,acceptance);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.equal(exactResult.status,'calculated');assert.deepEqual(result.result.simplified,exactResult.result.simplified);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
});
test('modern floor component distinguishes July and September 2020 boundaries and monthly wage changes',()=>{
  for(const [month,min,mode] of [['2020-06',161000,'pre-floor'],['2020-07',161000,'pre-floor'],['2020-08',161000,'pre-floor'],['2020-09',161000,'single-month-no-uplift'],['2021-01',161000,'single-month-no-uplift'],['2021-02',167400,'single-month-no-uplift'],['2023-12',266800,'single-month-no-uplift'],['2026-02',322800,'single-month-no-uplift']]) {
    const period={start:month+'-01',end:month+'-20'},paidDays=13,floor=min*13/100;
    assert.equal(ordinaryModernFloor(period,paidDays,floor,false).mode,mode);
    if(mode!=='pre-floor') {assert.equal(ordinaryModernFloor(period,paidDays,floor,false).floor,floor);assert.equal(ordinaryModernFloor(period,paidDays,floor-1,false),undefined);}
  }
  assert.equal(ordinaryModernFloor({start:'2020-08-01',end:'2020-09-30'},53,100000,false),undefined);
});
test('modern single-month exact leave at the reduced floor supports proportional service under scoped assumption',()=>{
  const r=get(modernAbsenceCareer(2021,'leave','exact',{from:'2021-02-01',to:'2021-02-28',absenceStart:'2021-02-05',absenceEnd:'2021-02-11',regular:35154,bonus:0}));
  const entry=year(r,2021),scope=ordinaryAbsenceScope(r,entry);assert.ok(scope,JSON.stringify(ordinaryAbsencePreparation(r,entry)));
  const p=prepareSimplifiedPdf(r,{confirmations:[confirmPreparationAssumption(r,scope)]});assert.equal(p.status,'prepared');const e=year(p,2021);
  assert.deepEqual(e.trace.modernFloor,{mode:'single-month-no-uplift',floor:35154});assert.equal(e.row.days,21);assert.equal(e.proportionalService.amountDays,7);assert.equal(p.input.serviceDays-p.input.amountServiceDays,14);
});
test('modern low earnings below known floor and multi-month low earnings remain unresolved',()=>{
  for(const opts of [{from:'2021-02-01',to:'2021-02-28',absenceStart:'2021-02-05',absenceEnd:'2021-02-11',regular:35153,bonus:0},{regular:200000,bonus:0}]) {
    const r=get(modernAbsenceCareer(2021,'leave','exact',opts)),entry=year(r,2021);
    assert.equal(ordinaryAbsencePreparation(r,entry).reason,'monthly-floor-unresolved');assert.equal(ordinaryAbsenceScope(r,entry),undefined);assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
  }
});
test('modern pre-floor absence retains the full ordinary standard rate across July',()=>{
  const r=get(modernAbsenceCareer(2020,'leave','exact',{from:'2020-06-01',to:'2020-08-31',absenceStart:'2020-07-05',absenceEnd:'2020-07-11',regular:600000,bonus:25000}));
  const entry=year(r,2020),scope=ordinaryAbsenceScope(r,entry);assert.ok(scope);
  const p=prepareSimplifiedPdf(r,{confirmations:[confirmPreparationAssumption(r,scope)]});assert.equal(p.status,'prepared');assert.equal(year(p,2020).trace.modernFloor.mode,'pre-floor');
  assert.equal(year(p,2020).row.days,85);assert.equal(year(p,2020).contributionFloorUnresolved,undefined);
  assert.equal(netEarnings(year(p,2020).row).regularAfterContributions,489000);
});
test('modern scoped assumption cannot be substituted by another rule or a previous review',()=>{
  const r=get(modernAbsenceCareer(2022,'leave','count')),scope=ordinaryAbsenceScope(r,year(r,2022));assert.ok(scope);
  for(const confirmation of [confirmPreparationAssumption(r,{...scope,rule:'capped-ordinary-absence'}),confirmPreparationAssumption(r,scope)]) {
    const other=confirmation.rule===scope.rule?get(modernAbsenceCareer(2022,'leave','count')):r;
    assert.equal(prepareSimplifiedPdf(other,{confirmations:[confirmation]}).status,'unavailable');
  }
});

test('modern component review UI explains the monthly fallback and can reset acceptance',async()=>{
  const r=get(modernAbsenceCareer(2025,'leave','count')),view=await renderPreview(r);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2025: távollét és járulékalap – feltételes számítás');assert.ok(action);
  assert.match(previewText(view),/havi elszámolás nem igazolt/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {
    action.click();const accepted=view.replacement;assert.match(previewText(accepted),/Feltételes számítás: 2025/);
    assert.ok(previewFind(accepted,n=>n.className==='pdf-estimate-comparison'));
    assert.match(previewText(accepted),/havi alsó határ miatti többletalap hiánya feltételezett/);
    const reset=previewFind(accepted,n=>n.tag==='button'&&n.textContent==='Vissza az automatikus tesztszámításhoz');assert.ok(reset);reset.click();
    assert.match(previewText(accepted.replacement),/Nem előkészíthető évek: 2025/);
  } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('modern absence does not compose an ambiguous concurrent relationship or invalid count',()=>{
  for(const mutate of [l=>l.earnings.at(-1).unpaidDays=1000,l=>{
    const w=wage(2024,{serial:1001,start:'2024-03-01',end:'2024-03-31',regular:600000});l.earnings.push(w);l.insurance.push(insurance(w));
  }]) {
    const l=modernAbsenceCareer(2024,'leave','count');mutate(l);const r=get(l);
    assert.equal(ordinaryAbsenceScope(r,year(r,2024)),undefined);assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
  }
});

// Phase 232: distinct sequential ordinary periods, independently invented.
// Include two absence envelopes with known separate owners and an absence-free
// component. The annual input, not a sum of per-relationship net amounts, is
// the comparison target. All years in both uncapped regimes are exercised.
function composedOrdinaryCareer(y,mode='count') {
  const early=y<1992;
  const first=wage(y,{serial:901,start:`${y}-01-01`,end:`${y}-03-31`,regular:early?42000:1800000,bonus:early?2000:25000,
    profitShare:early?1000:0,paidPensionContribution:1234});
  const second=wage(y,{serial:902,start:`${y}-05-15`,end:`${y}-09-30`,regular:early?51000:2300000,bonus:early?3000:45000,paidPensionContribution:2345});
  const third=wage(y,{serial:903,start:`${y}-11-01`,end:`${y}-12-31`,regular:early?23000:900000,bonus:0,paidPensionContribution:3456});
  const leave=wage(y,{serial:904,category:'unpaid',regular:null,unpaidLeave:true,unpaidDays:4,
    start:mode==='count'?first.start:`${y}-02-04`,end:mode==='count'?first.end:`${y}-02-07`});
  const sick=wage(y,{serial:905,category:'unpaid',regular:null,sicknessBenefit:true,unpaidDays:6,
    start:mode==='count'?second.start:`${y}-06-01`,end:mode==='count'?second.end:`${y}-06-06`});
  const base=career(),other=base.earnings.filter(w=>!w.start.startsWith(`${y}-`));
  const insured=[insurance(first,{recognisedDays:days(first.start,first.end)-4}),insurance(second),insurance(third),...other.map(w=>insurance(w))];
  const l=career([first,second,third,leave,sick,...other],{insurance:insured});
  if(early)l.serviceStatements[0].start=first.start;
  return l;
}
for(const y of [1988,1989,1990,1991,2013,2014,2015,2016,2017,2018,2019])test(`disjoint ordinary components compose in ${y}`,()=>{
  const l=composedOrdinaryCareer(y),r=get(l),p=prepareSimplifiedPdf(r),e=year(p,y),early=y<1992;
  assert.equal(p.status,'prepared',JSON.stringify({issues:year(r,y).issues,failure:e.absenceFailure}));
  const calendar=days(`${y}-01-01`,`${y}-03-31`)+days(`${y}-05-15`,`${y}-09-30`)+61;
  assert.deepEqual(e.row,{year:y,regular:early?116000:5000000,bonus:early?6000:70000,exempt:0,days:calendar-10});
  assert.equal(e.trace.relationships.length,3);assert.deepEqual(e.trace.relationships.map(c=>c.absences.map(a=>a.serial)),[[904],[905],[]]);assert.equal(e.trace.recognisedDays,calendar-4);
  assert.equal(e.trace.countOnlyAbsenceDays,10);assert.equal(e.trace.monetaryCells.length,35);
  assert.equal(e.trace.monetaryCells.filter(c=>c.role==='corroborating').length,3);
  const recognised=l.insurance.reduce((n,i)=>n+i.recognisedDays,0);
  assert.equal(p.input.serviceDays,recognised);assert.equal(p.input.amountServiceDays,recognised);
  const result=estimatePdfComparison(r);assert.equal(result.status,'calculated');
  assert.equal(result.result.simplified.annual.find(a=>a.year===y).net,netEarnings(e.row).net);
  const exact=estimatePdfComparison(get(composedOrdinaryCareer(y,'exact')));assert.equal(exact.status,'calculated');assert.deepEqual(result.result,exact.result);
  l.earnings.reverse();l.insurance.reverse();const reversed=estimatePdfComparison(get(l));assert.equal(reversed.status,'calculated');assert.deepEqual(reversed.result,result.result);
});
for(const [name,mutate] of [
  ['unowned absence',l=>{l.earnings[3].end='2016-05-20';}],
  ['missing wages',l=>{l.earnings[1].regular=null;}],
  ['overlapping insurance',l=>{l.insurance[1].start='2016-03-31';}],
  ['nonzero absence contribution',l=>{l.earnings[3].paidPensionContribution=100;}],
  ['duplicate source reference',l=>{l.earnings[2].serial=l.earnings[1].serial;}],
  ['unresolved low pay in absence-free component',l=>{l.earnings[2].regular=10000;}],
  ['special income alongside ordinary periods',l=>{l.earnings[2].ekhoEvidence=true;}],
])test(`composed ordinary periods reject ${name}`,()=>{
  const l=composedOrdinaryCareer(2016);mutate(l);const p=withheld(get(l),'unresolved-years');
  assert.equal(year(p,2016).status,'unavailable');
});
test('no-absence relationship requires the entire calendar period to be recognised',()=>{
  const period={start:'2016-02-01',end:'2016-02-29'};
  assert.equal(reconcileOrdinaryAbsences(period,29,[]).divisorDays,29);
  assert.equal(reconcileOrdinaryAbsences(period,28,[]).reason,'service-deficit');
});
test('disjoint periods sharing February must also satisfy the combined minimum reference',()=>{
  const y=2016,l=composedOrdinaryCareer(y),[first,second,third,leave,sick]=l.earnings;
  // Two partial periods cover February; each partial reference uses 1/30
  // per day, so independently sufficient wages need not meet a full month.
  Object.assign(first,{start:'2016-02-01',end:'2016-02-14',regular:51800,bonus:0});
  Object.assign(second,{start:'2016-02-15',end:'2016-02-29',regular:55500,bonus:0});
  Object.assign(leave,{start:first.start,end:first.end,unpaidDays:1});
  Object.assign(sick,{start:second.start,end:second.end,unpaidDays:1});
  Object.assign(third,{start:'2016-03-01',end:'2016-03-31',regular:111000,bonus:0});
  Object.assign(l.insurance[0],insurance(first,{recognisedDays:13}));
  Object.assign(l.insurance[1],insurance(second));Object.assign(l.insurance[2],insurance(third));
  const reset=()=>{const n=l.insurance.reduce((s,i)=>s+i.recognisedDays,0);Object.assign(l.serviceStatements[0],{years:Math.floor(n/365),days:n%365});};
  reset();const rejected=withheld(get(l),'unresolved-years');assert.equal(year(rejected,y).absenceFailure,'multiple-service-unresolved');
  third.regular+=3700;const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');assert.equal(year(p,y).row.days,58);
});
test('two independently reconciled periods are sufficient; no fixed component count',()=>{
  const l=composedOrdinaryCareer(2018);l.earnings=l.earnings.filter(r=>r.serial!==903);l.insurance=l.insurance.filter(r=>r.serial!==903);
  const n=l.insurance.reduce((s,i)=>s+i.recognisedDays,0);Object.assign(l.serviceStatements[0],{years:Math.floor(n/365),days:n%365});
  const p=prepareSimplifiedPdf(get(l));assert.equal(p.status,'prepared');const e=year(p,2018);
  assert.equal(e.trace.relationships.length,2);assert.equal(e.row.regular,4100000);assert.equal(e.row.bonus,70000);
  assert.equal(e.row.days,days('2018-01-01','2018-03-31')+days('2018-05-15','2018-09-30')-10);
});

// Phase 233: use the same synthetic composition shape across every daily
// ceiling year, with independent literal cap expectations. One period may
// exceed its own notional share; the cap is an annual shared reference.
function cappedComposedCareer(y,mode='count') {
  const l=composedOrdinaryCareer(y,mode),limit=dailyLimits229[y-1994];
  if(y<2006)l.serviceStatements[0].start=`${y}-01-01`;
  const [a,b,c]=l.earnings;
  a.regular=Math.floor(limit*(days(a.start,a.end)-4)*1.2);a.bonus=2000;
  b.regular=Math.floor(limit*(days(b.start,b.end)-6)*0.45);b.bonus=3000;
  c.regular=Math.floor(limit*days(c.start,c.end)*0.6);c.bonus=0;
  return l;
}
for(let y=1994;y<=2012;y++)test(`shared daily ceiling composes disjoint ordinary periods in ${y}`,()=>{
  const l=cappedComposedCareer(y),r=get(l),scope=cappedOrdinaryAbsenceScope(r,year(r,y));
  assert.ok(scope,JSON.stringify({issues:year(r,y).issues,decision:ordinaryAbsencePreparation(r,year(r,y))}));
  const [a,b,c]=l.earnings,limit=dailyLimits229[y-1994];
  const calendar=days(a.start,a.end)+days(b.start,b.end)+days(c.start,c.end),capDays=calendar-10;
  const regular=a.regular+b.regular+c.regular;
  assert.ok(a.regular>limit*(days(a.start,a.end)-4));
  assert.ok(regular+5000<limit*capDays);
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  const accepted=cappedConfirmation(r,y),p=prepareSimplifiedPdf(r,accepted),e=year(p,y);
  assert.equal(p.status,'prepared');assert.deepEqual(e.row,{year:y,regular,bonus:5000,exempt:0,days:capDays,capAlreadyApplied:true,capDays});
  assert.equal(e.trace.historicalCeiling,limit*capDays);assert.equal(e.trace.recognisedDays,calendar-4);
  assert.equal(e.trace.relationships.length,3);assert.equal(e.trace.monetaryCells.length,35);
  assert.equal(e.trace.monetaryCells.filter(c=>c.role==='corroborating').length,3);
  const recognised=l.insurance.reduce((n,i)=>n+i.recognisedDays,0);
  assert.equal(p.input.serviceDays,recognised);assert.equal(p.input.amountServiceDays,recognised);
  const result=estimatePdfComparison(r,accepted);assert.equal(result.status,'calculated');
  assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.equal(result.result.simplified.annual.find(a=>a.year===y).net,netEarnings(e.row).net);
  const exact=get(cappedComposedCareer(y,'exact'));
  const exactResult=estimatePdfComparison(exact,cappedConfirmation(exact,y));assert.equal(exactResult.status,'calculated');
  assert.deepEqual(result.result,exactResult.result);
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l);
  assert.deepEqual(estimatePdfComparison(reversed,cappedConfirmation(reversed,y)).result,result.result);
});
test('shared ceiling accepts equality and refuses one forint excess without clipping',()=>{
  const y=2004;
  for(const delta of [0,1]) {
    const l=cappedComposedCareer(y),[a,b,c]=l.earnings;
    const cap=dailyLimits229[y-1994]*(days(a.start,a.end)+days(b.start,b.end)+days(c.start,c.end)-10);
    a.regular=cap-b.regular-c.regular-5000+delta;
    const r=get(l),d=ordinaryAbsencePreparation(r,year(r,y));
    if(delta) {assert.equal(d.reason,'above-daily-ceiling');assert.equal(cappedOrdinaryAbsenceScope(r,year(r,y)),undefined);assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');}
    else {assert.equal(d.status,'prepared');assert.equal(d.row.regular+d.row.bonus,cap);assert.equal(d.trace.historicalCeiling,cap);}
  }
});
for(const [label,mutate] of [
  ['missing contribution',l=>l.earnings[2].paidPensionContribution=null],
  ['low pay',l=>l.earnings[2].regular=100],
  ['overlapping employment',l=>l.insurance[1].start='2004-03-31'],
  ['unowned absence',l=>l.earnings[3].end='2004-05-20'],
  ['unexplained service deficit',l=>l.insurance[2].recognisedDays--],
  ['positive absence money',l=>l.earnings[4].bonus=1],
])test(`shared capped preparation rejects ${label}`,()=>{
  const l=cappedComposedCareer(2004);mutate(l);const r=get(l);
  assert.equal(cappedOrdinaryAbsenceScope(r,year(r,2004)),undefined);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
});
test('shared cap confirmation must include every relationship and absence source',()=>{
  const r=get(cappedComposedCareer(2012)),scope=cappedOrdinaryAbsenceScope(r,year(r,2012));assert.ok(scope);
  const subset={...scope,sources:scope.sources.filter(s=>s.serial!==903)};
  assert.equal(year(prepareSimplifiedPdf(r,{confirmations:[confirmPreparationAssumption(r,subset)],legacyYears:[2012]}),2012).status,'unavailable');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
});

// Phase 234: floors are evaluated before aggregation, on each matched period.
function modernComposedCareer(y,mode='count') {
  const l=composedOrdinaryCareer(y,mode);
  if(y===2026) {
    l.earnings[2].end='2026-11-30';
    l.insurance[2]=insurance(l.earnings[2]);
    l.serviceStatements[0].end='2026-11-30';
    resetComposedService(l);
  }
  return l;
}
function resetComposedService(l) {
  const n=l.insurance.reduce((s,i)=>s+i.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{years:Math.floor(n/365),days:n%365});
}
function modernCompositionAcceptance(r,y) {
  const scope=ordinaryAbsenceScope(r,year(r,y));
  assert.ok(scope,JSON.stringify({issues:year(r,y).issues,decision:ordinaryAbsencePreparation(r,year(r,y))}));
  assert.equal(scope.rule,'modern-ordinary-absence');
  return {confirmations:[confirmPreparationAssumption(r,scope)]};
}
for(let y=2020;y<=2026;y++)test(`modern disjoint ordinary periods compose in ${y}`,()=>{
  const l=modernComposedCareer(y),r=get(l),accepted=modernCompositionAcceptance(r,y);
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  const p=prepareSimplifiedPdf(r,accepted),e=year(p,y);
  assert.equal(p.status,'prepared');
  const calendar=l.earnings.slice(0,3).reduce((n,w)=>n+days(w.start,w.end),0);
  assert.deepEqual(e.row,{year:y,regular:5000000,bonus:70000,exempt:0,days:calendar-10});
  assert.equal(e.trace.recognisedDays,calendar-4);assert.equal(e.trace.monetaryCells.length,35);
  assert.equal(e.trace.monetaryCells.filter(c=>c.role==='corroborating').length,3);
  assert.deepEqual(e.trace.relationships.map(c=>c.absences.map(a=>a.serial)),[[904],[905],[]]);
  assert.deepEqual(e.trace.relationships.map(c=>c.modernFloor.mode),[y===2020?'pre-floor':'assumed-no-monthly-uplift','assumed-no-monthly-uplift',y===2026?'single-month-no-uplift':'assumed-no-monthly-uplift']);
  assert.equal(e.trace.modernFloor.mode,'assumed-no-monthly-uplift');assert.equal(e.contributionFloorUnresolved,true);
  assert.equal(p.input.serviceDays,l.insurance.reduce((n,i)=>n+i.recognisedDays,0));assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  const result=estimatePdfComparison(r,accepted);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.equal(result.result.simplified.annual.find(a=>a.year===y).net,netEarnings(e.row).net);
  const exact=get(modernComposedCareer(y,'exact'));assert.deepEqual(estimatePdfComparison(exact,modernCompositionAcceptance(exact,y)).result,result.result);
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l);
  assert.deepEqual(estimatePdfComparison(reversed,modernCompositionAcceptance(reversed,y)).result,result.result);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
});
// One period before the September transition, two in the floor regime. Both
// post-transition records have a separately established monthly reference.
function modernMonthlyComposition(mode='exact') {
  const l=modernComposedCareer(2020,mode),[a,b,c,leave,sick]=l.earnings;
  Object.assign(a,{start:'2020-07-01',end:'2020-08-31',regular:600000,bonus:25000});
  Object.assign(b,{start:'2020-09-01',end:'2020-09-30',regular:200000,bonus:45000});
  Object.assign(c,{start:'2020-10-01',end:'2020-10-31',regular:200000,bonus:0});
  Object.assign(leave,{start:mode==='count'?a.start:'2020-07-05',end:mode==='count'?a.end:'2020-07-08'});
  Object.assign(sick,{start:mode==='count'?b.start:'2020-09-01',end:mode==='count'?b.end:'2020-09-06'});
  l.insurance[0]=insurance(a,{recognisedDays:58});l.insurance[1]=insurance(b);l.insurance[2]=insurance(c);
  resetComposedService(l);return l;
}
test('modern composition retains independent monthly floor references across September 2020',()=>{
  for(const mode of ['exact','count']) {
    const r=get(modernMonthlyComposition(mode)),p=prepareSimplifiedPdf(r,modernCompositionAcceptance(r,2020)),e=year(p,2020);
    assert.equal(p.status,'prepared');assert.deepEqual(e.row,{year:2020,regular:1000000,bonus:70000,exempt:0,days:113});
    assert.deepEqual(e.trace.relationships.map(c=>c.modernFloor),[{mode:'pre-floor'},{mode:'single-month-no-uplift',floor:38640},{mode:'single-month-no-uplift',floor:48300}]);
    assert.equal(e.trace.modernFloor.mode,'composed-no-uplift');assert.equal(e.contributionFloorUnresolved,undefined);
    assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  }
});
test('modern composition cannot subsidise another relationship below its monthly floor',()=>{
  const l=modernMonthlyComposition();l.earnings[1].regular=38639;l.earnings[1].bonus=0;l.earnings[0].regular=10000000;
  const r=get(l);assert.equal(ordinaryAbsencePreparation(r,year(r,2020)).reason,'monthly-floor-unresolved');
  assert.equal(ordinaryAbsenceScope(r,year(r,2020)),undefined);assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
});
test('modern composition refuses individually reduced amount service rather than rounding and summing it',()=>{
  const l=modernMonthlyComposition();l.earnings[1].regular=38640;l.earnings[1].bonus=0;
  const r=get(l);assert.equal(ordinaryAbsencePreparation(r,year(r,2020)).reason,'multiple-service-unresolved');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
});
test('modern disjoint pre-floor periods require scoped acceptance but no floor fallback',()=>{
  const l=modernMonthlyComposition(),c=l.earnings[2];
  Object.assign(c,{start:'2020-02-01',end:'2020-02-29'});l.insurance[2]=insurance(c);
  Object.assign(l.earnings[1],{start:'2020-06-01',end:'2020-06-30'});
  Object.assign(l.earnings[4],{start:'2020-06-01',end:'2020-06-06'});l.insurance[1]=insurance(l.earnings[1]);resetComposedService(l);
  const r=get(l),p=prepareSimplifiedPdf(r,modernCompositionAcceptance(r,2020));assert.equal(p.status,'prepared');
  assert.equal(year(p,2020).trace.modernFloor.mode,'pre-floor');assert.equal(year(p,2020).contributionFloorUnresolved,undefined);
});
test('modern composition rejects partial record-scoped acceptance',()=>{
  const r=get(modernComposedCareer(2024)),scope=ordinaryAbsenceScope(r,year(r,2024));assert.ok(scope);
  const subset={...scope,sources:scope.sources.filter(s=>s.serial!==903)};
  assert.equal(year(prepareSimplifiedPdf(r,{confirmations:[confirmPreparationAssumption(r,subset)],legacyYears:[2024]}),2024).status,'unavailable');
});
for(const [label,mutate] of [
  ['overlapping relationships',l=>{l.insurance[1].start='2024-03-31';}],
  ['unowned absence',l=>{l.earnings[3].end='2024-05-20';}],
  ['low multi-month pay',l=>{l.earnings[2].regular=1000;l.earnings[0].regular=10000000;}],
  ['special income',l=>{l.earnings[2].ekhoEvidence=true;}],
  ['unexpected absence money',l=>{l.earnings[4].contributionBase=1;}],
])test(`modern composition rejects ${label}`,()=>{
  const l=modernComposedCareer(2024);mutate(l);const r=get(l);
  assert.equal(ordinaryAbsenceScope(r,year(r,2024)),undefined);assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
});

test('modern sequential partial relationships in the same February preserve separate floor and combined service checks',()=>{
  const y=2021,l=modernComposedCareer(y),[a,b,c,leave,sick]=l.earnings;
  Object.assign(a,{start:'2021-02-01',end:'2021-02-14',regular:78120,bonus:0});
  Object.assign(b,{start:'2021-02-15',end:'2021-02-28',regular:78120,bonus:0});
  Object.assign(c,{start:'2021-03-01',end:'2021-03-31',regular:167400,bonus:0});
  Object.assign(leave,{start:a.start,end:a.end,unpaidDays:1});Object.assign(sick,{start:b.start,end:b.end,unpaidDays:1});
  l.insurance[0]=insurance(a,{recognisedDays:13});l.insurance[1]=insurance(b);l.insurance[2]=insurance(c);resetComposedService(l);
  let r=get(l);assert.equal(ordinaryAbsencePreparation(r,year(r,y)).reason,'multiple-service-unresolved');
  a.regular+=11160;r=get(l);const p=prepareSimplifiedPdf(r,modernCompositionAcceptance(r,y)),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.row.days,57);assert.equal(e.trace.combinedMinimumUpperBound,334800);
  assert.deepEqual(e.trace.relationships.map(c=>c.modernFloor.floor),[21762,21762,50220]);
  assert.equal(e.trace.modernFloor.mode,'composed-no-uplift');assert.equal(e.contributionFloorUnresolved,undefined);
});
test('modern composed floor UI distinguishes local monthly references and aggregate fallback',async()=>{
  for(const [layout,expected] of [[modernMonthlyComposition(),/egy hónap, ellenőrzött alsó határ/],[modernComposedCareer(2020),/havi többletalap hiánya feltételezett/]]) {
    const r=get(layout),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2020: távollét és járulékalap – feltételes számítás');assert.ok(action);
    const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
    try {
      action.click();assert.match(previewText(view.replacement),expected);assert.match(previewText(view.replacement),/3 egymást nem átfedő/);
    } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
  }
});

// Phase 235: complete synthetic careers with independently located monthly,
// uncapped and daily components. The same gross may bound more than one
// possible allocation, but enters the annual ledger only once.
function transitionComposedCareer(y,mode='count') {
  const a=wage(y,{serial:901,start:`${y}-01-01`,end:`${y}-02-${y===1992?'29':'28'}`,regular:y===1992?90000:70000,bonus:5000,paidPensionContribution:4500});
  const b=wage(y,{serial:902,start:`${y}-03-01`,end:`${y}-05-31`,regular:y===1992?68000:260000,bonus:7000,paidPensionContribution:4500});
  const c=wage(y,{serial:903,start:`${y}-07-01`,end:`${y}-09-30`,regular:y===1992?69000:120000,bonus:6000,paidPensionContribution:4500});
  const leave=wage(y,{serial:904,category:'unpaid',regular:null,unpaidLeave:true,unpaidDays:y===1992?5:28,
    start:y===1992?(mode==='count'?a.start:'1992-01-05'):'1993-02-01',end:y===1992?(mode==='count'?a.end:'1992-01-09'):'1993-02-28'});
  const sick=wage(y,{serial:905,category:'unpaid',regular:null,sicknessBenefit:true,unpaidDays:y===1992?30:6,
    start:y===1992?'1992-04-01':mode==='count'?b.start:'1993-04-03',end:y===1992?'1992-04-30':mode==='count'?b.end:'1993-04-08'});
  const other=career().earnings;
  const l=career([a,b,c,leave,sick,...other],{insurance:[insurance(a,{recognisedDays:days(a.start,a.end)-leave.unpaidDays}),insurance(b),insurance(c),...other.map(w=>insurance(w))]});
  l.serviceStatements[0].start=a.start;
  return l;
}
for(const y of [1992,1993])test(`shared transition ${y} composes independent periods and preserves all earnings`,()=>{
  const l=transitionComposedCareer(y),r=get(l),entry=year(r,y),scope=cappedOrdinaryAbsenceScope(r,entry);
  assert.ok(scope,JSON.stringify({issues:entry.issues,decision:ordinaryAbsencePreparation(r,entry)}));assert.equal(scope.rule,'transition-ordinary-absence');
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  const accepted=cappedConfirmation(r,y),p=prepareSimplifiedPdf(r,accepted),e=year(p,y);
  const [a,b,c,leave,sick]=l.earnings,calendar=[a,b,c].reduce((n,w)=>n+days(w.start,w.end),0);
  assert.equal(p.status,'prepared');assert.deepEqual(e.row,{year:y,regular:a.regular+b.regular+c.regular,bonus:18000,exempt:0,days:calendar-leave.unpaidDays-sick.unpaidDays,capAlreadyApplied:true});
  assert.equal(e.trace.relationships.length,3);assert.equal(e.trace.recognisedDays,calendar-leave.unpaidDays);
  assert.equal(e.trace.monetaryCells.length,35);assert.equal(e.trace.monetaryCells.filter(c=>c.role==='corroborating').length,3);
  const service=l.insurance.reduce((n,i)=>n+i.recognisedDays,0);assert.equal(p.input.serviceDays,service);assert.equal(p.input.amountServiceDays,service);
  const buckets=e.trace.transitionCeiling.allocationBuckets;
  if(y===1992) {
    assert.equal(e.trace.transitionCeiling.ceiling,375000);assert.equal(e.trace.transitionCeiling.dailyPeriodDays,0);
    assert.deepEqual(buckets.map(b=>[b.period,b.ceiling,b.possibleGross]),['03','05','07','08','09'].map(m=>[`1992-${m}`,75000,75000]));
  } else {
    assert.equal(e.trace.transitionCeiling.cappedPeriodMonths,1);assert.equal(e.trace.transitionCeiling.dailyPeriodDays,178);
    assert.deepEqual(buckets,[{period:'1993-01',ceiling:75000,possibleGross:75000},{period:'1993-03..12',ceiling:445000,possibleGross:393000}]);
    assert.ok(b.regular+b.bonus>2500*(days(b.start,b.end)-sick.unpaidDays));
  }
  const result=estimatePdfComparison(r,accepted);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.equal(result.result.simplified.annual.find(a=>a.year===y).net,netEarnings(e.row).net);
  const exact=get(transitionComposedCareer(y,'exact'));assert.deepEqual(estimatePdfComparison(exact,cappedConfirmation(exact,y)).result,result.result);
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l);assert.deepEqual(estimatePdfComparison(reversed,cappedConfirmation(reversed,y)).result,result.result);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,accepted),/Historical unpaid leave scenario/);
});
test('transition composition checks shared daily equality and one forint excess',()=>{
  for(const delta of [0,1]) {
    const l=transitionComposedCareer(1993),[a,b,c]=l.earnings;b.regular=445000-b.bonus-c.regular-c.bonus+delta;
    const r=get(l),decision=ordinaryAbsencePreparation(r,year(r,1993));
    if(delta){assert.equal(decision.reason,'early-ceiling-allocation');assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');}
    else{assert.equal(decision.status,'prepared');assert.equal(decision.trace.transitionCeiling.allocationBuckets.at(-1).possibleGross,445000);}
  }
});
for(const [label,y,mutate] of [
  ['monthly excess',1992,l=>l.earnings[1].regular++],
  ['partial capped month',1992,l=>{l.earnings[4].end='1992-04-29';l.earnings[4].unpaidDays=29;}],
  ['count-only capped month',1993,l=>{l.earnings[3].start='1993-01-01';}],
  ['unowned absence',1993,l=>{l.earnings[4].end='1993-07-01';}],
  ['missing contribution',1992,l=>{l.earnings[2].paidPensionContribution=null;}],
  ['overlapping insurance',1992,l=>{l.insurance[1].start='1992-02-28';}],
  ['unexplained service deficit',1993,l=>{l.insurance[2].recognisedDays--;}],
  ['positive absence money',1993,l=>{l.earnings[4].bonus=1;}],
])test(`transition composition rejects ${label}`,()=>{
  const l=transitionComposedCareer(y);mutate(l);const r=get(l);
  assert.equal(cappedOrdinaryAbsenceScope(r,year(r,y)),undefined);assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
});
test('transition composition requires exact record scope',()=>{
  const r=get(transitionComposedCareer(1992)),scope=cappedOrdinaryAbsenceScope(r,year(r,1992));assert.ok(scope);
  const subset={...scope,sources:scope.sources.filter(s=>s.serial!==903)};
  assert.equal(year(prepareSimplifiedPdf(r,{confirmations:[confirmPreparationAssumption(r,subset)],legacyYears:[1992]}),1992).status,'unavailable');
});
test('transition composition crossing source is bounded in both buckets, not double counted',()=>{
  const l=transitionComposedCareer(1993),[a,b,c,leave,sick]=l.earnings;
  Object.assign(a,{end:'1993-03-31',regular:70000,bonus:5000});
  Object.assign(b,{start:'1993-04-01',regular:100000,bonus:7000});
  Object.assign(sick,{start:b.start,end:b.end});
  l.insurance[0]=insurance(a,{recognisedDays:days(a.start,a.end)-28});l.insurance[1]=insurance(b);resetComposedService(l);
  const r=get(l),p=prepareSimplifiedPdf(r,cappedConfirmation(r,1993)),e=year(p,1993);
  assert.equal(p.status,'prepared');assert.equal(e.row.regular+e.row.bonus,308000);
  assert.deepEqual(e.trace.transitionCeiling.allocationBuckets,[{period:'1993-01',ceiling:75000,possibleGross:75000},{period:'1993-03..12',ceiling:445000,possibleGross:308000}]);
});
test('transition composed UI shows possible gross per capped bucket rather than total gross as a monthly amount',async()=>{
  const r=get(transitionComposedCareer(1993)),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='1993: távollét és történeti plafon – feltételes számítás');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/plafonrészenként ellenőriztük/);assert.match(previewText(view.replacement),/1993-03\.\.12: legfeljebb/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('transition composition does not infer a full monthly allowance from two partial contracts',()=>{
  const l=transitionComposedCareer(1992),[a,b,c,leave,sick]=l.earnings;
  Object.assign(b,{start:'1992-03-01',end:'1992-03-15',regular:15000,bonus:0});
  Object.assign(c,{start:'1992-03-16',end:'1992-03-31',regular:15000,bonus:0});
  l.earnings=l.earnings.filter(w=>w!==sick);
  l.insurance[1]=insurance(b);l.insurance[2]=insurance(c);resetComposedService(l);
  const r=get(l);assert.equal(ordinaryAbsencePreparation(r,year(r,1992)).reason,'early-ceiling-period-unresolved');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
});
test('transition composition can combine entirely uncapped early 1992 relationships',()=>{
  const l=transitionComposedCareer(1992),[a,b,c,leave,sick]=l.earnings;
  Object.assign(a,{end:'1992-01-31'});Object.assign(b,{start:'1992-02-01',end:'1992-02-29',regular:130000});
  Object.assign(leave,{end:a.end});l.earnings=l.earnings.filter(w=>w!==c&&w!==sick);
  l.insurance[0]=insurance(a,{recognisedDays:26});l.insurance[1]=insurance(b);l.insurance=l.insurance.filter(i=>i.serial!==c.serial);resetComposedService(l);
  const r=get(l),p=prepareSimplifiedPdf(r,cappedConfirmation(r,1992)),e=year(p,1992);
  assert.equal(p.status,'prepared');assert.deepEqual(e.row,{year:1992,regular:220000,bonus:12000,exempt:0,days:55,capAlreadyApplied:true});
  assert.equal(e.trace.transitionCeiling.ceiling,null);assert.deepEqual(e.trace.transitionCeiling.allocationBuckets,[]);
});
test('transition composition supports daily-only 1993 disjoint periods with unlocated absence counts',()=>{
  const l=transitionComposedCareer(1993),[a,b,c,leave]=l.earnings;
  l.earnings=l.earnings.filter(w=>w!==a&&w!==leave);l.insurance=l.insurance.filter(i=>i.serial!==a.serial);
  l.serviceStatements[0].start=b.start;resetComposedService(l);
  const r=get(l),p=prepareSimplifiedPdf(r,cappedConfirmation(r,1993)),e=year(p,1993);
  assert.equal(p.status,'prepared');assert.equal(e.row.days,178);assert.equal(e.trace.transitionCeiling.cappedPeriodMonths,0);
  assert.deepEqual(e.trace.transitionCeiling.allocationBuckets,[{period:'1993-03..12',ceiling:445000,possibleGross:393000}]);
});

// Phase 236: independent ordinary/EFO components; do not use sample-year gates.
function generalEfoCareer(y,date=`${y}-03-01`,base=5480) {
  const l=y===2026?modernComposedCareer(y,'exact'):composedOrdinaryCareer(y,'exact');
  const end=new Date(Date.parse(date)+86400000).toISOString().slice(0,10);
  l.earnings.push(wage(y,{serial:999,category:'casual-employment',casualEmploymentEvidence:true,start:date,end,regular:null,contributionBase:base,paidPensionContribution:base/10}));
  return l;
}
for(let y=2013;y<=2026;y++)test(`composed EFO and disjoint ordinary absences through annual engine ${y}`,()=>{
  const date=`${y}-03-01`,base=y>=2023?({2023:13000,2024:15000,2025:24400,2026:27200}[y]):5480;
  const l=generalEfoCareer(y,date,base),r=get(l),c=composedEfoPreparation(r,year(r,y));
  assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  const acceptance=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,acceptance),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.status,'concurrent-efo-scenario');
  assert.deepEqual(e.row,{year:y,regular:5000000+base,bonus:70000,exempt:0,days:l.earnings.slice(0,3).reduce((n,w)=>n+days(w.start,w.end),0)-10});
  assert.equal(e.trace.monetaryCells.length,42);
  assert.equal(e.trace.monetaryCells.find(c=>c.source.serial===999&&c.source.field==='paidPensionContribution').role,'corroborating');
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  if(y>=2020) {
    assert.equal(c.scopes.length,2);
    for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,s)),y).status,'unavailable');
  }
  const estimate=estimatePdfComparison(r,acceptance);assert.equal(estimate.status,'calculated');
  assert.equal(estimate.result.detailed.status,'conditional-calculated');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l),rc=composedEfoPreparation(reversed,year(reversed,y));
  assert.deepEqual(estimatePdfComparison(reversed,accepted(reversed,...rc.scopes)).result,estimate.result);
});
test('new EFO component uses July 2022 and December 2023 rate changes without guessing base from actual pay',()=>{
  assert.deepEqual(efoIntervalBaseCandidates('2022-06-30','2022-07-01'),[]);
  assert.deepEqual(efoIntervalBaseCandidates('2022-07-01','2022-07-02'),[5600,11200]);
  assert.deepEqual(efoIntervalBaseCandidates('2023-11-30','2023-12-01'),[6900,14000]);
  assert.deepEqual(efoIntervalBaseCandidates('2025-02-02','2025-02-02'),[4100,6100,8100,12200]);
  assert.deepEqual(efoIntervalBaseCandidates('2026-03-01','2026-03-01'),[6800,13600,27100]);
  const l=generalEfoCareer(2022,'2022-07-01',11200),r=get(l),c=composedEfoPreparation(r,year(r,2022));
  assert.ok(c);assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
for(const [name,mutate] of [
  ['EFO in unpaid leave',l=>Object.assign(l.earnings.at(-1),{start:'2018-02-05',end:'2018-02-06'})],
  ['EFO outside ordinary pay',l=>Object.assign(l.earnings.at(-1),{start:'2018-04-05',end:'2018-04-06'})],
  ['duplicate EFO source',l=>l.earnings.push({...l.earnings.at(-1),serial:998})],
  ['invalid base',l=>l.earnings.at(-1).contributionBase=5481],
  ['extra earnings',l=>l.earnings.at(-1).regular=100],
  ['count-only absence with ambiguous paid day',l=>Object.assign(l.earnings[3],{start:'2018-01-01',end:'2018-03-31'})],
  ['additional overlapping wage',l=>l.earnings.push({...l.earnings[0],serial:998})],
])test(`composed EFO rejects ${name}`,()=>{
  const l=generalEfoCareer(2018);mutate(l);const r=get(l);
  assert.equal(composedEfoPreparation(r,year(r,2018)),undefined);assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
});
test('retired EFO year-only and exact old tokens do not unlock any former scenario year',()=>{
  for(const y of [2017,2021,2022]) {
    const r=get(concurrentEfoFixture(y).layout),c=composedEfoPreparation(r,year(r,y));assert.ok(c);
    const old=scope(r,y,'concurrent-efo');
    for(const a of [[y],{legacyYears:[y],confirmations:[]},accepted(r,old),{...accepted(r,old),legacyYears:[y]}]) {
      assert.equal(prepareSimplifiedPdf(r,a).status,'unavailable');
      assert.equal(estimatePdfComparison(r,a).status,'unavailable');
    }
    for(const required of c.scopes) {
      const a={...accepted(r,old,...c.scopes.filter(s=>s!==required)),legacyYears:[y]};
      assert.equal(prepareSimplifiedPdf(r,a).status,'unavailable',required.rule);
    }
    assert.throws(()=>privateMakFill(r,[y]),/Preparation unavailable/);
    assert.throws(()=>privateModeComparison(r,[y]),/Comparison unavailable/);
    assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
    assert.equal(estimatePdfComparison(r,efoConfirmation(r,y)).status,'calculated');
  }
});

test('modern EFO with checked monthly floors needs only EFO confirmation',()=>{
  const l=modernMonthlyComposition('exact');l.earnings.push(wage(2020,{serial:999,category:'casual-employment',casualEmploymentEvidence:true,
    start:'2020-10-12',end:'2020-10-13',regular:null,contributionBase:5480,paidPensionContribution:548}));
  const r=get(l),c=composedEfoPreparation(r,year(r,2020));assert.ok(c);assert.equal(c.scopes.length,1);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes)),e=year(p,2020);
  assert.equal(p.status,'prepared');assert.equal(e.contributionFloorUnresolved,undefined);
  assert.equal(e.trace.assumedOrdinaryFloor,false);assert.equal(e.row.regular,1005480);assert.equal(e.row.days,113);
});
test('composed EFO UI discloses both assumptions and resets confirmations',async()=>{
  const r=get(generalEfoCareer(2025,'2025-03-01',24400)),view=await renderPreview(r);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2025: EFO feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/EFO külön nettósítása nem igazolt/);
  assert.match(previewText(view),/havi járulékalapjának emelését külön feltételezésként kizárjuk/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {
    action.click();const next=view.replacement;assert.match(previewText(next),/Feltételes számítás: 2025/);
    assert.ok(previewFind(next,n=>n.className==='pdf-estimate-comparison'));
    const reset=previewFind(next,n=>n.tag==='button'&&n.textContent==='Vissza az automatikus tesztszámításhoz');assert.ok(reset);reset.click();
    assert.match(previewText(next.replacement),/Nem előkészíthető évek: 2025/);
  } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('fixed EFO component rejects pre-August 2010 dates',()=>{
  assert.deepEqual(efoIntervalBaseCandidates('2010-07-31','2010-07-31'),[]);
  for(const date of ['2010-08-01','2011-03-01','2012-02-29'])assert.deepEqual(efoIntervalBaseCandidates(date,date),[1370,2740]);
  const {layout}=concurrentEfoFixture(2010),r=get(layout);
  assert.equal(composedEfoPreparation(r,year(r,2010)),undefined);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
});

// Phase 237: independent earning days require matching recognised EFO
// service records. Invented careers test both the denominator and the
// authority's unchanged service total through the complete annual pipeline.
function independentEfoCareer(y,only=false) {
  const base=y>=2023?({2023:13000,2024:15000,2025:24400,2026:27200}[y]):5480;
  const l=generalEfoCareer(y,`${y}-04-05`,base);
  if(only) {
    l.earnings=l.earnings.filter(w=>!w.start.startsWith(`${y}-`)||w.category==='casual-employment');
    l.insurance=l.insurance.filter(i=>!i.start.startsWith(`${y}-`));
  }
  const e=l.earnings.at(-1);
  l.insurance.push(insurance(e,{category:'casual-employment',casualEmploymentEvidence:true}));
  resetComposedService(l);
  return l;
}
for(let y=2013;y<=2026;y++)for(const only of [false,true])test(`recognised independent EFO days ${y}, ${only?'EFO-only':'between jobs'}`,()=>{
  const l=independentEfoCareer(y,only),r=get(l),c=composedEfoPreparation(r,year(r,y));
  assert.ok(c,JSON.stringify(year(r,y).issues));
  const base=l.earnings.at(-1).contributionBase;
  const ordinaryDays=only?0:l.earnings.slice(0,3).reduce((n,w)=>n+days(w.start,w.end),0)-10;
  assert.deepEqual(c.row,{year:y,regular:(only?0:5000000)+base,bonus:only?0:70000,exempt:0,days:ordinaryDays+2});
  assert.equal(c.trace.additionalEfoDays,2);
  assert.equal(c.trace.efoDays,2);
  assert.equal(c.trace.monetaryCells.length,only?7:42);
  const dayScope=c.scopes.find(s=>s.rule==='composed-efo-independent-days');
  assert.deepEqual(dayScope.sources,[{table:'insurance',page:1,serial:999},{table:'earnings',page:2,serial:999}]);
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);
  assert.equal(p.status,'prepared');assert.deepEqual(year(p,y).row,c.row);
  assert.ok(p.assumptions.includes('confirmed-independent-efo-days'));
  const service=l.insurance.reduce((n,i)=>n+i.recognisedDays,0);
  assert.equal(p.input.serviceDays,service);assert.equal(p.input.amountServiceDays,service);
  const e=estimatePdfComparison(r,a);assert.equal(e.status,'calculated');assert.equal(e.result.detailed.status,'conditional-calculated');
  assert.equal(e.result.simplified.annual.find(a=>a.year===y).net,netEarnings(c.row).net);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l),rc=composedEfoPreparation(reversed,year(reversed,y));
  assert.deepEqual(estimatePdfComparison(reversed,accepted(reversed,...rc.scopes)).result,e.result);
});
test('EFO inside and outside ordinary employment composes without adding service twice',()=>{
  const l=independentEfoCareer(2018),e=l.earnings.at(-1);
  l.earnings.push({...e,serial:998,start:'2018-03-01',end:'2018-03-02'});
  const r=get(l),c=composedEfoPreparation(r,year(r,2018));assert.ok(c);
  assert.equal(c.trace.efoDays,4);assert.equal(c.trace.additionalEfoDays,2);assert.equal(c.row.regular,5010960);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');
  assert.equal(p.input.serviceDays,l.insurance.reduce((n,i)=>n+i.recognisedDays,0));
  assert.equal(c.row.days,l.earnings.slice(0,3).reduce((n,w)=>n+days(w.start,w.end),0)-10+2);
});
for(const [name,mutate] of [
  ['missing recognised counterpart',l=>l.insurance.pop()],
  ['partial recognition',l=>l.insurance.at(-1).recognisedDays=1],
  ['mismatched dates',l=>Object.assign(l.insurance.at(-1),{start:'2018-04-06',end:'2018-04-07'})],
  ['unclassified counterpart',l=>delete l.insurance.at(-1).casualEmploymentEvidence],
  ['unmatched extra recognition',l=>l.insurance.push({...l.insurance.at(-1),serial:998,start:'2018-04-10',end:'2018-04-11'})],
  ['contradictory duplicate recognition',l=>l.insurance.push({...l.insurance.at(-1),serial:998})],
  ['overlapping EFO earnings',l=>l.earnings.push({...l.earnings.at(-1),serial:998})],
  ['crosses ordinary relationship',l=>{Object.assign(l.earnings.at(-1),{start:'2018-03-31',end:'2018-04-01'});Object.assign(l.insurance.at(-1),{start:'2018-03-31',end:'2018-04-01'});}],
  ['ordinary employment without wage',l=>l.earnings.shift()],
])test(`independent EFO rejects ${name}`,()=>{
  const l=independentEfoCareer(2018);mutate(l);resetComposedService(l);const r=get(l);
  assert.equal(composedEfoPreparation(r,year(r,2018)),undefined);assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
});
test('independent EFO UI discloses the separate provisional day assumption',async()=>{
  const r=get(independentEfoCareer(2025,true)),view=await renderPreview(r);
  assert.match(previewText(view),/külön elismert EFO-napokat külön feltételezésként osztónapnak/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2025: EFO feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(previewFind(view.replacement,n=>n.className==='pdf-estimate-comparison'));assert.match(previewText(view.replacement),/2 külön elismert EFO-nap feltételezett osztónap/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 238: the flat-levy EFO pension base does not consume ordinary cap
// capacity under the explicit historical interpretation. No extra cap days.
function historicalEfoCareer(y,kind,mode='exact') {
  const l=cappedComposedCareer(y,mode);
  const date=kind==='concurrent'?`${y}-11-02`:`${y}-10-05`;
  const e=wage(y,{serial:999,category:'casual-employment',casualEmploymentEvidence:true,start:date,end:date.slice(0,-2)+(kind==='concurrent'?'03':'06'),regular:null,contributionBase:5480,paidPensionContribution:548});
  if(kind==='only') {
    l.earnings=l.earnings.filter(w=>!w.start.startsWith(`${y}-`));
    l.insurance=l.insurance.filter(i=>!i.start.startsWith(`${y}-`));
  }
  l.earnings.push(e);
  if(kind!=='concurrent')l.insurance.push(insurance(e,{category:'casual-employment',casualEmploymentEvidence:true}));
  resetComposedService(l);
  return l;
}
for(const y of [2010,2011,2012])for(const kind of ['concurrent','independent','only'])test(`historical EFO ${kind} in ${y} keeps ordinary cap independent`,()=>{
  const l=historicalEfoCareer(y,kind),r=get(l),c=composedEfoPreparation(r,year(r,y));
  assert.ok(c,JSON.stringify(year(r,y).issues));
  const ordinary=l.earnings.filter(w=>w.start.startsWith(`${y}-`)&&w.category==='employee');
  const ordinaryGross=ordinary.reduce((n,w)=>n+w.regular+(w.bonus??0),0);
  const capDays=kind==='only'?0:ordinary.reduce((n,w)=>n+days(w.start,w.end),0)-10;
  const extra=kind==='concurrent'?0:2;
  assert.equal(c.row.days,capDays+extra);assert.equal(c.row.capDays,capDays);
  assert.equal(c.row.assumedEfoOutsideCap,5480);assert.equal(c.row.regular+c.row.bonus,ordinaryGross+5480);
  assert.deepEqual(c.trace.historicalCeiling,{ordinaryGross,ordinaryDays:capDays,ordinaryLimit:capDays*dailyLimits229[y-1994]});
  const scope=c.scopes.find(s=>s.rule==='composed-efo-historical-ceiling');assert.ok(scope);
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(a=>a!==s))),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.ok(p.assumptions.includes('confirmed-efo-historical-ceiling'));
  assert.equal(p.input.serviceDays,l.insurance.reduce((n,i)=>n+i.recognisedDays,0));assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  const result=estimatePdfComparison(r,a);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  const net=result.result.simplified.annual.find(a=>a.year===y);assert.equal(net.eligibleGross,ordinaryGross+5480);assert.equal(net.ceiling,capDays*dailyLimits229[y-1994]);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  const count=get(historicalEfoCareer(y,kind,'count')),cc=composedEfoPreparation(count,year(count,y));assert.ok(cc);
  assert.deepEqual(estimatePdfComparison(count,accepted(count,...cc.scopes)).result,result.result);
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l),rc=composedEfoPreparation(reversed,year(reversed,y));
  assert.deepEqual(estimatePdfComparison(reversed,accepted(reversed,...rc.scopes)).result,result.result);
});
for(const y of [2010,2011,2012])test(`EFO cannot create ordinary cap capacity in ${y}`,()=>{
  for(const delta of [0,1]) {
    const l=historicalEfoCareer(y,'independent'),[a,b,c]=l.earnings;
    const capDays=days(a.start,a.end)+days(b.start,b.end)+days(c.start,c.end)-10,cap=capDays*dailyLimits229[y-1994];
    a.regular=cap-b.regular-c.regular-5000+delta;
    const r=get(l),e=composedEfoPreparation(r,year(r,y));
    if(delta){assert.equal(e,undefined);assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');}
    else{assert.ok(e);assert.equal(e.row.regular+e.row.bonus,cap+5480);assert.equal(e.row.capDays,capDays);assert.equal(estimatePdfComparison(r,accepted(r,...e.scopes)).status,'calculated');}
  }
});
test('historical EFO rejects July 2010, a crossing row, and a missing ordinary contribution',()=>{
  for(const mutate of [l=>Object.assign(l.earnings.at(-1),{start:'2010-07-30',end:'2010-07-31'}),l=>Object.assign(l.earnings.at(-1),{start:'2010-07-31',end:'2010-08-01'}),l=>{l.earnings[0].paidPensionContribution=null;}]) {
    const l=historicalEfoCareer(2010,'concurrent');mutate(l);const r=get(l);assert.equal(composedEfoPreparation(r,year(r,2010)),undefined);
  }
  const l=historicalEfoCareer(2010,'concurrent');Object.assign(l.earnings.at(-1),{start:'2010-08-01',end:'2010-08-02'});
  const r=get(l);assert.ok(composedEfoPreparation(r,year(r,2010)));
});
test('historical EFO UI discloses the separate ceiling assumption',async()=>{
  const r=get(historicalEfoCareer(2012,'independent')),view=await renderPreview(r);
  assert.match(previewText(view),/nem részei a munkaviszony feltételezett történeti járulékplafonjának/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2012: EFO feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(previewFind(view.replacement,n=>n.className==='pdf-estimate-comparison'));assert.match(previewText(view.replacement),/EFO-alap külön feltételezéssel a plafonon kívül marad/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// The same amount and theoretical-contribution-shaped fields cannot establish
// qualifying special-levy status in April–July 2010. Do not silently use the
// August schedule, ordinary salary, or drop the row in either estimate.
for(const [from,to,regime] of [
 ['2010-03-30','2010-03-31','outside-efo-period'],
 ['2010-03-31','2010-04-01','cross-regime'],
 ['2010-04-01','2010-04-02','transitional-2010'],
 ['2010-07-30','2010-07-31','transitional-2010'],
 ['2010-07-31','2010-08-01','cross-regime'],
])test(`2010 unresolved EFO reference ${from} ${to} cannot enter the pension`,()=>{
 const l=historicalEfoCareer(2010,'only'),e=l.earnings.at(-1),i=l.insurance.at(-1);
 Object.assign(e,{start:from,end:to});Object.assign(i,{start:from,end:to});
 const r=get(l),before=structuredClone(r);
 assert.equal(composedEfoPreparation(r,year(r,2010)),undefined);
 assert.equal(year(prepareSimplifiedPdf(r,[2010]),2010).status,'unavailable');
 assert.equal(estimatePdfComparison(r,[2010]).status,'unavailable');
 assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
 const diag=year(blockedYearProbe(r),2010);
 assert.equal(diag.concurrentEfoScenarioAvailable,false);
 assert.equal(diag.earnings.find(e=>e.category==='casual-employment').efoReferenceRegime,regime);
 assert.equal(diag.insurance.find(e=>e.category==='casual-employment').efoReferenceRegime,regime);
 assert.deepEqual(r,before);
});

function composedMandateCareer(y) {
  const l=composedOrdinaryCareer(y,'exact');
  l.earnings.push(wage(y,{serial:999,category:'contractor',start:`${y}-03-01`,end:`${y}-03-10`,regular:null,contributionBase:250000,paidPensionContribution:25000}));
  return l;
}
for(let y=2013;y<=2019;y++)test(`composed mandate with ordinary absences and bonuses ${y}`,()=>{
  const l=composedMandateCareer(y),r=get(l),c=composedMandatePreparation(r,year(r,y));
  assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes)),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.status,'composed-mandate-scenario');
  assert.deepEqual(e.row,{year:y,regular:5250000,bonus:70000,exempt:0,days:l.earnings.slice(0,3).reduce((n,w)=>n+days(w.start,w.end),0)-10});
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  assert.equal(e.trace.monetaryCells.length,42);
  assert.equal(e.trace.monetaryCells.find(c=>c.source.serial===999&&c.source.field==='paidPensionContribution').role,'corroborating');
  const result=estimatePdfComparison(r,accepted(r,...c.scopes));assert.equal(result.status,'calculated');
  assert.equal(result.result.detailed.status,'conditional-calculated');
  const detail=prepareDetailedPlan(p.years).find(x=>x.year===y);
  assert.equal(detail.row.assumedMandateBase,250000);
  const n=netEarnings(detail.row);assert.equal(n.regularAfterContributions,4282500);assert.equal(n.bonusAfterContributions,57050);
  assert.equal(n.assumedMandateContribution.rate,17);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l),rc=composedMandatePreparation(reversed,year(reversed,y));
  assert.deepEqual(estimatePdfComparison(reversed,accepted(reversed,...rc.scopes)).result,result.result);
});
for(const [name,mutate] of [
  ['overlapping absence',l=>Object.assign(l.earnings.at(-1),{start:'2018-02-05',end:'2018-02-06'})],
  ['outside paid employment',l=>Object.assign(l.earnings.at(-1),{start:'2018-04-05',end:'2018-04-06'})],
  ['duplicate mandate',l=>l.earnings.push({...l.earnings.at(-1),serial:998})],
  ['missing contribution',l=>l.earnings.at(-1).paidPensionContribution=null],
  ['ambiguous gross and base',l=>l.earnings.at(-1).regular=100],
  ['unlocated absence',l=>Object.assign(l.earnings[3],{start:'2018-01-01',end:'2018-03-31'})],
  ['additional EFO',l=>l.earnings.push(wage(2018,{serial:998,category:'casual-employment',casualEmploymentEvidence:true,start:'2018-03-01',end:'2018-03-02',regular:null,contributionBase:5480,paidPensionContribution:548}))],
])test(`composed mandate rejects ${name}`,()=>{
  const l=composedMandateCareer(2018);mutate(l);const r=get(l);
  assert.equal(composedMandatePreparation(r,year(r,2018)),undefined);
});
test('composed mandate does not extrapolate across rate regime boundaries',()=>{
  const r=get(composedMandateCareer(1996));assert.equal(composedMandatePreparation(r,year(r,1996)),undefined);
});
test('composed mandate accepts separate nonoverlapping mandate components but not incomplete scope',()=>{
  const l=composedMandateCareer(2018);l.earnings.push(wage(2018,{serial:998,category:'contractor',start:'2018-08-01',end:'2018-08-03',regular:null,contributionBase:100000,paidPensionContribution:10000}));
  const r=get(l),c=composedMandatePreparation(r,year(r,2018));assert.ok(c);
  for(const scope of [{...c.scopes[0],sources:c.scopes[0].sources.slice(1)},{...c.scopes[0],rule:'composed-efo-netting'}])assert.equal(prepareSimplifiedPdf(r,accepted(r,scope)).status,'unavailable');
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(year(p,2018).trace.mandateBase,350000);
});
test('composed mandate UI accepts and resets scoped assumption',async()=>{
  const r=get(composedMandateCareer(2018)),view=await renderPreview(r);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2018: megbízás feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();const next=view.replacement;assert.ok(previewFind(next,n=>n.className==='pdf-estimate-comparison'));
    const reset=previewFind(next,n=>n.tag==='button'&&n.textContent==='Vissza az automatikus tesztszámításhoz');assert.ok(reset);reset.click();assert.match(previewText(next.replacement),/Nem előkészíthető évek: 2018/);
  } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});


// Modern mandate component: ordinary floor evidence remains relationship-specific.
function modernMandateCareer(y) {
  const l=modernComposedCareer(y,'exact');
  l.earnings.push(wage(y,{serial:999,category:'contractor',start:`${y}-03-01`,end:`${y}-03-10`,regular:null,contributionBase:250000,paidPensionContribution:25000}),
    wage(y,{serial:998,category:'contractor',start:`${y}-08-01`,end:`${y}-08-03`,regular:null,contributionBase:100000,paidPensionContribution:10000}));
  return l;
}
for(let y=2020;y<=2026;y++)test(`modern composed mandate annual calculation ${y}`,()=>{
  const l=modernMandateCareer(y),r=get(l),c=composedMandatePreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(c.trace.mandateBase,350000);assert.equal(c.trace.assumedOrdinaryFloor,true);
  assert.equal(c.trace.monetaryCells.length,49);
  assert.equal(c.scopes.length,y===2020?3:2);
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a),e=year(p,y);
  assert.equal(p.status,'prepared');assert.equal(e.status,'composed-mandate-scenario');
  assert.deepEqual(e.row,{year:y,regular:5350000,bonus:70000,exempt:0,days:l.earnings.slice(0,3).reduce((n,w)=>n+days(w.start,w.end),0)-10});
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  assert.ok(p.assumptions.includes('confirmed-mandate-ordinary-floor'));
  const plan=prepareDetailedPlan(p.years,true).find(x=>x.year===y);
  if(y===2020) {
    assert.equal(c.trace.oldLawBase,250000);assert.equal(plan.row.assumedMandateBase,250000);
    assert.equal(plan.row.assumedMandatePeriod,'2020-H1-composed-standard');
    const n=netEarnings(plan.row);assert.equal(n.regularAfterContributions,4364000);assert.equal(n.bonusAfterContributions,57050);
    assert.equal(n.assumedMandateContribution.rate,17);assert.ok(p.assumptions.includes('confirmed-mandate-2020-timing'));
  } else assert.equal(plan.status,'simplified');
  const result=estimatePdfComparison(r,a);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l),rc=composedMandatePreparation(reversed,year(reversed,y));
  assert.deepEqual(estimatePdfComparison(reversed,accepted(reversed,...rc.scopes)).result,result.result);
});
test('2020 mandate crossing July 1 has no invented allocation',()=>{
  const l=modernMandateCareer(2020);Object.assign(l.earnings.at(-1),{start:'2020-06-30',end:'2020-07-01'});
  const r=get(l);assert.equal(composedMandatePreparation(r,year(r,2020)),undefined);
});
test('2020 mandate exactly on July boundary uses unified netting',()=>{
  const l=modernMandateCareer(2020);l.earnings.pop();Object.assign(l.earnings.at(-1),{start:'2020-07-01',end:'2020-07-01'});
  const r=get(l),c=composedMandatePreparation(r,year(r,2020));assert.ok(c);assert.equal(c.trace.oldLawBase,0);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');
  assert.equal(prepareDetailedPlan(p.years,true).find(x=>x.year===2020).status,'simplified');
});
test('modern mandate income cannot cure ordinary low monthly wages',()=>{
  const l=modernMandateCareer(2024);l.earnings[2].regular=1000;l.earnings.at(-1).contributionBase=10000000;
  const r=get(l);assert.equal(composedMandatePreparation(r,year(r,2024)),undefined);
});
test('explicit unsupported long-term mandate category is not an ordinary mandate',()=>{
  const l=modernMandateCareer(2026);l.earnings.at(-1).category='other';
  const r=get(l);assert.equal(composedMandatePreparation(r,year(r,2026)),undefined);
});
test('modern mandate UI discloses timing and ordinary floor before acceptance',async()=>{
  const r=get(modernMandateCareer(2020)),view=await renderPreview(r);
  assert.match(previewText(view),/július előtti külön alapra 17%/);assert.match(previewText(view),/többletalap hiánya külön feltételezés/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2020: megbízás feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();const next=view.replacement;assert.ok(previewFind(next,n=>n.className==='pdf-estimate-comparison'));
    assert.match(previewText(next),/járulékszabályhoz rendeljük feltételesen/);
  } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('2020 mandate June 30 uses the old-law subset; July 1 remains unified',()=>{
  const l=modernMandateCareer(2020);Object.assign(l.earnings.at(-2),{start:'2020-06-30',end:'2020-06-30'});Object.assign(l.earnings.at(-1),{start:'2020-07-01',end:'2020-07-01'});
  const r=get(l),c=composedMandatePreparation(r,year(r,2020));assert.ok(c);assert.equal(c.trace.oldLawBase,250000);assert.equal(c.trace.oldLawRateTenths,170);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('checked monthly ordinary floors do not need a mandate floor assumption',()=>{
  const l=modernMonthlyComposition();l.earnings.push(wage(2020,{serial:999,category:'contractor',start:'2020-10-10',end:'2020-10-11',regular:null,contributionBase:10000,paidPensionContribution:1000}));
  const r=get(l),c=composedMandatePreparation(r,year(r,2020));assert.ok(c);assert.equal(c.trace.assumedOrdinaryFloor,false);
  assert.deepEqual(c.scopes.map(s=>s.rule),['composed-mandate-eligibility','composed-mandate-2020-timing']);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});

// Phase 243: historical standard mandates share one ordinary annual cap.
function historicalComposedMandateCareer(y) {
  const l=cappedComposedCareer(y,'exact');
  l.earnings.push(wage(y,{serial:999,category:'contractor',start:`${y}-03-01`,end:`${y}-03-10`,regular:null,contributionBase:10000,paidPensionContribution:1000}));
  return l;
}
const historicalMandateRates=[100,100,110,110,110,110,115,125,125,131,155,155,155,155,160,170];
for(let y=1997;y<=2012;y++)test(`historical composed mandate ${y}`,()=>{
  const l=historicalComposedMandateCareer(y),r=get(l),c=composedMandatePreparation(r,year(r,y));
  assert.ok(c,JSON.stringify(year(r,y).issues));
  const regular=l.earnings.slice(0,3).reduce((n,w)=>n+w.regular,0)+10000;
  const d=l.earnings.slice(0,3).reduce((n,w)=>n+days(w.start,w.end),0)-10;
  assert.deepEqual(c.row,{year:y,regular,bonus:5000,exempt:0,days:d,capAlreadyApplied:true,capDays:d});
  assert.equal(c.trace.historicalCeiling,d*dailyLimits229[y-1994]);
  assert.equal(c.trace.rateTenths,historicalMandateRates[y-1997]);
  assert.equal(c.trace.monetaryCells.length,42);
  assert.equal(c.trace.monetaryCells.find(c=>c.source.serial===999&&c.source.field==='paidPensionContribution').role,'corroborating');
  assert.deepEqual(c.scopes.map(s=>s.rule),['composed-mandate-eligibility','composed-mandate-historical-ceiling','composed-mandate-historical-standard']);
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  const detail=prepareDetailedPlan(p.years).find(x=>x.year===y);
  const n=netEarnings(detail.row);assert.equal(n.assumedMandateContribution.rate,historicalMandateRates[y-1997]/10);
  assert.equal(n.assumedMandateContribution.afterContributions,10000-10*historicalMandateRates[y-1997]);
  const result=estimatePdfComparison(r,accepted(r,...c.scopes));assert.equal(result.status,'calculated');
  assert.equal(result.result.detailed.status,'conditional-calculated');
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l),rc=composedMandatePreparation(reversed,year(reversed,y));
  assert.deepEqual(estimatePdfComparison(reversed,accepted(reversed,...rc.scopes)).result,result.result);
});
test('historical composed mandate shared ceiling equality and one forint excess',()=>{
  const l=historicalComposedMandateCareer(2004),r=get(l),c=composedMandatePreparation(r,year(r,2004));assert.ok(c);
  l.earnings.at(-1).contributionBase+=c.trace.historicalCeiling-c.row.regular-c.row.bonus;
  const eq=get(l),ec=composedMandatePreparation(eq,year(eq,2004));assert.ok(ec);assert.equal(ec.row.regular+ec.row.bonus,ec.trace.historicalCeiling);
  assert.equal(estimatePdfComparison(eq,accepted(eq,...ec.scopes)).status,'calculated');
  l.earnings.at(-1).contributionBase++;const excess=get(l);assert.equal(composedMandatePreparation(excess,year(excess,2004)),undefined);
});
test('historical mandate January 2010 timing boundary',()=>{
  const l=historicalComposedMandateCareer(2010),m=l.earnings.at(-1);
  Object.assign(m,{start:'2010-01-10',end:'2010-01-12'});let r=get(l);assert.equal(composedMandatePreparation(r,year(r,2010)),undefined);
  m.start='2010-01-11';r=get(l);assert.ok(composedMandatePreparation(r,year(r,2010)));
});
test('historical composed mandate engine rejects inconsistent cap days and extra regimes',()=>{
  const r=get(historicalComposedMandateCareer(2004)),c=composedMandatePreparation(r,year(r,2004));assert.ok(c);
  const row={...c.row,assumedMandateBase:c.trace.mandateBase,assumedMandatePeriod:'1997-2012-composed-standard'};
  assert.throws(()=>netEarnings({...row,capDays:row.days+1}));
  assert.throws(()=>netEarnings({...row,capAlreadyApplied:false}));
  assert.throws(()=>netEarnings({...row,assumedEfoOutsideCap:2740}));
});
test('historical mandate permits count-only absence owned by another relationship',()=>{
  const l=historicalComposedMandateCareer(2008),r=get(l),c=composedMandatePreparation(r,year(r,2008));assert.ok(c);
  Object.assign(l.earnings[4],{start:l.earnings[1].start,end:l.earnings[1].end});
  const count=get(l),cc=composedMandatePreparation(count,year(count,2008));assert.ok(cc);
  assert.deepEqual(estimatePdfComparison(count,accepted(count,...cc.scopes)).result,estimatePdfComparison(r,accepted(r,...c.scopes)).result);
  Object.assign(l.earnings[3],{start:l.earnings[0].start,end:l.earnings[0].end});
  const ambiguous=get(l);assert.equal(composedMandatePreparation(ambiguous,year(ambiguous,2008)),undefined);
});
test('historical composed mandate review discloses standard rate, cap and exemption',async()=>{
  const r=get(historicalComposedMandateCareer(2004)),view=await renderPreview(r);
  assert.match(previewText(view),/közös plafon/);assert.match(previewText(view),/heti 36 órás mentesség/);assert.match(previewText(view),/12,5%|12\.5%/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2004: megbízás feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(previewFind(view.replacement,n=>n.className==='pdf-estimate-comparison'));}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 244: independent recognised mandate periods supply actual earning days,
// never additional entitlement. A distinct low-pay mandate cannot be cured by wages.
function independentMandateCareer(y,only=false) {
  const l=y<=2012?historicalComposedMandateCareer(y):y>=2020?modernMandateCareer(y):composedMandateCareer(y);
  l.earnings=l.earnings.filter(r=>!r.start.startsWith(`${y}-`)||(!only&&r.category!=='contractor'));
  if(only)l.insurance=l.insurance.filter(r=>!r.start.startsWith(`${y}-`));
  const m=wage(y,{serial:999,category:'contractor',start:`${y}-04-01`,end:`${y}-04-30`,regular:null,contributionBase:100000,paidPensionContribution:10000});
  // Use 1/2 of the independently established full-month reference.
  const minimum=proportionalPeriodService(m.start,m.end,1).minimumWageTotal;
  m.contributionBase=Math.ceil(minimum/2);m.paidPensionContribution=Math.round(m.contributionBase/10);
  l.earnings.push(m);l.insurance.push(insurance(m,{category:'contractor'}));resetComposedService(l);
  return l;
}
for(let y=1997;y<=2026;y++)for(const only of [false,true])test(`independent mandate ${y}, ${only?'only':'between jobs'}`,()=>{
  const l=independentMandateCareer(y,only),r=get(l),c=composedMandatePreparation(r,year(r,y));
  assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(c.trace.independentService.length,1);assert.equal(c.trace.independentService[0].insuredDays,30);
  assert.equal(c.trace.independentService[0].amountDays,15);
  assert.equal(c.row.days,30+(only?0:l.earnings.filter(e=>e.category==='employee'&&e.start.startsWith(`${y}-`)).reduce((n,e)=>n+days(e.start,e.end),0)-10));
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(year(p,y).status,'composed-mandate-scenario');
  assert.equal(p.input.serviceDays,l.insurance.reduce((n,i)=>n+i.recognisedDays,0));assert.equal(p.input.amountServiceDays,p.input.serviceDays-15);
  assert.ok(p.assumptions.includes('confirmed-mandate-independent-service'));
  const result=estimatePdfComparison(r,accepted(r,...c.scopes));assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  const detail=prepareDetailedPlan(p.years,true).find(x=>x.year===y);
  assert.equal(netEarnings(detail.row??c.row).eligibleGross,c.row.regular+c.row.bonus);
  if(y<=2012)assert.equal(c.row.capDays,c.row.days);
  const partial=prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!=='composed-mandate-independent-service')));
  assert.notEqual(year(partial,y).status,'composed-mandate-scenario');
});
for(const [name,mutate] of [
 ['missing recognition',l=>{l.insurance.pop();resetComposedService(l);}],
 ['partial recognition',l=>{l.insurance.at(-1).recognisedDays--;resetComposedService(l);}],
 ['mismatched dates',l=>{l.insurance.at(-1).end='2018-04-29';l.insurance.at(-1).recognisedDays--;resetComposedService(l);}],
 ['low implausible base',l=>l.earnings.at(-1).contributionBase=1],
 ['unmatched extra recognition',l=>{l.insurance.push({...l.insurance.at(-1),serial:1003,start:'2018-10-01',end:'2018-10-02',recognisedDays:2});resetComposedService(l);}],
])test(`independent mandate rejects ${name}`,()=>{
  const l=independentMandateCareer(2018);mutate(l);const r=get(l);assert.equal(composedMandatePreparation(r,year(r,2018)),undefined);
});
test('independent and concurrent mandate components compose with one low-pay period and an additional full-pay period',()=>{
  const l=independentMandateCareer(2018),m=wage(2018,{serial:1003,category:'contractor',start:'2018-10-01',end:'2018-10-31',regular:null,contributionBase:250000,paidPensionContribution:25000});
  l.earnings.push(m,wage(2018,{serial:1004,category:'contractor',start:'2018-03-01',end:'2018-03-10',regular:null,contributionBase:100000,paidPensionContribution:10000}));l.insurance.push(insurance(m,{category:'contractor'}));resetComposedService(l);
  const r=get(l),c=composedMandatePreparation(r,year(r,2018));assert.ok(c);assert.equal(c.trace.independentService.length,2);
  assert.deepEqual(c.trace.independentService.map(s=>s.amountDays),[15,31]);assert.equal(c.trace.independentService[1].earnings.serial,1003);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,p.input.serviceDays-15);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l),rc=composedMandatePreparation(reversed,year(reversed,2018));
  assert.deepEqual(estimatePdfComparison(reversed,accepted(reversed,...rc.scopes)).result,estimatePdfComparison(r,accepted(r,...c.scopes)).result);
  m.contributionBase=69000;const low=get(l);assert.equal(composedMandatePreparation(low,year(low,2018)),undefined);
});
test('independent mandate historical ceiling adds only its own verified days',()=>{
  const l=independentMandateCareer(2004,true),m=l.earnings.at(-1);m.contributionBase=30*14500;
  let r=get(l),c=composedMandatePreparation(r,year(r,2004));assert.ok(c);assert.equal(c.row.capDays,30);assert.equal(c.trace.historicalCeiling,435000);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');m.contributionBase++;r=get(l);assert.equal(composedMandatePreparation(r,year(r,2004)),undefined);
});
test('independent mandate review exposes amount-specific service reduction',async()=>{
  const r=get(independentMandateCareer(2018)),view=await renderPreview(r);
  assert.match(previewText(view),/minimálbér-arányos szolgálati idejét/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2018: megbízás feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/Feltételezett arányos szolgálatiidő-csökkentés: 15 nap/);assert.match(previewText(view.replacement),/Külön megbízás: 30 osztónap, az összeghez 15 szolgálati nap/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 245: pre-1997 disjoint main-occupation hypothesis, no proportional service.
function earlyIndependentMandateCareer(y,only=false) {
  const m=wage(y,{serial:901,category:'contractor',start:`${y}-04-01`,end:`${y}-04-30`,regular:null,contributionBase:60000,paidPensionContribution:3600});
  const w=wage(y,{serial:902,start:`${y}-08-01`,end:`${y}-08-31`,regular:60000,bonus:1000,paidPensionContribution:3600});
  const base=career();
  const l=career([m,...(only?[]:[w]),...base.earnings],{insurance:[insurance(m,{category:'contractor'}),...(only?[]:[insurance(w)]),...base.insurance]});
  l.serviceStatements[0].start=`${y}-04-01`;
  return l;
}
for(let y=1992;y<=1996;y++)for(const only of [true,false])test(`pre-1997 independent mandate ${y}, ${only?'only':'disjoint wage'}`,()=>{
  const l=earlyIndependentMandateCareer(y,only),r=get(l),c=composedMandatePreparation(r,year(r,y));
  assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(c.trace.pre1997Primary,true);assert.equal(c.trace.rateTenths,100);
  assert.equal(c.trace.independentService[0].insuredDays,30);assert.equal(c.trace.independentService[0].amountDays,30);
  assert.equal(c.trace.independentService[0].minimumWageTotal,undefined);
  assert.equal(c.row.days,only?30:61);assert.equal(c.row.regular,only?60000:120000);
  assert.equal(c.row.bonus,only?0:1000);assert.equal(c.trace.monetaryCells.length,only?7:14);
  assert.equal(c.trace.historicalCeiling,only?75000:y===1992?150000:152500);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(year(p,y).status,'composed-mandate-scenario');
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);assert.ok(p.assumptions.includes('confirmed-mandate-pre1997-primary'));
  const detail=prepareDetailedPlan(p.years,true).find(x=>x.year===y);assert.equal(detail.status,'estimated');
  const n=netEarnings(detail.row);assert.equal(n.assumedMandateContribution.rate,10);assert.equal(n.assumedMandateContribution.afterContributions,54000);
  assert.equal(n.eligibleGross,c.row.regular+c.row.bonus);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
  assert.notEqual(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!=='composed-mandate-pre1997-primary'))),y).status,'composed-mandate-scenario');
  assert.notEqual(year(prepareSimplifiedPdf(r,[y]),y).status,'composed-mandate-scenario');
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l),rc=composedMandatePreparation(reversed,year(reversed,y));assert.deepEqual(rc.row,c.row);
});
test('pre-1997 mandate cap boundary and no transfer of headroom',()=>{
  for(const y of [1992,1993,1994,1995,1996]) {
    const l=earlyIndependentMandateCareer(y);l.earnings[0].contributionBase=75000;
    let r=get(l);assert.ok(composedMandatePreparation(r,year(r,y)));
    l.earnings[0].contributionBase++;r=get(l);assert.equal(composedMandatePreparation(r,year(r,y)),undefined);
  }
});
for(const [name,y,mutate] of [
 ['crossing March 1992 payment envelope',1992,l=>{Object.assign(l.earnings[0],{start:'1992-02-01',end:'1992-03-31'});Object.assign(l.insurance[0],{start:'1992-02-01',end:'1992-03-31',recognisedDays:60});l.serviceStatements[0].start='1992-02-01';resetComposedService(l);}],
 ['partial capped month',1992,l=>{l.earnings[0].end=l.insurance[0].end='1992-04-29';l.insurance[0].recognisedDays=29;resetComposedService(l);}],
 ['competing primary occupation',1996,l=>{l.earnings[1].start=l.insurance[1].start='1996-04-01';l.insurance[1].recognisedDays=days(l.insurance[1].start,l.insurance[1].end);resetComposedService(l);}],
 ['unmatched recognition',1996,l=>{l.insurance.shift();resetComposedService(l);}],
 ['partial recognition',1996,l=>{l.insurance[0].recognisedDays--;resetComposedService(l);}],
 ['missing reported contribution',1996,l=>{l.earnings[0].paidPensionContribution=null;}],
])test(`pre-1997 mandate rejects ${name}`,()=>{
  const l=earlyIndependentMandateCareer(y);mutate(l);const r=get(l);assert.equal(composedMandatePreparation(r,year(r,y)),undefined);
});
test('pre-1997 mandate February/March 1993 ceiling boundary',()=>{
  const l=earlyIndependentMandateCareer(1993,true);const m=l.earnings[0],i=l.insurance[0];
  Object.assign(m,{start:'1993-02-01',end:'1993-02-28',contributionBase:75000});Object.assign(i,{start:m.start,end:m.end,recognisedDays:28});l.serviceStatements[0].start=m.start;resetComposedService(l);
  let r=get(l),c=composedMandatePreparation(r,year(r,1993));assert.ok(c);assert.equal(c.trace.historicalCeiling,75000);assert.equal(c.row.days,28);
  Object.assign(m,{start:'1993-03-01',end:'1993-03-28'});Object.assign(i,{start:m.start,end:m.end});l.serviceStatements[0].start=m.start;
  r=get(l);assert.equal(composedMandatePreparation(r,year(r,1993)),undefined);m.contributionBase=70000;r=get(l);c=composedMandatePreparation(r,year(r,1993));assert.ok(c);assert.equal(c.trace.historicalCeiling,70000);
});

// Phase 246: uncapped primary mandates, and the 1992 transition.
for(let y=1988;y<=1991;y++)for(const only of [true,false])test(`early uncapped mandate ${y}, ${only?'only':'disjoint wage'}`,()=>{
  const l=earlyIndependentMandateCareer(y,only);
  l.earnings[0].contributionBase=120000; // no general cap, even above later monthly limit
  const r=get(l),c=composedMandatePreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(c.trace.rateTenths,100);assert.equal(c.trace.historicalCeiling,undefined);assert.equal(c.row.capAlreadyApplied,undefined);
  assert.equal(c.row.regular,only?120000:180000);assert.equal(c.row.days,only?30:61);
  assert.equal(c.trace.independentService[0].amountDays,30);
  assert.ok(c.scopes.some(s=>s.rule==='composed-mandate-historical-standard'));
  assert.ok(!c.scopes.some(s=>s.rule==='composed-mandate-historical-ceiling'));
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(year(p,y).status,'composed-mandate-scenario');
  assert.ok(p.assumptions.includes('confirmed-mandate-historical-standard'));assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  const d=prepareDetailedPlan(p.years,true).find(x=>x.year===y);assert.equal(d.status,'estimated');
  const n=netEarnings(d.row);assert.equal(n.assumedMandateContribution.afterContributions,108000);
  assert.equal(n.regularAfterContributions,108000+(only?0:y===1991?53880:54000));
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
  assert.notEqual(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!=='composed-mandate-historical-standard'))),y).status,'composed-mandate-scenario');
});
for(const only of [true,false])test(`February 1992 uncapped mandate, ${only?'only':'later wage'}`,()=>{
  const l=earlyIndependentMandateCareer(1992,only),m=l.earnings[0],i=l.insurance[0];
  Object.assign(m,{start:'1992-02-01',end:'1992-02-29',contributionBase:150000});Object.assign(i,{start:m.start,end:m.end,recognisedDays:29});
  l.serviceStatements[0].start=m.start;resetComposedService(l);
  const r=get(l),c=composedMandatePreparation(r,year(r,1992));assert.ok(c,JSON.stringify(year(r,1992).issues));
  assert.equal(c.trace.historicalCeiling,only?undefined:75000);assert.equal(c.row.capAlreadyApplied,true);assert.equal(c.row.days,only?29:60);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');
  const d=prepareDetailedPlan(p.years,true).find(x=>x.year===1992);assert.equal(d.status,'estimated');
  assert.equal(netEarnings(d.row).assumedMandateContribution.afterContributions,135000);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('1992 separately dated uncapped and capped mandates cannot share ceiling headroom',()=>{
  const l=earlyIndependentMandateCareer(1992,true),m=l.earnings[0];
  const early={...m,serial:903,start:'1992-01-15',end:'1992-02-29',contributionBase:150000};
  l.earnings.push(early);l.insurance.push(insurance(early,{category:'contractor'}));l.serviceStatements[0].start=early.start;resetComposedService(l);
  m.contributionBase=75000;let r=get(l),c=composedMandatePreparation(r,year(r,1992));assert.ok(c);assert.equal(c.trace.historicalCeiling,75000);assert.equal(c.trace.mandateBase,225000);
  m.contributionBase++;r=get(l);assert.equal(composedMandatePreparation(r,year(r,1992)),undefined);
});
test('early mandate composition refuses competing occupations and exempt wages',()=>{
  for(const mutate of [l=>{l.earnings[1].start=l.insurance[1].start='1989-04-01';l.insurance[1].recognisedDays=days(l.insurance[1].start,l.insurance[1].end);resetComposedService(l);},l=>{l.earnings[1].exemptRegular=1000;},l=>{l.earnings[0].paidPensionContribution=null;}]) {
    const l=earlyIndependentMandateCareer(1989);mutate(l);const r=get(l);assert.equal(composedMandatePreparation(r,year(r,1989)),undefined);
  }
});

// Phase 247: explicitly conditional exclusion of secondary mandates, not
// inference of historical work hours or an automatic wage-only fallback.
function historicalSecondaryMandateCareer(y,recognised=true) {
  const l=earlyIndependentMandateCareer(y),m=l.earnings[0],w=l.earnings[1];
  Object.assign(w,{start:m.start,end:m.end});
  l.insurance[1]=insurance(w);
  m.contributionBase=100000; // excluded base must not consume the assumed wage ceiling
  if(!recognised) {l.insurance.shift();m.paidPensionContribution=0;}
  resetComposedService(l);
  if(recognised) {
    const n=l.insurance.reduce((s,i)=>s+i.recognisedDays,0)-days(m.start,m.end);
    Object.assign(l.serviceStatements[0],{years:Math.floor(n/365),days:n%365});
  }
  return l;
}
for(let y=1988;y<=1996;y++)for(const recognised of [true,false])test(`pre-1997 secondary mandate ${y}, ${recognised?'recognised overlap':'no separate insurance'}`,()=>{
  const l=historicalSecondaryMandateCareer(y,recognised),r=get(l),before=structuredClone(r),c=composedMandatePreparation(r,year(r,y));
  assert.ok(c,JSON.stringify({issues:year(r,y).issues,service:r.serviceIssues}));
  assert.equal(c.trace.excludedSecondaryBase,100000);assert.equal(c.trace.mandateBase,0);
  assert.equal(c.row.regular,60000);assert.equal(c.row.bonus,1000);assert.equal(c.row.days,30);
  assert.equal(c.trace.monetaryCells.length,14);
  assert.equal(c.trace.monetaryCells.find(t=>t.source.serial===901&&t.source.field==='contributionBase').role,'excluded');
  if(y>=1992)assert.equal(c.trace.historicalCeiling,75000);else assert.equal(c.trace.historicalCeiling,undefined);
  const scope=c.scopes.find(s=>s.rule==='composed-mandate-pre1997-secondary-exclusion');assert.ok(scope);
  assert.equal(scope.sources.length,recognised?4:3);
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(r,[y]).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))).status,'unavailable');
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared',JSON.stringify(p.blockers));
  assert.equal(p.input.serviceDays,7335);assert.equal(p.input.amountServiceDays,7335);
  assert.ok(p.assumptions.includes('confirmed-mandate-pre1997-secondary-exclusion'));
  const d=prepareDetailedPlan(p.years,true).find(t=>t.year===y);assert.equal(d.status,'estimated');assert.equal(d.row.assumedMandateBase,undefined);
  assert.equal(netEarnings(d.row).eligibleGross,61000);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
  assert.deepEqual(r,before);
  l.earnings.reverse();l.insurance.reverse();const reversed=get(l),rc=composedMandatePreparation(reversed,year(reversed,y));assert.deepEqual(rc.row,c.row);
});
test('pre-1997 secondary exclusion composes with disjoint independent mandate',()=>{
  const l=historicalSecondaryMandateCareer(1996,true),m={...l.earnings[0],serial:903,start:'1996-08-01',end:'1996-08-31',contributionBase:60000};
  l.earnings.push(m);l.insurance.push(insurance(m,{category:'contractor'}));
  const n=l.insurance.reduce((s,i)=>s+i.recognisedDays,0)-30;
  Object.assign(l.serviceStatements[0],{years:Math.floor(n/365),days:n%365});
  const r=get(l),c=composedMandatePreparation(r,year(r,1996));assert.ok(c);
  assert.equal(c.trace.excludedSecondaryBase,100000);assert.equal(c.trace.mandateBase,60000);
  assert.equal(c.row.days,61);assert.equal(c.row.regular,120000);assert.equal(c.row.capDays,61);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7366);assert.equal(p.input.amountServiceDays,7366);
  const d=prepareDetailedPlan(p.years,true).find(t=>t.year===1996);assert.equal(netEarnings(d.row).assumedMandateContribution.gross,60000);
});
test('secondary exclusion ends in 1996; 1997 covered mandate is not excluded',()=>{
  const r=get(historicalSecondaryMandateCareer(1997,false));const c=composedMandatePreparation(r,year(r,1997));
  // The new exclusion must never be available in the later all-relationship regime.
  assert.equal(c?.trace.excludedSecondaryBase,undefined);
  const l=historicalSecondaryMandateCareer(1997,false);l.earnings[0].contributionBase=10000;l.earnings[0].paidPensionContribution=1000;
  const next=get(l),nc=composedMandatePreparation(next,year(next,1997));
  assert.ok(nc);assert.equal(nc.trace.mandateBase,10000);assert.equal(nc.row.regular,70000);
});
for(const [name,mutate] of [
 ['partial overlap',l=>{l.earnings[0].end=l.insurance[0].end='1996-05-01';l.insurance[0].recognisedDays++;l.serviceStatements[0].days++;}],
 ['double-counted service',l=>resetComposedService(l)],
 ['unmatched overlapping insurance',l=>{l.insurance[0].start='1996-04-02';l.insurance[0].recognisedDays--;}],
 ['partially recognised mandate',l=>{l.insurance[0].recognisedDays--;}],
 ['unexplained bonus in mandate',l=>{l.earnings[0].bonus=1;}],
 ['unverified wage above ceiling',l=>{l.earnings[1].regular=75000;}],
 ['missing mandate base',l=>{l.earnings[0].contributionBase=null;}],
])test(`historical secondary mandate blocks ${name}`,()=>{
  const l=historicalSecondaryMandateCareer(1996,true);mutate(l);const r=get(l);assert.equal(composedMandatePreparation(r,year(r,1996)),undefined);
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
});
test('historical secondary mandate review displays explicit exclusion',async()=>{
  const r=get(historicalSecondaryMandateCareer(1996,true)),view=await renderPreview(r);
  assert.match(previewText(view),/teljes törvényes munkaidős főfoglalkozásnak feltételezzük/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='1996: megbízás feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/Kizárt mellékfoglalkozás/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 248: separately registered long-term mandates, reported statutory base only.
function longTermCareer({base=96840,from='2026-02-01',to='2026-02-28',concurrent=false}={}) {
  const l=career(),m=wage(2026,{serial:901,category:'long-term-mandate',start:from,end:to,regular:null,contributionBase:base,paidPensionContribution:Math.round(base*0.185)});
  l.earnings.push(m);l.insurance.push(insurance(m,{category:m.category}));
  if(concurrent) {
    const w=wage(2026,{serial:902,start:'2026-01-01',end:'2026-03-31',regular:1200000});
    l.earnings.push(w);l.insurance.push(insurance(w));
  }
  l.serviceStatements[0].end=concurrent?'2026-03-31':to;
  resetComposedService(l);
  if(concurrent) {
    const s=l.serviceStatements[0],n=s.years*365+s.days-days(from,to);
    Object.assign(s,{years:Math.floor(n/365),days:n%365});
  }
  return l;
}
for(const [from,to,base,floor] of [
  ['2026-01-01','2026-01-31',96840,96840],
  ['2026-02-01','2026-02-28',96840,96840],
  ['2026-02-11','2026-02-25',48420,48420],
  ['2026-01-01','2026-03-31',290520,290520],
  ['2026-06-30','2026-07-01',6456,6456],
  ['2026-11-30','2026-11-30',3228,3228],
  ['2026-02-01','2026-02-28',120000,96840],
])test(`long-term mandate full service and reported floor ${from} ${to} ${base}`,()=>{
  const l=longTermCareer({from,to,base}),r=get(l),c=composedMandatePreparation(r,year(r,2026));assert.ok(c,JSON.stringify(year(r,2026).issues));
  assert.equal(c.trace.longTerm[0].floor,floor);assert.equal(c.trace.longTerm[0].additionalDays,days(from,to));
  assert.deepEqual(c.row,{year:2026,regular:base,bonus:0,exempt:0,days:days(from,to)});
  assert.equal(c.trace.independentService,undefined);assert.equal(c.trace.monetaryCells.length,7);
  assert.equal(year(prepareSimplifiedPdf(r,[2026]),2026).status,'unavailable');
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(x=>x!==s))),2026).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  assert.ok(p.assumptions.includes('confirmed-mandate-long-term-reported-base'));
  assert.equal(prepareDetailedPlan(p.years,true).find(x=>x.year===2026).status,'simplified');
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
});
test('long-term mandate alongside fully recognised wage: unique days and combined money',()=>{
  const r=get(longTermCareer({concurrent:true})),c=composedMandatePreparation(r,year(r,2026));assert.ok(c,JSON.stringify(year(r,2026).issues));
  assert.equal(c.trace.longTerm[0].additionalDays,0);assert.equal(c.row.days,90);assert.equal(c.row.regular,1296840);assert.equal(c.trace.monetaryCells.length,14);
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,p.input.amountServiceDays);assert.equal(estimatePdfComparison(r,a).status,'calculated');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
});
test('long-term and ordinary mandate compose without applying ordinary reduction to long-term days',()=>{
  const l=longTermCareer(),m=wage(2026,{serial:903,category:'contractor',start:'2026-04-01',end:'2026-04-30',regular:null,contributionBase:161400,paidPensionContribution:29859});
  l.earnings.push(m);l.insurance.push(insurance(m,{category:m.category}));l.serviceStatements[0].end=m.end;resetComposedService(l);
  const r=get(l),c=composedMandatePreparation(r,year(r,2026));assert.ok(c);assert.equal(c.row.days,58);assert.equal(c.trace.independentService[0].amountDays,15);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,p.input.serviceDays-15);
});
for(const [name,mutate] of [
  ['below monthly floor',l=>l.earnings.at(-1).contributionBase=96839],
  ['missing contribution',l=>l.earnings.at(-1).paidPensionContribution=null],
  ['zero base',l=>l.earnings.at(-1).contributionBase=0],
  ['fee plus base',l=>l.earnings.at(-1).regular=10000],
  ['unmatched insurance category',l=>l.insurance.at(-1).category='contractor'],
  ['unmatched insurance dates',l=>{l.insurance.at(-1).start='2026-02-02';l.insurance.at(-1).recognisedDays--;resetComposedService(l);}],
  ['partly recognised',l=>{l.insurance.at(-1).recognisedDays--;resetComposedService(l);}],
  ['absence',l=>l.earnings.at(-1).sicknessBenefit=true],
  ['benefit',l=>l.earnings.at(-1).benefitKind='historicalUnemploymentBenefit'],
  ['pre-2026',l=>{for(const r of [l.insurance.at(-1),l.earnings.at(-1)]){r.start='2025-02-01';r.end='2025-02-28';}l.serviceStatements[0].end='2025-12-31';}],
])test(`long-term mandate rejects ${name}`,()=>{
  const l=longTermCareer();mutate(l);const r=get(l);const y=name==='pre-2026'?2025:2026;
  assert.equal(composedMandatePreparation(r,year(r,y)),undefined);assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
});
test('long-term mandate UI describes full base and no proportional reduction',async()=>{
  const r=get(longTermCareer()),view=await renderPreview(r);assert.match(previewText(view),/tartós megbízás közölt alapját teljes nyugdíjalapnak/);assert.match(previewText(view),/elismert kereseti napjait nem arányosítjuk/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2026: megbízás feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(previewFind(view.replacement,n=>n.className==='pdf-estimate-comparison'));assert.match(previewText(view.replacement),/Tartós megbízás:/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('long-term mandate with partially overlapping wage periods uses the unique paid-day union',()=>{
  const l=longTermCareer({concurrent:true,from:'2026-02-01',to:'2026-02-28'}),w=l.earnings.at(-1),i=l.insurance.at(-1);
  Object.assign(w,{start:'2026-02-15',end:'2026-03-31',regular:700000});Object.assign(i,{start:w.start,end:w.end,recognisedDays:45});resetComposedService(l);
  const s=l.serviceStatements[0],n=s.years*365+s.days-14;Object.assign(s,{years:Math.floor(n/365),days:n%365});
  const r=get(l),c=composedMandatePreparation(r,year(r,2026));assert.ok(c);assert.equal(c.row.days,59);assert.equal(c.trace.longTerm[0].additionalDays,14);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,p.input.serviceDays);
});
test('long-term mandates do not silently accept contradictory concurrent service totals',()=>{
  const l=longTermCareer({concurrent:true});resetComposedService(l);const r=get(l);
  assert.equal(composedMandatePreparation(r,year(r,2026)),undefined);
});
test('long-term mandate rejects a second overlapping mandate envelope',()=>{
  const l=longTermCareer(),m={...l.earnings.at(-1),serial:903};l.earnings.push(m);l.insurance.push(insurance(m,{category:m.category}));
  const r=get(l);assert.equal(composedMandatePreparation(r,year(r,2026)),undefined);
});
test('long-term mandate netting uses the included reported base once',()=>{
  const r=get(longTermCareer({base:120000})),c=composedMandatePreparation(r,year(r,2026)),result=estimatePdfComparison(r,accepted(r,...c.scopes));
  assert.equal(result.status,'calculated');
  for(const a of [result.result.simplified,result.result.detailed.calculation]) {
    const n=a.annual.find(x=>x.year===2026);assert.equal(n.eligibleGross,120000);assert.equal(n.regularAfterContributions,97800);
  }
});

// Phase 249: general uncapped EKHO components, not applicant histories.
for(const y of [2013,2014,2015,2016,2017,2018,2019,2020,2021])test(`composed EKHO ${y}: scoped preparation and one annual netting`,()=>{
  const r=get(ekhoCareer(y)),c=composedEkhoPreparation(r,year(r,y));assert.ok(c);
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);assert.equal(p.input.serviceDays,7305);
  assert.deepEqual(year(p,y).row,{year:y,regular:4210000,bonus:0,exempt:0,days:days(`${y}-01-01`,`${y}-12-31`),assumedEkhoBase:1000000});
  assert.ok(p.assumptions.includes('confirmed-composed-ekho-scenario'));
  assert.equal(c.trace.monetaryCells.length,2*monetaryFields.length);
  assert.equal(c.trace.monetaryCells.find(c=>c.source.serial===90&&c.source.field==='contributionBase').value,1000000);
  assert.equal(c.trace.monetaryCells.find(c=>c.source.serial===90&&c.source.field==='paidPensionContribution').role,'corroborating');
  assert.equal(netEarnings(c.row).assumedEkhoContribution.afterContributions,576450);
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).composedEkhoAvailable,true);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  const comparison=estimatePdfComparison(r,accepted(r,...c.scopes));assert.equal(comparison.status,'calculated');
  assert.equal(comparison.result.detailed.calculation.annual.find(a=>a.year===y).net,netEarnings(c.row).net);
  if(y>=2015)assertRetiredEkhoAcceptance(r,y);
});
test('new EKHO case requires exact scopes and does not accept a legacy year or stale token',()=>{
  const r=get(ekhoCareer(2013)),c=composedEkhoPreparation(r,year(r,2013));assert.ok(c);
  assert.equal(prepareSimplifiedPdf(r,[2013]).status,'unavailable');
  for(const scope of [{...c.scopes[0],rule:'ekho'},{...c.scopes[0],sources:c.scopes[0].sources.slice(1)}])assert.equal(prepareSimplifiedPdf(r,accepted(r,scope)).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(get(ekhoCareer(2013)),accepted(r,...c.scopes)).status,'unavailable');
  assert.throws(()=>privateMakFill(r,accepted(r,...c.scopes)),/EKHO scenario not representable/);
});
test('modern composed EKHO requires separately scoped wage floor fallback',()=>{
  const r=get(ekhoCareer(2021)),c=composedEkhoPreparation(r,year(r,2021));assert.ok(c);
  assert.deepEqual(c.scopes.map(s=>s.rule),['composed-ekho-netting','composed-ekho-ordinary-floor']);
  for(const s of c.scopes)assert.equal(prepareSimplifiedPdf(r,accepted(r,s)).status,'unavailable');
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.ok(p.assumptions.includes('confirmed-ekho-ordinary-floor'));
});
test('composed EKHO spans multiple adjacent ordinary jobs and aggregates distinct original bases before rounding',()=>{
  const l=ekhoCareer(2014),w=l.earnings.find(r=>r.start==='2014-01-01'),i=l.insurance.find(r=>r.start===w.start);
  Object.assign(w,{end:'2014-06-30',regular:1800000,bonus:10000});Object.assign(i,{end:w.end,recognisedDays:181});
  const w2={...w,serial:91,start:'2014-07-01',end:'2014-12-31',bonus:20000};l.earnings.push(w2);l.insurance.push(insurance(w2));
  const e=l.earnings.find(r=>r.category==='ekho');Object.assign(e,{contributionBase:1000001,paidPensionContribution:39000});
  l.earnings.push({...e,serial:92,start:'2014-04-01',end:'2014-11-30',contributionBase:200001,paidPensionContribution:30000});
  const r=get(l),c=composedEkhoPreparation(r,year(r,2014));assert.ok(c);
  assert.deepEqual(c.row,{year:2014,regular:4332001,bonus:30000,exempt:0,days:365,assumedEkhoBase:1200002});
  assert.equal(c.trace.records,2);assert.equal(c.trace.monetaryCells.length,4*monetaryFields.length);
});
test('composed EKHO keeps exact ordinary leave out of divisor even with a confirmed spanning envelope',()=>{
  const l=ekhoCareer(2013),w=l.earnings.find(r=>r.start==='2013-01-01'),i=l.insurance.find(r=>r.start===w.start);
  i.recognisedDays-=4;const a=wage(2013,{serial:91,category:'unpaid',unpaidLeave:true,start:'2013-01-05',end:'2013-01-08',regular:null,unpaidDays:4});l.earnings.push(a);resetComposedService(l);
  const r=get(l),c=composedEkhoPreparation(r,year(r,2013));assert.ok(c,JSON.stringify(year(r,2013).issues));assert.equal(c.row.days,361);
  l.earnings.find(r=>r.category==='ekho').start='2013-01-01';const q=get(l),d=composedEkhoPreparation(q,year(q,2013));assert.ok(d);assert.deepEqual(d.row,c.row);assert.ok(d.scopes.some(s=>s.rule==='special-payment-absence-envelope'));assert.equal(year(prepareSimplifiedPdf(q,accepted(q,...d.scopes.filter(s=>s.rule!=='special-payment-absence-envelope'))),2013).status,'unavailable');
});
for(const [name,mutate] of [
  ['lower rate',l=>l.earnings.at(-1).paidPensionContribution=95000],
  ['missing explicit label',l=>l.earnings.at(-1).ekhoEvidence=false],
  ['duplicate base with different corroboration',l=>l.earnings.push({...l.earnings.at(-1),serial:91,paidPensionContribution:150000})],
  ['mixed monetary fields',l=>l.earnings.at(-1).regular=1],
  ['extra insurance',l=>l.insurance.push(insurance(l.earnings.at(-1),{category:'ekho',ekhoEvidence:true}))],
  ['unresolved reduced ordinary service',l=>l.earnings.find(r=>r.start==='2014-01-01').regular=10000],
  ['cross-year envelope',l=>l.earnings.at(-1).end='2015-01-01'],
  ['other special regime',l=>l.earnings.at(-1).casualEmploymentEvidence=true],
  ['uncovered EKHO days',l=>{const w=l.earnings.find(r=>r.start==='2014-01-01'),i=l.insurance.find(r=>r.start===w.start);w.end=i.end='2014-06-30';i.recognisedDays=181;resetComposedService(l);}],
])test(`composed EKHO rejects ${name}`,()=>{
  const l=ekhoCareer(2014);mutate(l);const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2014)),undefined);
});
for(const y of [2007])test(`composed EKHO rejects ${y} with the later 3.9% ratio`,()=>{
  const r=get(ekhoCareer(y));assert.equal(composedEkhoPreparation(r,year(r,y)),undefined);
});
test('new EKHO UI offers scoped action for a previously unsupported year',async()=>{
  const r=get(ekhoCareer(2014)),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2014: EKHO feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(view.replacement);assert.match(previewText(view.replacement),/EKHO \(feltételes\)/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('EKHO component accounts for original base and small exact rounded corroboration without transforming cells',()=>{
  const r=wage(2016,{serial:90,category:'ekho',ekhoEvidence:true,regular:null,contributionBase:10003,paidPensionContribution:1500});
  const c=ekhoMonetaryComponent(r);assert.ok(c);const ledger=accountMonetaryCells([r],c);
  assert.equal(ledger.status,'complete');assert.equal(ledger.totals.regular,10003);assert.equal(ledger.totals.deduction,0);
  assert.equal(ekhoMonetaryComponent({...r,paidPensionContribution:1501}),undefined);
});
test('composed EKHO supports a partial ordinary year without manufacturing gap days',()=>{
  const l=ekhoCareer(2014),w=l.earnings.find(r=>r.start==='2014-01-01'),i=l.insurance.find(r=>r.start===w.start),e=l.earnings.at(-1);
  Object.assign(w,{end:'2014-06-30',regular:1800000});Object.assign(i,{end:w.end,recognisedDays:181});e.end='2014-05-31';resetComposedService(l);
  const r=get(l),c=composedEkhoPreparation(r,year(r,2014));assert.ok(c);assert.equal(c.row.days,181);assert.equal(c.row.regular,2410000);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,p.input.serviceDays);
});

// Phase 250: later uncapped years, retaining the conditional netting hypothesis.
function modernEkhoCareer(y) {
  if(y!==2026)return ekhoCareer(y);
  const l=career(),w=wage(y,{end:'2026-09-30',regular:3600000,paidPensionContribution:666000});
  l.earnings.push(w,wage(y,{serial:90,category:'ekho',ekhoEvidence:true,start:'2026-02-01',end:'2026-09-30',regular:null,contributionBase:1000000,paidPensionContribution:39000}));
  l.insurance.push(insurance(w));l.serviceStatements[0].end=w.end;resetComposedService(l);
  return l;
}
for(const y of [2022,2023,2024,2025,2026])for(const paid of [39000,150000])test(`modern EKHO ${y}: corroboration ${paid}, scoped preparation and netting`,()=>{
  const l=modernEkhoCareer(y);l.earnings.at(-1).paidPensionContribution=paid;
  const r=get(l),c=composedEkhoPreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(r,[y]).status,'unavailable');
  assert.deepEqual(c.scopes.map(s=>s.rule),['composed-ekho-netting','composed-ekho-ordinary-floor']);
  for(const scope of c.scopes)assert.equal(prepareSimplifiedPdf(r,accepted(r,scope)).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);assert.equal(p.input.serviceDays,7305+(y===2026?273:0));
  assert.deepEqual(c.row,{year:y,regular:4210000,bonus:0,exempt:0,days:y===2026?273:days(`${y}-01-01`,`${y}-12-31`),assumedEkhoBase:1000000});
  const n=netEarnings(c.row);assert.equal(n.regularAfterContributions,3510450);assert.equal(n.assumedEkhoContribution.afterContributions,576450);
  assert.equal(n.net,2983882);assert.equal(c.trace.monetaryCells.length,2*monetaryFields.length);
  const comparison=estimatePdfComparison(r,a);assert.equal(comparison.status,'calculated');
  assert.equal(comparison.result.detailed.calculation.annual.find(x=>x.year===y).net,n.net);
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).composedEkhoAvailable,true);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,a),/EKHO scenario not representable/);
});
test('2022 payer-side change does not split personal pension netting or add earning days',()=>{
  const l=modernEkhoCareer(2022),e=l.earnings.at(-1);Object.assign(e,{end:'2022-08-31',contributionBase:600000,paidPensionContribution:23400});
  l.earnings.push({...e,serial:91,start:'2022-09-01',end:'2022-12-31',contributionBase:400000,paidPensionContribution:60000});
  const r=get(l),c=composedEkhoPreparation(r,year(r,2022));assert.ok(c);assert.equal(c.trace.records,2);assert.equal(c.trace.originalBase,1000000);assert.equal(c.row.days,365);assert.equal(netEarnings(c.row).net,2983882);
});
test('2024 EKHO across adjacent jobs uses one aggregate and 366 wage days',()=>{
  const l=modernEkhoCareer(2024),w=l.earnings.find(r=>r.start==='2024-01-01'),i=l.insurance.find(r=>r.start===w.start);
  Object.assign(w,{end:'2024-06-30',regular:1800000,bonus:10000});Object.assign(i,{end:w.end,recognisedDays:182});
  const w2={...w,serial:91,start:'2024-07-01',end:'2024-12-31',bonus:20000};l.earnings.push(w2);l.insurance.push(insurance(w2));
  const r=get(l),c=composedEkhoPreparation(r,year(r,2024));assert.ok(c);assert.equal(c.row.days,366);assert.equal(c.row.bonus,30000);assert.equal(c.row.regular,4210000);
});
for(const [name,mutate] of [
  ['lower rate',l=>l.earnings.at(-1).paidPensionContribution=95000],
  ['missing contribution',l=>l.earnings.at(-1).paidPensionContribution=null],
  ['duplicate',l=>l.earnings.push({...l.earnings.at(-1),serial:91})],
  ['mixed earnings fields',l=>l.earnings.at(-1).regular=1],
  ['separate EKHO insurance',l=>l.insurance.push(insurance(l.earnings.at(-1),{category:'ekho',ekhoEvidence:true}))],
  ['long-term mandate',l=>{const w=wage(2026,{serial:92,category:'long-term-mandate',start:'2026-02-01',end:'2026-02-28',regular:null,contributionBase:96840,paidPensionContribution:17915});l.earnings.push(w);l.insurance.push(insurance(w,{category:w.category}));}],
  ['below ordinary minimum',l=>l.earnings.find(r=>r.start==='2026-01-01').regular=10000],
  ['uncovered days',l=>l.earnings.at(-1).end='2026-10-01'],
  ['record at award',l=>l.earnings.at(-1).end='2026-12-01'],
  ['cross-year envelope',l=>l.earnings.at(-1).end='2027-01-01'],
])test(`modern EKHO rejects ${name}`,()=>{
  const l=modernEkhoCareer(2026);mutate(l);const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2026)),undefined);assert.equal(year(prepareSimplifiedPdf(r,[2026]),2026).status,'unavailable');
});
test('modern EKHO UI offers scoped action for 2026 partial year',async()=>{
  const r=get(modernEkhoCareer(2026)),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2026: EKHO feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(view.replacement);assert.match(previewText(view.replacement),/EKHO \(feltételes\)/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});


// Phase 251: capped original-base screens, not historical cap allocation.
for(const [y,limit] of [[2008,19500],[2009,20400],[2010,20420],[2011,21000],[2012,21700]])test(`capped EKHO ${y}: original base, scoped acceptance and shared netting`,()=>{
  const r=get(ekhoCareer(y)),c=composedEkhoPreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  const d=days(`${y}-01-01`,`${y}-12-31`);
  assert.deepEqual(c.row,{year:y,regular:4210000,bonus:0,exempt:0,days:d,assumedEkhoBase:1000000,capAlreadyApplied:true});
  assert.equal(c.trace.historicalCeiling,limit*d);assert.equal(c.trace.monetaryCells.length,2*monetaryFields.length);
  assert.deepEqual(c.scopes.map(s=>s.rule),['composed-ekho-netting','composed-ekho-historical-ceiling']);
  assert.equal(prepareSimplifiedPdf(r).status,'unavailable');assert.equal(prepareSimplifiedPdf(r,[y]).status,'unavailable');
  for(const scope of c.scopes)assert.equal(prepareSimplifiedPdf(r,accepted(r,scope)).status,'unavailable');
  const acceptance=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,acceptance);assert.equal(p.status,'prepared');
  assert.ok(p.assumptions.includes('confirmed-ekho-historical-ceiling'));assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  const n=netEarnings(c.row);assert.equal(n.assumedEkhoContribution.afterContributions,576450);assert.equal(n.ceiling,limit*d);
  assert.equal(n.regularAfterContributions,([2011,2012].includes(y)?(y===2011?2970000:2934000):2988000)+576450);
  const result=estimatePdfComparison(r,acceptance);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.calculation.annual.find(a=>a.year===y).net,n.net);
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).composedEkhoAvailable,true);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,acceptance),/EKHO scenario not representable/);
});
test('capped EKHO accepts the exact original-base annual ceiling and refuses one forint more',()=>{
  const l=ekhoCareer(2008),w=l.earnings.find(r=>r.start==='2008-01-01');w.regular=19500*366-1000000;
  const r=get(l),c=composedEkhoPreparation(r,year(r,2008));assert.ok(c);assert.equal(c.trace.historicalCeiling,7137000);
  w.bonus=1;const bad=get(l);assert.equal(composedEkhoPreparation(bad,year(bad,2008)),undefined);
  assert.throws(()=>netEarnings({...c.row,bonus:1}),RangeError);
  assert.throws(()=>netEarnings({...c.row,capAlreadyApplied:undefined}),RangeError);
  assert.throws(()=>netEarnings({...c.row,year:2005}),RangeError);
});
test('capped EKHO checks original period base at the exact daily ceiling',()=>{
  const l=ekhoCareer(2009),e=l.earnings.at(-1);Object.assign(e,{start:'2009-02-01',end:'2009-02-28',contributionBase:20400*28,paidPensionContribution:22277});
  const r=get(l);assert.ok(composedEkhoPreparation(r,year(r,2009)));
  e.contributionBase++;const bad=get(l);assert.equal(composedEkhoPreparation(bad,year(bad,2009)),undefined);
});
test('capped EKHO rejects an overloaded nested payment window even when the annual and total union cap fit',()=>{
  const l=ekhoCareer(2010),e=l.earnings.at(-1);Object.assign(e,{start:'2010-02-01',end:'2010-02-10',contributionBase:150000,paidPensionContribution:5850});
  l.earnings.push({...e,serial:91,contributionBase:160000,paidPensionContribution:24000},{...e,serial:92,start:'2010-02-01',end:'2010-09-30',contributionBase:1000000,paidPensionContribution:39000});
  const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2010)),undefined);
});
test('capped EKHO composes distinct disjoint wages, bonus and payments spanning adjacent jobs',()=>{
  const l=ekhoCareer(2010),w=l.earnings.find(r=>r.start==='2010-01-01'),i=l.insurance.find(r=>r.start===w.start);
  Object.assign(w,{end:'2010-06-30',regular:1800000,bonus:10000});Object.assign(i,{end:w.end,recognisedDays:181});
  const w2={...w,serial:91,start:'2010-07-01',end:'2010-12-31',bonus:20000};l.earnings.push(w2);l.insurance.push(insurance(w2));
  const e=l.earnings.at(-2);l.earnings.push({...e,serial:92,start:'2010-04-01',end:'2010-11-30',contributionBase:200001,paidPensionContribution:30000});
  const r=get(l),c=composedEkhoPreparation(r,year(r,2010));assert.ok(c,JSON.stringify(year(r,2010).issues));assert.equal(c.row.days,365);assert.equal(c.row.regular,4332001);assert.equal(c.row.bonus,30000);
});
test('capped EKHO reconciles exact leave and reduces annual ceiling without placing EKHO on absent days',()=>{
  const l=ekhoCareer(2012),i=l.insurance.find(r=>r.start==='2012-01-01');i.recognisedDays-=4;
  l.earnings.push(wage(2012,{serial:91,category:'unpaid',unpaidLeave:true,start:'2012-01-05',end:'2012-01-08',regular:null,unpaidDays:4}));resetComposedService(l);
  const r=get(l),c=composedEkhoPreparation(r,year(r,2012));assert.ok(c,JSON.stringify(year(r,2012).issues));assert.equal(c.row.days,362);assert.equal(c.trace.historicalCeiling,362*21700);
  l.earnings.find(r=>r.category==='ekho').start='2012-01-01';const q=get(l),d=composedEkhoPreparation(q,year(q,2012));assert.ok(d);assert.deepEqual(d.row,c.row);assert.ok(d.scopes.some(s=>s.rule==='special-payment-absence-envelope'));assert.equal(year(prepareSimplifiedPdf(q,accepted(q,...d.scopes.filter(s=>s.rule!=='special-payment-absence-envelope'))),2012).status,'unavailable');
});
for(const [name,paid,base] of [['private pension share',38000,1000000],['private state share',1000,1000000],['reduced cap rate',111000,1000000],['foreign rate',95000,1000000],['ambiguous rounded rate',4,100]])test(`capped EKHO rejects ${name}`,()=>{
  const l=ekhoCareer(2008);Object.assign(l.earnings.at(-1),{contributionBase:base,paidPensionContribution:paid});const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2008)),undefined);
});
test('capped EKHO 2010 accepts full-rate reporting across the November private-fund allocation change without inferring membership',()=>{
  const l=ekhoCareer(2010),e=l.earnings.at(-1);Object.assign(e,{start:'2010-10-01',end:'2010-11-30',contributionBase:1000000,paidPensionContribution:150000});
  const r=get(l),c=composedEkhoPreparation(r,year(r,2010));assert.ok(c);assert.equal(c.trace.gross,610000);
  assert.equal(netEarnings(c.row).assumedEkhoContribution.afterContributions,576450);
  const probe=blockedYearProbe(r).years.find(y=>y.year===2010);assert.ok(probe.composedEkhoAvailable);
  e.paidPensionContribution=38000;const bad=get(l);assert.equal(composedEkhoPreparation(bad,year(bad,2010)),undefined);
});
test('capped EKHO uses a partial ordinary year rather than the full calendar ceiling',()=>{
  const l=ekhoCareer(2009),w=l.earnings.find(r=>r.start==='2009-01-01'),i=l.insurance.find(r=>r.start===w.start),e=l.earnings.at(-1);
  Object.assign(w,{end:'2009-06-30',regular:1800000});Object.assign(i,{end:w.end,recognisedDays:181});e.end='2009-05-31';resetComposedService(l);
  const r=get(l),c=composedEkhoPreparation(r,year(r,2009));assert.ok(c);assert.equal(c.row.days,181);assert.equal(c.trace.historicalCeiling,181*20400);
  w.regular=3000000;const bad=get(l);assert.equal(composedEkhoPreparation(bad,year(bad,2009)),undefined);
});
test('capped EKHO UI exposes the historical assumption before acceptance',async()=>{
  const r=get(ekhoCareer(2008)),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2008: EKHO feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/magánnyugdíjpénztári megoszlás/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(view.replacement);assert.match(previewText(view.replacement),/Közös járulékplafon:/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 252: original full-rate EKHO regime, distinct statutory cap fraction.
for(const [y,limit,wageNet] of [[2006,17330,3088800],[2007,18490,2988000]])test(`original EKHO ${y}: 50% conversion, scoped cap, provisional 4% netting`,()=>{
  const l=ekhoCareer(y);l.earnings.at(-1).paidPensionContribution=40000;
  const r=get(l),c=composedEkhoPreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.deepEqual(c.row,{year:y,regular:4100000,bonus:0,exempt:0,days:365,assumedEkhoBase:1000000,capAlreadyApplied:true});
  assert.equal(c.trace.historicalCeiling,limit*365);assert.equal(c.trace.afterContributions,480000);
  assert.deepEqual(c.scopes.map(s=>s.rule),['composed-ekho-netting','composed-ekho-historical-ceiling']);
  assert.equal(prepareSimplifiedPdf(r,[y]).status,'unavailable');
  for(const scope of c.scopes)assert.equal(prepareSimplifiedPdf(r,accepted(r,scope)).status,'unavailable');
  const acceptance=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,acceptance);assert.equal(p.status,'prepared');
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);assert.equal(p.input.serviceDays,7305);
  const n=netEarnings(c.row);assert.deepEqual(n.assumedEkhoContribution,{originalBase:1000000,gross:500000,rate:4,afterContributions:480000,contributions:20000});
  assert.equal(n.regularAfterContributions,wageNet+480000);
  const result=estimatePdfComparison(r,acceptance);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.calculation.annual.find(a=>a.year===y).net,n.net);
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).composedEkhoAvailable,true);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,acceptance),/EKHO scenario not representable/);
});
test('original EKHO cap uses half the original base, unlike 2008, including odd-forint excess',()=>{
  const l=ekhoCareer(2007),w=l.earnings.find(r=>r.start==='2007-01-01'),e=l.earnings.at(-1);
  w.regular=18490*365-500000;e.paidPensionContribution=150000;
  const r=get(l),c=composedEkhoPreparation(r,year(r,2007));assert.ok(c);assert.equal(c.row.regular,6748850);
  assert.ok(netEarnings(c.row));assert.throws(()=>netEarnings({...c.row,bonus:1}),RangeError);
  assert.throws(()=>netEarnings({...c.row,capAlreadyApplied:undefined}),RangeError);
  e.contributionBase++;const bad=get(l);assert.equal(composedEkhoPreparation(bad,year(bad,2007)),undefined);
});
test('original EKHO retains conservative half-base envelope and grouped-payment screens',()=>{
  const l=ekhoCareer(2006),e=l.earnings.at(-1);Object.assign(e,{start:'2006-02-01',end:'2006-02-10',contributionBase:346600,paidPensionContribution:51990});
  const r=get(l);assert.ok(composedEkhoPreparation(r,year(r,2006)));
  l.earnings.push({...e,serial:91,contributionBase:10000,paidPensionContribution:1500});
  const bad=get(l);assert.equal(composedEkhoPreparation(bad,year(bad,2006)),undefined);
});
for(const paid of [1000,39000,110000,111000,55000])test(`original EKHO rejects alternative reported contribution ${paid}`,()=>{
  const l=ekhoCareer(2007);l.earnings.at(-1).paidPensionContribution=paid;const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2007)),undefined);
});
test('original EKHO aggregates odd original bases once and supports successive wages',()=>{
  const l=ekhoCareer(2007),w=l.earnings.find(r=>r.start==='2007-01-01'),i=l.insurance.find(r=>r.start===w.start),e=l.earnings.at(-1);
  Object.assign(w,{end:'2007-06-30',regular:1800000,bonus:10000});Object.assign(i,{end:w.end,recognisedDays:181});
  const w2={...w,serial:91,start:'2007-07-01',end:'2007-12-31',bonus:20000};l.earnings.push(w2);l.insurance.push(insurance(w2));
  Object.assign(e,{contributionBase:1000001,paidPensionContribution:40000});l.earnings.push({...e,serial:92,start:'2007-04-01',end:'2007-11-30',contributionBase:200001,paidPensionContribution:30000});
  const r=get(l),c=composedEkhoPreparation(r,year(r,2007));assert.ok(c);assert.equal(c.row.regular,4200001);assert.equal(c.row.bonus,30000);assert.equal(c.trace.gross,600001);assert.equal(c.row.days,365);
});
test('EKHO component rejects pre-2006 and the original 4% ratio from 2008',()=>{
  for(const y of [2005,2008])assert.equal(ekhoMonetaryComponent(wage(y,{category:'ekho',ekhoEvidence:true,regular:null,contributionBase:1000000,paidPensionContribution:40000})),undefined);
});
test('original EKHO UI identifies the 50% conversion and provisional 4% before acceptance',async()=>{
  const l=ekhoCareer(2007);l.earnings.at(-1).paidPensionContribution=40000;const r=get(l),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2007: EKHO feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/50%-át számítjuk be, feltételezett 4%-os/);assert.match(previewText(view),/közölt eredeti alap felét/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(view.replacement);assert.match(previewText(view.replacement),/az eredeti EKHO-alap 50%-ával/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 253: explicit, disjoint, fully recognised EKHO periods, never infer days from money.
function independentEkhoCareer(y=2021) {
  const l=modernEkhoCareer(y),w=l.earnings.find(r=>r.start===`${y}-01-01`),i=l.insurance.find(r=>r.start===w.start),e=l.earnings.at(-1);
  Object.assign(w,{end:`${y}-06-30`,regular:2400000});Object.assign(i,{end:w.end,recognisedDays:days(w.start,w.end)});
  const base=y===2026?1200000:1000000;
  Object.assign(e,{start:`${y}-07-01`,end:`${y}-08-31`,contributionBase:base,paidPensionContribution:base*0.15});
  l.insurance.push(insurance(e,{category:'ekho',ekhoEvidence:true}));resetComposedService(l);
  return l;
}
for(const y of [2006,2007,2008,2012,2013,2020,2021,2024,2026])test(`independent EKHO ${y}: matched insurance adds paid days, not service beyond recognition`,()=>{
  const l=independentEkhoCareer(y),r=get(l),c=composedEkhoPreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(c.row.days,days(`${y}-01-01`,`${y}-08-31`));assert.equal(c.trace.independentService[0].days,62);
  assert.equal(c.trace.independentService[0].screenGross,y<=2007?500000:y===2026?732000:610000);
  assert.equal(c.row.regular,2400000+c.trace.gross);assert.equal(c.trace.monetaryCells.length,2*monetaryFields.length);
  if(y<=2012)assert.equal(c.trace.historicalCeiling,c.row.days*({2006:17330,2007:18490,2008:19500,2012:21700}[y]));
  const scope=c.scopes.find(s=>s.rule==='composed-ekho-independent-service');assert.deepEqual(scope.sources,[{table:'insurance',page:1,serial:90},{table:'earnings',page:2,serial:90}]);
  assert.equal(prepareSimplifiedPdf(r,[y]).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope),{...scope,sources:scope.sources.slice(1)})).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.ok(p.assumptions.includes('confirmed-ekho-independent-service'));
  assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  const result=estimatePdfComparison(r,a);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.calculation.annual.find(x=>x.year===y).net,netEarnings(c.row).net);
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).composedEkhoAvailable,true);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a),/EKHO scenario not representable/);
});
test('independent EKHO can coexist with concurrent EKHO, and a gap is never counted',()=>{
  const l=independentEkhoCareer(2021),e=l.earnings.at(-1);e.start='2021-08-01';Object.assign(l.insurance.at(-1),{start:e.start,recognisedDays:31});
  l.earnings.push({...e,serial:91,start:'2021-02-01',end:'2021-03-31',contributionBase:200000,paidPensionContribution:7800});resetComposedService(l);
  const r=get(l),c=composedEkhoPreparation(r,year(r,2021));assert.ok(c);assert.equal(c.row.days,181+31);assert.equal(c.trace.originalBase,1200000);assert.equal(c.trace.independentService[0].days,31);
});
for(const [name,mutate] of [
  ['no insurance',l=>l.insurance.pop()],
  ['partial recognition',l=>l.insurance.at(-1).recognisedDays--],
  ['no explicit insurance label',l=>delete l.insurance.at(-1).ekhoEvidence],
  ['mismatched dates',l=>{l.insurance.at(-1).start='2021-07-02';l.insurance.at(-1).recognisedDays--;}],
  ['low converted gross',l=>Object.assign(l.earnings.at(-1),{contributionBase:200000,paidPensionContribution:30000})],
  ['competing payment',l=>l.earnings.push({...l.earnings.at(-1),serial:91,start:'2021-07-15',contributionBase:100000,paidPensionContribution:15000})],
  ['absence',l=>l.earnings.at(-1).unpaidLeave=true],
  ['reduced rate',l=>l.earnings.at(-1).paidPensionContribution=95000],
  ['overlapping insurance',l=>{l.insurance.at(-1).start='2021-06-01';l.insurance.at(-1).recognisedDays=92;l.earnings.at(-1).start='2021-06-01';}],
  ['unmatched insurance',l=>l.insurance.push({...l.insurance.at(-1),serial:91,start:'2021-10-01',end:'2021-10-31',recognisedDays:31})],
  ['EKHO only year',l=>{l.earnings=l.earnings.filter(r=>r.start!=='2021-01-01');l.insurance=l.insurance.filter(r=>r.start!=='2021-01-01');}],
])test(`independent EKHO rejects ${name}`,()=>{
  const l=independentEkhoCareer();mutate(l);resetComposedService(l);const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2021)),undefined);assert.equal(year(prepareSimplifiedPdf(r,[2021]),2021).status,'unavailable');
});
test('independent EKHO screens converted gross rather than original base or rounded days',()=>{
  const l=independentEkhoCareer(2021),e=l.earnings.at(-1);
  // Two months at 167,400: ceil(334800 / .61) = 548853.
  Object.assign(e,{contributionBase:548853,paidPensionContribution:82328});
  const r=get(l),c=composedEkhoPreparation(r,year(r,2021));assert.ok(c);assert.equal(c.trace.independentService[0].minimumWageTotal,334800);
  e.contributionBase--;const bad=get(l);assert.equal(composedEkhoPreparation(bad,year(bad,2021)),undefined);
});
test('independent EKHO partial month uses daily minimum without counting the intervening gap',()=>{
  const l=independentEkhoCareer(2021),e=l.earnings.at(-1),i=l.insurance.at(-1);Object.assign(e,{start:'2021-08-21',end:'2021-08-30',contributionBase:100000,paidPensionContribution:15000});Object.assign(i,{start:e.start,end:e.end,recognisedDays:10});resetComposedService(l);
  const r=get(l),c=composedEkhoPreparation(r,year(r,2021));assert.ok(c);assert.equal(c.row.days,191);assert.equal(c.trace.independentService[0].minimumWageTotal,55800);
});
test('independent EKHO exposes the new assumption and additional divisor days in the preview',async()=>{
  const r=get(independentEkhoCareer()),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2021: EKHO feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/teljes összegszámítási szolgálati időt feltételezünk/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(view.replacement);assert.match(previewText(view.replacement),/Ebből 62 nap külön EKHO-időszak/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 254: distinct fully paid wage/EKHO insurance; union only after
// relationship-level evidence, never from aggregate reporting geometry alone.
function resetEkhoUniqueService(l) {
  const union=new Set();
  for(const i of l.insurance)for(let d=Date.parse(i.start);d<=Date.parse(i.end);d+=86400000)union.add(d);
  const n=union.size;Object.assign(l.serviceStatements[0],{years:Math.floor(n/365),days:n%365});
}
function recognisedOverlappingEkhoCareer(y=2021) {
  const l=independentEkhoCareer(y),e=l.earnings.at(-1),i=l.insurance.at(-1);
  e.start=i.start=`${y}-06-01`;i.recognisedDays=days(i.start,i.end);
  if(y>=2024) {e.contributionBase=1800000;e.paidPensionContribution=270000;}
  resetEkhoUniqueService(l);return l;
}
for(const y of [2006,2007,2008,2012,2013,2020,2021,2024,2026])test(`partially overlapping EKHO ${y}: unique paid union and scoped acceptance`,()=>{
  const l=recognisedOverlappingEkhoCareer(y),r=get(l),entry=year(r,y),c=composedEkhoPreparation(r,entry);
  assert.ok(c,JSON.stringify({issues:entry.issues,service:r.serviceIssues}));
  assert.equal(c.row.days,days(`${y}-01-01`,`${y}-08-31`));
  assert.equal(c.trace.independentService[0].days,92);assert.equal(c.trace.independentService[0].overlapDays,30);assert.equal(c.trace.independentService[0].additionalDays,62);
  assert.equal(c.row.regular,2400000+c.trace.gross);assert.equal(c.trace.monetaryCells.length,2*monetaryFields.length);
  if(y<=2012)assert.equal(c.trace.historicalCeiling,c.row.days*({2006:17330,2007:18490,2008:19500,2012:21700}[y]));
  const scope=c.scopes.find(s=>s.rule==='composed-ekho-overlap-paid');assert.equal(scope.sources.length,4);
  assert.equal(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared',JSON.stringify(p.blockers));
  assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.ok(p.assumptions.includes('confirmed-ekho-overlap-paid'));
  const result=estimatePdfComparison(r,a);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.calculation.annual.find(x=>x.year===y).net,netEarnings(c.row).net);
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).composedEkhoAvailable,true);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a),/EKHO scenario not representable/);
});
test('recognised EKHO wholly contained in wages adds no divisor days',()=>{
  const l=recognisedOverlappingEkhoCareer(),e=l.earnings.at(-1),i=l.insurance.at(-1);e.start=i.start='2021-02-01';e.end=i.end='2021-03-31';i.recognisedDays=59;resetEkhoUniqueService(l);
  const r=get(l),c=composedEkhoPreparation(r,year(r,2021));assert.ok(c);assert.equal(c.row.days,181);assert.equal(c.trace.independentService[0].additionalDays,0);assert.equal(c.trace.independentService[0].overlapDays,59);
  assert.equal(prepareSimplifiedPdf(r,accepted(r,...c.scopes)).status,'prepared');
});
test('EKHO overlaps two disjoint wages, bridges one gap and does not fill later gaps',()=>{
  const l=recognisedOverlappingEkhoCareer(),w=l.earnings.find(r=>r.start==='2021-01-01'),e=l.earnings.at(-1),w2={...w,serial:91,start:'2021-08-15',end:'2021-09-30',regular:800000};
  l.earnings.push(w2);l.insurance.push(insurance(w2));l.earnings.push({...e,serial:92,start:'2021-11-01',end:'2021-11-30',contributionBase:500000,paidPensionContribution:75000});l.insurance.push(insurance(l.earnings.at(-1),{category:'ekho',ekhoEvidence:true}));resetEkhoUniqueService(l);
  const r=get(l),c=composedEkhoPreparation(r,year(r,2021));assert.ok(c);assert.equal(c.row.days,273+30);assert.equal(c.trace.originalBase,1500000);assert.deepEqual(c.trace.independentService.map(t=>[t.overlapDays,t.additionalDays]),[[47,45],[0,30]]);
});
for(const [name,mutate] of [
  ['summed service',l=>resetComposedService(l)],
  ['partial recognition',l=>l.insurance.at(-1).recognisedDays--],
  ['same-family insurance',l=>{const e={...l.earnings.at(-1),serial:91,start:'2021-08-01',end:'2021-09-30'};l.earnings.push(e);l.insurance.push(insurance(e,{category:'ekho',ekhoEvidence:true}));resetEkhoUniqueService(l);}],
  ['competing earnings',l=>l.earnings.push({...l.earnings.at(-1),serial:91,start:'2021-06-15',end:'2021-06-30',contributionBase:500000,paidPensionContribution:75000})],
  ['overlapping absence',l=>l.earnings.push(wage(2021,{serial:91,category:'unpaid',unpaidLeave:true,start:'2021-06-15',end:'2021-06-15',regular:null,unpaidDays:1}))],
  ['low converted gross',l=>Object.assign(l.earnings.at(-1),{contributionBase:200000,paidPensionContribution:30000})],
  ['unmatched dates',l=>l.earnings.at(-1).start='2021-06-02'],
])test(`overlapping EKHO rejects ${name}`,()=>{
  const l=recognisedOverlappingEkhoCareer();mutate(l);const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2021)),undefined);assert.equal(prepareSimplifiedPdf(r,[2021]).status,'unavailable');
});
test('historical EKHO overlap cannot use double-counted days to pass annual cap',()=>{
  const l=recognisedOverlappingEkhoCareer(2008),w=l.earnings.find(r=>r.start==='2008-01-01');w.regular=4000000;
  const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2008)),undefined); // 5m > 244 * 19,500, but < 274 * 19,500
});
test('overlap UI explicitly distinguishes additional and simultaneous paid days',async()=>{
  const r=get(recognisedOverlappingEkhoCareer()),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2021: EKHO feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/mindkét jogviszonyban keresetet feltételezünk/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(view.replacement);assert.match(previewText(view.replacement),/Ebből 62 nap külön EKHO-időszak/);assert.match(previewText(view.replacement),/30 átfedő nap egyszer számolva/);assert.match(previewText(view.replacement),/egyezik a közölt szolgálati idővel/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 255: compose family monetary components, not their annual rows.
// Each family is optional, with at least two present; all days come from
// fully recognised, paid ordinary employment.
import {composedMixedRegimePreparation} from '../dist/pdf/mixed-regime-composition.js';
function mixedRegimeCareer(y, families=['contractor','casual-employment','ekho']) {
  const l=modernEkhoCareer(y);
  if(!families.includes('ekho'))l.earnings=l.earnings.filter(r=>r.category!=='ekho');
  if(families.includes('contractor'))l.earnings.push(wage(y,{serial:91,category:'contractor',start:`${y}-03-01`,end:`${y}-03-10`,regular:null,contributionBase:250000,paidPensionContribution:25000}));
  if(families.includes('casual-employment')) {
    const base=y>=2023?({2023:13000,2024:15000,2025:24400,2026:27200}[y]):5480;
    l.earnings.push(wage(y,{serial:92,category:'casual-employment',casualEmploymentEvidence:true,start:`${y}-03-01`,end:`${y}-03-02`,regular:null,contributionBase:base,paidPensionContribution:base/10}));
  }
  return l;
}
for(const y of [2013,2019,2020,2021,2024,2026])for(const fs of [['contractor','ekho'],['contractor','casual-employment'],['ekho','casual-employment'],['contractor','ekho','casual-employment']])test(`mixed regimes ${y} ${fs.join('+')}: complete ledger and one annual tax`,()=>{
  const l=mixedRegimeCareer(y,fs),r=get(l),c=composedMixedRegimePreparation(r,year(r,y));
  assert.ok(c,JSON.stringify(year(r,y).issues));
  const {salary,mandateBase,efoBase,ekhoGross,ekhoOriginalBase}=c.trace;
  assert.equal(salary,3600000);assert.equal(c.row.regular,salary+mandateBase+efoBase+ekhoGross);
  assert.equal(mandateBase,fs.includes('contractor')?250000:0);assert.equal(ekhoGross,fs.includes('ekho')?610000:0);
  assert.equal(ekhoOriginalBase,fs.includes('ekho')?1000000:0);
  assert.equal(efoBase,fs.includes('casual-employment')?(y===2024?15000:y===2026?27200:5480):0);
  assert.equal(c.row.days,y===2026?273:days(`${y}-01-01`,`${y}-12-31`));
  assert.equal(c.trace.monetaryCells.length,(fs.length+1)*monetaryFields.length);
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.ok(p.assumptions.includes('confirmed-mixed-regime-scenario'));assert.equal(year(p,y).status,'mixed-regime-scenario');
  const e=estimatePdfComparison(r,a);assert.equal(e.status,'calculated');assert.notEqual(e.result.detailed.status,'unavailable');
  const n=e.result.detailed.calculation.annual.find(x=>x.year===y);
  const m=mandateBase&&y<=2020?mandateBase:0;
  const rate=0.815;
  const expected=Math.round((salary+mandateBase+efoBase-m)*rate)+Math.round(m*.83)+Math.round(ekhoGross*.945);
  assert.equal(n.regularAfterContributions,expected);
  assert.equal(n.net,expected-n.tax);
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).mixedRegimeAvailable,true);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a),/scenario not (representable|independently verified)/);
});
for(const fs of [['contractor','ekho'],['contractor','casual-employment'],['contractor','ekho','casual-employment']])for(const mode of ['H1','H2','split'])test(`2020 mixed regimes ${fs.join('+')} ${mode}: timing scope and rate subtotals`,()=>{
  const l=mixedRegimeCareer(2020,fs),m=l.earnings.find(e=>e.category==='contractor');
  Object.assign(m,mode==='H2'?{start:'2020-07-01',end:'2020-07-10'}:{start:'2020-06-21',end:'2020-06-30'});
  if(mode==='split')l.earnings.push({...m,serial:96,start:'2020-07-01',end:'2020-07-10',contributionBase:100000,paidPensionContribution:10000});
  l.earnings.find(e=>e.category==='employee'&&e.start==='2020-01-01').bonus=10000;
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2020));assert.ok(c,JSON.stringify(year(r,2020).issues));
  const t=c.trace,h1=mode==='H2'?0:250000,h2=mode==='H2'?250000:mode==='split'?100000:0;
  assert.equal(t.oldLawBase,h1);assert.equal(t.mandateBase,h1+h2);assert.equal(t.days,366);assert.equal(c.row.bonus,10000);
  assert.equal(c.row.assumedMandateBase,undefined);
  const timing=c.scopes.find(s=>s.rule==='mixed-regime-2020-timing');assert.ok(timing);
  assert.deepEqual(timing.sources.map(s=>[s.table,s.serial]),mode==='split'?[['earnings',91],['earnings',96]]:[['earnings',91]]);
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==timing))),2020).status,'unavailable');
  const a=accepted(r,...c.scopes),e=estimatePdfComparison(r,a);assert.equal(e.status,'calculated');
  const b=netEarnings(c.row),n=e.result.detailed.calculation.annual.find(x=>x.year===2020);
  assert.equal(b.assumedMandateContribution,undefined);
  assert.equal(b.regularAfterContributions,Math.round((t.salary+t.efoBase+h1+h2)*.815)+Math.round(t.ekhoGross*.945));
  assert.equal(n.regularAfterContributions,Math.round((t.salary+t.efoBase+h2)*.815)+Math.round(h1*.83)+Math.round(t.ekhoGross*.945));
  assert.equal(n.assumedMandateContribution?.gross,h1||undefined);assert.equal(n.assumedMandateContribution?.rate,h1?17:undefined);
  assert.equal(n.bonusAfterContributions,8150);assert.equal(n.net,n.regularAfterContributions+8150-n.tax);
  assert.equal(prepareSimplifiedPdf(r,a).input.amountServiceDays,r.recognisedDays);
  assert.throws(()=>privateMakFill(r,a),/scenario not (representable|independently verified)/);
});
test('2020 EFO plus EKHO does not require a mandate timing scope',()=>{
  const r=get(mixedRegimeCareer(2020,['ekho','casual-employment'])),c=composedMixedRegimePreparation(r,year(r,2020));assert.ok(c);
  assert.equal(c.trace.oldLawBase,undefined);assert.ok(!c.scopes.some(s=>s.rule==='mixed-regime-2020-timing'));
});
for(const additional of [false,true])test(`2020 mixed regimes reject crossing mandate even with separate H1 record: ${additional}`,()=>{
  const l=mixedRegimeCareer(2020),m=l.earnings.find(e=>e.category==='contractor');
  Object.assign(m,{start:'2020-06-30',end:'2020-07-01'});
  if(additional)l.earnings.push({...m,serial:96,start:'2020-04-01',end:'2020-04-10'});
  const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2020)),undefined);assert.equal(year(prepareSimplifiedPdf(r,[2020]),2020).status,'unavailable');
});
test('2020 mixed regime UI describes the timing assumption and split',async()=>{
  const r=get(mixedRegimeCareer(2020)),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2020: vegyes keresetek feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/július 1. előtt 17%, attól kezdve 18,5%/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(view.replacement);assert.match(previewText(view.replacement),/július 1. előtti megbízási alap/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
for(const [name,mutate] of [
  ['unmatched special insurance',l=>l.insurance.push(insurance(l.earnings.at(-1),{category:'casual-employment',casualEmploymentEvidence:true,end:'2021-03-03',recognisedDays:3}))],
  ['partial recognition',l=>l.insurance.find(i=>i.start==='2021-01-01').recognisedDays--],
  ['missing corroboration',l=>l.earnings.at(-1).paidPensionContribution=null],
  ['invalid EFO base',l=>l.earnings.at(-1).contributionBase++],
  ['duplicate EKHO',l=>l.earnings.push({...l.earnings.find(e=>e.category==='ekho'),serial:93})],
  ['duplicate same-window mandate',l=>l.earnings.push({...l.earnings.find(e=>e.category==='contractor'),serial:93})],
  ['ambiguous label',l=>l.earnings.find(e=>e.category==='contractor').ekhoEvidence=true],
  ['duplicate across families',l=>{const m=l.earnings.find(e=>e.category==='contractor'),e=l.earnings.find(e=>e.category==='casual-employment');Object.assign(m,{start:e.start,end:e.end,contributionBase:e.contributionBase});}],
  ['extra benefit',l=>l.earnings.push(wage(2021,{serial:93,category:'benefit',benefitKind:'gyes'}))],
  ['unpaid absence',l=>l.earnings.find(e=>e.start==='2021-01-01').unpaidDays=5],
  ['uncovered earnings',l=>{const w=l.earnings.find(e=>e.start==='2021-01-01');w.end='2021-06-30';Object.assign(l.insurance.find(i=>i.start===w.start),{end:w.end,recognisedDays:181});resetComposedService(l);}],
  ['low wages',l=>l.earnings.find(e=>e.start==='2021-01-01').regular=100000],
])test(`mixed regime rejects ${name}`,()=>{
  const l=mixedRegimeCareer(2021);mutate(l);const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2021)),undefined);assert.equal(year(prepareSimplifiedPdf(r,[2021]),2021).status,'unavailable');
});
test('mixed regimes retain unsupported historical EFO and single-family boundaries',()=>{
  for(const [y,fs] of [[2009,['contractor','casual-employment']],[2010,['contractor','casual-employment']],[2021,['ekho']]]){
    const r=get(mixedRegimeCareer(y,fs));assert.equal(composedMixedRegimePreparation(r,year(r,y)),undefined);
  }
});
test('mixed regime confirmation is bound to the exact original review',()=>{
  const r=get(mixedRegimeCareer(2021)),c=composedMixedRegimePreparation(r,year(r,2021));assert.ok(c);
  const fresh=get(mixedRegimeCareer(2021));assert.equal(year(prepareSimplifiedPdf(fresh,accepted(r,...c.scopes)),2021).status,'unavailable');
});
test('mixed regimes UI offers combined confirmation and displays all amounts',async()=>{
  const r=get(mixedRegimeCareer(2021)),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2021: vegyes keresetek feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(view.replacement);assert.match(previewText(view.replacement),/Feltételes vegyes keresetek/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('mixed regimes compose multiple wage and special records without annualising or rounding each payment',()=>{
  const l=mixedRegimeCareer(2021),w=l.earnings.find(e=>e.start==='2021-01-01'),i=l.insurance.find(e=>e.start===w.start);
  w.end='2021-09-30';w.regular=2700000;i.end=w.end;i.recognisedDays=273;
  const w2=wage(2021,{serial:94,start:'2021-11-01',end:'2021-12-31',regular:900000,bonus:10000,paidPensionContribution:166500});l.earnings.push(w2);l.insurance.push(insurance(w2));
  const e=l.earnings.find(e=>e.category==='ekho');Object.assign(e,{contributionBase:1000001,paidPensionContribution:39000});
  l.earnings.push({...e,serial:95,start:'2021-11-01',end:'2021-11-30',contributionBase:1000001,paidPensionContribution:39000});
  l.earnings.push(wage(2021,{serial:96,category:'contractor',start:'2021-11-01',end:'2021-11-10',regular:null,contributionBase:100000,paidPensionContribution:10000}));
  resetComposedService(l);const r=get(l),c=composedMixedRegimePreparation(r,year(r,2021));assert.ok(c,JSON.stringify(year(r,2021).issues));
  assert.equal(c.trace.ekhoGross,1220001);assert.equal(c.trace.mandateBase,350000);assert.equal(c.row.bonus,10000);assert.equal(c.row.days,334);assert.equal(c.trace.monetaryCells.length,7*monetaryFields.length);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('annual EKHO and mandate subsets cannot consume all ordinary earnings or exceed the regular total',()=>{
  const row={year:2018,regular:610000+250000,bonus:0,exempt:0,days:365,assumedEkhoBase:1000000,assumedMandateBase:250000,assumedMandatePeriod:'2013-2019-composed-standard'};
  assert.throws(()=>netEarnings(row),/Unsupported assumed EKHO scenario/);
  assert.throws(()=>netEarnings({...row,regular:row.regular-1}),/Unsupported assumed EKHO scenario/);
  assert.throws(()=>netEarnings({...row,year:2020,assumedMandatePeriod:'2020-H1-composed-standard'}),/Unsupported assumed EKHO scenario/);
  assert.throws(()=>netEarnings({...row,year:2020,regular:row.regular-1,assumedMandatePeriod:'2020-H1-composed-standard'}),/Unsupported assumed EKHO scenario/);
  assert.throws(()=>netEarnings({...row,year:2020,regular:1000000,assumedMandatePeriod:'2020-H1'}),/Unsupported assumed EKHO scenario/);
  const n=netEarnings({...row,year:2020,regular:1000000,assumedMandatePeriod:'2020-H1-composed-standard'});
  assert.equal(n.regularAfterContributions,Math.round(140000*.815)+207500+576450);
});

// Phase 257: capped cross-family composition (synthetic histories).
import {dailyCeiling as mixedDailyCeiling,employeeRate as mixedEmployeeRate} from '../dist/historical.js';
function historicalMixedCareer(y,fs=['contractor','ekho','casual-employment']) {
  const l=mixedRegimeCareer(y,fs),e=l.earnings.find(e=>e.category==='ekho'),f=l.earnings.find(e=>e.category==='casual-employment');
  if(e&&y<=2007)e.paidPensionContribution=40000;
  if(f)Object.assign(f,{start:`${y}-08-01`,end:`${y}-08-02`});
  return l;
}
for(const y of [2006,2007,2008,2009,2010,2011,2012])for(const fs of y<2010?[['contractor','ekho']]:[['contractor','ekho'],['contractor','casual-employment'],['ekho','casual-employment'],['contractor','ekho','casual-employment']])test(`capped mixed ${y} ${fs.join('+')}: complete ledger and shared ceiling`,()=>{
  const l=historicalMixedCareer(y,fs),r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  const t=c.trace,m=fs.includes('contractor')?250000:0,efo=fs.includes('casual-employment')?5480:0,ekho=fs.includes('ekho')?(y<=2007?500000:610000):0;
  assert.equal(t.salary,3600000);assert.equal(t.mandateBase,m);assert.equal(t.efoBase,efo);assert.equal(t.ekhoGross,ekho);
  assert.equal(c.row.regular,3600000+m+efo+ekho);assert.equal(c.row.assumedEfoOutsideCap,efo||undefined);
  assert.equal(c.row.assumedCappedMixedRegime,true);assert.equal(c.row.capDays,c.row.days);assert.equal(t.historicalCeiling,mixedDailyCeiling(y)*c.row.days);
  assert.equal(t.monetaryCells.length,(fs.length+1)*monetaryFields.length);
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,r.recognisedDays);
  const result=estimatePdfComparison(r,a);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  const b=netEarnings(c.row),n=result.result.detailed.calculation.annual.find(x=>x.year===y),rate=1-mixedEmployeeRate(y)/100,mrate=1-({2006:131,2007:155,2008:155,2009:155,2010:155,2011:160,2012:170}[y])/1000;
  const ekhoAfter=Math.round(ekho*(y<=2007?.96:.945));
  assert.equal(b.regularAfterContributions,Math.round((3600000+m+efo)*rate)+ekhoAfter);
  assert.equal(n.regularAfterContributions,Math.round((3600000+efo)*rate)+Math.round(m*mrate)+ekhoAfter);
  assert.equal(n.net,n.regularAfterContributions-n.tax);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a),/scenario not (representable|independently verified)/);
});
for(const y of [2007,2008,2012])test(`capped mixed ${y}: exact original-base ceiling with bonus and EFO outside cap`,()=>{
  const l=historicalMixedCareer(y,y<2010?['contractor','ekho']:['contractor','ekho','casual-employment']);
  const w=l.earnings.find(e=>e.start===`${y}-01-01`),limit=mixedDailyCeiling(y)*days(w.start,w.end),efo=y>=2010?5480:0;
  w.bonus=10000;w.regular=limit-250000-10000-(y<=2007?500000:1000000);
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(c.trace.historicalCeiling,limit);assert.equal(c.row.assumedEfoOutsideCap,efo||undefined);assert.equal(netEarnings(c.row).ceiling,limit);
  assert.throws(()=>netEarnings({...c.row,regular:c.row.regular+1}),RangeError);
  w.regular++;r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,y)),undefined);
});
for(const [start,end,ok] of [['2010-01-01','2010-01-10',false],['2010-01-10','2010-01-11',false],['2010-01-11','2010-01-20',true]])test(`capped mixed 2010 mandate window ${start}`,()=>{
  const l=historicalMixedCareer(2010),m=l.earnings.find(e=>e.category==='contractor');Object.assign(m,{start,end});const r=get(l);assert.equal(!!composedMixedRegimePreparation(r,year(r,2010)),ok);
});
test('capped mixed 2012 rejects EKHO original-base envelope exceeding its own ceiling',()=>{
  const l=historicalMixedCareer(2012),e=l.earnings.find(e=>e.category==='ekho');Object.assign(e,{start:'2012-02-01',end:'2012-02-01'});const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2012)),undefined);
});
test('capped mixed 2012: annual netting rejects overlapping subsets and legacy combinations',()=>{
  const r=get(historicalMixedCareer(2012)),c=composedMixedRegimePreparation(r,year(r,2012));assert.ok(c);
  const row={...c.row,assumedMandateBase:c.trace.mandateBase,assumedMandatePeriod:'1997-2012-composed-standard'};assert.equal(netEarnings(row).assumedMandateContribution.rate,17);
  for(const invalid of [{assumedCappedMixedRegime:undefined},{assumedCappedMixedRegime:false},{capDays:row.days-1},{capAlreadyApplied:false},{assumedMandateBase:row.regular-row.assumedEfoOutsideCap-c.trace.ekhoGross},{assumedMandatePeriod:'2011-2012-concurrent-standard'},{assumedEfoOutsideCap:5481},{assumedHistoricalRegime:'standard-entrepreneur'},{year:2013}])assert.throws(()=>netEarnings({...row,...invalid}),RangeError);
});
test('capped mixed 2007 UI explains early EKHO conversion and the shared ceiling',async()=>{
  const r=get(historicalMixedCareer(2007,['contractor','ekho'])),view=await renderPreview(r);assert.match(previewText(view),/50%-át számítjuk be, feltételezett 4%-os/);assert.match(previewText(view),/közös plafon/);
});
test('capped mixed 2012: disjoint wage periods share only their actual paid cap days',()=>{
  const l=historicalMixedCareer(2012),w=l.earnings.find(e=>e.start==='2012-01-01'),i=l.insurance.find(e=>e.start===w.start),e=l.earnings.find(e=>e.category==='ekho');
  Object.assign(w,{end:'2012-06-30',regular:1800000});Object.assign(i,{end:w.end,recognisedDays:182});e.end='2012-06-30';
  const w2=wage(2012,{serial:95,start:'2012-08-01',end:'2012-12-31',regular:1800000,paidPensionContribution:180000});l.earnings.push(w2);l.insurance.push(insurance(w2));resetComposedService(l);
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2012));assert.ok(c,JSON.stringify(year(r,2012).issues));
  assert.equal(c.row.days,335);assert.equal(c.row.capDays,335);assert.equal(c.trace.historicalCeiling,335*21700);
  assert.equal(netEarnings(c.row).ceiling,335*21700);assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('capped mixed 2010: EFO July 31/August 1 transition remains closed to crossing records',()=>{
  const l=historicalMixedCareer(2010),e=l.earnings.find(e=>e.category==='casual-employment');
  for(const [a,b,ok] of [['2010-07-30','2010-07-31',false],['2010-07-31','2010-08-01',false],['2010-08-01','2010-08-02',true]]) {
    Object.assign(e,{start:a,end:b});const r=get(l);assert.equal(!!composedMixedRegimePreparation(r,year(r,2010)),ok);
  }
});
test('capped mixed 2007: odd original EKHO base cannot exceed exact half-base ceiling',()=>{
  const l=historicalMixedCareer(2007,['contractor','ekho']),w=l.earnings.find(e=>e.start==='2007-01-01'),e=l.earnings.find(e=>e.category==='ekho');
  w.regular=6748850-250000-500000;e.contributionBase=999999;
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,2007));assert.ok(c);assert.equal(c.trace.ekhoGross,500000);assert.equal(netEarnings(c.row).ceiling,6748850);
  e.contributionBase=1000001;r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2007)),undefined);
});

// Phase 258: disjoint, separately recognised periods with distinct day roles.
function independentMixedCareer(y,fs=['contractor','ekho','casual-employment']) {
  const l=historicalMixedCareer(y,fs),w=l.earnings.find(e=>e.start===`${y}-01-01`),i=l.insurance.find(e=>e.start===w.start);
  Object.assign(w,{end:`${y}-06-30`,regular:1800000+(y>=2024?600000:0)});Object.assign(i,{end:w.end,recognisedDays:days(w.start,w.end)});
  for(const f of fs) {
    const e=l.earnings.find(e=>e.category===f);
    if(f==='contractor')Object.assign(e,{start:`${y}-07-01`,end:`${y}-07-31`,contributionBase:y===2021?90000:400000,paidPensionContribution:40000});
    if(f==='ekho')Object.assign(e,{start:`${y}-09-01`,end:`${y}-09-30`,contributionBase:y>=2024?600000:400000,paidPensionContribution:(y>=2024?600000:400000)*(y<=2007?.04:.039)});
    l.insurance.push(insurance(e,{category:f,ekhoEvidence:f==='ekho',casualEmploymentEvidence:f==='casual-employment'}));
  }
  resetComposedService(l);return l;
}
for(const y of [2006,2007,2008,2010,2012,2013,2020,2021,2024,2026])test(`independent mixed ${y}: distinct days, cap, amount service and scoped estimate`,()=>{
  const fs=y<2010?['contractor','ekho']:['contractor','ekho','casual-employment'],l=independentMixedCareer(y,fs),r=get(l),c=composedMixedRegimePreparation(r,year(r,y));
  assert.ok(c,JSON.stringify({issues:year(r,y).issues,service:r.serviceIssues}));
  const ordinary=days(`${y}-01-01`,`${y}-06-30`),efo=y>=2010?2:0;
  assert.equal(c.row.days,ordinary+31+30+efo);assert.equal(c.trace.independentPeriods.length,fs.length);
  assert.equal(c.trace.monetaryCells.length,(fs.length+1)*monetaryFields.length);
  assert.equal(c.row.capDays,y<=2012?ordinary+61:undefined);
  if(y<=2012) {assert.equal(c.row.assumedMixedIndependentEfoDays,efo||undefined);assert.equal(netEarnings(c.row).ceiling,(ordinary+61)*mixedDailyCeiling(y));}
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,r.recognisedDays);
  assert.equal(p.input.amountServiceDays,r.recognisedDays-(y===2021?14:0));
  const result=estimatePdfComparison(r,a);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a),/scenario not (representable|independently verified)/);
});
for(const fs of [['contractor','casual-employment'],['ekho','casual-employment'],['contractor','ekho']])test(`independent mixed 2012 ${fs.join('+')}`,()=>{
  const r=get(independentMixedCareer(2012,fs)),c=composedMixedRegimePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.trace.independentPeriods.length,2);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
for(const [name,mutate] of [
  ['missing insurance',l=>l.insurance.pop()],
  ['partial recognition',l=>l.insurance.at(-1).recognisedDays--],
  ['mismatched dates',l=>l.insurance.at(-1).end='2021-08-03'],
  ['ambiguous second payment',l=>l.earnings.push({...l.earnings.find(e=>e.category==='ekho'),serial:98,contributionBase:200000,paidPensionContribution:7800})],
  ['low EKHO',l=>Object.assign(l.earnings.find(e=>e.category==='ekho'),{contributionBase:100000,paidPensionContribution:3900})],
  ['below mandate threshold',l=>l.earnings.find(e=>e.category==='contractor').contributionBase=10000],
  ['shared month mandate',l=>{for(const r of [...l.insurance,...l.earnings].filter(r=>r.category==='contractor')){r.start='2021-08-03';r.end='2021-08-31';if('recognisedDays'in r)r.recognisedDays=29;}}],
  ['overlapping insurance',l=>{for(const r of [...l.insurance,...l.earnings].filter(r=>r.category==='contractor')){r.start='2021-06-01';r.end='2021-06-30';if('recognisedDays'in r)r.recognisedDays=30;}}],
  ['two low mandates',l=>{const e=wage(2021,{serial:98,category:'contractor',start:'2021-10-01',end:'2021-10-31',regular:null,contributionBase:90000,paidPensionContribution:9000});l.earnings.push(e);l.insurance.push(insurance(e,{category:'contractor'}));}],
])test(`independent mixed rejects ${name}`,()=>{
  const l=independentMixedCareer(2021);mutate(l);resetComposedService(l);const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2021)),undefined);
  assert.equal(year(prepareSimplifiedPdf(r,[2021]),2021).status,'unavailable');
});
test('independent mixed 2012: EFO days cannot expand ceiling or relax annual guard',()=>{
  const l=independentMixedCareer(2012),w=l.earnings.find(e=>e.start==='2012-01-01'),cap=(182+61)*21700;
  w.regular=cap-400000-400000;
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.days,245);assert.equal(c.row.capDays,243);
  const row={...c.row,assumedMandateBase:c.trace.mandateBase,assumedMandatePeriod:'1997-2012-composed-standard'};assert.equal(netEarnings(row).ceiling,cap);
  for(const invalid of [{assumedMixedIndependentEfoDays:undefined},{assumedMixedIndependentEfoDays:1},{assumedMixedIndependentEfoDays:5},{capDays:245},{assumedCappedMixedRegime:undefined},{assumedEfoOutsideCap:undefined}])assert.throws(()=>netEarnings({...row,...invalid}),RangeError);
  w.regular++;r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2012)),undefined);
});
test('independent mixed 2021 UI discloses the day and amount-service assumptions',async()=>{
  const r=get(independentMixedCareer(2021)),view=await renderPreview(r);assert.match(previewText(view),/összegszámítási szolgálati ideje/);assert.match(previewText(view),/nem növelik a történeti plafont/);
});
test('independent mixed 2020: H1 mandate with independent EKHO and payment-only EFO',()=>{
  const l=independentMixedCareer(2020),w=l.earnings.find(e=>e.start==='2020-01-01'),wi=l.insurance.find(i=>i.start===w.start);
  Object.assign(w,{end:'2020-04-30'});Object.assign(wi,{end:w.end,recognisedDays:121});
  const m=l.earnings.find(e=>e.category==='contractor'),mi=l.insurance.find(i=>i.category==='contractor');
  Object.assign(m,{start:'2020-06-01',end:'2020-06-30'});Object.assign(mi,{start:m.start,end:m.end,recognisedDays:30});
  const e=l.earnings.find(e=>e.category==='casual-employment');Object.assign(e,{start:'2020-03-01',end:'2020-03-02'});l.insurance=l.insurance.filter(i=>i.category!=='casual-employment');resetComposedService(l);
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2020));assert.ok(c);assert.equal(c.row.days,181);assert.equal(c.trace.oldLawBase,400000);
  assert.equal(c.trace.independentPeriods.length,2);const p=estimatePdfComparison(r,accepted(r,...c.scopes));assert.equal(p.status,'calculated');
  assert.equal(p.result.detailed.calculation.annual.find(a=>a.year===2020).assumedMandateContribution.rate,17);
});
test('independent mixed 2012: proportional mandate reduction leaves ceiling and divisor unchanged',()=>{
  const l=independentMixedCareer(2012);l.earnings.find(e=>e.category==='contractor').contributionBase=46500;
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.days,245);assert.equal(c.row.capDays,243);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,r.recognisedDays-15);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});

// Phase 259: exactly matched, independently recognised long-term mandates.
function mixedLongTermCareer(fs=['contractor','ekho','casual-employment'],{base=96840,from='2026-10-01',to='2026-10-31'}={}) {
  const l=mixedRegimeCareer(2026,fs),m=wage(2026,{serial:99,category:'long-term-mandate',start:from,end:to,regular:null,contributionBase:base,paidPensionContribution:Math.round(base*.185)});
  l.earnings.push(m);l.insurance.push(insurance(m,{category:m.category}));
  l.serviceStatements[0].end=to>l.serviceStatements[0].end?to:l.serviceStatements[0].end;resetComposedService(l);
  return l;
}
for(const fs of [['ekho'],['casual-employment'],['ekho','casual-employment'],['contractor','ekho'],['contractor','casual-employment'],['contractor','ekho','casual-employment']])test(`mixed long-term mandate with ${fs.join('+')}: full service, shared netting, scoped acceptance`,()=>{
  const l=mixedLongTermCareer(fs),r=get(l),c=composedMixedRegimePreparation(r,year(r,2026));assert.ok(c,JSON.stringify(year(r,2026).issues));
  const t=c.trace,m=fs.includes('contractor')?250000:0,efo=fs.includes('casual-employment')?27200:0,ekho=fs.includes('ekho')?610000:0;
  assert.equal(t.mandateBase,96840+m);assert.equal(c.row.regular,3600000+96840+m+efo+ekho);assert.equal(c.row.days,304);
  assert.equal(t.longTerm[0].floor,96840);assert.equal(t.longTerm[0].additionalDays,31);assert.equal(t.independentPeriods[0].amountDays,31);
  assert.equal(t.monetaryCells.length,(fs.length+2)*monetaryFields.length);
  const scope=c.scopes.find(s=>s.rule==='mixed-regime-long-term-reported-base');assert.ok(scope);assert.deepEqual(scope.sources.map(s=>s.table).sort(),['earnings','insurance']);
  assert.equal(year(prepareSimplifiedPdf(r,[2026]),2026).status,'unavailable');
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(x=>x!==s))),2026).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared',JSON.stringify(p.blockers));assert.equal(p.input.amountServiceDays,r.recognisedDays);
  const result=estimatePdfComparison(r,a);assert.equal(result.status,'calculated');
  assert.equal(result.result.detailed.calculation.annual.find(x=>x.year===2026).regularAfterContributions,Math.round((3600000+96840+m+efo)*.815)+Math.round(ekho*.945));
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a),/scenario not (representable|independently verified)/);
});
for(const [from,to,base,floor] of [['2026-10-15','2026-10-31',54876,54876],['2026-10-01','2026-11-30',193680,193680],['2026-10-31','2026-11-01',6456,6456],['2026-11-30','2026-11-30',3228,3228]])test(`mixed long-term floor ${from} ${to}`,()=>{
  const r=get(mixedLongTermCareer(['ekho'],{base,from,to})),c=composedMixedRegimePreparation(r,year(r,2026));assert.ok(c);assert.equal(c.trace.longTerm[0].floor,floor);assert.equal(c.row.days,273+days(from,to));
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,p.input.serviceDays);
});
for(const [name,mutate] of [
  ['below floor',l=>l.earnings.at(-1).contributionBase=96839],
  ['missing insurance',l=>l.insurance.pop()],
  ['missing paid contribution',l=>l.earnings.at(-1).paidPensionContribution=null],
  ['mismatched category',l=>l.insurance.at(-1).category='contractor'],
  ['mismatched period',l=>{l.insurance.at(-1).start='2026-10-02';l.insurance.at(-1).recognisedDays--;}],
  ['partly recognised',l=>l.insurance.at(-1).recognisedDays--],
  ['ambiguous second payment',l=>l.earnings.push({...l.earnings.at(-1),serial:100,contributionBase:100000})],
  ['absence',l=>l.earnings.at(-1).sicknessBenefit=true],
  ['competing regular field',l=>l.earnings.at(-1).regular=96840],
  ['overlapping insurance',l=>{for(const r of [l.insurance.at(-1),l.earnings.at(-1)])Object.assign(r,{start:'2026-09-01',end:'2026-09-30'});l.insurance.at(-1).recognisedDays=30;}],
])test(`mixed long-term rejects ${name}`,()=>{
  const l=mixedLongTermCareer();mutate(l);resetComposedService(l);const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2026)),undefined);
  assert.equal(year(prepareSimplifiedPdf(r,[2026]),2026).status,'unavailable');
});
test('mixed long-term cannot enter the 2025 regime',()=>{
  const l=independentMixedCareer(2025),m=l.earnings.find(e=>e.category==='contractor'),i=l.insurance.find(e=>e.category==='contractor');m.category=i.category='long-term-mandate';
  const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2025)),undefined);
});
test('mixed long-term: low ordinary mandate reduces only its own amount service',()=>{
  const l=independentMixedCareer(2026),m=l.earnings.find(e=>e.category==='contractor');m.contributionBase=161400;
  const lt=wage(2026,{serial:99,category:'long-term-mandate',start:'2026-10-01',end:'2026-10-31',regular:null,contributionBase:96840,paidPensionContribution:17915});
  l.earnings.push(lt);l.insurance.push(insurance(lt,{category:lt.category}));l.serviceStatements[0].end=lt.end;resetComposedService(l);
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2026));assert.ok(c);assert.equal(c.trace.longTerm[0].days,31);assert.equal(c.row.days,275);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,r.recognisedDays-15);
});
test('mixed long-term only with ordinary mandate stays in the standalone family',()=>{
  const r=get(mixedLongTermCareer(['contractor']));assert.equal(composedMixedRegimePreparation(r,year(r,2026)),undefined);assert.ok(composedMandatePreparation(r,year(r,2026)));
});
test('mixed long-term UI distinguishes the registered mandate and ordinary mandate',async()=>{
  const r=get(mixedLongTermCareer(['ekho'])),view=await renderPreview(r);assert.match(previewText(view),/tartós megbízás közölt alapját teljes nyugdíjalapnak/);assert.doesNotMatch(previewText(view),/nem tartós jogviszonynak feltételezett/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2026: vegyes keresetek feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(previewFind(view.replacement,n=>n.className==='pdf-estimate-comparison'));assert.match(previewText(view.replacement),/Tartós megbízás \(a megbízási alapon belül\)/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('mixed long-term: separate reported floors cannot be pooled between mandates',()=>{
  const l=mixedLongTermCareer(['ekho']),m=wage(2026,{serial:100,category:'long-term-mandate',start:'2026-11-01',end:'2026-11-30',regular:null,contributionBase:200000,paidPensionContribution:37000});
  l.earnings.push(m);l.insurance.push(insurance(m,{category:m.category}));l.serviceStatements[0].end=m.end;resetComposedService(l);
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,2026));assert.ok(c);assert.equal(c.trace.longTerm.length,2);assert.equal(c.row.days,334);assert.equal(c.trace.mandateBase,296840);
  assert.equal(c.scopes.find(s=>s.rule==='mixed-regime-long-term-reported-base').sources.length,4);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
  l.earnings.find(e=>e.serial===99&&e.category==='long-term-mandate').contributionBase=96839;
  r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2026)),undefined);
});
test('mixed long-term: an independently accepted ordinary mandate scope cannot replace the registered-base scope',()=>{
  const r=get(mixedLongTermCareer(['contractor','ekho'])),c=composedMixedRegimePreparation(r,year(r,2026));assert.ok(c);
  const scope=c.scopes.find(s=>s.rule==='mixed-regime-long-term-reported-base'),a=accepted(r,...c.scopes.filter(s=>s!==scope),{...scope,rule:'composed-mandate-long-term-reported-base'});
  assert.equal(year(prepareSimplifiedPdf(r,a),2026).status,'unavailable');
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.ok(p.assumptions.includes('confirmed-mandate-long-term-reported-base'));
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===2026).mixedRegimeAvailable,true);
});

// Phase 260: exact relationship owners, unique paid union and distinct cap union.
function moveMixedPair(l,category,from,to,amount) {
  const e=l.earnings.find(e=>e.category===category),i=l.insurance.find(i=>i.category===category);
  Object.assign(e,{start:from,end:to});Object.assign(i,{start:from,end:to,recognisedDays:days(from,to)});
  if(amount!==undefined) {e.contributionBase=amount;e.paidPensionContribution=category==='ekho'?Math.round(amount*(Number(from.slice(0,4))<=2007?.04:.039)):Math.round(amount*.1);}
}
function overlappingMixedCareer(y,fs=y<2010?['contractor','ekho']:['contractor','ekho','casual-employment']) {
  const l=independentMixedCareer(y,fs);
  // Ordinary wages January–June. Mandate June–July; EKHO July–August.
  if(fs.includes('contractor'))moveMixedPair(l,'contractor',`${y}-06-01`,`${y}-07-31`,900000);
  if(y===2020&&fs.includes('contractor'))moveMixedPair(l,'contractor','2020-06-01','2020-06-30',400000);
  if(fs.includes('ekho'))moveMixedPair(l,'ekho',`${y}-07-01`,`${y}-08-31`,y>=2008&&y<=2012?1000000:1800000);
  if(fs.includes('casual-employment'))moveMixedPair(l,'casual-employment',`${y}-08-31`,`${y}-09-01`);
  resetEkhoUniqueService(l);return l;
}
for(const y of [2006,2007,2008,2010,2012,2013,2020,2021,2024,2026])test(`mixed overlap ${y}: union, ledger and separate scoped consent`,()=>{
  const l=overlappingMixedCareer(y),r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c,JSON.stringify({issues:year(r,y).issues,service:r.serviceIssues}));
  const union=days(`${y}-01-01`,`${y}-08-31`),efo=y>=2010?1:0;
  assert.equal(c.row.days,union+efo);assert.equal(c.trace.overlapDays,y===2020?31:61+efo);
  assert.equal(c.trace.independentPeriods.reduce((n,p)=>n+p.additionalDays,0),union+efo-days(`${y}-01-01`,`${y}-06-30`));
  assert.equal(c.trace.independentPeriods.reduce((n,p)=>n+p.days-p.amountDays,0),0);
  assert.equal(c.trace.monetaryCells.length,(y<2010?3:4)*monetaryFields.length);
  if(y<=2012) {assert.equal(c.row.capDays,union);assert.equal(c.row.assumedMixedIndependentEfoDays,efo||undefined);assert.equal(netEarnings(c.row).ceiling,union*mixedDailyCeiling(y));}
  const scope=c.scopes.find(s=>s.rule==='mixed-regime-overlap-paid');assert.ok(scope);assert.equal(scope.sources.length,(y<2010?6:8));
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==s))),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared',JSON.stringify(p.blockers));
  assert.ok(p.assumptions.includes('confirmed-mixed-regime-overlap-paid'));assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,a),/scenario not (representable|independently verified)/);
});
test('2020 mixed overlap without EKHO: H1 mandate and EFO inside wages',()=>{
  const l=independentMixedCareer(2020,['contractor','casual-employment']);
  moveMixedPair(l,'contractor','2020-06-01','2020-06-30',400000);moveMixedPair(l,'casual-employment','2020-06-15','2020-06-16');resetEkhoUniqueService(l);
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2020));assert.ok(c);assert.equal(c.row.days,182);assert.equal(c.trace.overlapDays,30);assert.equal(c.trace.oldLawBase,400000);
  const a=accepted(r,...c.scopes),p=estimatePdfComparison(r,a);assert.equal(p.status,'calculated');assert.equal(p.result.detailed.calculation.annual.find(a=>a.year===2020).assumedMandateContribution.rate,17);
});
test('mixed overlap 2012: EFO entirely within ordinary/EKHO union adds no ceiling-day adjustment',()=>{
  const l=overlappingMixedCareer(2012);moveMixedPair(l,'casual-employment','2012-07-15','2012-07-16');resetEkhoUniqueService(l);
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.days,244);assert.equal(c.row.capDays,244);assert.equal(c.row.assumedMixedIndependentEfoDays,undefined);assert.equal(c.trace.overlapDays,61);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('mixed overlap 2012: EFO-only tail cannot finance earnings above unique ceiling',()=>{
  const l=overlappingMixedCareer(2012),w=l.earnings.find(e=>e.start==='2012-01-01');w.regular=244*21700-900000-1000000;
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.days,245);assert.equal(c.row.capDays,244);
  w.regular++;r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2012)),undefined);
});
test('mixed overlap 2026: long-term floor and overlapping days, no proportional reduction',()=>{
  const l=mixedLongTermCareer(['ekho','casual-employment'],{from:'2026-09-01',to:'2026-10-31',base:193680});resetEkhoUniqueService(l);
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2026));assert.ok(c,JSON.stringify(year(r,2026).issues));
  assert.equal(c.row.days,304);assert.equal(c.trace.overlapDays,30);assert.equal(c.trace.longTerm[0].floor,193680);assert.equal(c.trace.longTerm[0].additionalDays,31);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,r.recognisedDays);
});
test('mixed overlap 2021: low disjoint mandate remains reduced despite overlap elsewhere',()=>{
  const l=independentMixedCareer(2021);moveMixedPair(l,'ekho','2021-06-01','2021-06-30',900000);resetEkhoUniqueService(l);
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2021));assert.ok(c);assert.equal(c.trace.overlapDays,30);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,r.recognisedDays-14);
});
for(const [name,mutate] of [
  ['summed service',l=>resetComposedService(l)],
  ['partial recognition',l=>l.insurance.find(i=>i.category==='ekho').recognisedDays--],
  ['low overlapping mandate',l=>l.earnings.find(e=>e.category==='contractor').contributionBase=180000],
  ['low overlapping EKHO',l=>Object.assign(l.earnings.find(e=>e.category==='ekho'),{contributionBase:200000,paidPensionContribution:7800})],
  ['unmatched dates',l=>l.earnings.find(e=>e.category==='ekho').start='2021-07-02'],
  ['same-category overlap',l=>{const e={...l.earnings.find(e=>e.category==='ekho'),serial:98,start:'2021-08-01',end:'2021-09-30'};l.earnings.push(e);l.insurance.push(insurance(e,{category:'ekho',ekhoEvidence:true}));resetEkhoUniqueService(l);}],
  ['ambiguous second payment',l=>l.earnings.push({...l.earnings.find(e=>e.category==='ekho'),serial:98,contributionBase:900000,paidPensionContribution:35100})],
  ['unpaid days',l=>l.earnings.find(e=>e.category==='employee'&&e.start==='2021-01-01').unpaidDays=1],
])test(`mixed overlap rejects ${name}`,()=>{
  const l=overlappingMixedCareer(2021);mutate(l);const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2021)),undefined);assert.equal(prepareSimplifiedPdf(r,[2021]).status,'unavailable');
});
test('mixed overlap 2020: crossing July cannot be resolved by exact match',()=>{
  const l=overlappingMixedCareer(2020);moveMixedPair(l,'contractor','2020-06-01','2020-07-31',900000);resetEkhoUniqueService(l);
  const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2020)),undefined);
});
test('mixed overlap UI discloses unique extra days and simultaneous paid assumption',async()=>{
  const r=get(overlappingMixedCareer(2021)),view=await renderPreview(r);assert.match(previewText(view),/mindegyikében keresetet feltételezünk/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2021: vegyes keresetek feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(view.replacement);assert.match(previewText(view.replacement),/63 további elismert nap/);assert.match(previewText(view.replacement),/62 átfedő nap egyszer számolva/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('mixed overlap 2026: all five categories, separately recognised, unique days',()=>{
  const l=overlappingMixedCareer(2026),e=wage(2026,{serial:99,category:'long-term-mandate',start:'2026-07-01',end:'2026-08-31',regular:null,contributionBase:193680,paidPensionContribution:35831});
  l.earnings.push(e);l.insurance.push(insurance(e,{category:e.category}));resetEkhoUniqueService(l);
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2026));assert.ok(c);assert.equal(c.row.days,244);assert.equal(c.trace.overlapDays,92);
  assert.equal(c.trace.mandateBase,1093680);assert.equal(c.trace.longTerm[0].floor,193680);assert.equal(c.trace.independentPeriods.length,4);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('mixed overlap: low ordinary wages cannot be cured by special earnings',()=>{
  const l=overlappingMixedCareer(2021);l.earnings.find(e=>e.category==='employee'&&e.start==='2021-01-01').regular=100000;
  const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2021)),undefined);
});
test('mixed overlap: payment-only record outside ordinary paid envelope remains unsupported',()=>{
  const l=overlappingMixedCareer(2021);l.insurance=l.insurance.filter(i=>i.category!=='casual-employment');resetEkhoUniqueService(l);
  const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2021)),undefined);
});
test('mixed overlap: no overlap consent transfer from standalone EKHO',()=>{
  const r=get(overlappingMixedCareer(2021)),c=composedMixedRegimePreparation(r,year(r,2021));assert.ok(c);
  const scope=c.scopes.find(s=>s.rule==='mixed-regime-overlap-paid');assert.ok(scope);
  const a=accepted(r,...c.scopes.filter(s=>s!==scope),{...scope,rule:'composed-ekho-overlap-paid'});
  assert.equal(year(prepareSimplifiedPdf(r,a),2021).status,'unavailable');
});

test('mixed overlap: matched EFO inside wages adds no divisor days, requires overlap scope',()=>{
  const l=mixedRegimeCareer(2021);l.insurance.push(insurance(l.earnings.at(-1),{category:'casual-employment',casualEmploymentEvidence:true}));
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2021));assert.ok(c);assert.equal(c.row.days,365);assert.equal(c.trace.overlapDays,2);
  assert.equal(c.trace.independentPeriods[0].additionalDays,0);assert.equal(c.trace.monetaryCells.length,4*monetaryFields.length);
  const scope=c.scopes.find(s=>s.rule==='mixed-regime-overlap-paid');assert.ok(scope);
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),2021).status,'unavailable');
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});

// Phase 261: explicit legacy/composed path comparisons on synthetic fixtures.
// Phase 311 observations captured by executing the old adapter before deletion.
// This helper reads immutable synthetic data; it is not a preparation path.
const ekhoObservations=JSON.parse(readFileSync(new URL('./fixtures/phase-311-ekho-retirement-observations.json',import.meta.url),'utf8'));
function frozenEkhoObservation(r,e,onHistoricalFailure) {
  const observation=ekhoObservations[mandateHash([r,e.year])];
  assert.ok(observation,`Missing Phase 311 synthetic EKHO observation for ${e.year}`);
  const next=composedMixedRegimePreparation(r,e)??composedEkhoPreparation(r,e);
  assert.equal(next?mandateHash(next):null,observation.next,'Phase 311 composed EKHO preparation changed');
  if(observation.reason)onHistoricalFailure?.(observation.reason);
  return observation.old??undefined;
}
function ekhoAcceptance(r,y) {
  const e=year(r,y),c=composedMixedRegimePreparation(r,e)??composedEkhoPreparation(r,e);
  return c?accepted(r,...c.scopes):{confirmations:[]};
}
function assertRetiredEkhoAcceptance(r,y) {
  for(const a of [[y],{confirmations:[],legacyYears:[y]},accepted(r,legacyAuditScope(r,y,'ekho'))]) {
    assert.equal(year(prepareSimplifiedPdf(r,a),y).status,'unavailable');
    assert.equal(estimatePdfComparison(r,a).status,'unavailable');
    assert.throws(()=>privateMakFill(r,a),/Preparation unavailable/);
    assert.throws(()=>privateModeComparison(r,a),/Comparison unavailable/);
  }
}
// Phase 291 frozen observations, captured before deleting the legacy adapter.
// Test data only: there is no executable legacy preparation path.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const mandateObservations=JSON.parse(readFileSync(new URL('./fixtures/phase-291-mandate-observations.json',import.meta.url),'utf8'));
const mandateHash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function frozenMandateObservation(r,e) {
  const observation=mandateObservations[mandateHash([r,e.year])];
  assert.ok(observation,`Missing Phase 291 synthetic observation for ${e.year}`);
  const next=composedMandatePreparation(r,e);
  assert.equal(next?mandateHash(next):null,observation.next,'Phase 291 composed preparation changed');
  return observation.old??undefined;
}
function mandateAcceptance(r,y) {
  const c=composedMandatePreparation(r,year(r,y));
  return c?accepted(r,...c.scopes):{confirmations:[]};
}
function assertRetiredMandateAcceptance(r,y) {
  for(const a of [[y],{confirmations:[],legacyYears:[y]},accepted(r,legacyAuditScope(r,y,'concurrent-mandate'))]) {
    assert.equal(year(prepareSimplifiedPdf(r,a),y).status,'unavailable');
    assert.equal(estimatePdfComparison(r,a).status,'unavailable');
    assert.throws(()=>privateMakFill(r,a),/Preparation unavailable/);
  }
}

const legacyAuditScope=(r,y,rule)=>({year:y,rule,sources:annualSourceRefs(r,y)});
function auditComparable(r,y,rule,legacy,composed) {
  const entry=year(r,y),old=legacy(r,entry),next=composed(r,entry);
  assert.ok(old,'legacy path');assert.ok(next,'composed path');
  const componentAcceptance=accepted(r,...next.scopes);
  if(rule==='concurrent-mandate') {
    assertRetiredMandateAcceptance(r,y);
    const q=prepareSimplifiedPdf(r,componentAcceptance),b=estimatePdfComparison(r,componentAcceptance);
    assert.equal(q.status,'prepared');assert.deepEqual(year(q,y).row,next.row);
    const {capDays,...row}=next.row;assert.deepEqual(row,old.row);assert.equal(capDays,old.row.days);
    assert.equal(q.input.serviceDays,q.input.amountServiceDays);
    assert.equal(b.status,'calculated');assert.equal(b.result.detailed.status,'conditional-calculated');
    const plan=year(b.result.detailed,y);assert.equal(plan.row.assumedMandateBase,old.trace.mandateBase);
    assert.equal(plan.row.assumedMandatePeriod,'1997-2012-composed-standard');
    assert.equal(plan.row.capDays,old.row.days);
    for(const scope of next.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...next.scopes.filter(s=>s!==scope))),y).status,'unavailable',scope.rule);
    assert.equal(next.trace.monetaryCells.length,sourceRecordsForYear(r,y).earnings.length*monetaryFields.length);
    return {old,next,q};
  }
  assert.equal(rule,'ekho');
  assertRetiredEkhoAcceptance(r,y);
  const q=prepareSimplifiedPdf(r,componentAcceptance);
  assert.equal(q.status,'prepared');assert.deepEqual(year(q,y).row,next.row);
  assert.equal(q.input.serviceDays,q.input.amountServiceDays);
  assert.equal(old.row.days,next.row.days);
  assert.deepEqual(netEarnings(old.row),netEarnings(next.row));
  const b=estimatePdfComparison(r,componentAcceptance);
  assert.equal(b.status,'calculated');assert.equal(b.result.detailed.status,'conditional-calculated');
  for(const scope of next.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...next.scopes.filter(s=>s!==scope))),y).status,'unavailable',scope.rule);
  assert.equal(next.trace.monetaryCells.length,sourceRecordsForYear(r,y).earnings.length*monetaryFields.length);
  return {old,next,q};
}
// Frozen synthetic observations from phase 262, captured by executing the
// old adapter before deletion. These are regression checkpoints, not MÁK data.
for(const [y,final,valorised] of [[2017,274625,6187245],[2021,274580,4184598],[2022,274565,3560822]])test(`legacy retirement audit: frozen EFO calculation ${y}`,()=>{
  const r=get(concurrentEfoFixture(y).layout),next=composedEfoPreparation(r,year(r,y));assert.ok(next);
  const a=efoConfirmation(r,y),p=prepareSimplifiedPdf(r,a),e=estimatePdfComparison(r,a);
  assert.equal(p.status,'prepared');assert.equal(e.status,'calculated');
  assert.deepEqual(year(p,y).row,{year:y,regular:3605480,bonus:40000,exempt:0,days:365});
  assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  assert.equal(next.trace.efoBase,5480);assert.equal(next.trace.efoDays,2);assert.equal(next.trace.days,365);
  assert.equal(next.trace.assumedOrdinaryFloor,y>=2020);
  assert.equal(next.trace.monetaryCells.length,14);
  assert.equal(e.result.detailed.status,'conditional-calculated');assert.equal(year(e.result.detailed,y).status,'simplified');
  for(const calc of [e.result.simplified,e.result.detailed.calculation]) {
    assert.equal(calc.final,final);
    const annual=year({years:calc.annual},y);
    assert.equal(annual.eligibleGross,3645480);assert.equal(annual.regularAfterContributions,2938466);
    assert.equal(annual.bonusAfterContributions,32600);assert.equal(annual.tax,445660);
    assert.equal(annual.net,2525406);assert.equal(annual.valorised,valorised);
  }
});
for(const y of [2015,2016,2017,2018,2019,2020,2021])test(`legacy retirement audit: EKHO common case ${y}`,()=>{
  const r=get(ekhoCareer(y)),{old,next}=auditComparable(r,y,'ekho',frozenEkhoObservation,composedEkhoPreparation);
  assert.deepEqual(old.row,next.row);
  for(const field of ['salary','bonus','originalBase','gross','afterContributions','days'])assert.equal(old.trace[field],next.trace[field],field);
  assert.equal(next.trace.assumedOrdinaryFloor,y>=2020);
});
for(const y of [1997,1998,2006])test(`legacy retirement audit: mandate common disjoint payments ${y}`,()=>{
  const l=concurrentMandateCareer(y);l.earnings.at(-1).start=`${y}-05-01`;
  if(y===2006)l.earnings.find(w=>w.start===`${y}-01-01`).regular=900000;
  const r=get(l),{old,next}=auditComparable(r,y,'concurrent-mandate',frozenMandateObservation,composedMandatePreparation);
  assert.equal(old.trace.mandateBase,next.trace.mandateBase);
  assert.equal(old.trace.annualLimit,next.trace.historicalCeiling);
});
test('legacy retirement audit: mixed EKHO 2011 now requires composed scopes',()=>{
  const r=get(mixedEkho2011Career()),y=2011,entry=year(r,y),old=frozenEkhoObservation(r,entry),next=composedMixedRegimePreparation(r,entry);
  assert.ok(old);assert.ok(next);assert.equal(composedEkhoPreparation(r,entry),undefined);
  for(const a of [[y],accepted(r,legacyAuditScope(r,y,'ekho')),{confirmations:[]}])assert.equal(year(prepareSimplifiedPdf(r,a),y).status,'unavailable');
  const a=accepted(r,...next.scopes);assert.equal(estimatePdfComparison(r,a).status,'calculated');
});

for(const [y,fixture] of [[2012,cappedEkhoCareer],[2013,ekhoLeaveCareer]])test(`legacy retirement audit: newly composed recognition-preserving EKHO ${y}`,()=>{
  const r=get(fixture()),{old,next}=auditComparable(r,y,'ekho',frozenEkhoObservation,composedEkhoPreparation);
  assert.deepEqual(next.row,old.row);
  assert.ok(next.scopes.some(s=>s.rule==='recognition-preserving-leave'));
  assert.equal(composedMixedRegimePreparation(r,year(r,y)),undefined);
});

test('legacy retirement audit: newly composed concurrent-mandate case 2010 residual deficit',()=>{
  const r=get(mixed2010UnexplainedCareer()),{old,next}=auditComparable(r,2010,'concurrent-mandate',frozenMandateObservation,composedMandatePreparation);
  assert.equal(old.trace.unexplainedExcludedDays,next.trace.unexplainedExcludedDays);
  assert.equal(old.trace.annualLimit,next.trace.historicalCeiling);
});

// These families are outside the current general components. Check all
// remaining LegacyAssumptionRule values, not just the monetary families.
for(const [y,rule,fixture,status] of [
  [1995,'cooperative',()=>cooperativeCareer(1995),'cooperative-scenario'],
  [1996,'sequential-1996',sequentialHistory,'sequential-1996-scenario'],
  [1998,'mixed-1998',mixed1998History,'mixed-1998-scenario'],
  [1993,'jenyi-sickness',jenyiSickness1993Career,'jenyi-baseline'],
])test(`legacy retirement audit: preserve ${rule} ${y}`,()=>{
  const r=get(fixture()),entry=year(r,y),scope=legacyAuditScope(r,y,rule);
  for(const prepare of [composedEfoPreparation,composedEkhoPreparation,composedMandatePreparation,composedMixedRegimePreparation])assert.equal(prepare(r,entry),undefined);
  assert.notEqual(ordinaryAbsencePreparation(r,entry).status,'prepared');
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  const p=prepareSimplifiedPdf(r,accepted(r,scope));
  assert.equal(p.status,'prepared');assert.equal(year(p,y).status,status);
  assert.equal(estimatePdfComparison(r,accepted(r,scope)).status,'calculated');
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,{...scope,rule:'composed-efo-netting'})),y).status,'unavailable');
});
test('legacy retirement audit: missing earnings is not an empty monetary ledger',()=>{
  const r=get(missingWageHistory()),ys=[1994,1995];
  for(const y of ys) {
    const entry=year(r,y);
    for(const prepare of [composedEfoPreparation,composedEkhoPreparation,composedMandatePreparation,composedMixedRegimePreparation])assert.equal(prepare(r,entry),undefined);
    assert.notEqual(ordinaryAbsencePreparation(r,entry).status,'prepared');
  }
  const p=prepareSimplifiedPdf(r,accepted(r,...ys.map(y=>legacyAuditScope(r,y,'missing-earnings'))));
  assert.equal(p.status,'prepared');assert.ok(p.assumptions.includes('confirmed-missing-earnings-scenario'));
  for(const y of ys) {
    assert.equal(year(p,y).status,'missing-earnings-scenario');assert.ok(!p.input.earnings.some(e=>e.year===y));
    assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  }
});
test('legacy retirement audit: 2006 disjoint mandate payments preserve rounded full service',()=>{
  const l=concurrentMandateCareer(2006);l.earnings.at(-1).start='2006-05-01';
  const r=get(l),{next}=auditComparable(r,2006,'concurrent-mandate',frozenMandateObservation,composedMandatePreparation);
  assert.equal(next.trace.pooledService.gross,750000);
  l.earnings.at(-1).contributionBase--;
  const q=get(l),entry=year(q,2006);
  assert.ok(frozenMandateObservation(q,entry));
  const rounded=composedMandatePreparation(q,entry);assert.ok(rounded);
  assert.equal(rounded.trace.pooledService.gross,749999);assert.equal(rounded.trace.pooledService.amountDays,365);
});

test('legacy retirement audit: common EKHO rejection cases',()=>{
  for(const [y,rule,fixture,legacy,composed] of [
    [2021,'ekho',()=>ekhoCareer(2021),frozenEkhoObservation,composedEkhoPreparation],
  ])for(const mutate of [l=>l.earnings.at(-1).paidPensionContribution=null,l=>l.earnings.at(-1).regular=1,l=>l.earnings.push({...l.earnings.at(-1),serial:999})]) {
    const l=fixture();mutate(l);const r=get(l),entry=year(r,y);
    assert.equal(legacy(r,entry),undefined);assert.equal(composed(r,entry),undefined);
    assert.equal(year(prepareSimplifiedPdf(r,accepted(r,legacyAuditScope(r,y,rule))),y).status,'unavailable');
  }
});

// Phase 262: independent handoff reproductions. Rounded service is not proof
// of a monetary threshold, and annual preparation is not career acceptance.
for(const regular of [100,5579,5580])test(`handoff 261: one paid day across months, regular ${regular}`,()=>{
  const l=modernAbsenceCareer(2021,'leave','exact',{from:'2021-02-28',to:'2021-03-01',absenceStart:'2021-02-28',absenceEnd:'2021-02-28',regular,bonus:0});
  l.earnings.find(w=>w.start==='2021-02-28'&&w.category==='employee').paidPensionContribution=10;
  const r=get(l);
  const entry=year(r,2021),p=ordinaryAbsencePreparation(r,entry),s=ordinaryAbsenceScope(r,entry);
  const service=proportionalPeriodService('2021-02-28','2021-03-01',regular,[],[{start:'2021-02-28',end:'2021-02-28'}]);
  assert.equal(service.minimumWageTotal,5580);assert.equal(service.amountDays,1);assert.equal(service.insuredDays,1);
  if(regular<5580) {
    assert.equal(p.status,'unresolved');assert.equal(p.reason,'monthly-floor-unresolved');assert.equal(s,undefined);
    assert.equal(estimatePdfComparison(r).status,'unavailable');assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
  } else {
    assert.equal(p.status,'prepared');assert.equal(p.trace.modernFloor.mode,'assumed-no-monthly-uplift');assert.ok(s);
    assert.equal(estimatePdfComparison(r).status,'unavailable');assert.equal(estimatePdfComparison(r,accepted(r,s)).status,'calculated');
  }
});
for(const [y,mode,regular,bonus,reason] of [[2011,'exact',2599,0,'historical-low-pay'],[2018,'exact',4599,1,'bonus-service-base-unresolved'],[2018,'count',9199,0,'missing-date-for-minimum']])test(`handoff 261: rounded service cannot pass ${reason}`,()=>{
  const r=get(modernAbsenceCareer(y,'leave',mode,{from:`${y}-02-28`,to:`${y}-03-01`,absenceStart:`${y}-02-28`,absenceEnd:`${y}-02-28`,regular,bonus}));
  const p=ordinaryAbsencePreparation(r,year(r,y));assert.equal(p.status,'unresolved');assert.equal(p.reason,reason);
  assert.equal(estimatePdfComparison(r).status,'unavailable');
});
test('handoff 261: combined disjoint minimum is monetary, not rounded days',async()=>{
  const {combinedOrdinaryMinimum}=await import('../dist/pdf/ordinary-absence.js');
  const periods=[{start:'2021-02-01',end:'2021-02-01'},{start:'2021-02-03',end:'2021-02-03'}];
  assert.equal(combinedOrdinaryMinimum(2021,periods,11159),undefined);
  assert.deepEqual(combinedOrdinaryMinimum(2021,periods,11160),{upperBound:11160});
});
test('handoff 261: combined mandate offer discloses the same scopes as its individual action',async()=>{
  const l=concurrentMandateCareer(1998);l.earnings.at(-1).start='1998-05-01';
  const r=get(l),c=composedMandatePreparation(r,year(r,1998));assert.ok(c);assert.ok(frozenMandateObservation(r,year(r,1998)));assert.equal(c.scopes.length,3);
  const view=await renderPreview(r),offer=previewFind(view,n=>n.className==='pdf-scenario-offer');assert.ok(offer);
  const individual=previewFind(view,n=>n.tag==='button'&&n.textContent==='1998: megbízás feltételes számítása');assert.ok(individual);
  const legacy=previewFind(view,n=>n.tag==='button'&&n.textContent==='Megbízási jövedelem feltételes számítása');assert.equal(legacy,undefined);
  const summary=previewFind(offer,n=>n.tag==='li');assert.match(summary.textContent,/külön biztosított kifizetés/);assert.match(summary.textContent,/közös plafon/);assert.match(summary.textContent,/részletes megbízási levonás/);assert.match(summary.textContent,/36 órás/);
  const action=previewFind(offer,n=>n.tag==='button');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {
    const {renderBaseline}=await import('../dist/pdf/review-ui.js');
    const expected=previewText(renderBaseline(r,[],accepted(r,...c.scopes).confirmations));
    action.click();assert.equal(previewText(view.replacement),expected);assert.ok(previewFind(view.replacement,n=>n.className==='pdf-estimate-comparison'));
    individual.click();assert.equal(previewText(view.replacement),expected);
    assertRetiredMandateAcceptance(r,1998);
  } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
  for(const s of c.scopes)assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes.filter(t=>t!==s))).status,'unavailable');
});
test('handoff 261: EFO and overlapping EKHO coexist only after career reconciliation',()=>{
  const efoLayout=concurrentEfoFixture(2018).layout,ekhoLayout=recognisedOverlappingEkhoCareer(2021);
  const a=get(efoLayout),b=get(ekhoLayout),ea=composedEfoPreparation(a,year(a,2018)),eb=composedEkhoPreparation(b,year(b,2021));assert.ok(ea);assert.ok(eb);
  assert.equal(estimatePdfComparison(a,accepted(a,...ea.scopes)).status,'calculated');assert.equal(estimatePdfComparison(b,accepted(b,...eb.scopes)).status,'calculated');
  const l=structuredClone(ekhoLayout);l.earnings=l.earnings.filter(w=>!w.start.startsWith('2018')).concat(efoLayout.earnings.filter(w=>w.start.startsWith('2018')).map((w,k)=>({...w,page:9,serial:k+1})));
  const r=get(l),e=composedEfoPreparation(r,year(r,2018)),k=composedEkhoPreparation(r,year(r,2021));assert.ok(e);assert.ok(k);
  assert.deepEqual(e.row,ea.row);assert.deepEqual(k.row,eb.row);
  const p=prepareSimplifiedPdf(r,accepted(r,...e.scopes,...k.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,r.recognisedDays);
  assert.deepEqual(year(p,2018).row,ea.row);assert.deepEqual(year(p,2021).row,eb.row);
  assert.equal(estimatePdfComparison(r,accepted(r,...e.scopes,...k.scopes)).status,'calculated');assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  const missing=k.scopes.filter(s=>s.rule!=='composed-ekho-overlap-paid');assert.equal(missing.length,k.scopes.length-1);
  assert.equal(estimatePdfComparison(r,accepted(r,...e.scopes,...missing)).status,'unavailable');
  l.serviceStatements[0].days++;const wrong=get(l);assert.equal(composedEfoPreparation(wrong,year(wrong,2018)),undefined);assert.equal(coverageAudit(wrong).allExistingScenarios.status,'unavailable');assert.equal(estimatePdfComparison(wrong).status,'unavailable');
});
test('handoff 261: private mode comparison preserves automatic absence and rejects retired historical year tokens',()=>{
  const modern=get(absenceCareer(2018,'leave','count')),a=privateModeComparison(modern);assert.deepEqual(a.confirmedYears,[]);assert.equal(a.comparisonBasis,'unchanged-baseline');assert.ok(Object.values(a.delta).every(n=>n===0));assert.equal(estimatePdfComparison(modern).result.detailed.status,'not-prepared');assert.equal(a.annual.find(y=>y.year===2018).preparation,'partial-insurance-baseline');assert.throws(()=>privateModeComparison(modern,[2018]),/Unmatched confirmation/);
  const historical=get(leave2000Career());assert.throws(()=>privateModeComparison(historical,[2000]),/Comparison unavailable/);assert.throws(()=>privateModeComparison(historical,[2000,2001]),/Comparison unavailable/);
  assert.equal(a.annual.reduce((n,y)=>n+y.delta.valorised,0),a.delta.total);
});

// Phase 263: retain the valid old-domain matrix and reject malformed legacy
// inputs. The old implementation was run against these variants before removal.
for(const y of [2017,2021,2022])test(`retired EFO valid full-year source matrix ${y}`,()=>{
  const minimum=({2017:127500*12,2021:161000+167400*11,2022:200000*12})[y];
  for(const bonus of [null,0,1,40000])for(const paid of [1,364000])for(const variant of ['ordinary','minimum','two-payments','one-day']) {
    const {layout,efo}=concurrentEfoFixture(y),w=layout.earnings.find(w=>w.start===`${y}-01-01`);
    Object.assign(w,{bonus,paidPensionContribution:paid});
    if(variant==='minimum')w.regular=minimum;
    if(variant==='two-payments')layout.earnings.push({...efo,serial:71,start:`${y}-06-01`,end:`${y}-06-02`,contributionBase:2740,paidPensionContribution:274});
    if(variant==='one-day')Object.assign(efo,{end:efo.start,contributionBase:1370,paidPensionContribution:137});
    const r=get(layout),c=composedEfoPreparation(r,year(r,y));assert.ok(c,variant);
    const base=variant==='two-payments'?8220:variant==='one-day'?1370:5480;
    assert.deepEqual(c.row,{year:y,regular:w.regular+base,bonus:bonus??0,exempt:0,days:365});
    assert.equal(c.trace.monetaryCells.length,variant==='two-payments'?21:14);
    assert.equal(prepareSimplifiedPdf(r,efoConfirmation(r,y)).status,'prepared');
  }
});
for(const y of [2017,2021,2022])test(`retired EFO rejects malformed old-domain source records ${y}`,()=>{
  for(const variant of ['duplicate-ref','bad-ten-hour']) {
    const {layout,efo}=concurrentEfoFixture(y);
    if(variant==='duplicate-ref')layout.earnings.push({...efo,start:`${y}-06-01`,end:`${y}-06-02`,contributionBase:2740,paidPensionContribution:274});
    else layout.insurance.find(i=>i.start===`${y}-01-01`).tenHourWorkdays=-1;
    const r=get(layout);
    assert.equal(composedEfoPreparation(r,year(r,y)),undefined,variant);
    assert.equal(year(blockedYearProbe(r),y).concurrentEfoScenarioAvailable,false);
    assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
    assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  }
});
for(const y of [2017,2021,2022])test(`retired EFO UI exposes only the composed offer ${y}`,async()=>{
  const r=get(concurrentEfoFixture(y).layout),view=await renderPreview(r);
  const button=previewFind(view,n=>n.tag==='button'&&n.textContent===`${y}: EFO feltételes számítása`);assert.ok(button);
  const combined=previewFind(view,n=>n.className==='primary pdf-scenario-primary');assert.ok(combined);
  assert.match(previewText(view),/EFO-alapokat külön kifizetéseknek tekintjük/);
  assert.match(previewText(view),/EFO külön nettósítása nem igazolt/);
  if(y>=2020)assert.match(previewText(view),/havi járulékalapjának emelését külön feltételezésként kizárjuk/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {combined.click();assert.ok(previewFind(view.replacement,n=>n.className==='pdf-estimate-comparison'));}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('retired EFO preserves the 2021 common rejection controls',()=>{
  for(const mutate of [l=>l.earnings.at(-1).paidPensionContribution=null,l=>l.earnings.at(-1).regular=1,l=>l.earnings.push({...l.earnings.at(-1),serial:999})]) {
    const l=concurrentEfoFixture(2021).layout;mutate(l);const r=get(l);
    assert.equal(composedEfoPreparation(r,year(r,2021)),undefined);
    assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
    assert.equal(prepareSimplifiedPdf(r,accepted(r,scope(r,2021,'concurrent-efo'))).status,'unavailable');
  }
});

// Phase 264: the daily amount times the reported window is a reference,
// not an established per-payment pension cap. Preserve the legacy guard.
for(const y of [1997,1998,2006])for(const delta of [-1,0,1,100000])test(`mandate reporting window ${y}: daily reference plus ${delta}`,()=>{
  const l=concurrentMandateCareer(y),m=l.earnings.at(-1),daily=mixedDailyCeiling(y);
  if(y===2006)l.earnings.find(w=>w.start===`${y}-01-01`).regular=900000;
  Object.assign(m,{start:`${y}-05-01`,end:`${y}-05-01`,contributionBase:daily+delta});
  const r=get(l),entry=year(r,y),c=composedMandatePreparation(r,entry);assert.ok(c);
  const scope=c.scopes.find(s=>s.rule==='mandate-reporting-window-ceiling');
  assert.equal(!!frozenMandateObservation(r,entry),delta<=0);
  assert.equal(!!scope,delta>0);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');
  assert.equal(year(p,y).row.regular,l.earnings.find(w=>w.start===`${y}-01-01`).regular+60000+m.contributionBase);
  assert.equal(year(p,y).row.days,365);assert.equal(year(p,y).row.capDays,365);
  assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  assert.equal(p.assumptions.includes('confirmed-mandate-reporting-window-ceiling'),delta>0);
  if(delta>0) {
    assert.deepEqual(scope.sources,[{table:'earnings',page:m.page,serial:m.serial}]);
    assert.deepEqual(c.trace.mandateWindowExcesses,[{page:m.page,serial:m.serial,base:m.contributionBase,windowReference:daily}]);
    assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes.filter(s=>s!==scope))).status,'unavailable');
    assert.equal(estimatePdfComparison(r,[y]).status,'unavailable');
  } else assert.equal(c.trace.mandateWindowExcesses,undefined);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,accepted(r,...c.scopes)),/Concurrent mandate scenario/);
});
for(const y of [2006,2007,2008,2010,2012,2013])test(`mixed mandate reporting window ${y}: scope without cap enlargement`,()=>{
  const l=y===2013?mixedRegimeCareer(y,['contractor','ekho']):historicalMixedCareer(y,['contractor','ekho']);
  const m=l.earnings.find(e=>e.category==='contractor');Object.assign(m,{start:`${y}-05-01`,end:`${y}-05-01`});
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c);
  const scope=c.scopes.find(s=>s.rule==='mandate-reporting-window-ceiling');
  assert.equal(!!scope,y<=2012);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`));
  if(scope) {
    assert.deepEqual(scope.sources,[{table:'earnings',page:m.page,serial:m.serial}]);
    assert.equal(c.trace.historicalCeiling,c.row.days*mixedDailyCeiling(y));
    assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes.filter(s=>s!==scope))).status,'unavailable');
    const w=l.earnings.find(e=>e.start===`${y}-01-01`);
    w.regular=c.trace.historicalCeiling-c.trace.mandateBase-(y<=2007?500000:1000000)-c.trace.bonus+1;
    const over=get(l);assert.equal(composedMixedRegimePreparation(over,year(over,y)),undefined);
  }
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
  assert.throws(()=>privateMakFill(r,accepted(r,...c.scopes)),/(Mixed regime|EKHO) scenario/);
});
test('1998 short mandate window: original audit reproduction and explicit UI offer',async()=>{
  const l=concurrentMandateCareer(1998);Object.assign(l.earnings.at(-1),{start:'1998-05-01',end:'1998-05-01'});
  const r=get(l),c=composedMandatePreparation(r,year(r,1998));assert.ok(c);
  assert.equal(c.row.regular,750000);assert.equal(c.trace.historicalCeiling,1565850);
  assert.equal(c.trace.mandateWindowExcesses[0].windowReference,4290);
  const view=await renderPreview(r),offer=previewFind(view,n=>n.className==='pdf-scenario-offer');assert.ok(offer);
  assert.match(previewText(offer),/tényleges jogviszonyi plafonelszámolás nem igazolt/);
  const action=previewFind(offer,n=>n.tag==='button');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.ok(view.replacement);assert.match(previewText(view.replacement),/tényleges jogviszonyi plafonelszámolás nem igazolt/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 265: anchors determine paid days; additional reports consume only money.
function distinctWageCareer(y=2018) {
  const l=career(),w=l.earnings.find(r=>r.start===`${y}-01-01`);
  w.paidPensionContribution=360000;
  l.earnings.push(wage(y,{serial:985,start:`${y}-03-01`,end:`${y}-04-30`,regular:200000,paidPensionContribution:20000}),
    wage(y,{serial:986,start:`${y}-04-01`,end:`${y}-05-31`,regular:100000,paidPensionContribution:10000}));
  return l;
}
for(const y of [2006,2012,2013,2018,2020,2024])test(`distinct wage composition with multiple extra payments ${y}`,()=>{
  const r=get(distinctWageCareer(y)),entry=year(r,y),c=composedOverlappingWagePreparation(r,entry);
  assert.ok(c,JSON.stringify(entry.issues));
  assert.deepEqual(c.row,{year:y,regular:3900000,bonus:0,exempt:0,days:days(`${y}-01-01`,`${y}-12-31`)});
  assert.equal(c.trace.overlapDays,92);assert.equal(c.trace.monetaryCells.length,21);
  assert.equal(c.trace.assumedOrdinaryFloor,y>=2020);
  assert.equal(c.scopes.length,y<=2012||y>=2020?2:1);
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>s!==t))),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,p.input.serviceDays);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,a),/Overlapping wage scenario/);
});
// Captured from the actual legacy implementation before phase 271 retirement.
for(const [y,fixture,regular,service,net,valorised,final] of [
  [2002,()=>overlapWageCareer(2002),2300000,7670,1487750,9311827,289615],
  [2003,()=>overlapWageCareer(2003),2300000,7670,1558266,8540856,288270],
  [2019,nested2019Career,3600000,7305,2493900,4927946,274490],
])test(`phase 271 retired wage adapter checkpoints ${y}`,()=>{
  const r=get(fixture()),c=composedOverlappingWagePreparation(r,year(r,y));assert.ok(c);
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a),result=estimatePdfComparison(r,a);
  assert.equal(p.status,'prepared');assert.deepEqual(year(p,y).row,{year:y,regular,bonus:0,exempt:0,days:365});
  assert.equal(p.input.serviceDays,service);assert.equal(p.input.amountServiceDays,service);assert.equal(c.trace.monetaryCells.length,21);
  assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  for(const calc of [result.result.simplified,result.result.detailed.calculation]) {
    assert.equal(calc.final,final);const annual=calc.annual.find(e=>e.year===y);assert.equal(annual.net,net);assert.equal(annual.valorised,valorised);
  }
  for(const acceptance of [[y],{confirmations:[],legacyYears:[y]},accepted(r,scope(r,y,'overlapping-wages')),...c.scopes.map(s=>accepted(r,...c.scopes.filter(t=>s!==t)))]) {
    assert.equal(year(prepareSimplifiedPdf(r,acceptance),y).status,'unavailable');
  }
  assert.throws(()=>privateMakFill(r,a),/Overlapping wage scenario/);assert.throws(()=>privateModeComparison(r,[y]),/Comparison unavailable/);assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
});
test('distinct wages generalize 2014 EKHO while retaining separate scoped confirmation',()=>{
  const r=get(overlappingEkhoCareer()),c=composedEkhoPreparation(r,year(r,2014));assert.ok(c);
  const scope=c.scopes.find(s=>s.rule==='distinct-overlapping-wage-payments');assert.ok(scope);
  assert.equal(c.trace.overlapDays,183);assert.equal(c.trace.monetaryCells.length,35);
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),2014).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.deepEqual(year(p,2014).row,frozenEkhoObservation(r,year(r,2014)).row);
  assertRetiredEkhoAcceptance(r,2014);
  const comparison=estimatePdfComparison(r,a);assert.equal(comparison.status,'calculated');
  assert.equal(comparison.result.simplified.final,279180);assert.equal(comparison.result.detailed.calculation.final,279180);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
});
test('distinct wages compose with ordinary mandate without extra days',()=>{
  const l=distinctWageCareer(2018);l.earnings.push(wage(2018,{serial:987,category:'contractor',start:'2018-06-01',end:'2018-06-30',regular:null,contributionBase:100000,paidPensionContribution:10000}));
  const r=get(l),c=composedMandatePreparation(r,year(r,2018));assert.ok(c);
  assert.equal(c.trace.wageOverlapDays,92);assert.equal(c.trace.salary,3900000);assert.equal(c.trace.mandateBase,100000);assert.equal(c.row.days,365);assert.equal(c.trace.monetaryCells.length,28);
  const a=accepted(r,...c.scopes);assert.equal(prepareSimplifiedPdf(r,a).status,'prepared');
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!=='distinct-overlapping-wage-payments'))),2018).status,'unavailable');
});
for(const [name,mutate] of [
  ['duplicate-looking amounts',l=>l.earnings.push({...l.earnings.at(-1),serial:988,paidPensionContribution:9999})],
  ['duplicate source reference',l=>l.earnings.at(-1).serial=l.earnings.at(-2).serial],
  ['duplicate exact-window amount',l=>Object.assign(l.earnings.at(-1),{start:'2018-01-01',end:'2018-12-31',regular:3600000})],
  ['low anchor cannot be cured by extras',l=>{l.earnings.find(w=>w.start==='2018-01-01').regular=100;}],
  ['negative bonus',l=>l.earnings.at(-1).bonus=-1],
  ['missing contribution',l=>l.earnings.at(-1).paidPensionContribution=null],
  ['unrecognised day',l=>l.insurance.find(w=>w.start==='2018-01-01').recognisedDays--],
  ['negative workdays',l=>l.insurance.find(w=>w.start==='2018-01-01').tenHourWorkdays=-1],
])test(`distinct wage composition rejects ${name}`,()=>{
  const l=distinctWageCareer();mutate(l);const r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2018)),undefined);
});

test('distinct wages preserve historical row and annual ceiling checks',()=>{
  const l=distinctWageCareer(2006),cap=17330*365;
  const anchor=l.earnings.find(w=>w.start==='2006-01-01');anchor.regular=cap-300000;
  let r=get(l),c=composedOverlappingWagePreparation(r,year(r,2006));assert.ok(c);assert.equal(c.trace.annualLimit,cap);assert.equal(c.row.regular,cap);
  anchor.regular++;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2006)),undefined);
  anchor.regular=3600000;const extra=l.earnings.at(-1);extra.regular=17330*61+1;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2006)),undefined);
});
test('distinct wages do not extend a partial paid period or invent missing days',()=>{
  const l=distinctWageCareer(2018),anchor=l.earnings.find(w=>w.start==='2018-01-01'),i=l.insurance.find(w=>w.start==='2018-01-01');
  anchor.end=i.end='2018-06-30';i.recognisedDays=181;
  const total=l.insurance.reduce((n,r)=>n+r.recognisedDays,0);Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
  let r=get(l),c=composedOverlappingWagePreparation(r,year(r,2018));assert.ok(c);assert.equal(c.row.days,181);
  l.earnings.at(-1).end='2018-07-01';r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2018)),undefined);
});
test('distinct wage scope and Hungarian UI offer agree, modern floor separately disclosed',async()=>{
  const r=get(distinctWageCareer(2024)),view=await renderPreview(r);
  const button=previewFind(view,n=>n.tag==='button'&&n.textContent==='2024: átfedő munkabérek – külön kifizetések');assert.ok(button);
  assert.match(previewText(view),/nem helyesbítésnek/);assert.match(previewText(view),/havi járulékalap-emelés hiánya külön feltételezés/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {button.click();assert.match(previewText(view.replacement),/Feltételes számítás: 2024/);assert.match(previewText(view.replacement),/Átfedő munkabér \(feltételes\)/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 266: exact, non-earning unidentified intervals; never relabel the PDF.
const unknownRule='unidentified-non-earning-absence';
function unidentifiedOrdinaryFixture(y,category='other') {
  const l=partialLeaveCareer(y),w=l.earnings.find(w=>w.start===`${y}-01-01`);
  w.regular=3600000;w.paidPensionContribution=300000;
  const a=l.earnings.at(-1);delete a.unpaidLeave;a.category=category;
  return l;
}
for(const y of [2006,2008,2012])for(const category of ['other','unpaid'])test(`phase 266 exact unidentified ${category} ${y}`,()=>{
  const l=unidentifiedOrdinaryFixture(y,category),r=get(l),copy=structuredClone(r),entry=year(r,y),c=ordinaryAbsencePreparation(r,entry),scope=ordinaryAbsenceScope(r,entry);
  assert.equal(c.status,'prepared',JSON.stringify({issues:entry.issues,c}));assert.equal(scope.rule,unknownRule);
  assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`)-10);assert.equal(c.row.capDays,c.row.days);
  assert.equal(c.trace.assumedUnidentifiedAbsenceDays,10);assert.equal(c.trace.monetaryCells.length,2*monetaryFields.length);
  assert.equal(c.proportionalService,undefined);
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,{...scope,rule:'capped-ordinary-absence'})),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,{...scope,sources:scope.sources.slice(1)})),y).status,'unavailable');
  const a=accepted(r,scope),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.ok(p.assumptions.includes('confirmed-unidentified-non-earning-absence'));
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,a),/Historical unpaid leave scenario/);assert.deepEqual(r,copy);
});
test('phase 266 legacy 2004 mandate agrees with composed calculation',()=>{
  const r=get(partialMandateCareer()),{next}=auditComparable(r,2004,'concurrent-mandate',frozenMandateObservation,composedMandatePreparation);
  assert.equal(next.trace.assumedUnidentifiedAbsenceDays,10);assert.ok(next.scopes.some(s=>s.rule===unknownRule));
});
for(const y of [2006,2007,2008,2012])test(`phase 266 EKHO and independent unidentified wage absence ${y}`,()=>{
  const l=ekhoCareer(y),i=l.insurance.find(r=>r.start===`${y}-01-01`),e=l.earnings.at(-1);
  i.recognisedDays-=5;resetComposedService(l);
  l.earnings.push(wage(y,{serial:91,category:'unpaid',start:`${y}-10-01`,end:`${y}-10-05`,regular:null,unpaidDays:5}));
  e.paidPensionContribution=y<=2007?40000:39000;
  const r=get(l),c=composedEkhoPreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(c.trace.assumedUnidentifiedAbsenceDays,5);assert.equal(c.row.days,i.recognisedDays);
  const scope=c.scopes.find(s=>s.rule===unknownRule);assert.ok(scope);assert.equal(c.trace.monetaryCells.length,3*monetaryFields.length);
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,p.input.amountServiceDays);
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.throws(()=>privateMakFill(r,a),/EKHO scenario not representable/);
  e.end=`${y}-10-01`;const overlap=get(l),d=composedEkhoPreparation(overlap,year(overlap,y));assert.ok(d);assert.deepEqual(d.row,c.row);
  for(const rule of [unknownRule,'special-payment-absence-envelope']) {
    assert.ok(d.scopes.some(s=>s.rule===rule));assert.equal(year(prepareSimplifiedPdf(overlap,accepted(overlap,...d.scopes.filter(s=>s.rule!==rule))),y).status,'unavailable');
  }
  assert.equal(prepareSimplifiedPdf(overlap,accepted(overlap,...d.scopes)).status,'prepared');
});
test('phase 266 rejects malformed or insufficient unknown absence evidence',()=>{
  for(const modify of [
    l=>l.earnings.at(-1).unpaidDays--,
    l=>l.earnings.at(-1).regular=1,
    l=>l.earnings.at(-1).paidPensionContribution=1,
    l=>l.earnings.at(-1).sicknessBenefit=true,
    l=>l.earnings.at(-1).cooperativeSubtype='member',
    l=>l.earnings.at(-1).category='ambiguous',
    l=>l.earnings.at(-1).start='2008-02-30',
    l=>l.earnings.push({...l.earnings.at(-1),serial:51}),
    l=>{l.insurance.find(i=>i.start==='2008-01-01').recognisedDays++;resetComposedService(l);},
    l=>{l.earnings.find(w=>w.start==='2008-01-01').regular=10000;},
    l=>{l.earnings.find(w=>w.start==='2008-01-01').regular=1e9;},
    l=>{l.serviceStatements[0].days++;},
    l=>{l.earnings.pop();},
  ]) {
    const l=unidentifiedOrdinaryFixture(2008);modify(l);const r=get(l);
    assert.equal(ordinaryAbsenceScope(r,year(r,2008)),undefined,modify.toString());assert.equal(year(prepareSimplifiedPdf(r),2008).status,'unavailable');
  }
});
test('phase 266 unidentified absorption does not leak into modern or early regimes',()=>{
  for(const y of [2013,2021]) {
    const r=get(unidentifiedOrdinaryFixture(y));assert.equal(ordinaryAbsenceScope(r,year(r,y)),undefined);
    assert.notEqual(ordinaryAbsencePreparation(r,year(r,y)).status,'prepared');
  }
});
test('phase 266 unknown absence offer explicitly discloses the unresolved cause',async()=>{
  const r=get(unidentifiedOrdinaryFixture(2008)),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2008: nem azonosított távollét – feltételes számítás');assert.ok(action);
  assert.match(previewText(view),/a távollét jogcíme nem igazolt/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/10 nap nem azonosított távollét/);assert.match(previewText(view.replacement),/Feltételes számítás: 2008/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('phase 266 first supported year, previous year and partial-period cap boundary',()=>{
  for(const y of [1996,1997,2012]) {
    const l=cappedAbsenceCareer(y,'leave','exact',{partial:true,bonus:0}),a=l.earnings.at(-1),w=l.earnings.find(e=>e.serial===80);
    delete a.unpaidLeave;a.category='other';
    const cap=(days(w.start,w.end)-7)*dailyLimits229[y-1994];w.regular=cap;
    const r=get(l),scope=ordinaryAbsenceScope(r,year(r,y));
    if(y===1996){assert.equal(scope,undefined);continue;}
    assert.equal(scope.rule,unknownRule);const c=ordinaryAbsencePreparation(r,year(r,y));assert.equal(c.trace.historicalCeiling,cap);
    w.regular++;const excess=get(l);assert.equal(ordinaryAbsenceScope(excess,year(excess,y)),undefined);
  }
});
test('phase 266 disjoint ordinary owners with exact sickness retain separate recognised and divisor days',()=>{
  const l=cappedComposedCareer(2008,'exact'),a=l.earnings.find(e=>e.serial===904);delete a.unpaidLeave;a.category='other';
  const r=get(l),scope=ordinaryAbsenceScope(r,year(r,2008)),c=ordinaryAbsencePreparation(r,year(r,2008));
  assert.equal(scope.rule,unknownRule);assert.equal(c.status,'prepared');assert.equal(c.trace.assumedUnidentifiedAbsenceDays,4);
  assert.equal(c.trace.recognisedDays-c.row.days,6);assert.equal(c.trace.relationships.length,3);assert.equal(c.trace.relationships[0].absences[0].serial,904);
  assert.equal(c.trace.monetaryCells.length,5*monetaryFields.length);
  assert.equal(estimatePdfComparison(r,accepted(r,scope)).status,'calculated');
  a.end='2008-05-15';a.unpaidDays=days(a.start,a.end);const unowned=get(l);assert.equal(ordinaryAbsenceScope(unowned,year(unowned,2008)),undefined);
});

// Phase 267: combine distinct extra wage money with independently reconciled
// day evidence. No absence-date allocation from additional payment reports.
const wageAbsenceRule='distinct-wage-exact-absences';
function wageAbsenceCareer(y,kind='leave',family='ordinary') {
  const l=distinctWageCareer(y),i=l.insurance.find(w=>w.start===`${y}-01-01`);
  l.earnings.push(wage(y,{serial:990,category:kind==='unknown'?'other':'unpaid',start:`${y}-10-01`,end:`${y}-10-10`,regular:null,unpaidDays:10,
    ...(kind==='leave'?{unpaidLeave:true}:kind==='sickness'?{sicknessBenefit:true}:{})}));
  if(kind!=='sickness')i.recognisedDays-=10;
  resetComposedService(l);
  if(family==='mandate')l.earnings.push(wage(y,{serial:991,category:'contractor',start:`${y}-06-01`,end:`${y}-06-30`,regular:null,contributionBase:100000,paidPensionContribution:10000}));
  if(family==='ekho')l.earnings.push(wage(y,{serial:991,category:'ekho',ekhoEvidence:true,start:`${y}-06-01`,end:`${y}-09-30`,regular:null,contributionBase:1000000,paidPensionContribution:y<=2007?40000:39000}));
  return l;
}
const wageAbsencePrepare={ordinary:composedOverlappingWagePreparation,mandate:composedMandatePreparation,ekho:composedEkhoPreparation};
for(const [y,kind,family] of [
  [2006,'leave','ordinary'],[2008,'sickness','ordinary'],[2012,'unknown','ordinary'],[2013,'leave','ordinary'],[2018,'sickness','ordinary'],[2024,'leave','ordinary'],
  [2006,'leave','mandate'],[2012,'unknown','mandate'],[2018,'sickness','mandate'],[2020,'leave','mandate'],
  [2007,'leave','ekho'],[2012,'unknown','ekho'],[2013,'leave','ekho'],[2024,'sickness','ekho'],
])test(`phase 267 distinct wage and exact absence ${y} ${kind} ${family}`,()=>{
  const l=wageAbsenceCareer(y,kind,family),r=get(l),copy=structuredClone(r),entry=year(r,y),c=wageAbsencePrepare[family](r,entry);
  assert.ok(c,JSON.stringify(entry.issues));
  const expectedDays=days(`${y}-01-01`,`${y}-12-31`)-10;
  const gross=3900000+(family==='mandate'?100000:family==='ekho'?(y<=2007?500000:610000):0);
  assert.equal(c.row.regular,gross);assert.equal(c.row.days,expectedDays);
  assert.deepEqual(c.trace.wageAbsences,{leaveDays:kind==='sickness'?0:10,sicknessDays:kind==='sickness'?10:0});
  assert.equal(c.trace.monetaryCells.length,entry.sources.length*monetaryFields.length);
  assert.equal(c.trace.monetaryCells.filter(x=>x.source.serial===990&&x.value!==null&&x.value!==0).length,0);
  assert.equal(c.trace.assumedUnidentifiedAbsenceDays,kind==='unknown'?10:undefined);
  if(y<=2012)assert.equal(c.trace.historicalCeiling??c.trace.annualLimit,expectedDays*mixedDailyCeiling(y));
  const scope=c.scopes.find(s=>s.rule===wageAbsenceRule);assert.ok(scope);assert.ok(scope.sources.some(s=>s.table==='earnings'&&s.serial===990));
  assert.ok(c.scopes.some(s=>s.rule==='distinct-overlapping-wage-payments'));
  assert.equal(c.scopes.some(s=>s.rule===unknownRule),kind==='unknown');
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==s))),y).status,'unavailable',s.rule);
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.deepEqual(year(p,y).row,c.row);
  assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.ok(p.assumptions.includes('confirmed-distinct-wage-exact-absences'));
  if(kind==='unknown')assert.ok(p.assumptions.includes('confirmed-unidentified-non-earning-absence'));
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,a),/(Overlapping wage|Concurrent mandate|EKHO) scenario/);assert.deepEqual(r,copy);
});
for(const [name,mutate] of [
  ['extra entirely within absence',l=>Object.assign(l.earnings.find(w=>w.serial===986),{start:'2012-10-01',end:'2012-10-10'})],
  ['unreconciled recognition',l=>{l.insurance.find(i=>i.start==='2012-01-01').recognisedDays--;resetComposedService(l);}],
  ['count-only absence',l=>l.earnings.find(w=>w.serial===990).end='2012-10-11'],
  ['monetary absence',l=>l.earnings.find(w=>w.serial===990).regular=1],
  ['identical same-window anchor',l=>Object.assign(l.earnings.find(w=>w.serial===986),{start:'2012-01-01',end:'2012-12-31',regular:l.earnings.find(w=>w.start==='2012-01-01').regular})],
  ['low anchor cannot be cured by extra wage',l=>l.earnings.find(w=>w.start==='2012-01-01').regular=100],
  ['duplicate absence',l=>l.earnings.push({...l.earnings.find(w=>w.serial===990),serial:992})],
  ['duplicate source reference',l=>l.earnings.find(w=>w.serial===990).serial=986],
])test(`phase 267 distinct wages reject ${name}`,()=>{
  const l=wageAbsenceCareer(2012);mutate(l);const r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
});
for(const family of ['mandate','ekho'])test(`phase 267 special payment entirely within exact absence remains blocked ${family}`,()=>{
  const l=wageAbsenceCareer(2012,'leave',family);Object.assign(l.earnings.at(-1),{start:'2012-10-01',end:'2012-10-10'});const r=get(l);
  assert.equal(wageAbsencePrepare[family](r,year(r,2012)),undefined);
});
test('phase 267 reduced historical ceiling exact boundary; extra wages do not restore cap days',()=>{
  const l=wageAbsenceCareer(2012),w=l.earnings.find(w=>w.start==='2012-01-01'),cap=356*21700;
  w.regular=cap-300000;
  let r=get(l),c=composedOverlappingWagePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.trace.annualLimit,cap);assert.equal(c.row.regular,cap);
  w.regular++;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
});
test('phase 267 UI discloses exact and unidentified absences with distinct wage acceptance',async()=>{
  const r=get(wageAbsenceCareer(2012,'unknown')),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2012: átfedő munkabérek – külön kifizetések');assert.ok(action);
  assert.match(previewText(view),/a további munkabérsorok nem fedhetik ezeket a napokat/);assert.match(previewText(view),/a távollét jogcíme nem igazolt/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/10 nap nem azonosított távollét/);assert.match(previewText(view.replacement),/Feltételes számítás: 2012/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('phase 267 disjoint wage anchors reconcile each absence; extras can bridge adjacent paid anchors',()=>{
  const l=wageAbsenceCareer(2012,'unknown'),w=l.earnings.find(w=>w.start==='2012-01-01'),i=l.insurance.find(w=>w.start==='2012-01-01');
  Object.assign(w,{end:'2012-06-30',regular:1800000});Object.assign(i,{end:w.end,recognisedDays:182});
  const second=wage(2012,{serial:993,start:'2012-07-01',regular:1800000,paidPensionContribution:180000});
  l.earnings.push(second);l.insurance.push(insurance(second,{recognisedDays:174}));
  l.earnings.push(wage(2012,{serial:994,category:'unpaid',sicknessBenefit:true,start:'2012-02-01',end:'2012-02-04',regular:null,unpaidDays:4}));
  Object.assign(l.earnings.find(e=>e.serial===986),{start:'2012-06-15',end:'2012-07-15'});resetComposedService(l);
  let r=get(l),c=composedOverlappingWagePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.days,352);assert.equal(c.row.regular,3900000);
  assert.deepEqual(c.trace.wageAbsences,{leaveDays:10,sicknessDays:4});assert.equal(c.trace.annualLimit,352*21700);
  assert.equal(prepareSimplifiedPdf(r,accepted(r,...c.scopes)).input.serviceDays,r.recognisedDays);
  // An exact absence straddling two separate owners is not attributable.
  Object.assign(l.earnings.find(e=>e.serial===990),{start:'2012-06-26',end:'2012-07-05'});
  r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
});
for(const family of ['ordinary','mandate','ekho'])test(`phase 267 ${family} agrees with equivalent single-payment reference netting`,()=>{
  // Synthetic reference only: a separate record set with the same known
  // aggregate amounts and day evidence, not a reconstruction in production.
  const l=wageAbsenceCareer(2012,'unknown',family),r=get(l),c=wageAbsencePrepare[family](r,year(r,2012));assert.ok(c);
  const a=accepted(r,...c.scopes),p=estimatePdfComparison(r,a);assert.equal(p.status,'calculated');
  const q=structuredClone(l);q.earnings=q.earnings.filter(e=>![985,986].includes(e.serial));q.earnings.find(e=>e.start==='2012-01-01').regular=3900000;
  const reference=get(q),entry=year(reference,2012);
  const scopes=family==='ordinary'?[ordinaryAbsenceScope(reference,entry)]:wageAbsencePrepare[family](reference,entry).scopes;
  const b=estimatePdfComparison(reference,accepted(reference,...scopes));assert.equal(b.status,'calculated');
  assert.deepEqual(p.result.simplified,b.result.simplified);assert.deepEqual(p.result.detailed.calculation,b.result.detailed.calculation);
});
test('phase 267 modern floor scope includes absence evidence and rejects wrong career total',()=>{
  const l=wageAbsenceCareer(2024),r=get(l),c=composedOverlappingWagePreparation(r,year(r,2024));assert.ok(c);
  assert.ok(c.scopes.find(s=>s.rule==='distinct-wage-ordinary-floor').sources.some(s=>s.table==='earnings'&&s.serial===990));
  l.serviceStatements[0].days++;const wrong=get(l);assert.equal(composedOverlappingWagePreparation(wrong,year(wrong,2024)),undefined);
});

// Phase 268: reuse wage anchors, monetary ledger and exact absence evidence
// in EFO and mixed preparation; extra money never adds days or cap capacity.
function phase268Career(y,kind,family) {
  const l=kind?wageAbsenceCareer(y,kind,family==='mixed'?'ekho':'ordinary'):distinctWageCareer(y);
  if(!kind&&family==='mixed')l.earnings.push(wage(y,{serial:991,category:'ekho',ekhoEvidence:true,start:`${y}-06-01`,end:`${y}-09-30`,regular:null,contributionBase:1000000,paidPensionContribution:y<=2007?40000:39000}));
  const from=`${y}-08-01`,to=`${y}-08-02`,base=efoIntervalBaseCandidates(from,to).at(-1);
  l.earnings.push(wage(y,{serial:995,category:'casual-employment',casualEmploymentEvidence:true,start:from,end:to,regular:null,contributionBase:base,paidPensionContribution:base/10}));
  if(family==='mixed')l.earnings.push(wage(y,{serial:996,category:'contractor',start:`${y}-06-01`,end:`${y}-06-30`,regular:null,contributionBase:100000,paidPensionContribution:10000}));
  return l;
}
const phase268Prepare={efo:composedEfoPreparation,mixed:composedMixedRegimePreparation};
for(const family of ['efo','mixed'])for(const [y,kind] of [[2010,null],[2012,'unknown'],[2018,'leave'],[2020,null],[2024,'sickness']])test(`phase 268 ${family} distinct wages ${y} ${kind}`,()=>{
  const l=phase268Career(y,kind,family),r=get(l),entry=year(r,y),c=phase268Prepare[family](r,entry);assert.ok(c,JSON.stringify(entry.issues));
  const expected=days(`${y}-01-01`,`${y}-12-31`)-(kind?10:0);
  assert.equal(c.trace.salary,3900000);assert.equal(c.row.days,expected);assert.equal(c.trace.wageOverlapDays,92);
  assert.equal(c.row.regular,3900000+l.earnings.find(e=>e.serial===995).contributionBase+(family==='mixed'?710000:0));
  assert.equal(c.trace.monetaryCells.length,entry.sources.length*monetaryFields.length);
  if(y<=2012)assert.equal(c.row.capDays,expected);
  assert.equal(c.scopes.some(s=>s.rule===wageAbsenceRule),!!kind);
  assert.ok(c.scopes.some(s=>s.rule==='distinct-overlapping-wage-payments'));
  assert.equal(c.scopes.some(s=>s.rule===unknownRule),kind==='unknown');
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable',scope.rule);
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.deepEqual(year(p,y).row,c.row);
  assert.equal(p.input.amountServiceDays,r.recognisedDays);assert.equal(p.input.serviceDays,r.recognisedDays);
  assert.equal(p.assumptions.includes('confirmed-distinct-wage-exact-absences'),!!kind);
  assert.equal(p.assumptions.includes('confirmed-unidentified-non-earning-absence'),kind==='unknown');
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,a));
});
for(const family of ['efo','mixed'])for(const [name,mutate] of [
  ['extra entirely within leave',l=>Object.assign(l.earnings.find(e=>e.serial===986),{start:'2012-10-01',end:'2012-10-10'})],
  ['EFO crosses leave',l=>Object.assign(l.earnings.find(e=>e.serial===995),{start:'2012-10-01',end:'2012-10-02'})],
  ['identical same-window anchor',l=>Object.assign(l.earnings.find(e=>e.serial===986),{start:'2012-01-01',end:'2012-12-31',regular:l.earnings.find(e=>e.start==='2012-01-01').regular})],
  ['low anchor',l=>l.earnings.find(e=>e.start==='2012-01-01').regular=100],
  ['duplicate source',l=>l.earnings.find(e=>e.serial===995).serial=986],
  ['unreconciled service',l=>{l.insurance.find(i=>i.start==='2012-01-01').recognisedDays--;resetComposedService(l);}],
])test(`phase 268 ${family} rejects ${name}`,()=>{
  const l=phase268Career(2012,'leave',family);mutate(l);const r=get(l);assert.equal(phase268Prepare[family](r,year(r,2012)),undefined);
});
for(const family of ['efo','mixed'])test(`phase 268 ${family} matches equivalent aggregate wage without absences`,()=>{
  const l=phase268Career(2018,null,family),r=get(l),c=phase268Prepare[family](r,year(r,2018));assert.ok(c);
  const p=estimatePdfComparison(r,accepted(r,...c.scopes));assert.equal(p.status,'calculated');
  l.earnings=l.earnings.filter(e=>![985,986].includes(e.serial));l.earnings.find(e=>e.start==='2018-01-01').regular=3900000;
  const q=get(l),d=phase268Prepare[family](q,year(q,2018));assert.ok(d);assert.deepEqual(c.row,d.row);
  const v=estimatePdfComparison(q,accepted(q,...d.scopes));assert.equal(v.status,'calculated');assert.deepEqual(p.result.simplified,v.result.simplified);assert.deepEqual(p.result.detailed.calculation,v.result.detailed.calculation);
});
for(const family of ['efo','mixed'])test(`phase 268 ${family} reduced cap at exact boundary`,()=>{
  const l=phase268Career(2012,'leave',family),w=l.earnings.find(e=>e.start==='2012-01-01'),cap=356*21700;
  w.regular=cap-300000-(family==='mixed'?1100000:0);
  let r=get(l),c=phase268Prepare[family](r,year(r,2012));assert.ok(c);assert.equal(c.row.capDays,356);assert.equal(netEarnings(c.row).ceiling,cap);
  w.regular++;r=get(l);assert.equal(phase268Prepare[family](r,year(r,2012)),undefined);
});
for(const y of [2006,2007,2008,2009])test(`phase 268 historical mixed distinct wages without EFO ${y}`,()=>{
  const l=distinctWageCareer(y),e=historicalMixedCareer(y,['contractor','ekho']).earnings.filter(e=>e.category!=='employee');l.earnings.push(...e);
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(c.trace.salary,3900000);assert.equal(c.row.regular,4150000+(y<=2007?500000:610000));
  assert.equal(c.row.capDays,days(`${y}-01-01`,`${y}-12-31`));assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
for(const family of ['efo','mixed'])test(`phase 268 ${family} UI discloses and accepts distinct wage and absence scopes`,async()=>{
  const r=get(phase268Career(2012,'unknown',family)),view=await renderPreview(r),label=family==='efo'?'2012: EFO feltételes számítása':'2012: vegyes keresetek feltételes számítása',action=previewFind(view,n=>n.tag==='button'&&n.textContent===label);assert.ok(action);
  assert.match(previewText(view),/külön kifizetésnek tekintjük, nem helyesbítésnek/);assert.match(previewText(view),/a további munkabérsorok nem fedhetik ezeket a napokat/);assert.match(previewText(view),/a távollét jogcíme nem igazolt/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/10 nap nem azonosított távollét/);assert.match(previewText(view.replacement),/Feltételes számítás: 2012/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('phase 268 mixed overlap with distinct wages still reconciles unique service',()=>{
  const l=overlappingMixedCareer(2021);l.earnings.push(wage(2021,{serial:985,start:'2021-03-01',end:'2021-04-30',regular:200000,paidPensionContribution:20000}));
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,2021));assert.ok(c,JSON.stringify(year(r,2021).issues));assert.equal(c.trace.salary,2000000);assert.equal(c.row.days,244);assert.equal(c.trace.overlapDays,62);assert.equal(c.trace.wageOverlapDays,61);
  assert.equal(prepareSimplifiedPdf(r,accepted(r,...c.scopes)).status,'prepared');
});
for(const family of ['efo','mixed'])test(`phase 268 ${family} independent EFO days do not enlarge reduced historical ceiling`,()=>{
  const l=phase268Career(2012,'leave',family),w=l.earnings.find(e=>e.start==='2012-01-01'),i=l.insurance.find(e=>e.start===w.start),e=l.earnings.find(e=>e.serial===995);
  w.end='2012-11-30';i.end=w.end;i.recognisedDays=days(i.start,i.end)-10;
  Object.assign(e,{start:'2012-12-01',end:'2012-12-02'});l.insurance.push(insurance(e,{category:'casual-employment',casualEmploymentEvidence:true}));resetComposedService(l);
  const capDays=325,cap=capDays*21700;w.regular=cap-300000-(family==='mixed'?1100000:0);
  let r=get(l),c=phase268Prepare[family](r,year(r,2012));assert.ok(c,JSON.stringify(year(r,2012).issues));assert.equal(c.row.days,327);assert.equal(c.row.capDays,capDays);assert.equal(netEarnings(c.row).ceiling,cap);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,r.recognisedDays);
  w.regular++;r=get(l);assert.equal(phase268Prepare[family](r,year(r,2012)),undefined);
});
test('phase 268 mixed exact absences do not relax cross-category insurance overlap guard',()=>{
  const l=phase268Career(2012,'leave','mixed'),m=l.earnings.find(e=>e.serial===996);
  m.contributionBase=200000;m.paidPensionContribution=20000;
  l.insurance.push(insurance(m,{category:'contractor'}));resetEkhoUniqueService(l);
  const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2012)),undefined);
});

// Phase 269: same-window payment groups (one insurance owner, no absences).
const sameWindowRule='distinct-wage-same-window';
function sameWindowCareer(y,family='ordinary') {
  const l=family==='efo'||family==='mixed'?phase268Career(y,null,family):distinctWageCareer(y);
  const w=l.earnings.find(e=>e.start===`${y}-01-01`);
  // Neither exact-window row independently establishes the annual minimum
  // in the 2021 fixture. Their group can; narrower extras cannot.
  w.regular=1800000;
  Object.assign(l.earnings.find(e=>e.serial===986),{start:w.start,end:w.end,regular:1800001,paidPensionContribution:180000});
  if(family==='mandate')l.earnings.push(wage(y,{serial:996,category:'contractor',start:`${y}-06-01`,end:`${y}-06-30`,regular:null,contributionBase:100000,paidPensionContribution:10000}));
  if(family==='ekho')l.earnings.push(wage(y,{serial:991,category:'ekho',ekhoEvidence:true,start:`${y}-06-01`,end:`${y}-09-30`,regular:null,contributionBase:1000000,paidPensionContribution:y<=2007?40000:39000}));
  return l;
}
const phase269Prepare={...wageAbsencePrepare,...phase268Prepare};
// 2024 minimum wage is higher than 3.6m; use 2021 for the modern test.
for(const family of ['ordinary','mandate','ekho','efo','mixed'])for(const y of [2012,2018,2021])test(`phase 269 ${family} same-window group ${y}`,()=>{
  const l=sameWindowCareer(y,family),r=get(l),entry=year(r,y),c=phase269Prepare[family](r,entry);assert.ok(c,JSON.stringify(entry.issues));
  assert.equal(c.trace.sameWindowGroups,1);assert.equal(c.trace.salary??c.trace.regular,3800001);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`));
  assert.equal(c.trace.monetaryCells.length,entry.sources.length*monetaryFields.length);
  const group=c.scopes.find(s=>s.rule===sameWindowRule);assert.ok(group);assert.equal(group.sources.length,3);assert.ok(group.sources.some(s=>s.serial===986));assert.ok(!group.sources.some(s=>s.serial===985&&s.table==='earnings'));
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable',scope.rule);
  const a=accepted(r,...c.scopes),p=estimatePdfComparison(r,a);assert.equal(p.status,'calculated');
  const prepared=prepareSimplifiedPdf(r,a);assert.ok(prepared.assumptions.includes('confirmed-distinct-wage-same-window'));assert.equal(prepared.input.serviceDays,prepared.input.amountServiceDays);assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,a));
  if(y>=2020)assert.ok(c.scopes.find(s=>s.rule.endsWith('ordinary-floor')).sources.some(s=>s.serial===986&&s.table==='earnings'));
  // Independent reference: explicitly supplied single anchor with the known
  // same-window total, not a synthetic production source row.
  const q=structuredClone(l);q.earnings=q.earnings.filter(e=>e.serial!==986);q.earnings.find(e=>e.start===`${y}-01-01`).regular=3600001;
  const ref=get(q),d=phase269Prepare[family](ref,year(ref,y));assert.ok(d);assert.deepEqual(c.row,d.row);
  const result=estimatePdfComparison(ref,accepted(ref,...d.scopes));assert.equal(result.status,'calculated');assert.deepEqual(p.result.simplified,result.result.simplified);assert.deepEqual(p.result.detailed.calculation,result.result.detailed.calculation);
});
test('phase 269 same-window 2003 group retains its separate evidence scope',()=>{
  const r=get(overlapWageCareer(2003)),c=composedOverlappingWagePreparation(r,year(r,2003));assert.ok(c);assert.equal(c.trace.sameWindowGroups,1);assert.equal(c.trace.overlapDays,181);
  assert.ok(c.scopes.some(s=>s.rule==='distinct-wage-same-window'));
  assert.equal(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!=='distinct-wage-same-window'))).status,'unavailable');
});
test('phase 269 same-window group minimum is a monetary threshold and excludes narrower extras',()=>{
  const l=sameWindowCareer(2018),w=l.earnings.find(e=>e.start==='2018-01-01'),b=l.earnings.find(e=>e.serial===986),minimum=138000*12;
  w.regular=800000;b.regular=minimum-w.regular-1;
  let r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2018)),undefined);
  b.regular++;r=get(l);assert.ok(composedOverlappingWagePreparation(r,year(r,2018)));
});
test('phase 269 same-window group order does not change calculation',()=>{
  const l=sameWindowCareer(2018),r=get(l),c=composedOverlappingWagePreparation(r,year(r,2018));assert.ok(c);
  l.earnings.reverse();const q=get(l),d=composedOverlappingWagePreparation(q,year(q,2018));assert.ok(d);assert.deepEqual(c.row,d.row);
});
test('phase 269 historical same-window group cap is shared by the matched interval',()=>{
  const l=overlapWageCareer(2003),a=l.earnings.find(e=>e.serial===80),b=l.earnings.find(e=>e.serial===82),other=l.earnings.find(e=>e.serial===81);
  const limit=mixedDailyCeiling(2003)*181;other.regular=600000;a.regular=Math.floor(limit/2)-1;b.regular=limit-a.regular;
  let r=get(l);assert.ok(composedOverlappingWagePreparation(r,year(r,2003)));
  b.regular++;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2003)),undefined);
});
for(const [name,mutate] of [
  ['identical amounts',l=>l.earnings.find(e=>e.serial===986).regular=l.earnings.find(e=>e.start==='2018-01-01').regular],
  ['missing contribution',l=>l.earnings.find(e=>e.serial===986).paidPensionContribution=null],
  ['duplicate reference',l=>l.earnings.find(e=>e.serial===986).serial=l.earnings.find(e=>e.start==='2018-01-01').serial],
  ['negative bonus',l=>l.earnings.find(e=>e.serial===986).bonus=-1],
  ['partial recognition',l=>{l.insurance.find(e=>e.start==='2018-01-01').recognisedDays--;resetComposedService(l);}],
])test(`phase 269 rejects ${name}`,()=>{
  const l=sameWindowCareer(2018);mutate(l);const r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2018)),undefined);
});
test('phase 269 same-window offer discloses group minimum and accepts separate scope',async()=>{
  const r=get(sameWindowCareer(2018)),view=await renderPreview(r),button=previewFind(view,n=>n.tag==='button'&&n.textContent==='2018: átfedő munkabérek – külön kifizetések');assert.ok(button);assert.match(previewText(view),/A minimálbért az összegükhöz mérjük/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {button.click();assert.match(previewText(view.replacement),/Feltételes számítás: 2018/);assert.match(previewText(view.replacement),/A minimálbért az összegükhöz mérjük/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 270: a separately confirmed, money-only additional wage payment
// may span exact reconciled absences of its unique ordinary owner.
const wageEnvelopeRule='distinct-wage-absence-envelope';
const phase270Prepare={...wageAbsencePrepare,...phase268Prepare};
function wageEnvelopeCareer(y,kind,family) {
  const l=['efo','mixed'].includes(family)?phase268Career(y,kind,family):wageAbsenceCareer(y,kind,family);
  Object.assign(l.earnings.find(w=>w.serial===986),{start:`${y}-09-20`,end:`${y}-10-10`});
  return l;
}
for(const family of ['ordinary','mandate','ekho','efo','mixed'])for(const [y,kind] of [[2012,'unknown'],[2018,'leave'],[2024,'sickness']])test(`phase 270 ${family} ${y} ${kind} payment envelope`,()=>{
  const l=wageEnvelopeCareer(y,kind,family),r=get(l),entry=year(r,y),prepare=phase270Prepare[family],c=prepare(r,entry);
  assert.ok(c,JSON.stringify(entry.issues));
  const reference=get(['efo','mixed'].includes(family)?phase268Career(y,kind,family):wageAbsenceCareer(y,kind,family)),d=prepare(reference,year(reference,y));
  assert.ok(d);assert.deepEqual(c.row,d.row);
  assert.equal(c.trace.wageAbsences.spanningPayments,1);
  assert.equal(c.trace.monetaryCells.length,entry.sources.length*monetaryFields.length);
  assert.equal(c.trace.monetaryCells.find(x=>x.source.serial===986&&x.source.field==='regular').value,100000);
  const scope=c.scopes.find(s=>s.rule===wageEnvelopeRule);assert.ok(scope);
  for(const serial of [986,990])assert.ok(scope.sources.some(s=>s.table==='earnings'&&s.serial===serial));
  assert.ok(scope.sources.some(s=>s.table==='insurance'));
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==s))),y).status,'unavailable',s.rule);
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.deepEqual(year(p,y).row,c.row);
  assert.ok(p.assumptions.includes('confirmed-distinct-wage-absence-envelope'));
  assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  const v=estimatePdfComparison(r,a),w=estimatePdfComparison(reference,accepted(reference,...d.scopes));assert.equal(v.status,'calculated');assert.equal(w.status,'calculated');
  assert.deepEqual(v.result.simplified,w.result.simplified);assert.deepEqual(v.result.detailed.calculation,w.result.detailed.calculation);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a));
});
test('phase 270 reduced paid-window cap is a conservative screen, not an allocation',()=>{
  const l=wageEnvelopeCareer(2012,'leave','ordinary'),w=l.earnings.find(e=>e.serial===986);
  // September 20–30: eleven paid days; October 1–10: ten leave days.
  w.regular=11*21700;
  let r=get(l),c=composedOverlappingWagePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.days,356);assert.equal(c.trace.annualLimit,356*21700);
  w.regular++;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
});
test('phase 270 multiple reconciled absence intersections do not supply paid days',()=>{
  const l=wageEnvelopeCareer(2012,'leave','ordinary'),w=l.earnings.find(e=>e.serial===986);
  l.earnings.push(wage(2012,{serial:994,category:'unpaid',sicknessBenefit:true,start:'2012-09-20',end:'2012-09-29',regular:null,unpaidDays:10}));
  w.regular=21700;let r=get(l),c=composedOverlappingWagePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.days,346);
  assert.deepEqual(c.trace.wageAbsences,{leaveDays:10,sicknessDays:10,spanningPayments:1});
  w.regular++;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
  w.regular=1;w.start='2012-10-01';r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
});
test('phase 270 extra crossing absence and adjacent owners remains unresolved',()=>{
  const l=wageEnvelopeCareer(2012,'leave','ordinary'),w=l.earnings.find(e=>e.start==='2012-01-01'),i=l.insurance.find(e=>e.start===w.start);
  Object.assign(w,{end:'2012-09-30',regular:2700000});Object.assign(i,{end:w.end,recognisedDays:274});
  const second=wage(2012,{serial:993,start:'2012-10-01',regular:900000,paidPensionContribution:90000});l.earnings.push(second);l.insurance.push(insurance(second,{recognisedDays:82}));resetComposedService(l);
  const r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
});
test('phase 270 exact-window group with absence now requires both phase 276 scopes',()=>{
  const l=wageEnvelopeCareer(2018,'leave','ordinary');Object.assign(l.earnings.find(e=>e.serial===986),{start:'2018-01-01',end:'2018-12-31'});
  const r=get(l),c=composedOverlappingWagePreparation(r,year(r,2018));assert.ok(c);assert.equal(c.row.days,355);assert.equal(c.row.regular,3900000);
  for(const rule of [sameWindowRule,wageAbsenceRule]) {assert.ok(c.scopes.some(s=>s.rule===rule));assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!==rule))),2018).status,'unavailable');}
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
for(const family of ['ordinary','mandate','ekho','efo','mixed'])test(`phase 270 ${family} UI discloses envelope scope before and after acceptance`,async()=>{
  const r=get(wageEnvelopeCareer(2012,'leave',family)),view=await renderPreview(r);
  const label={ordinary:'átfedő munkabérek – külön kifizetések',mandate:'megbízás feltételes számítása',ekho:'EKHO feltételes számítása',efo:'EFO feltételes számítása',mixed:'vegyes keresetek feltételes számítása'}[family];
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent.startsWith('2012: ')&&n.textContent.includes(label));assert.ok(action,previewText(view));
  assert.match(previewText(view),/közlési időszaka nem igazolja a kereset napjait/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/Feltételes számítás: 2012/);assert.match(previewText(view.replacement),/közlési időszaka nem igazolja a kereset napjait/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 271: valid-looking low-pay legacy inputs cannot bypass the monetary
// minimum, and malformed source identity/workdays cannot bypass the ledger.
for(const [y,fixture] of [[2002,()=>overlapWageCareer(2002)],[2003,()=>overlapWageCareer(2003)],[2019,nested2019Career]])for(const variant of ['duplicate source','negative workdays'])test(`phase 271 retired wage guard ${y}: ${variant}`,()=>{
  const l=fixture();if(variant==='duplicate source')l.earnings.at(-1).serial=l.earnings.at(-3).serial;else l.insurance.find(e=>e.serial===80).tenHourWorkdays=-1;
  const r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,y)),undefined);
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).overlappingWageScenarioAvailable,false);
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
});
for(const y of [2002,2003])test(`phase 271 legacy low wage cannot establish full amount-service ${y}`,()=>{
  const l=overlapWageCareer(y);l.earnings.find(e=>e.serial===80).regular=1;l.earnings.find(e=>e.serial===82).regular=100000;
  const r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,y)),undefined);assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
});

// Freeze the common domain of the pre-retirement 432-case synthetic audit.
// A same-window group above its shared window limit stays unresolved even
// when each original report and the annual sum separately fit their limits.
test('phase 271 sampled legacy compatibility and conservative exclusions',()=>{
  const common={
    2002:{500000:[1,100000,300000],900000:[1,100000,300000]},
    2003:{1:[300000,900000],100000:[300000,900000],500000:[1,100000,300000,900000],900000:[1,100000,300000],1800000:[1,100000]},
    2019:{900000:[1,100000,300000,900000],1800000:[1,100000,300000,900000],2500000:[1,100000,300000,900000]},
  };
  let matched=0,blocked=0;
  for(const [y,fixture] of [[2002,()=>overlapWageCareer(2002)],[2003,()=>overlapWageCareer(2003)],[2019,nested2019Career]]) {
    for(const first of [1,100000,500000,900000,1800000,2500000])for(const extra of [1,100000,300000,900000])for(const variant of ['normal','duplicate-ref','negative-workdays','duplicate-amount','missing-contribution','bonus','negative-bonus']) {
      const l=fixture(),a=l.earnings.find(e=>e.serial===80),b=l.earnings.find(e=>e.serial===82);a.regular=first;b.regular=extra;
      if(variant==='duplicate-ref')b.serial=a.serial;
      if(variant==='negative-workdays')l.insurance.find(e=>e.serial===80).tenHourWorkdays=-1;
      if(variant==='duplicate-amount')Object.assign(b,{start:a.start,end:a.end,regular:a.regular});
      if(variant==='missing-contribution')b.paidPensionContribution=null;
      if(variant==='bonus')b.bonus=1;
      if(variant==='negative-bonus')b.bonus=-1;
      const r=get(l),entry=year(r,y),c=composedOverlappingWagePreparation(r,entry),expected=['normal','bonus'].includes(variant)&&common[y][first]?.includes(extra);
      if(expected) {
        assert.ok(c);assert.deepEqual(c.row,{year:y,regular:first+extra+(y===2019?2400000:1100000),bonus:variant==='bonus'?1:0,exempt:0,days:365});
        assert.equal(c.trace.monetaryCells.length,21);matched++;
      } else {assert.equal(c,undefined,`${y}/${first}/${extra}/${variant}`);blocked++;}
    }
  }
  assert.equal(matched,62);assert.equal(blocked,442);
});
test('phase 271 legacy-only 2003 same-window group excess stays unresolved',()=>{
  for(const extra of [300000,900000]) {
    const l=overlapWageCareer(2003),a=l.earnings.find(e=>e.serial===80),b=l.earnings.find(e=>e.serial===82);a.regular=1800000;b.regular=extra;
    const limit=mixedDailyCeiling(2003);assert.ok(a.regular<=181*limit&&b.regular<=181*limit);assert.ok(a.regular+b.regular>181*limit);assert.ok(a.regular+b.regular+1100000<=365*limit);
    const r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2003)),undefined);
    assert.equal(year(prepareSimplifiedPdf(r,[2003]),2003).status,'unavailable');
  }
});

// Phase 272: observations captured from the legacy adapter BEFORE retirement.
// Local synthetic compatibility only; not independent legal validation.
const retiredLeaveFixtures=new Map([[2000,leave2000Career],[2007,unidentifiedAbsenceCareer],[2009,historicalLeaveCareer]]);
const retiredLeaveSnapshots=[
  [2000,{"year":2000,"regular":600000,"bonus":25000,"exempt":0,"days":359,"capAlreadyApplied":true},{"calendarDays":366,"recognisedDays":359,"unpaidLeaveDays":7,"sicknessDays":0,"paidPeriodMinimum":300050,"historicalCeiling":1981680},7298,7298,213425,213425,{"year":2000,"days":359,"actualDays":359,"minimumWageGross":0,"minimumWageDays":0,"supplementAfterContributions":0,"ceiling":1981680,"eligibleGross":625000,"contributionRate":12.5,"ordinaryInsuredContributions":[],"regularAfterContributions":525000,"bonusAfterContributions":21875,"exemptAfterContributions":0,"annualised":557112,"supplement":0,"taxBase":557112,"taxBeforeCredit":127134,"credit":47142,"annualTax":79992,"tax":78462,"net":468413,"factorThousandths":8700,"valorised":4075193,"supplementDates":[]}],
  [2007,{"year":2007,"regular":3600000,"bonus":0,"exempt":0,"days":345,"capAlreadyApplied":true},{"calendarDays":365,"recognisedDays":345,"unpaidLeaveDays":20,"sicknessDays":0,"paidPeriodMinimum":737966.6666666666,"historicalCeiling":6379050,"assumedUnidentifiedAbsenceDays":5},7285,7285,264580,264580,{"year":2007,"days":345,"actualDays":345,"minimumWageGross":0,"minimumWageDays":0,"supplementAfterContributions":0,"ceiling":6379050,"eligibleGross":3600000,"contributionRate":17,"ordinaryInsuredContributions":[],"regularAfterContributions":2988000,"bonusAfterContributions":0,"exemptAfterContributions":0,"annualised":3161217,"supplement":0,"taxBase":3161217,"taxBeforeCredit":832038,"credit":108000,"annualTax":724038,"tax":684365,"net":2303635,"factorThousandths":4244,"valorised":9776627,"supplementDates":[]}],
  [2009,{"year":2009,"regular":3600000,"bonus":0,"exempt":0,"days":355,"capAlreadyApplied":true},{"calendarDays":365,"recognisedDays":355,"unpaidLeaveDays":10,"sicknessDays":0,"paidPeriodMinimum":829400,"historicalCeiling":7242000},7295,7295,264350,264350,{"year":2009,"days":355,"actualDays":355,"minimumWageGross":0,"minimumWageDays":0,"supplementAfterContributions":0,"ceiling":7242000,"eligibleGross":3600000,"contributionRate":17,"ordinaryInsuredContributions":[],"regularAfterContributions":2988000,"bonusAfterContributions":0,"exemptAfterContributions":0,"annualised":3072169,"supplement":0,"taxBase":3072169,"taxBeforeCredit":763981,"credit":136080,"annualTax":627901,"tax":610698,"net":2377302,"factorThousandths":3898,"valorised":9266723,"supplementDates":[]}]
];
for(const [y,oldRow,oldTrace,service,amount,final,detailed,annual] of retiredLeaveSnapshots)test(`phase 272 frozen historical leave calculation ${y}`,()=>{
  const r=get(retiredLeaveFixtures.get(y)()),scope=ordinaryAbsenceScope(r,year(r,y));assert.ok(scope);
  const a=accepted(r,scope),p=prepareSimplifiedPdf(r,a),q=estimatePdfComparison(r,a);assert.equal(p.status,'prepared');assert.equal(q.status,'calculated');
  const {capDays,...row}=year(p,y).row;assert.deepEqual(row,oldRow);assert.equal(capDays,row.days);
  const {monetaryCells,ceilingDays,...trace}=year(p,y).trace;assert.deepEqual(trace,oldTrace);assert.equal(ceilingDays,row.days);
  assert.equal(monetaryCells.length,sourceRecordsForYear(r,y).earnings.length*monetaryFields.length);
  assert.equal(p.input.serviceDays,service);assert.equal(p.input.amountServiceDays,amount);
  assert.equal(q.result.simplified.final,final);assert.equal(q.result.detailed.status,'conditional-calculated');assert.equal(q.result.detailed.calculation.final,detailed);
  for(const calc of [q.result.simplified,q.result.detailed.calculation])assert.deepEqual(JSON.parse(JSON.stringify(year({years:calc.annual},y))),annual);
  const other=get(retiredLeaveFixtures.get(y)());
  for(const rejected of [[],[y],{confirmations:[],legacyYears:[y]},accepted(r,{year:y,rule:'historical-unpaid-leave',sources:annualSourceRefs(r,y)}),accepted(r,{...scope,sources:scope.sources.slice(1)}),accepted(other,ordinaryAbsenceScope(other,year(other,y)))])assert.equal(year(prepareSimplifiedPdf(r,rejected),y).status,'unavailable');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,a),/Historical unpaid leave scenario/);
});
test('phase 272 general 2009 leave keeps bonus and sickness without restoring unpaid days',()=>{
  const l=historicalLeaveCareer(),w=l.earnings.find(w=>w.start==='2009-01-01');w.bonus=1;
  l.earnings.push(wage(2009,{serial:52,category:'unpaid',sicknessBenefit:true,start:'2009-03-01',end:'2009-03-05',regular:null,unpaidDays:5}));
  const r=get(l),p=prepareSimplifiedPdf(r,historicalLeaveConfirmation(r,2009)),e=year(p,2009);
  assert.equal(p.status,'prepared');assert.equal(e.row.bonus,1);assert.equal(e.row.days,350);assert.equal(e.row.capDays,350);
  assert.equal(e.trace.recognisedDays,355);assert.equal(e.trace.historicalCeiling,20400*350);assert.equal(p.input.amountServiceDays,7295);
});
// Freeze the observed general acceptance set of the 336-case pre-removal audit.
// Common exact cases: 2000 three gross values x two bonuses, 2007 three
// gross values x zero bonus, 2009 four gross values x zero bonus.
test('phase 272 historical leave compatibility matrix',()=>{
  let count=0;
  for(const [y,fixture] of retiredLeaveFixtures)for(const gross of [1,100000,600000,1200000,1900000,3600000,7242000])for(const bonus of [0,25000])for(const variant of ['normal','duplicate-ref','negative-workdays','missing-contribution','negative-bonus','absence-money','wrong-count','count-only']){
    const l=fixture(),w=l.earnings.find(w=>w.start===`${y}-01-01`),i=l.insurance.find(w=>w.start===`${y}-01-01`),a=l.earnings.at(-1);w.regular=gross;w.bonus=bonus;
    if(variant==='duplicate-ref'){a.page=w.page;a.serial=w.serial;}
    if(variant==='negative-workdays')i.tenHourWorkdays=-1;
    if(variant==='missing-contribution')w.paidPensionContribution=null;
    if(variant==='negative-bonus')w.bonus=-1;
    if(variant==='absence-money')a.regular=1;
    if(variant==='wrong-count')a.unpaidDays--;
    if(variant==='count-only'){a.start=w.start;a.end=w.end;}
    const expected=(variant==='normal'||variant==='count-only')&&(y===2000?[600000,1200000,1900000].includes(gross):y===2007?variant==='normal'&&[1200000,1900000,3600000].includes(gross):[1200000,1900000,3600000].includes(gross)||gross===7242000&&bonus===0);
    const r=get(l),entry=year(r,y),scope=ordinaryAbsenceScope(r,entry);
    assert.equal(!!scope,expected,`${y}/${gross}/${bonus}/${variant}`);
    const p=prepareSimplifiedPdf(r,historicalLeaveConfirmation(r,y));
    assert.equal(year(p,y).status,expected?'partial-insurance-baseline':'unavailable',`${y}/${gross}/${bonus}/${variant}`);
    assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
    if(expected){count++;assert.equal(year(p,y).row.regular,gross);assert.equal(year(p,y).row.bonus,bonus);}
  }
  assert.equal(count,32);
});

// Phase 273: overlap of payment-only mandate envelopes does not add days.
for(const y of [1997,1998,2006])test(`phase 273 legacy overlapping mandate equivalence ${y}`,()=>{
  const l=concurrentMandateCareer(y);
  if(y===2006)l.earnings.find(w=>w.start==='2006-01-01').regular=900000;
  const r=get(l),{old,next}=auditComparable(r,y,'concurrent-mandate',frozenMandateObservation,composedMandatePreparation);
  assert.equal(old.trace.mandateBase,next.trace.mandateBase);
  assert.equal(next.trace.overlappingMandatePayments,2);
  const scope=next.scopes.find(s=>s.rule==='distinct-overlapping-mandate-payments');assert.ok(scope);
  assert.equal(scope.sources.filter(s=>s.table==='insurance').length,1);
  assert.equal(scope.sources.filter(s=>s.table==='earnings').length,2);
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...next.scopes.filter(s=>s!==scope))),y).status,'unavailable');
});
for(const y of [2006,2012,2018,2020,2021,2026])test(`phase 273 mixed overlap ${y}`,()=>{
  const l=mixedRegimeCareer(y,['contractor','ekho']),m=l.earnings.find(e=>e.category==='contractor');
  // Use smaller historical wage/EKHO bases to fit both the historical annual and window screens.
  if(y===2006||y===2012) {
    l.earnings.find(e=>e.category==='employee'&&e.start===`${y}-01-01`).regular=1800000;
    const e=l.earnings.find(e=>e.category==='ekho');e.contributionBase=400000;e.paidPensionContribution=y===2006?16000:15600;
  }
  l.earnings.push({...m,serial:98,start:`${y}-03-05`,end:`${y}-03-20`,contributionBase:100000,paidPensionContribution:10000});
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(c.trace.overlappingMandatePayments,2);assert.equal(c.trace.mandateBase,350000);
  const scope=c.scopes.find(s=>s.rule==='distinct-overlapping-mandate-payments');assert.ok(scope);
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.ok(p.assumptions.includes('confirmed-distinct-overlapping-mandate-payments'));
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
  assert.equal(estimatePdfComparison(r,a).status,'calculated');
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.throws(()=>privateMakFill(r,a),/scenario not (representable|independently verified)/);
  if(y===2020)assert.equal(c.trace.oldLawBase,350000);
});
for(const [name,mutate] of [
  ['same window duplicate base', (l,m,n)=>{n.start=m.start;n.end=m.end;n.contributionBase=m.contributionBase;}],
  ['duplicate reference', (l,m,n)=>{n.serial=m.serial;}],
  ['uncovered', (l,m,n)=>{n.end='2026-03-20';}],
  ['separate insurance', (l,m,n)=>{l.insurance.push(insurance(m,{category:'contractor'}));}],
  ['crossing 2020 transition', (l,m,n)=>{m.start='2020-06-20';m.end='2020-06-30';n.start='2020-06-25';n.end='2020-07-03';}],
])test(`phase 273 mixed overlap rejects ${name}`,()=>{
  const l=mixedRegimeCareer(2020,['contractor','ekho']),m=l.earnings.find(e=>e.category==='contractor'),n={...m,serial:98,start:'2020-03-05',end:'2020-03-20',contributionBase:100000};
  l.earnings.push(n);mutate(l,m,n);const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2020)),undefined);
});
test('phase 273 overlap offer discloses distinct payment assumption before and after acceptance',async()=>{
  const l=concurrentMandateCareer(1998),r=get(l),view=await renderPreview(r);
  assert.match(previewText(view),/Az átfedő megbízási időszakokra közölt alapokat külön kifizetésnek tekintjük/);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='1998: megbízás feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/Az átfedő megbízási időszakokra közölt alapokat külön kifizetésnek tekintjük/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('phase 273 historical annual cap remains binding across overlapping payment windows',()=>{
  const l=concurrentMandateCareer(1998),w=l.earnings.find(e=>e.start==='1998-01-01');
  w.regular=4290*365-150000;
  let r=get(l),c=composedMandatePreparation(r,year(r,1998));assert.ok(c);assert.equal(c.row.regular,4290*365);assert.equal(c.row.capDays,365);
  w.regular++;r=get(l);assert.equal(composedMandatePreparation(r,year(r,1998)),undefined);
});
test('phase 273 reporting-window excess needs its own scope alongside distinct overlaps',()=>{
  const l=concurrentMandateCareer(1998),m=l.earnings.at(-1);
  Object.assign(m,{start:'1998-03-01',end:'1998-03-01'});
  const r=get(l),c=composedMandatePreparation(r,year(r,1998));assert.ok(c);assert.equal(c.trace.mandateWindowExcesses[0].windowReference,4290);
  for(const rule of ['distinct-overlapping-mandate-payments','mandate-reporting-window-ceiling']) {
    assert.ok(c.scopes.some(s=>s.rule===rule));assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!==rule))),1998).status,'unavailable');
  }
  assert.equal(prepareSimplifiedPdf(r,accepted(r,...c.scopes)).status,'prepared');
});
test('phase 273 three distinct nested mandate envelopes have one unique scope per source',()=>{
  const l=concurrentMandateCareer(1998),m=l.earnings.at(-1);
  l.earnings.push({...m,serial:98,start:'1998-03-15',end:'1998-03-20',contributionBase:20000,paidPensionContribution:1400});
  const r=get(l),c=composedMandatePreparation(r,year(r,1998));assert.ok(c);assert.equal(c.trace.overlappingMandatePayments,3);assert.equal(c.trace.mandateBase,170000);assert.equal(c.row.days,365);
  const scope=c.scopes.find(s=>s.rule==='distinct-overlapping-mandate-payments');assert.equal(scope.sources.length,4);
  const a=estimatePdfComparison(r,accepted(r,...c.scopes));assert.equal(a.status,'calculated');
  l.earnings.reverse();const reversed=get(l),d=composedMandatePreparation(reversed,year(reversed,1998));assert.ok(d);assert.deepEqual(estimatePdfComparison(reversed,accepted(reversed,...d.scopes)).result,a.result);
});
for(const family of ['mandate','mixed'])test(`phase 273 ${family} overlapping payments need separate absence scope`,()=>{
  const l=family==='mandate'?wageAbsenceCareer(2018,'leave','mandate'):phase268Career(2018,'leave','mixed'),prepare=family==='mandate'?composedMandatePreparation:composedMixedRegimePreparation;
  const m=l.earnings.find(e=>e.category==='contractor'),n={...m,serial:998,start:'2018-06-15',end:'2018-07-10',contributionBase:20000};l.earnings.push(n);
  let r=get(l),c=prepare(r,year(r,2018));assert.ok(c);assert.equal(c.row.days,355);assert.equal(c.trace.overlappingMandatePayments,2);
  n.end='2018-10-05';r=get(l);c=prepare(r,year(r,2018));assert.ok(c);assert.equal(c.row.days,355);assert.ok(c.scopes.some(s=>s.rule==='special-payment-absence-envelope'));assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!=='special-payment-absence-envelope'))),2018).status,'unavailable');
});

// Phase 274: special payment reporting windows can span exact absences,
// but cannot supply paid days or insurance evidence on those dates.
const specialEnvelopeRule='special-payment-absence-envelope';
function specialEnvelopeCareer(y,kind,family) {
  const l=family==='mixed'?phase268Career(y,kind,family):wageAbsenceCareer(y,kind,family);
  for(const r of l.earnings.filter(r=>r.start.startsWith(`${y}-`)&&['ekho','contractor'].includes(r.category))) {
    r.end=`${y}-10-10`;
  }
  return l;
}
for(const family of ['mandate','ekho','mixed'])for(const [y,kind] of [[2012,'unknown'],[2018,'leave'],[2020,'leave'],[2024,'sickness']])test(`phase 274 ${family} ${y} ${kind}`,()=>{
  const l=specialEnvelopeCareer(y,kind,family);
  // 2020 first-half mandate cannot be attributed across July 1. Use a
  // separately reported second-half payment instead in both histories.
  if(y===2020)for(const e of l.earnings.filter(e=>e.category==='contractor'))e.start='2020-07-01';
  const prepare=phase270Prepare[family],r=get(l),entry=year(r,y),c=prepare(r,entry);assert.ok(c,JSON.stringify(entry.issues));
  const ref=structuredClone(l);for(const e of ref.earnings.filter(e=>e.category==='contractor'||e.category==='ekho'))e.end=`${y}-09-30`;
  const q=get(ref),d=prepare(q,year(q,y));assert.ok(d);assert.deepEqual(c.row,d.row);
  assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`)-10);
  assert.equal(c.trace.monetaryCells.length,entry.sources.length*monetaryFields.length);
  const scope=c.scopes.find(s=>s.rule===specialEnvelopeRule);assert.ok(scope);assert.ok(scope.sources.some(s=>s.table==='insurance'));assert.ok(scope.sources.some(s=>s.table==='earnings'&&s.serial===990));
  assert.equal(scope.sources.filter(s=>s.table==='earnings').length,family==='mixed'?3:2);
  for(const missing of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==missing))),y).status,'unavailable',missing.rule);
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.ok(p.assumptions.includes('confirmed-special-payment-absence-envelope'));
  assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  const v=estimatePdfComparison(r,a),w=estimatePdfComparison(q,accepted(q,...d.scopes));assert.equal(v.status,'calculated');assert.equal(w.status,'calculated');assert.deepEqual(v.result.simplified,w.result.simplified);assert.deepEqual(v.result.detailed.calculation,w.result.detailed.calculation);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a));
});
for(const family of ['mandate','ekho','mixed'])test(`phase 274 ${family} reduced window ceiling`,()=>{
  const l=specialEnvelopeCareer(2012,'leave',family),e=l.earnings.find(r=>r.category===(family==='mandate'?'contractor':'ekho'));
  Object.assign(e,{start:'2012-09-20',end:'2012-10-10',contributionBase:11*21700,paidPensionContribution:family==='mandate'?10000:Math.round(11*21700*.039)});
  const prepare=phase270Prepare[family];let r=get(l),c=prepare(r,year(r,2012));assert.ok(c);assert.equal(c.trace.historicalCeiling,356*21700);
  e.contributionBase++;r=get(l);assert.equal(prepare(r,year(r,2012)),undefined);
});
for(const y of [2006,2007,2008])test(`phase 274 original EKHO fraction in reduced window ${y}`,()=>{
  const l=specialEnvelopeCareer(y,'leave','ekho'),e=l.earnings.find(r=>r.category==='ekho');
  const limit=11*mixedDailyCeiling(y)*(y<=2007?2:1);
  Object.assign(e,{start:`${y}-09-20`,end:`${y}-10-10`,contributionBase:limit,paidPensionContribution:Math.round(limit*(y<=2007?.04:.039))});
  let r=get(l);assert.ok(composedEkhoPreparation(r,year(r,y)));e.contributionBase++;r=get(l);assert.equal(composedEkhoPreparation(r,year(r,y)),undefined);
});
for(const family of ['mandate','ekho','mixed'])for(const [name,mutate] of [
  ['absence only', (l,e)=>{e.start='2018-10-01';}],
  ['wrong recognition',(l,e)=>{l.insurance.find(i=>i.start==='2018-01-01').recognisedDays--;resetComposedService(l);}],
  ['count-only absence',(l,e)=>{l.earnings.find(a=>a.serial===990).end='2018-10-11';}],
  ['separate special insurance',(l,e)=>{l.insurance.push(insurance(e,{category:e.category,ekhoEvidence:e.ekhoEvidence}));resetComposedService(l);}],
])test(`phase 274 ${family} rejects ${name}`,()=>{
  const l=specialEnvelopeCareer(2018,'leave',family),e=l.earnings.find(r=>r.category===(family==='mandate'?'contractor':'ekho'));mutate(l,e);const r=get(l);assert.equal(phase270Prepare[family](r,year(r,2018)),undefined);
});
test('phase 274 2020 spanning mandate still cannot cross the contribution transition',()=>{
  const r=get(specialEnvelopeCareer(2020,'leave','mandate'));assert.equal(composedMandatePreparation(r,year(r,2020)),undefined);
});
for(const family of ['mandate','ekho','mixed'])test(`phase 274 ${family} UI discloses special envelope scope`,async()=>{
  const r=get(specialEnvelopeCareer(2012,'leave',family)),view=await renderPreview(r),label={mandate:'megbízás feltételes számítása',ekho:'EKHO feltételes számítása',mixed:'vegyes keresetek feltételes számítása'}[family];
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent===`2012: ${label}`);assert.ok(action);assert.match(previewText(view),/a távolléti napokra nem feltételezünk keresetet vagy külön biztosítást/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/a távolléti napokra nem feltételezünk keresetet vagy külön biztosítást/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
for(const family of ['ekho','mixed'])test(`phase 274 ${family} grouped historical window excludes the same absence only once`,()=>{
  const l=specialEnvelopeCareer(2012,'leave',family),e=l.earnings.find(r=>r.category==='ekho');
  // Two overlapping intervals: 11 paid days in the union, with a nested
  // payment that has 6 paid days. The shared window, not the sum of spans,
  // constrains their combined original base.
  Object.assign(e,{start:'2012-09-20',end:'2012-10-10',contributionBase:200000,paidPensionContribution:7800});
  const extra={...e,serial:997,start:'2012-09-25',contributionBase:38700,paidPensionContribution:1509};l.earnings.push(extra);
  const prepare=phase270Prepare[family];let r=get(l),c=prepare(r,year(r,2012));assert.ok(c);assert.equal(c.row.days,356);
  extra.contributionBase++;r=get(l);assert.equal(prepare(r,year(r,2012)),undefined);
});
test('phase 274 shared annual cap remains binding with special absence envelope',()=>{
  const l=specialEnvelopeCareer(2012,'leave','mandate'),w=l.earnings.find(e=>e.start==='2012-01-01');w.regular=356*21700-400000;
  let r=get(l),c=composedMandatePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.regular,356*21700);assert.equal(c.row.capDays,356);
  w.regular++;r=get(l);assert.equal(composedMandatePreparation(r,year(r,2012)),undefined);
});
test('phase 274 EKHO spanning absence across adjacent owners now composes',()=>{
  const l=ekhoCareer(2013),w=l.earnings.find(e=>e.start==='2013-01-01'),i=l.insurance.find(e=>e.start===w.start),e=l.earnings.find(r=>r.category==='ekho');
  Object.assign(w,{end:'2013-06-30',regular:1800000});Object.assign(i,{end:w.end,recognisedDays:181});
  const w2=wage(2013,{serial:993,start:'2013-07-01',regular:1800000,paidPensionContribution:180000});l.earnings.push(w2);l.insurance.push(insurance(w2,{recognisedDays:180}));
  l.earnings.push(wage(2013,{serial:990,category:'unpaid',unpaidLeave:true,start:'2013-07-01',end:'2013-07-04',regular:null,unpaidDays:4}));resetComposedService(l);
  Object.assign(e,{start:'2013-06-01',end:'2013-09-30'});
  const r=get(l),c=composedEkhoPreparation(r,year(r,2013));assert.ok(c);assert.equal(c.row.days,361);assert.ok(c.scopes.some(s=>s.rule===specialEnvelopeRule));assert.ok(c.scopes.some(s=>s.rule===specialCrossRule));
});

// Phase 275: month-aligned, disjoint reports may jointly establish the
// complete paid envelope of one fully recognised ordinary relationship.
const partitionRule='distinct-wage-partition-coverage';
function partitionWageCareer(y,family) {
  const l=family==='efo'||family==='mixed'?phase268Career(y,null,family):sameWindowCareer(y,family);
  l.earnings=l.earnings.filter(e=>![985,986].includes(e.serial));
  const w=l.earnings.find(e=>e.start===`${y}-01-01`);
  Object.assign(w,{end:`${y}-06-30`,regular:1800000,paidPensionContribution:180000});
  l.earnings.push(wage(y,{serial:986,start:`${y}-07-01`,regular:1800000,paidPensionContribution:180000}));
  return l;
}
for(const family of ['mandate','ekho','efo','mixed'])for(const y of [2012,2018,2021])test(`phase 275 ${family} partition ${y}`,()=>{
  const l=partitionWageCareer(y,family),r=get(l),entry=year(r,y),prepare=phase269Prepare[family],c=prepare(r,entry);
  assert.ok(c,JSON.stringify(entry.issues));assert.equal(c.trace.partitionGroups,1);assert.equal(c.trace.salary,3600000);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`));
  assert.equal(c.trace.monetaryCells.length,entry.sources.length*monetaryFields.length);
  const scope=c.scopes.find(s=>s.rule===partitionRule);assert.ok(scope);assert.equal(scope.sources.length,3);assert.ok(!c.scopes.some(s=>s.rule==='distinct-overlapping-wage-payments'));
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=estimatePdfComparison(r,a);assert.equal(p.status,'calculated');assert.ok(prepareSimplifiedPdf(r,a).assumptions.includes('confirmed-distinct-wage-partition-coverage'));
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a));
  if(y>=2020)assert.ok(c.scopes.find(s=>s.rule.endsWith('ordinary-floor')).sources.some(s=>s.serial===986&&s.table==='earnings'));
  // Separate synthetic reference with a single complete wage report.
  const q=structuredClone(l);q.earnings=q.earnings.filter(e=>e.serial!==986);Object.assign(q.earnings.find(e=>e.start===`${y}-01-01`),{end:`${y}-12-31`,regular:3600000,paidPensionContribution:360000});
  const ref=get(q),d=prepare(ref,year(ref,y));assert.ok(d);assert.deepEqual(c.row,d.row);
  const result=estimatePdfComparison(ref,accepted(ref,...d.scopes));assert.equal(result.status,'calculated');assert.deepEqual(p.result.simplified,result.result.simplified);assert.deepEqual(p.result.detailed.calculation,result.result.detailed.calculation);
});
for(const [name,mutate] of [
  ['one-day gap',(l,a,b)=>{b.start='2018-07-02';}],
  ['one-day overlap',(l,a,b)=>{b.start='2018-06-30';}],
  ['mid-month partition',(l,a,b)=>{a.end='2018-06-15';b.start='2018-06-16';}],
  ['missing contribution',(l,a,b)=>{b.paidPensionContribution=null;}],
  ['insufficient segment',(l,a,b)=>{a.regular=138000*6-1;b.regular=3600000-a.regular;}],
  ['negative bonus',(l,a,b)=>{b.bonus=-1;}],
  ['duplicate reference',(l,a,b)=>{b.serial=a.serial;}],
  ['partial recognition',(l,a,b)=>{l.insurance.find(i=>i.start==='2018-01-01').recognisedDays--;resetComposedService(l);}],
  ['absence',(l,a,b)=>{l.earnings.push(wage(2018,{serial:990,category:'unpaid',unpaidLeave:true,start:'2018-06-01',end:'2018-06-03',regular:null,unpaidDays:3}));l.insurance.find(i=>i.start==='2018-01-01').recognisedDays-=3;resetComposedService(l);}],
])test(`phase 275 rejects ${name}`,()=>{
  const l=partitionWageCareer(2018,'ekho');mutate(l,l.earnings.find(e=>e.start==='2018-01-01'),l.earnings.find(e=>e.serial===986));const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2018)),undefined);
});
test('phase 275 historical per-segment ceiling and shared annual ceiling',()=>{
  const l=partitionWageCareer(2012,'mandate'),a=l.earnings.find(e=>e.start==='2012-01-01'),b=l.earnings.find(e=>e.serial===986),m=l.earnings.find(e=>e.category==='contractor');
  a.regular=182*21700;b.regular=184*21700-m.contributionBase;
  let r=get(l);assert.ok(composedMandatePreparation(r,year(r,2012)));
  b.regular++;r=get(l);assert.equal(composedMandatePreparation(r,year(r,2012)),undefined);
  b.regular-=2;a.regular++;r=get(l);assert.equal(composedMandatePreparation(r,year(r,2012)),undefined);
});
test('phase 275 EFO payment spanning partition boundary adds no days',()=>{
  const l=partitionWageCareer(2021,'efo'),e=l.earnings.find(r=>r.category==='casual-employment');
  e.start='2021-06-30';e.end='2021-07-01';e.contributionBase=efoIntervalBaseCandidates(e.start,e.end).at(-1);e.paidPensionContribution=e.contributionBase/10;
  const r=get(l),c=composedEfoPreparation(r,year(r,2021));assert.ok(c);assert.equal(c.row.days,365);assert.equal(c.trace.additionalEfoDays,undefined);
});
test('phase 275 ordinary overlapping wage path can combine partition and exact owner',()=>{
  const l=partitionWageCareer(2018,'ordinary'),a=l.earnings.find(e=>e.start==='2018-01-01'),b=l.earnings.find(e=>e.serial===986),i=l.insurance.find(i=>i.start==='2018-01-01');
  a.end='2018-03-31';a.regular=900000;b.start='2018-04-01';b.end='2018-06-30';b.regular=900000;i.end=b.end;i.recognisedDays=181;
  const w=wage(2018,{serial:987,start:'2018-07-01',regular:1800000,paidPensionContribution:180000});l.earnings.push(w,wage(2018,{serial:988,start:'2018-08-01',end:'2018-08-31',regular:100000,paidPensionContribution:10000}));l.insurance.push(insurance(w));resetComposedService(l);
  const r=get(l),c=composedOverlappingWagePreparation(r,year(r,2018));assert.ok(c);assert.equal(c.trace.partitionGroups,1);assert.equal(c.row.regular,3700000);assert.equal(c.row.days,365);assert.equal(c.trace.overlapDays,31);assert.ok(c.scopes.some(s=>s.rule===partitionRule));assert.ok(c.scopes.some(s=>s.rule==='distinct-overlapping-wage-payments'));
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!==partitionRule))),2018).status,'unavailable');
});
test('phase 275 split wages alone retain existing ordinary baseline',()=>{
  const l=partitionWageCareer(2018,'ordinary'),r=get(l),p=prepareSimplifiedPdf(r);assert.equal(p.status,'prepared');assert.equal(year(p,2018).row.regular,3600000);assert.equal(year(p,2018).row.days,365);
});
test('phase 275 EKHO confirmation discloses collective coverage',async()=>{
  const r=get(partitionWageCareer(2018,'ekho')),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2018: EKHO feltételes számítása');assert.ok(action);assert.match(previewText(view),/Minden szakasz külön eléri a rá vonatkozó minimálbért/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/Minden szakasz külön eléri a rá vonatkozó minimálbért/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
for(const y of [2006,2007,2008,2020,2024])test(`phase 275 EKHO partition regime boundary ${y}`,()=>{
  const r=get(partitionWageCareer(y,'ekho')),c=composedEkhoPreparation(r,year(r,y));assert.ok(c);assert.equal(c.trace.partitionGroups,1);assert.equal(c.trace.gross,y<=2007?500000:610000);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`));
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('phase 275 historical 1997 concurrent mandate partition preserves legacy result',()=>{
  const l=concurrentMandateCareer(1997),r=get(l),legacy=estimatePdfComparison(r,mandateAcceptance(r,1997));assert.equal(legacy.status,'calculated');
  const w=l.earnings.find(e=>e.start==='1997-01-01');Object.assign(w,{end:'1997-06-30',regular:300000,paidPensionContribution:21000});
  l.earnings.push(wage(1997,{serial:986,start:'1997-07-01',regular:300000,paidPensionContribution:21000}));
  const q=get(l),c=composedMandatePreparation(q,year(q,1997));assert.ok(c);assert.equal(c.trace.partitionGroups,1);assert.equal(c.row.days,365);
  const result=estimatePdfComparison(q,accepted(q,...c.scopes));assert.equal(result.status,'calculated');assert.deepEqual(result.result.simplified,legacy.result.simplified);assert.deepEqual(result.result.detailed.calculation,legacy.result.detailed.calculation);
});
test('phase 275 three segments with partial exterior months and no source mutation',()=>{
  const l=partitionWageCareer(2021,'ekho'),a=l.earnings.find(e=>e.start==='2021-01-01'),b=l.earnings.find(e=>e.serial===986),i=l.insurance.find(e=>e.start===a.start);
  Object.assign(a,{start:'2021-02-10',end:'2021-04-30',regular:1000000});Object.assign(b,{start:'2021-05-01',end:'2021-08-31',regular:1200000});
  l.earnings.push(wage(2021,{serial:987,start:'2021-09-01',end:'2021-11-20',regular:1000000,paidPensionContribution:100000}));
  Object.assign(i,{start:a.start,end:'2021-11-20',recognisedDays:days(a.start,'2021-11-20')});resetComposedService(l);
  const r=get(l),copy=structuredClone(r),c=composedEkhoPreparation(r,year(r,2021));assert.ok(c);assert.equal(c.trace.partitionGroups,1);assert.equal(c.trace.salary,3200000);assert.equal(c.row.days,i.recognisedDays);assert.deepEqual(r,copy);
  const token=accepted(r,...c.scopes);l.earnings.reverse();const q=get(l),d=composedEkhoPreparation(q,year(q,2021));assert.ok(d);assert.deepEqual(c.row,d.row);assert.equal(prepareSimplifiedPdf(q,token).status,'unavailable');
  assert.equal(estimatePdfComparison(q,accepted(q,...d.scopes)).status,'calculated');
  l.serviceStatements[0].days++;const wrong=get(l);assert.equal(composedEkhoPreparation(wrong,year(wrong,2021)),undefined);
});
test('phase 275 original 2011 cross-owner wage report now requires mixed composition',()=>{
  const r=get(mixedEkho2011Career());assert.equal(composedEkhoPreparation(r,year(r,2011)),undefined);assert.ok(composedMixedRegimePreparation(r,year(r,2011)));assert.equal(estimatePdfComparison(r,acceptMixed2011(r)).status,'calculated');
});
test('phase 275 mixed 2020 retains old-law mandate subtotal across partition',()=>{
  const l=partitionWageCareer(2020,'mixed'),r=get(l),c=composedMixedRegimePreparation(r,year(r,2020));assert.ok(c);assert.equal(c.trace.oldLawBase,100000);assert.equal(c.row.days,366);assert.ok(c.scopes.some(s=>s.rule==='mixed-regime-2020-timing'));
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});

// Phase 276: same-window wage groups with independently reconciled absences.
function sameWindowAbsenceCareer(y,kind,family) {
  const l=family==='efo'||family==='mixed'?phase268Career(y,kind,family):wageAbsenceCareer(y,kind,family);
  const a=l.earnings.find(e=>e.start===`${y}-01-01`),b=l.earnings.find(e=>e.serial===986);
  a.regular=1800000;
  Object.assign(b,{start:a.start,end:a.end,regular:1800001,paidPensionContribution:180000});
  return l;
}
for(const family of ['ordinary','mandate','ekho','efo','mixed'])for(const [y,kind] of [[2012,'unknown'],[2018,'sickness'],[2021,'leave']])test(`phase 276 ${family} ${y} ${kind} same-window group`,()=>{
  const l=sameWindowAbsenceCareer(y,kind,family),r=get(l),entry=year(r,y),prepare=phase269Prepare[family],c=prepare(r,entry);
  assert.ok(c,JSON.stringify(entry.issues));assert.equal(c.trace.sameWindowGroups,1);assert.equal(c.trace.salary??c.trace.regular,3800001);
  assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`)-10);
  assert.deepEqual(c.trace.wageAbsences,{leaveDays:kind==='sickness'?0:10,sicknessDays:kind==='sickness'?10:0});
  assert.equal(c.trace.monetaryCells.length,entry.sources.length*monetaryFields.length);
  assert.equal(c.trace.monetaryCells.filter(x=>x.source.serial===990).length,monetaryFields.length);
  const group=c.scopes.find(s=>s.rule===sameWindowRule);assert.ok(group);assert.ok(group.sources.some(s=>s.table==='earnings'&&s.serial===990));
  assert.ok(c.scopes.some(s=>s.rule===wageAbsenceRule));assert.equal(c.scopes.some(s=>s.rule===unknownRule),kind==='unknown');
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable',scope.rule);
  const token=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,token);assert.equal(p.status,'prepared');assert.deepEqual(year(p,y).row,c.row);
  assert.equal(p.input.amountServiceDays,r.recognisedDays);assert.equal(p.input.serviceDays,r.recognisedDays);
  assert.throws(()=>privateMakFill(r,token));
  const result=estimatePdfComparison(r,token);assert.equal(result.status,'calculated');
  // Equivalent single-anchor reference, preserving a narrower extra payment.
  l.earnings=l.earnings.filter(e=>e.serial!==986);l.earnings.find(e=>e.start===`${y}-01-01`).regular=3600001;
  const q=get(l),d=prepare(q,year(q,y));assert.ok(d);assert.deepEqual(c.row,d.row);
  const reference=estimatePdfComparison(q,accepted(q,...d.scopes));assert.equal(reference.status,'calculated');assert.deepEqual(result.result.simplified,reference.result.simplified);assert.deepEqual(result.result.detailed.calculation,reference.result.detailed.calculation);
});
for(const [name,mutate] of [
  ['count-only absence',l=>{l.earnings.find(e=>e.serial===990).end='2018-10-11';}],
  ['recognition inconsistent',l=>{l.insurance.find(e=>e.start==='2018-01-01').recognisedDays++;resetComposedService(l);}],
  ['duplicate monetary amount',l=>{l.earnings.find(e=>e.serial===986).regular=1800000;}],
  ['duplicate reference',l=>{l.earnings.find(e=>e.serial===986).serial=l.earnings.find(e=>e.start==='2018-01-01').serial;}],
  ['monetary absence',l=>{l.earnings.find(e=>e.serial===990).paidPensionContribution=1;}],
  ['overlapping absence',l=>{l.earnings.push({...l.earnings.find(e=>e.serial===990),serial:992});}],
])test(`phase 276 rejects ${name}`,()=>{
  const l=sameWindowAbsenceCareer(2018,'leave','ordinary');mutate(l);const r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2018)),undefined);
});
test('phase 276 group reaches exact reduced historical ceiling, not the full-calendar limit',()=>{
  const l=sameWindowAbsenceCareer(2012,'leave','ordinary'),a=l.earnings.find(e=>e.start==='2012-01-01'),b=l.earnings.find(e=>e.serial===986),cap=356*21700;
  l.earnings=l.earnings.filter(e=>e.serial!==985);a.regular=cap/2-1;b.regular=cap-a.regular;
  let r=get(l),c=composedOverlappingWagePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.regular,cap);assert.equal(c.trace.annualLimit,cap);
  b.regular++;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
});
test('phase 276 original 2013 EKHO recognition conflict requires a separate assumption',()=>{
  const l=ekhoLeaveCareer(),r=get(l);assert.ok(composedEkhoPreparation(r,year(r,2013)).scopes.some(s=>s.rule==='recognition-preserving-leave'));assertRetiredEkhoAcceptance(r,2013);assert.equal(estimatePdfComparison(r,ekhoAcceptance(r,2013)).status,'calculated');
  l.insurance.find(i=>i.start==='2013-01-01').recognisedDays-=8;resetComposedService(l);
  const q=get(l),c=composedEkhoPreparation(q,year(q,2013));assert.ok(c,JSON.stringify(year(q,2013).issues));assert.equal(c.row.days,357);assert.equal(c.trace.salary,4000000);assert.equal(c.trace.originalBase,1200000);
  assert.equal(estimatePdfComparison(q,accepted(q,...c.scopes)).status,'calculated');
});
test('phase 276 exact paid-period minimum is monetary and excludes narrower extra payments',()=>{
  const l=sameWindowAbsenceCareer(2018,'leave','ordinary'),a=l.earnings.find(e=>e.start==='2018-01-01'),b=l.earnings.find(e=>e.serial===986);
  // October has 31 days; the ten exact leave days leave 21 thirtieths.
  const minimum=11*138000+21*4600;a.regular=800000;b.regular=minimum-a.regular;
  let r=get(l),c=composedOverlappingWagePreparation(r,year(r,2018));assert.ok(c);assert.equal(c.row.regular,minimum+200000);
  b.regular--;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2018)),undefined);
});
test('phase 276 exact group is order-independent without mutating sources',()=>{
  const l=sameWindowAbsenceCareer(2021,'leave','mixed'),r=get(l),copy=structuredClone(r),c=composedMixedRegimePreparation(r,year(r,2021));assert.ok(c);assert.deepEqual(r,copy);
  l.earnings.reverse();const q=get(l),d=composedMixedRegimePreparation(q,year(q,2021));assert.ok(d);assert.deepEqual(c.row,d.row);assert.equal(prepareSimplifiedPdf(q,accepted(r,...c.scopes)).status,'unavailable');
  assert.equal(estimatePdfComparison(q,accepted(q,...d.scopes)).status,'calculated');
});
for(const y of [2006,2007,2008,2020,2024])test(`phase 276 EKHO regime boundary ${y}`,()=>{
  const l=sameWindowAbsenceCareer(y,'leave','ekho');
  if(y===2024)l.earnings.find(e=>e.serial===986).regular=2000001;
  const r=get(l),c=composedEkhoPreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));assert.equal(c.trace.gross,y<=2007?500000:610000);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`)-10);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('phase 276 same-window groups and narrower absence envelopes compose without extra days',()=>{
  const l=sameWindowAbsenceCareer(2012,'leave','ordinary'),w=l.earnings.find(e=>e.serial===985);Object.assign(w,{start:'2012-09-20',end:'2012-10-10',regular:238700});
  let r=get(l),c=composedOverlappingWagePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.days,356);assert.equal(c.trace.wageAbsences.spanningPayments,1);assert.ok(c.scopes.some(s=>s.rule==='distinct-wage-absence-envelope'));
  w.regular++;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
});
test('phase 276 2018 UI discloses group and exact absence together',async()=>{
  const r=get(sameWindowAbsenceCareer(2018,'leave','ordinary')),view=await renderPreview(r),button=previewFind(view,n=>n.tag==='button'&&n.textContent==='2018: átfedő munkabérek – külön kifizetések');assert.ok(button);
  const explanation=/csak a fennmaradó kereseti napokra vonatkozó minimálbért vizsgáljuk/;
  assert.match(previewText(view),explanation);assert.match(previewText(view),/10 nap nem elismert távollét/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {button.click();assert.match(previewText(view.replacement),explanation);assert.match(previewText(view.replacement),/Feltételes számítás: 2018/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 277: one cross-owner reporting envelope may support an otherwise
// unmatched owner only under an explicit whole-payment ownership hypothesis.
const crossOwnerRule='distinct-wage-cross-owner-envelope';
function crossOwnerWageCareer(y,family) {
  const l=partitionWageCareer(y,family),a=l.earnings.find(e=>e.start===`${y}-01-01`),b=l.earnings.find(e=>e.serial===986),i=l.insurance.find(i=>i.start===a.start);
  Object.assign(i,{end:a.end,recognisedDays:days(a.start,a.end)});
  l.insurance.push(insurance(b,{start:`${y}-07-01`,recognisedDays:days(`${y}-07-01`,b.end)}));
  b.start=`${y}-06-15`;
  if(family==='mixed')l.earnings.find(e=>e.serial===991).start=`${y}-07-01`;
  resetComposedService(l);
  return l;
}
for(const family of ['ordinary','mandate','ekho','efo','mixed'])for(const y of [2012,2018,2021])test(`phase 277 ${family} cross-owner wage ${y}`,()=>{
  const l=crossOwnerWageCareer(y,family),r=get(l),entry=year(r,y),prepare=phase269Prepare[family],c=prepare(r,entry);
  assert.ok(c,JSON.stringify(entry.issues));assert.equal(c.trace.crossOwnerEnvelopes,1);assert.equal(c.trace.salary??c.trace.regular,3600000);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`));
  assert.equal(c.trace.monetaryCells.length,entry.sources.length*monetaryFields.length);
  const scope=c.scopes.find(s=>s.rule===crossOwnerRule);assert.ok(scope);assert.equal(scope.sources.length,4);
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==s))),y).status,'unavailable',s.rule);
  const a=accepted(r,...c.scopes),p=estimatePdfComparison(r,a);assert.equal(p.status,'calculated');assert.ok(prepareSimplifiedPdf(r,a).assumptions.includes('confirmed-distinct-wage-cross-owner-envelope'));
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a));
  const q=structuredClone(l);q.earnings.find(e=>e.serial===986).start=`${y}-07-01`;
  const ref=get(q),d=prepareSimplifiedPdf(ref,accepted(ref,...(prepare(ref,year(ref,y))?.scopes??[])));assert.equal(d.status,'prepared');
  const expected=year(d,y).row;assert.equal(c.row.regular,expected.regular);assert.equal(c.row.days,expected.days);
  const result=estimatePdfComparison(ref,accepted(ref,...(prepare(ref,year(ref,y))?.scopes??[])));assert.equal(result.status,'calculated');assert.deepEqual(p.result.simplified,result.result.simplified);
  assert.deepEqual(p.result.detailed.calculation,result.result.detailed.calculation??result.result.simplified);
});
for(const [name,mutate] of [
  ['two missing anchors',(l,a,b)=>{a.end='2018-07-10';}],
  ['envelope fully covers both owners',(l,a,b)=>{b.start='2018-01-01';}],
  ['uncovered last day',(l,a,b)=>{b.end='2018-12-30';}],
  ['low neighbour',(l,a,b)=>{a.regular=100;}],
  ['low owner',(l,a,b)=>{b.regular=100;}],
  ['duplicate refs',(l,a,b)=>{b.serial=a.serial;}],
  ['partially recognised owner',(l,a,b)=>{l.insurance.find(i=>i.start==='2018-07-01').recognisedDays--;resetComposedService(l);}],
  ['count-only absence',(l,a,b)=>{l.earnings.push(wage(2018,{serial:990,category:'unpaid',unpaidLeave:true,start:'2018-06-01',end:'2018-06-03',regular:null,unpaidDays:2}));l.insurance.find(i=>i.start==='2018-01-01').recognisedDays-=2;resetComposedService(l);}],
])test(`phase 277 rejects ${name}`,()=>{
  const l=crossOwnerWageCareer(2018,'ekho');mutate(l,l.earnings.find(e=>e.start==='2018-01-01'),l.earnings.find(e=>e.serial===986));const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2018)),undefined);
});
test('phase 277 forward spill retains original monetary references and owner days',()=>{
  const l=crossOwnerWageCareer(2021,'ekho'),a=l.earnings.find(e=>e.start==='2021-01-01'),b=l.earnings.find(e=>e.serial===986);
  a.end='2021-07-12';b.start='2021-07-01';
  const r=get(l),before=structuredClone(r),c=composedEkhoPreparation(r,year(r,2021));assert.ok(c);assert.equal(c.trace.crossOwnerEnvelopes,1);assert.equal(c.row.days,365);assert.deepEqual(r,before);
  assert.ok(c.scopes.find(s=>s.rule.endsWith('ordinary-floor')).sources.some(s=>s.table==='earnings'&&s.serial===986));
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('phase 277 historical cap uses actual owner window, not spilling envelope',()=>{
  const l=crossOwnerWageCareer(2012,'ekho'),b=l.earnings.find(e=>e.serial===986),cap=184*21700;
  b.regular=cap;const r=get(l),c=composedEkhoPreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.days,366);
  b.regular=cap+1;const q=get(l);assert.equal(composedEkhoPreparation(q,year(q,2012)),undefined);
});
test('phase 277 owner minimum checked independently of neighbour',()=>{
  const l=crossOwnerWageCareer(2018,'ekho'),b=l.earnings.find(e=>e.serial===986);b.regular=6*138000;
  const r=get(l);assert.ok(composedEkhoPreparation(r,year(r,2018)));b.regular--;const q=get(l);assert.equal(composedEkhoPreparation(q,year(q,2018)),undefined);
});
test('phase 277 crossing a gap is not a continuous paid envelope',()=>{
  const l=crossOwnerWageCareer(2018,'ekho');l.insurance.find(i=>i.start==='2018-07-01').start='2018-07-02';l.insurance.find(i=>i.start==='2018-07-02').recognisedDays--;resetComposedService(l);
  const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2018)),undefined);
});
test('phase 277 Hungarian confirmation and result disclose whole-payment ownership assumption',async()=>{
  const r=get(crossOwnerWageCareer(2018,'ekho')),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2018: EKHO feltételes számítása');assert.ok(action);assert.match(previewText(view),/A két szomszédos jogviszony határát átfedő munkabérsort/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/A két szomszédos jogviszony határát átfedő munkabérsort/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 278: recognition and absence counts are separate evidence. The
// composed hypotheses remain conditional; a count comparison never activates
// general preparation or changes the authority's original service statement.
for(const [y,make,expected,recognised,divisor] of [
  [2011,mixedEkho2011Career,['full-recognition-with-explicit-leave','no-reported-leave'],365,360],
  [2012,cappedEkhoCareer,['deficit-matches-with-unidentified','full-recognition-with-explicit-leave'],361,358],
  [2013,ekhoLeaveCareer,['full-recognition-with-explicit-leave'],365,357],
])test(`phase 278 ${y} recognition discrepancy is descriptive, not a preparation decision`,()=>{
  const r=get(make()),before=structuredClone(r),probe=year(blockedYearProbe(r),y);
  assert.deepEqual(probe.absenceRecognitionCheck,{status:'compared',relationships:expected});
  assert.equal(probe.composedEkhoAvailable,y!==2011);
  assert.equal(estimatePdfComparison(r).status,'unavailable');
  assert.equal(prepareSimplifiedPdf(r,[y]).status,'unavailable');
  const a=y===2011?acceptMixed2011(r):accepted(r,...composedEkhoPreparation(r,year(r,y)).scopes);
  const p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(year(p,y).row.days,divisor);
  assert.equal(r.sourceRecords.insurance.filter(i=>i.start.startsWith(String(y))).reduce((n,i)=>n+i.recognisedDays,0),recognised);
  assert.equal(p.input.serviceDays,r.recognisedDays);assert.deepEqual(r,before);
});
test('phase 278 composed EKHO confirmation discloses unresolved recognition title',async()=>{
  const view=await renderPreview(get(ekhoLeaveCareer()));
  assert.match(previewText(view),/az eltérés jogcíme nem igazolt/);
});
for(const [name,mutate,expected] of [
  ['exact deficit',l=>{l.insurance.find(i=>i.start==='2013-01-01').recognisedDays-=8;},'deficit-matches-explicit-leave'],
  ['insufficient deficit',l=>{l.insurance.find(i=>i.start==='2013-01-01').recognisedDays-=1;},'deficit-smaller-than-explicit-leave'],
  ['excess deficit',l=>{l.insurance.find(i=>i.start==='2013-01-01').recognisedDays-=9;},'deficit-larger-than-reported-leave'],
])test(`phase 278 ${name}`,()=>{
  const l=ekhoLeaveCareer();mutate(l);resetComposedService(l);
  assert.deepEqual(year(blockedYearProbe(get(l)),2013).absenceRecognitionCheck,{status:'compared',relationships:[expected]});
});
for(const [name,mutate,status] of [
  ['absence amount',l=>{l.earnings.find(e=>e.serial===93).paidPensionContribution=1;},'unresolved-absence-fields'],
  ['count-only leave',l=>{l.earnings.find(e=>e.serial===93).unpaidDays=4;},'unresolved-absence-fields'],
  ['duplicate leave',l=>{l.earnings.push({...l.earnings.find(e=>e.serial===93),serial:95});},'overlapping-absence-intervals'],
  ['ambiguous owner',l=>{l.insurance.push({...l.insurance.find(i=>i.start==='2013-01-01'),serial:95});},'unresolved-absence-owner'],
])test(`phase 278 ${name} is not a recognition match`,()=>{
  const l=ekhoLeaveCareer();mutate(l);resetComposedService(l);
  assert.deepEqual(year(blockedYearProbe(get(l)),2013).absenceRecognitionCheck,{status});
});

// Phase 279: the generic candidate and the coverage audit must not bypass
// recognition reconciliation. Dedicated historical/modern paths stay scoped.
for(const y of [2009,2016,2022])test(`phase 279 fully recognised unpaid leave ${y} requires evidence, not a calendar union`,()=>{
 const l=career(),a=wage(y,{serial:999,category:'unpaid',unpaidLeave:true,start:`${y}-02-01`,end:`${y}-02-05`,regular:null,unpaidDays:5});
 l.earnings.push(a);const r=get(l);assert.deepEqual(r.serviceIssues,[]);
 const entry=year(r,y);assert.ok(entry.issues.includes('absence-recognition-unresolved'));assert.equal(entry.candidate,null);assert.equal(entry.partialCandidate,undefined);
 assert.equal(ordinaryAbsenceScope(r,entry),undefined);withheld(r,'unresolved-years');
 const audit=coverageAudit(r);assert.equal(audit.automatic.status,'unavailable');assert.equal(audit.allExistingScenarios.status,'unavailable');assert.equal(audit.newlyPreparedYearCount,0);
 const forced=prepareSimplifiedPdf(r,{legacyYears:[y],confirmations:[]});assert.equal(forced.status,'unavailable');
 a.unpaidLeave=undefined;a.sicknessBenefit=true;
 const clean=get(l),p=prepareSimplifiedPdf(clean);assert.equal(p.status,'prepared');assert.equal(year(p,y).row.days,days(`${y}-01-01`,`${y}-12-31`)-5);
 assert.equal(p.input.serviceDays,r.recognisedDays);
});

test('phase 279 low pay with unclassified absence cannot retain full service via the generic fallback',()=>{
 const l=career();l.earnings.find(e=>e.start==='2017-01-01').regular=10000;
 l.earnings.push(wage(2017,{serial:99,category:'unpaid',start:'2017-02-01',end:'2017-02-05',regular:null,unpaidDays:5}));
 const r=get(l);assert.ok(year(r,2017).issues.includes('absence-recognition-unresolved'));withheld(r,'unresolved-years');
});

// Phase 280: broad work label is preserved; only the calculation view
// conditionally assumes the ordinary insured contractual contribution regime.
const otherWorkRule='other-work-standard-mandate-regime';
function otherWorkCareer(y,family) {
  const l=historicalMixedCareer(y,family==='mixed'?['contractor','ekho','casual-employment']:['contractor']);
  const m=l.earnings.find(e=>e.category==='contractor');
  Object.assign(m,{category:'other-work',end:`${y}-03-31`,paidPensionContribution:y===2010?23750:25000});
  return l;
}
for(const y of [2010,2011,2012])for(const family of ['mandate','mixed'])test(`phase 280 ${family} other-work ${y}`,()=>{
  const l=otherWorkCareer(y,family),r=get(l),copy=structuredClone(r),prepare=family==='mixed'?composedMixedRegimePreparation:composedMandatePreparation;
  const c=prepare(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));assert.equal(c.trace.assumedOtherWorkRegime,true);assert.equal(c.trace.mandateBase,250000);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`));
  const scope=c.scopes.find(s=>s.rule===otherWorkRule);assert.ok(scope);assert.deepEqual(scope.sources.map(s=>s.table).sort(),['earnings','insurance']);
  assert.equal(c.trace.monetaryCells.length,year(r,y).sources.length*monetaryFields.length);
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.ok(p.assumptions.includes('confirmed-other-work-standard-mandate-regime'));
  const comparison=estimatePdfComparison(r,a);assert.equal(comparison.status,'calculated');assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a));
  assert.deepEqual(r,copy);assert.equal(sourceRecordsForYear(r,y).earnings.find(e=>e.serial===91).category,'other-work');
  const q=structuredClone(l);q.earnings.find(e=>e.category==='other-work').category='contractor';const ref=get(q),d=prepare(ref,year(ref,y));assert.ok(d);assert.deepEqual(c.row,d.row);
  const result=estimatePdfComparison(ref,accepted(ref,...d.scopes));assert.equal(result.status,'calculated');assert.deepEqual(comparison.result.simplified,result.result.simplified);assert.deepEqual(comparison.result.detailed.calculation,result.result.detailed.calculation);
});
for(const family of ['mandate','mixed'])for(const [name,mutate] of [
  ['wrong ratio',(l,m)=>m.paidPensionContribution--],
  ['missing contribution',(l,m)=>m.paidPensionContribution=null],
  ['EKHO hint',(l,m)=>m.ekhoEvidence=true],
  ['competing money',(l,m)=>m.regular=1],
  ['separate insurance',(l,m)=>{l.insurance.push(insurance(m,{category:'other-work'}));resetComposedService(l);}],
  ['duplicate reference',(l,m)=>l.earnings.push({...m})],
  ['same-window duplicate base',(l,m)=>l.earnings.push({...m,serial:998})],
])test(`phase 280 ${family} rejects ${name}`,()=>{
  const l=otherWorkCareer(2012,family),m=l.earnings.find(e=>e.category==='other-work');mutate(l,m);const r=get(l);assert.equal((family==='mixed'?composedMixedRegimePreparation:composedMandatePreparation)(r,year(r,2012)),undefined);
});
test('phase 280 retains 2010 January 11 boundary',()=>{
  const l=otherWorkCareer(2010,'mandate'),m=l.earnings.find(e=>e.category==='other-work');m.start='2010-01-10';let r=get(l);assert.equal(composedMandatePreparation(r,year(r,2010)),undefined);m.start='2010-01-11';r=get(l);assert.ok(composedMandatePreparation(r,year(r,2010)));
});
for(const y of [2009,2013,2020,2026])test(`phase 280 outside audited window ${y}`,()=>{
  const l=historicalMixedCareer(y,['contractor','ekho']),m=l.earnings.find(e=>e.category==='contractor');m.category='other-work';const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,y)),undefined);
});
for(const family of ['mandate','mixed'])test(`phase 280 ${family} UI discloses classification hypothesis`,async()=>{
  const r=get(otherWorkCareer(2012,family)),view=await renderPreview(r),label=family==='mixed'?'vegyes keresetek feltételes számítása':'megbízás feltételes számítása';
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent===`2012: ${label}`);assert.ok(action);assert.match(previewText(view),/A munkavégzésre irányuló egyéb jogviszony közölt alapját/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/A munkavégzésre irányuló egyéb jogviszony közölt alapját/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
for(const family of ['mandate','mixed'])test(`phase 280 ${family} other-work with exact absence`,()=>{
  const l=specialEnvelopeCareer(2012,'leave',family),m=l.earnings.find(e=>e.category==='contractor');
  m.category='other-work';m.paidPensionContribution=Math.round(m.contributionBase/10);
  const r=get(l),prepare=family==='mixed'?composedMixedRegimePreparation:composedMandatePreparation,c=prepare(r,year(r,2012));assert.ok(c);assert.equal(c.row.days,356);assert.ok(c.trace.specialAbsenceEnvelope);assert.ok(c.scopes.some(s=>s.rule===otherWorkRule));
  const q=structuredClone(l);q.earnings.find(e=>e.category==='other-work').category='contractor';const ref=get(q);assert.deepEqual(c.row,prepare(ref,year(ref,2012)).row);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
  l.insurance.find(i=>i.start==='2012-01-01').recognisedDays++;resetComposedService(l);const bad=get(l);assert.equal(prepare(bad,year(bad,2012)),undefined);
});
test('phase 280 mixed other-work respects combined original-base ceiling',()=>{
  const l=otherWorkCareer(2012,'mixed'),w=l.earnings.find(e=>e.start==='2012-01-01');w.regular=366*21700-250000-1000000;
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.capDays,366);w.regular++;r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2012)),undefined);
});
test('phase 280 broad payment outside ordinary coverage cannot create days',()=>{
  const l=otherWorkCareer(2012,'mandate'),i=l.insurance.find(i=>i.start==='2012-01-01'),w=l.earnings.find(e=>e.start===i.start);i.start=w.start='2012-04-01';i.recognisedDays=275;resetComposedService(l);const r=get(l);assert.equal(composedMandatePreparation(r,year(r,2012)),undefined);
});
test('phase 280 differently labelled overlapping payments still require distinct-payment scope',()=>{
  const l=otherWorkCareer(2011,'mandate'),m=l.earnings.find(e=>e.category==='other-work');l.earnings.push({...m,category:'contractor',serial:999,start:'2011-03-15',end:'2011-04-30',contributionBase:100000,paidPensionContribution:10000});
  const r=get(l),c=composedMandatePreparation(r,year(r,2011));assert.ok(c);assert.equal(c.trace.mandateBase,350000);assert.equal(c.trace.overlappingMandatePayments,2);assert.ok(c.scopes.some(s=>s.rule==='distinct-overlapping-mandate-payments'));assert.equal(c.row.days,365);
});

// Phase 282: payment-only mandate/EKHO envelopes span consecutive ordinary
// owners without splitting money or adding insurance/earning days.
const specialCrossRule='special-payment-cross-relationship';
function specialCrossCareer(y,family) {
  const l=partitionWageCareer(y,family),a=l.earnings.find(e=>e.start===`${y}-01-01`),b=l.earnings.find(e=>e.serial===986),i=l.insurance.find(i=>i.start===a.start);
  Object.assign(i,{end:a.end,recognisedDays:days(a.start,a.end)});l.insurance.push(insurance(b));
  for(const e of l.earnings.filter(e=>['contractor','ekho'].includes(e.category)))Object.assign(e,{start:`${y}-06-01`,end:`${y}-08-31`});
  // Avoid the 2020 rate boundary for the positive case; use a different
  // ordinary relationship boundary for that year's first-half mandate.
  if(y===2020) {
    a.end=i.end='2020-03-31';i.recognisedDays=91;a.regular=900000;
    b.start='2020-04-01';b.regular=2700000;
    const j=l.insurance.find(i=>i.serial===b.serial&&i.start==='2020-07-01');j.start=b.start;j.recognisedDays=275;
    for(const e of l.earnings.filter(e=>['contractor','ekho'].includes(e.category)))Object.assign(e,{start:'2020-02-01',end:'2020-06-30'});
  }
  resetComposedService(l);return l;
}
for(const family of ['mandate','ekho','mixed'])for(const y of [2012,2018,2021])test(`phase 282 ${family} cross-relationship payment ${y}`,()=>{
  const l=specialCrossCareer(y,family),r=get(l),entry=year(r,y),prepare=phase269Prepare[family],c=prepare(r,entry);
  assert.ok(c,JSON.stringify(entry.issues));assert.equal(c.trace.specialCrossRelationship,true);assert.equal(c.trace.salary,3600000);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`));
  const s=c.scopes.find(s=>s.rule===specialCrossRule);assert.ok(s);assert.equal(s.sources.filter(s=>s.table==='insurance').length,2);assert.equal(s.sources.filter(s=>s.table==='earnings').length,family==='mixed'?2:1);
  assert.equal(c.trace.monetaryCells.length,entry.sources.length*monetaryFields.length);
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==s))),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a),result=estimatePdfComparison(r,a);assert.equal(p.status,'prepared');assert.ok(p.assumptions.includes('confirmed-special-payment-cross-relationship'));assert.equal(result.status,'calculated');assert.equal(p.input.amountServiceDays,r.recognisedDays);assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a));
  // Separate reference: same two owners, special records wholly inside one.
  const q=structuredClone(l);for(const e of q.earnings.filter(e=>['contractor','ekho'].includes(e.category)))e.start=`${y}-07-01`;
  const ref=get(q),d=prepare(ref,year(ref,y));assert.ok(d);assert.deepEqual(c.row,d.row);assert.ok(!d.scopes.some(s=>s.rule===specialCrossRule));
  const expected=estimatePdfComparison(ref,accepted(ref,...d.scopes));assert.equal(expected.status,'calculated');assert.deepEqual(result.result.simplified,expected.result.simplified);assert.deepEqual(result.result.detailed.calculation,expected.result.detailed.calculation);
});
for(const family of ['mandate','ekho','mixed'])for(const [name,mutate] of [
  ['one-day uninsured gap',(l,a,b)=>{b.start='2018-07-02';const i=l.insurance.find(i=>i.serial===b.serial&&i.start==='2018-07-01');i.start=b.start;i.recognisedDays--; }],
  ['unreconciled recognition',(l,a,b)=>{l.insurance.find(i=>i.start===a.start).recognisedDays--;}],
  ['count-only absence in payment window',(l,a,b)=>{l.earnings.push(wage(2018,{serial:999,category:'unpaid',unpaidLeave:true,start:'2018-06-10',end:'2018-06-12',regular:null,unpaidDays:2}));l.insurance.find(i=>i.start===a.start).recognisedDays-=2;}],
  ['insufficient first wage',(l,a,b)=>{a.regular=1;}],
])test(`phase 282 ${family} rejects ${name}`,()=>{
  const l=specialCrossCareer(2018,family);mutate(l,l.earnings.find(e=>e.start==='2018-01-01'),l.earnings.find(e=>e.serial===986));resetComposedService(l);const r=get(l);assert.equal(phase269Prepare[family](r,year(r,2018)),undefined);
});
for(const family of ['mandate','mixed'])test(`phase 282 ${family} 2020 preserves timing and rejects July crossing`,()=>{
  const l=specialCrossCareer(2020,family),prepare=phase269Prepare[family];let r=get(l),c=prepare(r,year(r,2020));assert.ok(c);assert.equal(c.trace.oldLawBase,c.trace.mandateBase);assert.equal(c.row.days,366);assert.ok(c.scopes.some(s=>s.rule===specialCrossRule));
  l.earnings.find(e=>e.category==='contractor').end='2020-07-01';r=get(l);assert.equal(prepare(r,year(r,2020)),undefined);
});
test('phase 282 mixed 2011 broad overlapping payments across owners retain classification and two separate scopes',()=>{
  const l=specialCrossCareer(2011,'mixed'),m=l.earnings.find(e=>e.category==='contractor');m.category='other-work';m.paidPensionContribution=Math.round(m.contributionBase/10);
  l.earnings.push({...m,serial:997,start:'2011-05-01',end:'2011-07-31',contributionBase:100000,paidPensionContribution:10000});
  const r=get(l),copy=structuredClone(r),c=composedMixedRegimePreparation(r,year(r,2011));assert.ok(c);assert.equal(c.trace.overlappingMandatePayments,2);assert.equal(c.trace.specialCrossRelationship,true);assert.ok(c.trace.assumedOtherWorkRegime);assert.equal(c.row.days,365);assert.ok(c.scopes.some(s=>s.rule===otherWorkRule));assert.ok(c.scopes.some(s=>s.rule==='distinct-overlapping-mandate-payments'));assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');assert.deepEqual(r,copy);
});
test('phase 282 original 2011 fixture composes with both special-payment assumptions',()=>{
  const r=get(mixedEkho2011Career()),c=composedMixedRegimePreparation(r,year(r,2011));assert.ok(c);assert.ok(c.scopes.some(s=>s.rule===specialCrossRule));assert.ok(c.scopes.some(s=>s.rule===specialEnvelopeRule));assert.equal(estimatePdfComparison(r,acceptMixed2011(r)).status,'calculated');
});
for(const y of [2007,2008])test(`phase 282 mixed ${y} original EKHO base ceiling across owners`,()=>{
  const l=specialCrossCareer(y,'mixed');l.earnings=l.earnings.filter(e=>e.category!=='casual-employment');
  const e=l.earnings.find(e=>e.category==='ekho'),m=l.earnings.find(e=>e.category==='contractor');
  // 20 days across the boundary: original EKHO base uses half before 2008.
  Object.assign(e,{start:`${y}-06-21`,end:`${y}-07-10`,contributionBase:20*mixedDailyCeiling(y)*(y===2007?2:1)});e.paidPensionContribution=Math.round(e.contributionBase*(y===2007?.04:.039));
  m.contributionBase=100000;
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c);assert.ok(c.scopes.some(s=>s.rule===specialCrossRule));assert.equal(c.row.capDays,c.row.days);
  e.contributionBase++;r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,y)),undefined);
});
test('phase 282 mixed shared annual cap remains binding across owners',()=>{
  const l=specialCrossCareer(2012,'mixed'),a=l.earnings.find(e=>e.start==='2012-01-01'),b=l.earnings.find(e=>e.serial===986),e=l.earnings.find(e=>e.category==='ekho'),m=l.earnings.find(e=>e.category==='contractor');
  a.regular=182*21700;b.regular=184*21700-e.contributionBase-m.contributionBase;
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.row.capDays,366);assert.equal(c.trace.historicalCeiling,366*21700);
  b.regular++;r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2012)),undefined);
});
test('phase 282 mixed does not broaden EFO cross-relationship envelope',()=>{
  const l=specialCrossCareer(2021,'mixed'),e=l.earnings.find(e=>e.category==='casual-employment');Object.assign(e,{start:'2021-06-30',end:'2021-07-01'});const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2021)),undefined);
});
for(const family of ['mandate','ekho','mixed'])test(`phase 282 ${family} UI discloses cross-relationship hypothesis`,async()=>{
  const r=get(specialCrossCareer(2012,family)),view=await renderPreview(r),label={mandate:'megbízás feltételes számítása',ekho:'EKHO feltételes számítása',mixed:'vegyes keresetek feltételes számítása'}[family];
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent===`2012: ${label}`);assert.ok(action);assert.match(previewText(view),/a jogviszonyok között nem osztjuk fel/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/a jogviszonyok között nem osztjuk fel/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 283: observed legacy checkpoints, captured before any retirement.
// These synthetic observations are software compatibility evidence only.
// [label, year, fixture, composed available, regular, bonus, days, cap,
//  service, simplified [final, net, valorised], detailed [final, net, valorised]]
const mandateRetirementCheckpoints=[
  ['original',1997,()=>concurrentMandateCareer(1997),true,750000,0,365,1204500,7670,[285255,526637,6812050],[285285,528100,6830974]],
  ['original',1998,()=>concurrentMandateCareer(1998),true,750000,0,365,1565850,7670,[283765,545453,5959074],[283795,546955,5975483]],
  ['original',2004,partialMandateCareer,true,1300000,0,356,5162000,7661,[272405,999430,5178047],[272410,1000170,5181881]],
  ['original',2006,()=>concurrentMandateCareer(2006),true,750000,0,365,6325450,7305,[261145,635670,2780421],[261155,637023,2786339]],
  ['original',2010,mixed2010Career,true,2150000,100000,355,7249100,7295,[258955,1640542,5984697],[258970,1642894,5993277]],
  ['unexplained deficit',2010,mixed2010UnexplainedCareer,true,2150000,100000,351,7167420,7291,[259060,1638557,5977456],[259075,1640908,5986032]],
  ['no bonus',2010,()=>{const l=mixed2010Career();l.earnings.find(w=>w.start==='2010-01-01').bonus=0;return l;},true,2150000,0,355,7249100,7295,[258550,1575462,5747285],[258565,1577815,5755869]],
  ['adequate wage',2006,()=>{const l=concurrentMandateCareer(2006);l.earnings.find(w=>w.start==='2006-01-01').regular=900000;return l;},true,1050000,0,365,6325450,7305,[262775,846738,3703632],[262785,848091,3709550]],
];
for(const [label,y,fixture,composable,regular,bonus,days,cap,service,simplified,detailed] of mandateRetirementCheckpoints)test(`phase 292 frozen mandate checkpoint ${y} ${label}`,()=>{
  const r=get(fixture()),copy=structuredClone(r),entry=year(r,y),old=frozenMandateObservation(r,entry),next=composedMandatePreparation(r,entry);
  assert.ok(old);assert.equal(!!next,composable);
  assert.deepEqual(old.row,{year:y,regular,bonus,exempt:0,days,capAlreadyApplied:true});assert.equal(old.trace.annualLimit,cap);
  const scope=legacyAuditScope(r,y,'concurrent-mandate'),a=accepted(r,...next.scopes);
  const p=prepareSimplifiedPdf(r,a),q=estimatePdfComparison(r,a);
  assert.equal(p.status,'prepared');assert.equal(year(p,y).status,'composed-mandate-scenario');
  assert.equal(p.input.serviceDays,service);assert.equal(p.input.amountServiceDays,service);
  assert.equal(q.status,'calculated');assert.equal(q.result.detailed.status,'conditional-calculated');
  for(const [calc,expected] of [[q.result.simplified,simplified],[q.result.detailed.calculation,detailed]]) {
    const annual=calc.annual.find(e=>e.year===y);assert.equal(annual.days,days);assert.equal(annual.ceiling,cap);
    assert.deepEqual([calc.final,annual.net,annual.valorised],expected);
  }
  assert.equal(year(prepareSimplifiedPdf(r,[]),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,{...scope,sources:scope.sources.slice(1)})),y).status,'unavailable');
  assert.equal(year(prepareSimplifiedPdf(r,accepted(get(fixture()),scope)),y).status,'unavailable');
  assert.equal(blockedYearProbe(r).years.find(e=>e.year===y).concurrentMandateScenarioAvailable,true);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assertRetiredMandateAcceptance(r,y);
  assert.throws(()=>privateMakFill(r,a),/Concurrent mandate scenario/);
  assert.throws(()=>privateModeComparison(r,[y]),/Comparison unavailable/);
  if(next) {
    auditComparable(r,y,'concurrent-mandate',frozenMandateObservation,composedMandatePreparation);
    assert.equal(next.trace.historicalCeiling,cap);
    assert.equal(next.trace.monetaryCells.length,sourceRecordsForYear(r,y).earnings.length*monetaryFields.length);
    assert.throws(()=>privateMakFill(r,accepted(r,...next.scopes)),/mandate scenario/i);
  } else assert.equal(composedMixedRegimePreparation(r,entry),undefined);
  assert.deepEqual(r,copy);
});

// Probe the old domain rather than changing the fixtures to manufacture parity.
// Compare the raw preparation proposals independently of the dispatch order.
function mandateAuditOutcome(l,y) {
  const r=get(l),entry=year(r,y),old=frozenMandateObservation(r,entry),next=composedMandatePreparation(r,entry);
  if(old&&next) {
    const {capDays,...row}=next.row;assert.deepEqual(row,old.row);assert.equal(capDays,old.row.days);
    assert.equal(old.trace.mandateBase,next.trace.mandateBase);assert.equal(old.trace.annualLimit,next.trace.historicalCeiling);
    assert.equal(next.trace.monetaryCells.length,sourceRecordsForYear(r,y).earnings.length*monetaryFields.length);
  }
  const pooled=next?.trace.pooledService;
  if(pooled&&pooled.amountDays<pooled.insuredDays) {
    assert.equal(old,undefined);
    const p=prepareSimplifiedPdf(r,accepted(r,legacyAuditScope(r,y,'concurrent-mandate'))),q=prepareSimplifiedPdf(r,accepted(r,...next.scopes));
    assert.equal(year(p,y).status,'unavailable');assert.equal(q.status,'prepared');
    assert.equal(q.input.serviceDays-q.input.amountServiceDays,pooled.insuredDays-pooled.amountDays);
    return 'composed-reduced';
  }
  return old?(next?'both':'legacy-only'):(next?'composed-only':'neither');
}
for(const [y,minimum] of [[1997,204000],[1998,234000],[2006,750000]])test(`phase 283 full-year mandate domain ${y}`,()=>{
  const counts={},byVariant={};
  for(const gross of [1,minimum-1,minimum,minimum+1,600000,900000,mixedDailyCeiling(y)*365-150000,mixedDailyCeiling(y)*365-149999])
    for(const variant of ['overlap','disjoint','above-window','duplicate-payment','duplicate-ref','missing-contribution','negative-workdays','wage-bonus']) {
      const l=concurrentMandateCareer(y),w=l.earnings.find(r=>r.start===`${y}-01-01`),m=l.earnings.at(-1),first=l.earnings.at(-2);w.regular=gross;
      if(variant==='disjoint')m.start=`${y}-05-01`;
      if(variant==='above-window')Object.assign(m,{start:`${y}-05-01`,end:`${y}-05-01`});
      if(variant==='duplicate-payment')Object.assign(m,{start:first.start,end:first.end,contributionBase:first.contributionBase});
      if(variant==='duplicate-ref')m.serial=first.serial;
      if(variant==='missing-contribution')m.paidPensionContribution=null;
      if(variant==='negative-workdays')l.insurance.find(r=>r.start===w.start).tenHourWorkdays=-1;
      if(variant==='wage-bonus')w.bonus=1;
      const outcome=mandateAuditOutcome(l,y);counts[outcome]=(counts[outcome]??0)+1;
      byVariant[variant]??={};byVariant[variant][outcome]=(byVariant[variant][outcome]??0)+1;
    }
  const common=y===2006?4:5; // adequate wages, without pooling
  assert.deepEqual(counts,{neither:y===2006?43:41,both:12,'composed-reduced':2,'composed-only':y===2006?7:9});
  for(const variant of ['overlap','disjoint'])assert.deepEqual(byVariant[variant],{both:6,'composed-reduced':1,neither:1});
  assert.deepEqual(byVariant['above-window'],{neither:8-common,'composed-only':common});
  for(const variant of ['duplicate-payment','duplicate-ref','missing-contribution','negative-workdays'])assert.deepEqual(byVariant[variant],{neither:8});
  assert.deepEqual(byVariant['wage-bonus'],{neither:y===2006?5:4,'composed-only':y===2006?3:4});
});
test('phase 283 2004 absence domain',()=>{
  const counts={},byVariant={};
  for(const gross of [100000,600000,1200000,5062000,5062001])for(const variant of ['normal','wrong-count','duplicate-ref','absence-money','mandate-overlap','unexplained-deficit','wage-bonus']) {
    const l=partialMandateCareer(gross),w=l.earnings.find(r=>r.start==='2004-01-01'),a=l.earnings.at(-2),m=l.earnings.at(-1);
    if(variant==='wrong-count')a.unpaidDays--;
    if(variant==='duplicate-ref')m.serial=a.serial;
    if(variant==='absence-money')a.regular=1;
    if(variant==='mandate-overlap')m.start='2004-02-01';
    if(variant==='unexplained-deficit'){l.insurance.at(-1).recognisedDays--;resetComposedService(l);}
    if(variant==='wage-bonus')w.bonus=1;
    const outcome=mandateAuditOutcome(l,2004);counts[outcome]=(counts[outcome]??0)+1;byVariant[variant]??={};byVariant[variant][outcome]=(byVariant[variant][outcome]??0)+1;
  }
  assert.deepEqual(counts,{neither:30,both:2,'composed-only':3});
  assert.deepEqual(byVariant.normal,{neither:3,both:2});
  for(const variant of ['wrong-count','duplicate-ref','absence-money','unexplained-deficit'])assert.deepEqual(byVariant[variant],{neither:5});
  assert.deepEqual(byVariant['mandate-overlap'],{neither:3,'composed-only':2});
  assert.deepEqual(byVariant['wage-bonus'],{neither:4,'composed-only':1});
});
test('phase 283 2010 bonus and unidentified deficit domain',()=>{
  const counts={},byVariant={};
  for(const bonus of [0,1,100000])for(const extra of [0,1,4])for(const variant of ['normal','transition','missing-contribution','contradictory-contribution','duplicate-ref','below-minimum','mandate-reduced-cap']) {
    const l=mixed2010UnexplainedCareer(extra),w=l.earnings.find(r=>r.start==='2010-01-01'),m=l.earnings.at(-2),e=l.earnings.at(-1);w.bonus=bonus;
    if(variant==='transition')m.start='2010-01-10';
    if(variant==='missing-contribution')m.paidPensionContribution=null;
    if(variant==='contradictory-contribution')m.paidPensionContribution=1;
    if(variant==='duplicate-ref')e.serial=m.serial;
    if(variant==='below-minimum')w.regular=100000;
    if(variant==='mandate-reduced-cap'){m.contributionBase=4800000;m.paidPensionContribution=456000;}
    const outcome=mandateAuditOutcome(l,2010);counts[outcome]=(counts[outcome]??0)+1;byVariant[variant]??={};byVariant[variant][outcome]=(byVariant[variant][outcome]??0)+1;
  }
  assert.deepEqual(counts,{both:9,neither:54});
  assert.deepEqual(byVariant.normal,{both:9});
  assert.deepEqual(byVariant['contradictory-contribution'],{neither:9});
  for(const variant of ['transition','missing-contribution','duplicate-ref','below-minimum','mandate-reduced-cap'])assert.deepEqual(byVariant[variant],{neither:9});
});

// Structural failure cannot be overridden by year-only acceptance, nor offered
// as an available conditional calculation by the blocked-year diagnostic.
for(const [y,fixture] of [[1997,()=>concurrentMandateCareer(1997)],[1998,concurrentMandateCareer],[2004,partialMandateCareer],[2006,()=>concurrentMandateCareer(2006)],[2010,mixed2010Career]])test(`phase 283 malformed source cannot use legacy bypass ${y}`,()=>{
  for(const mutate of [l=>l.earnings.at(-1).serial=l.earnings.at(-2).serial,l=>l.earnings.at(-1).serial=0,l=>l.insurance.find(i=>i.start===`${y}-01-01`).tenHourWorkdays=-1,l=>l.insurance.find(i=>i.start===`${y}-01-01`).tenHourWorkdays=1]) {
    const l=fixture();mutate(l);const r=get(l),copy=structuredClone(r),entry=year(r,y);
    assert.equal(frozenMandateObservation(r,entry),undefined);assert.equal(composedMandatePreparation(r,entry),undefined);
    for(const a of [[y],{confirmations:[],legacyYears:[y]}])assert.equal(year(prepareSimplifiedPdf(r,a),y).status,'unavailable');
    const d=blockedYearProbe(r).years.find(e=>e.year===y);assert.equal(d.concurrentMandateScenarioAvailable,false);
    if(y===2010)assert.equal(d.composedMandateCheck,'unresolved');
    assert.deepEqual(r,copy);
  }
});

// Phase 284: bonuses are monetary components, not new paid days or evidence
// for a minimum that regular wages alone cannot establish.
for(const family of ['ordinary','mandate','ekho','efo','mixed'])for(const [y,kind] of [[2012,'leave'],[2018,'sickness'],[2021,'leave']])test(`phase 284 ${family} ${y} bonuses on anchors and extras`,()=>{
  const l=sameWindowAbsenceCareer(y,kind,family),prepare=phase269Prepare[family],a=l.earnings.find(e=>e.start===`${y}-01-01`),b=l.earnings.find(e=>e.serial===986),extra=l.earnings.find(e=>e.serial===985);
  a.bonus=10000;b.bonus=20000;extra.bonus=30000;
  const r=get(l),copy=structuredClone(r),entry=year(r,y),c=prepare(r,entry);
  assert.ok(c,JSON.stringify(entry.issues));assert.equal(c.row.bonus,60000);assert.equal(c.trace.bonus,60000);assert.equal(c.trace.salary??c.trace.regular,3800001);
  assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`)-10);
  assert.deepEqual(c.trace.monetaryCells.filter(x=>x.role==='bonus').map(x=>x.value).sort((a,b)=>a-b),[10000,20000,30000]);
  assert.equal(c.trace.monetaryCells.length,entry.sources.length*monetaryFields.length);
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable',scope.rule);
  const token=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,token),result=estimatePdfComparison(r,token);
  assert.equal(p.status,'prepared');assert.deepEqual(year(p,y).row,c.row);assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
  assert.throws(()=>privateMakFill(r,token));assert.deepEqual(r,copy);
  // Move only bonus money to the anchor in a separate reference history.
  a.bonus=60000;b.bonus=0;extra.bonus=0;
  const q=get(l),d=prepare(q,year(q,y));assert.ok(d);assert.deepEqual(d.row,c.row);
  assert.equal(year(prepareSimplifiedPdf(q,token),y).status,'unavailable');
  const reference=estimatePdfComparison(q,accepted(q,...d.scopes));assert.equal(reference.status,'calculated');
  assert.deepEqual(result.result.simplified,reference.result.simplified);assert.deepEqual(result.result.detailed.calculation,reference.result.detailed.calculation);
});
for(const [label,fixture] of [['partition',partitionWageCareer],['cross-owner',crossOwnerWageCareer]])for(const family of ['mandate','ekho','efo','mixed'])test(`phase 284 ${label} ${family} retains bonuses`,()=>{
  const y=2021,l=fixture(y,family),prepare=phase269Prepare[family];
  l.earnings.find(e=>e.start===`${y}-01-01`).bonus=10000;l.earnings.find(e=>e.serial===986).bonus=20000;
  const r=get(l),c=prepare(r,year(r,y));assert.ok(c);assert.equal(c.row.bonus,30000);assert.equal(c.trace.bonus,30000);assert.equal(c.row.days,365);assert.equal(c.trace.salary,3600000);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('phase 284 annual cap includes money-only bonuses in ordinary and EFO paths',()=>{
  for(const family of ['ordinary','efo']) {
    const y=2012,l=family==='ordinary'?distinctWageCareer(y):phase268Career(y,null,family),prepare=phase269Prepare[family],a=l.earnings.find(e=>e.start==='2012-01-01'),b=l.earnings.find(e=>e.serial===985),cap=366*21700;
    a.regular=cap-300000-10000;b.bonus=10000;
    let r=get(l),c=prepare(r,year(r,y));assert.ok(c);assert.equal(c.row.bonus,10000);
    if(family==='efo')assert.equal(c.trace.historicalCeiling.ordinaryGross,cap);else assert.equal(c.trace.annualLimit,cap);
    b.bonus++;r=get(l);assert.equal(prepare(r,year(r,y)),undefined);
  }
});
test('phase 284 historical cap includes bonus in each reporting window and exact paid owner',()=>{
  const l=sameWindowAbsenceCareer(2012,'leave','ordinary'),a=l.earnings.find(e=>e.start==='2012-01-01'),b=l.earnings.find(e=>e.serial===986),cap=356*21700;
  l.earnings=l.earnings.filter(e=>e.serial!==985);a.regular=cap/2-1;b.regular=cap-a.regular-10000;b.bonus=10000;
  let r=get(l);assert.ok(composedOverlappingWagePreparation(r,year(r,2012)));b.bonus++;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
  const q=distinctWageCareer(2012),w=q.earnings.find(e=>e.serial===985);w.bonus=61*21700-w.regular;
  r=get(q);assert.ok(composedOverlappingWagePreparation(r,year(r,2012)));w.bonus++;r=get(q);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
});
test('phase 284 extra bonus spanning leave uses reduced payment window',()=>{
  const l=sameWindowAbsenceCareer(2012,'leave','ordinary'),w=l.earnings.find(e=>e.serial===985);
  Object.assign(w,{start:'2012-09-20',end:'2012-10-10',regular:228700,bonus:10000});
  let r=get(l),c=composedOverlappingWagePreparation(r,year(r,2012));assert.ok(c);assert.equal(c.trace.wageAbsences.spanningPayments,1);assert.equal(c.row.bonus,10000);w.bonus++;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2012)),undefined);
});
test('phase 284 bonuses cannot cure deficient regular wage minimum or duplicate-looking regular payments',()=>{
  const l=sameWindowAbsenceCareer(2018,'leave','ordinary'),a=l.earnings.find(e=>e.start==='2018-01-01'),b=l.earnings.find(e=>e.serial===986),minimum=11*138000+21*4600;
  a.regular=800000;b.regular=minimum-a.regular-1;b.bonus=100000;
  let r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2018)),undefined);b.regular++;r=get(l);assert.ok(composedOverlappingWagePreparation(r,year(r,2018)));
  b.regular=a.regular=1800000;r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2018)),undefined);
});
for(const [label,mutate] of [['negative',w=>w.bonus=-1],['fractional',w=>w.bonus=0.5],['above bound',w=>w.bonus=1e12+1],['bonus-only',w=>{w.regular=0;w.bonus=10000;}],['profit share',w=>w.profitShare=1],['exempt bonus',w=>w.exemptBonus=1]])test(`phase 284 rejects ${label} payment`,()=>{
  const l=distinctWageCareer(2018);mutate(l.earnings.find(e=>e.serial===985));const r=get(l);assert.equal(composedOverlappingWagePreparation(r,year(r,2018)),undefined);
});
for(const y of [1997,2013,2020,2024])test(`phase 284 ordinary bonus boundary ${y}`,()=>{
  const l=y===1997?concurrentMandateCareer(y):distinctWageCareer(y);
  if(y===1997) {
    l.earnings=l.earnings.filter(e=>e.category!=='contractor');
    l.earnings.push(wage(y,{serial:985,start:'1997-03-01',end:'1997-04-30',regular:150000,paidPensionContribution:10500}));
  }
  l.earnings.find(e=>e.serial===985).bonus=10000;
  const r=get(l),c=composedOverlappingWagePreparation(r,year(r,y));assert.ok(c);assert.equal(c.row.bonus,10000);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`));assert.equal(c.trace.annualLimit!==null,y<=2012);assert.equal(c.trace.assumedOrdinaryFloor,y>=2020);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('phase 284 cross-owner and partition cap include bonus without counting spill days',()=>{
  for(const [fixture,cap] of [[crossOwnerWageCareer,184*21700],[partitionWageCareer,184*21700]]) {
    const l=fixture(2012,'ekho'),b=l.earnings.find(e=>e.serial===986);b.regular=cap-10000;b.bonus=10000;
    let r=get(l);assert.ok(composedEkhoPreparation(r,year(r,2012)));b.bonus++;r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2012)),undefined);
  }
});
test('phase 284 ordinary UI discloses bonus separately after scoped confirmation',async()=>{
  const l=distinctWageCareer(2018);l.earnings.find(e=>e.serial===985).bonus=10000;
  const r=get(l),view=await renderPreview(r),button=previewFind(view,n=>n.tag==='button'&&n.textContent==='2018: átfedő munkabérek – külön kifizetések');assert.ok(button);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {button.click();assert.match(previewText(view.replacement),/10\s000 Ft jutalom/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 285: a known recognition deficit is not a dated absence. The
// conditional component is opt-in and currently used only by capped mandates.
function recognitionDeficitCareer(y,extra=4) {
  const l=career();
  let w=l.earnings.find(e=>e.start===`${y}-01-01`);
  if(!w) {
    w=wage(y,{serial:970});l.earnings.push(w);l.insurance.push(insurance(w));
    l.serviceStatements[0].start=w.start;
  }
  Object.assign(w,{regular:y<2000?500000:y<2007?1200000:1800000,bonus:10000,paidPensionContribution:100000});
  const i=l.insurance.find(e=>e.start===w.start);i.recognisedDays-=10+extra;
  l.earnings.push(wage(y,{serial:971,category:'unpaid',start:`${y}-04-01`,end:`${y}-04-10`,regular:null,unpaidDays:10,unpaidLeave:true}),
    wage(y,{serial:972,category:'contractor',start:`${y}-02-01`,end:`${y}-08-31`,regular:null,contributionBase:50000,paidPensionContribution:5000}),
    wage(y,{serial:973,start:`${y}-06-01`,end:`${y}-06-30`,regular:20000,bonus:1000,paidPensionContribution:2000}));
  resetComposedService(l);return l;
}
for(const y of [1997,2004,2006,2008,2010,2012])for(const extra of [1,4])test(`phase 285 capped mandate ${y} residual ${extra}`,()=>{
  const l=recognitionDeficitCareer(y,extra),r=get(l),copy=structuredClone(r),c=composedMandatePreparation(r,year(r,y));
  assert.ok(c,JSON.stringify(year(r,y).issues));
  const expected=days(`${y}-01-01`,`${y}-12-31`)-10-extra;
  assert.equal(c.trace.unexplainedExcludedDays,extra);assert.equal(c.trace.wageAbsences.leaveDays,10);
  assert.equal(c.row.days,expected);assert.equal(c.row.capDays,expected);assert.equal(c.trace.historicalCeiling,mixedDailyCeiling(y)*expected);
  assert.equal(c.row.bonus,11000);assert.equal(c.trace.monetaryCells.length,4*monetaryFields.length);
  const scope=c.scopes.find(s=>s.rule==='unexplained-recognition-deficit');assert.ok(scope);assert.deepEqual(scope.sources,annualSourceRefs(r,y));
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==s))),y).status,'unavailable',s.rule);
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==scope),{...scope,sources:scope.sources.slice(1)})),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.deepEqual(year(p,y).row,c.row);
  assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.ok(p.assumptions.includes('confirmed-unexplained-recognition-deficit'));
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.equal(year(prepareSimplifiedPdf(get(l),a),y).status,'unavailable');assert.deepEqual(r,copy);
});
test('phase 285 residual reconciliation retains exact leave only',()=>{
  const period={start:'2008-01-01',end:'2008-12-31'},leave={start:'2008-04-01',end:'2008-04-10',kind:'leave',days:10};
  assert.equal(reconcileOrdinaryAbsences(period,352,[leave]).reason,'service-deficit');
  const d=reconcileOrdinaryAbsences(period,352,[leave],true);assert.equal(d.status,'reconciled');assert.equal(d.unexplainedExcludedDays,4);
  assert.equal(d.divisorDays,352);assert.deepEqual(d.exactLeave,[{start:leave.start,end:leave.end}]);assert.deepEqual(d.exactSickness,[]);
  for(const [recognised,absences] of [[357,[leave]],[352,[]],[352,[{...period,kind:'leave',days:10}]],[352,[{...leave,kind:'sickness'}]],[352,[leave,{...leave}]],[0,[leave]]])
    assert.equal(reconcileOrdinaryAbsences(period,recognised,absences,true).status,'unresolved');
});
for(const [name,mutate] of [
  ['no dated leave',l=>{l.earnings=l.earnings.filter(e=>e.serial!==971);}],
  ['unidentified leave',l=>Object.assign(l.earnings.find(e=>e.serial===971),{category:'other',unpaidLeave:false})],
  ['count-only leave',l=>Object.assign(l.earnings.find(e=>e.serial===971),{start:'2012-01-01',end:'2012-12-31'})],
  ['sickness',l=>Object.assign(l.earnings.find(e=>e.serial===971),{unpaidLeave:false,sicknessBenefit:true})],
  ['same-window wage',l=>Object.assign(l.earnings.find(e=>e.serial===973),{start:'2012-01-01',end:'2012-12-31'})],
  ['absence money',l=>{l.earnings.find(e=>e.serial===971).regular=1;}],
  ['low primary wage',l=>{l.earnings.find(e=>e.start==='2012-01-01').regular=100000;}],
  ['duplicate reference',l=>{l.earnings.find(e=>e.serial===973).serial=972;}],
  ['mandate wholly inside possible absence',l=>Object.assign(l.earnings.find(e=>e.serial===972),{start:'2012-06-01',end:'2012-06-04'})],
  ['extra wholly inside possible absence',l=>Object.assign(l.earnings.find(e=>e.serial===973),{start:'2012-06-01',end:'2012-06-04'})],
  ['annual cap excess',l=>{l.earnings.find(e=>e.start==='2012-01-01').regular=21700*352-50000-20000-11000+1;}],
  ['wrong career statement',l=>{l.serviceStatements[0].days++;}],
])test(`phase 285 rejects ${name}`,()=>{
  const l=recognitionDeficitCareer(2012);mutate(l);const r=get(l);assert.equal(composedMandatePreparation(r,year(r,2012)),undefined);
});
for(const kind of ['mandate','extra'])test(`phase 285 worst-case ${kind} window inclusive cap`,()=>{
  const l=recognitionDeficitCareer(2012),e=l.earnings.find(e=>e.serial===(kind==='mandate'?972:973));
  Object.assign(e,{start:'2012-04-01',end:'2012-04-20'});
  // 20 days less ten documented and four potentially missing = six days.
  const limit=6*21700;
  if(kind==='mandate')e.contributionBase=limit;else e.regular=limit-e.bonus;
  let r=get(l),c=composedMandatePreparation(r,year(r,2012));assert.ok(c,JSON.stringify(year(r,2012).issues));
  if(kind==='mandate')e.contributionBase++;else e.regular++;
  r=get(l);assert.equal(composedMandatePreparation(r,year(r,2012)),undefined);
});
test('phase 285 other callers and uncapped years do not opt in',()=>{
  const l=recognitionDeficitCareer(2013),r=get(l);assert.equal(composedMandatePreparation(r,year(r,2013)),undefined);
  const ordinary=recognitionDeficitCareer(2012);ordinary.earnings=ordinary.earnings.filter(e=>e.serial!==972);
  const q=get(ordinary);assert.equal(composedOverlappingWagePreparation(q,year(q,2012)),undefined);
});
test('phase 285 scoped UI discloses count before and after acceptance',async()=>{
  const view=await renderPreview(get(mixed2010UnexplainedCareer())),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2010: megbízás feltételes számítása');assert.ok(action);
  const explanation=/4 további, nem elismert napot kereset nélkülinek feltételezünk; az ok és a dátumok ismeretlenek/;
  assert.match(previewText(view),explanation);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),explanation);assert.match(previewText(view.replacement),/351 osztónap/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});


// Phase 287: full-year contained mandate pooling, not a reconstruction of
// separate mandate insurance or a general low-pay wage policy.
for(const [y,minimum] of [[1997,204000],[1998,234000],[2000,306000],[2004,636000],[2006,750000],[2008,828000],[2010,882000],[2012,1116000]])test(`phase 287 pooled annual minimum ${y}`,()=>{
  const l=concurrentMandateCareer(y),w=l.earnings.find(e=>e.start===`${y}-01-01`);
  w.regular=minimum-150000;resetComposedService(l);
  for(const delta of [-1,0,1]) {
    const m=l.earnings.at(-1);m.contributionBase=90000+delta;
    const r=get(l),entry=year(r,y),c=composedMandatePreparation(r,entry);
    // A one-forint deficit rounds upward to the whole year, but is still below the monetary threshold.
    assert.ok(c,JSON.stringify(entry.issues));const t=c.trace.pooledService;
    assert.deepEqual(t,{gross:minimum+delta,minimumWageTotal:minimum,months:12,insuredDays:days(w.start,w.end),amountDays:days(w.start,w.end),salary:w.regular,mandateBase:150000+delta});
    assert.equal(c.row.regular,t.gross);assert.equal(c.row.days,t.insuredDays);assert.equal(c.row.capDays,t.insuredDays);
    assert.equal(c.trace.monetaryCells.length,3*monetaryFields.length);
    const scope=c.scopes.find(s=>s.rule==='composed-mandate-pooled-service');assert.ok(scope);assert.deepEqual(scope.sources,annualSourceRefs(r,y));
    const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(year(p,y).status,'composed-mandate-scenario');
    assert.equal(p.input.amountServiceDays,p.input.serviceDays);assert.ok(p.assumptions.includes('confirmed-mandate-pooled-service'));
    assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
    const legacy=prepareSimplifiedPdf(r,[y]);assert.notEqual(year(legacy,y).status,'composed-mandate-scenario');
  }
});
test('phase 288 rounded full days do not establish monetary threshold',()=>{
  const l=concurrentMandateCareer(2006);l.earnings.at(-1).contributionBase--;
  assert.equal(proportionalPeriodService('2006-01-01','2006-12-31',749999).amountDays,365);
  const r=get(l),c=composedMandatePreparation(r,year(r,2006));assert.ok(c);
  assert.ok(c.trace.pooledService.gross<c.trace.pooledService.minimumWageTotal);
  assert.equal(c.trace.pooledService.amountDays,365);
});
for(const [label,mutate] of [
  ['bonus', (l,w)=>w.bonus=1],
  ['exempt bonus',(l,w)=>w.exemptBonus=1],
  ['explicit contribution base',(l,w)=>w.contributionBase=w.regular],
  ['missing wage contribution',(l,w)=>w.paidPensionContribution=null],
  ['missing mandate contribution',l=>l.earnings.at(-1).paidPensionContribution=null],
  ['duplicate reference',l=>l.earnings.at(-1).serial=l.earnings.at(-2).serial],
  ['duplicate same-window base',l=>Object.assign(l.earnings.at(-1),{start:l.earnings.at(-2).start,end:l.earnings.at(-2).end,contributionBase:l.earnings.at(-2).contributionBase})],
  ['above window',l=>Object.assign(l.earnings.at(-1),{start:'2006-05-01',end:'2006-05-01'})],
  ['unclassified mandate',l=>l.earnings.at(-1).category='other-work'],
  ['special regime',l=>l.earnings.at(-1).ekhoEvidence=true],
  ['extra wage', (l,w)=>l.earnings.push({...w,serial:98,start:'2006-02-01',end:'2006-04-30',regular:1})],
  ['partial recognition',(l,w,i)=>{i.recognisedDays--;resetComposedService(l);}],
  ['partial wage period',(l,w,i)=>{w.end=i.end='2006-11-30';i.recognisedDays=days(i.start,i.end);resetComposedService(l);}],
  ['independent insurance',l=>{l.insurance.push(insurance(l.earnings.at(-1),{category:'contractor'}));resetComposedService(l);}],
  ['annual cap exceeded',l=>l.earnings.at(-1).contributionBase=6325451],
])test(`phase 287 pooled service rejects ${label}`,()=>{
  const l=concurrentMandateCareer(2006),w=l.earnings.find(e=>e.start==='2006-01-01'),i=l.insurance.find(e=>e.start===w.start);
  mutate(l,w,i);const r=get(l);assert.equal(composedMandatePreparation(r,year(r,2006)),undefined);
});
test('phase 287 pooling does not alter independent ordinary or modern screens',()=>{
  const l=concurrentMandateCareer(2006);l.earnings=l.earnings.filter(e=>e.category!=='contractor');
  const r=get(l);assert.equal(composedMandatePreparation(r,year(r,2006)),undefined);
  assert.equal(ordinaryAbsencePreparation(r,year(r,2006)).status!=='prepared',true);
  for(const y of [2013,2020,2026]) {
    const x=concurrentMandateCareer(y),w=x.earnings.find(e=>e.start===`${y}-01-01`);w.regular=600000;
    const q=get(x);assert.equal(composedMandatePreparation(q,year(q,y))?.trace.pooledService,undefined);
  }
});
test('phase 287 scope is separate and immutable review-bound',()=>{
  const r=get(concurrentMandateCareer(2006)),c=composedMandatePreparation(r,year(r,2006)),scope=c.scopes.find(s=>s.rule==='composed-mandate-pooled-service');
  const others=c.scopes.filter(s=>s!==scope);
  for(const bad of [{...scope,sources:scope.sources.slice(1)},{...scope,rule:'composed-mandate-eligibility'}])assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...others,bad)),2006).status,'unavailable');
  const stale=confirmPreparationAssumption(get(concurrentMandateCareer(2006)),scope);
  assert.equal(year(prepareSimplifiedPdf(r,{confirmations:[...accepted(r,...others).confirmations,stale]}),2006).status,'unavailable');
});
test('phase 287 UI discloses pooling before and after confirmation',async()=>{
  const view=await renderPreview(get(concurrentMandateCareer(2006))),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2006: megbízás feltételes számítása');assert.ok(action);
  const explanation=/az arányos szolgálati idő számításához teljes, beszámítható járulékalapnak feltételezzük, és összeadjuk/;
  assert.match(previewText(view),explanation);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),explanation);assert.match(previewText(view.replacement),/365 osztónap/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 288: compare the independently specified integer ratio, not the
// implementation's proportionalPeriodService() result, to the career input.
for(const [y,minimum] of [[1997,204000],[1998,234000],[2000,306000],[2004,636000],[2006,750000],[2008,828000],[2010,882000],[2012,1116000]])test(`phase 288 pooled proportional service ${y}`,()=>{
  const l=concurrentMandateCareer(y),w=l.earnings.find(e=>e.start===`${y}-01-01`),m=l.earnings.at(-1),d=days(w.start,w.end);
  resetComposedService(l);
  // Valid positive bases, with the original contained windows. Check the
  // exact last boundary between a lost day and rounded full service as well.
  const lastReduced=Math.floor(minimum*(d-1)/d);
  for(const gross of [Math.floor(minimum*0.8),lastReduced,lastReduced+1,minimum-1,minimum,minimum+1]) {
    w.regular=gross-150000;assert.ok(w.regular>0);m.contributionBase=90000;
    const r=get(l),copy=structuredClone(r),c=composedMandatePreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
    const expected=Math.min(d,Math.floor((gross*d+minimum-1)/minimum)),t=c.trace.pooledService;
    assert.deepEqual(t,{gross,minimumWageTotal:minimum,months:12,insuredDays:d,amountDays:expected,salary:w.regular,mandateBase:150000});
    assert.equal(c.row.regular,gross);assert.equal(c.row.days,d);assert.equal(c.row.capDays,d);assert.equal(c.trace.historicalCeiling,mixedDailyCeiling(y)*d);
    assert.equal(c.trace.monetaryCells.length,3*monetaryFields.length);
    const scope=c.scopes.find(s=>s.rule==='composed-mandate-pooled-service');assert.ok(scope);assert.deepEqual(scope.sources,annualSourceRefs(r,y));
    const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,r.recognisedDays);
    assert.equal(p.input.amountServiceDays,r.recognisedDays-d+expected);assert.ok(p.assumptions.includes('confirmed-mandate-pooled-service'));
    assert.equal(p.assumptions.includes('assumed-proportional-service'),expected<d);
    assert.equal(p.assumptions.includes('amount-service-equals-entitlement'),expected===d);
    assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
    const result=estimatePdfComparison(r,a);assert.equal(result.status,'calculated');assert.equal(result.result.detailed.status,'conditional-calculated');
    assert.equal(result.result.simplified.serviceYears,Math.floor(p.input.amountServiceDays/365));assert.equal(result.result.detailed.calculation.serviceYears,result.result.simplified.serviceYears);
    assert.throws(()=>privateMakFill(r,a),/mandate scenario/i);assert.deepEqual(r,copy);
  }
});
test('phase 288 reduced service changes multiplier, not earnings, divisor or entitlement',()=>{
  const l=concurrentMandateCareer(2006),w=l.earnings.find(e=>e.start==='2006-01-01');w.regular=550000;
  const r=get(l),c=composedMandatePreparation(r,year(r,2006)),a=accepted(r,...c.scopes),legacy=accepted(r,legacyAuditScope(r,2006,'concurrent-mandate'));
  assert.equal(c.trace.pooledService.amountDays,341);
  const next=prepareSimplifiedPdf(r,a);
  assert.equal(next.input.serviceDays,7305);assert.equal(next.input.amountServiceDays,7281);
  const after=estimatePdfComparison(r,a);assert.equal(after.status,'calculated');
  for(const calc of [after.result.simplified,after.result.detailed.calculation]) {
    assert.equal(calc.serviceYears,19);assert.equal(calc.percent,51);
  }
  // Frozen Phase 288 legacy checkpoints (260870/260885) are deliberately
  // no longer obtainable through the old confirmation API.
  assert.deepEqual([after.result.simplified.final,after.result.detailed.calculation.final],[251030,251040]);
  assert.equal(frozenMandateObservation(r,year(r,2006)),undefined);
  for(const acceptance of [[],[2006],{confirmations:[],legacyYears:[2006]},legacy]) {
    assert.equal(year(prepareSimplifiedPdf(r,acceptance),2006).status,'unavailable');
    assert.equal(estimatePdfComparison(r,acceptance).status,'unavailable');
    assert.throws(()=>privateMakFill(r,acceptance),/Preparation unavailable/);
  }
});
test('phase 288 pooled reductions sum once across distinct years, with separate scopes',()=>{
  const l=concurrentMandateCareer(2006),extra=concurrentMandateCareer(2008);
  l.earnings.find(e=>e.start==='2006-01-01').regular=550000;
  Object.assign(l.earnings.find(e=>e.start==='2008-01-01'),{regular:600000,paidPensionContribution:42000});
  l.earnings.push(...extra.earnings.filter(e=>e.category==='contractor').map(e=>({...e,serial:e.serial+100})));
  const r=get(l),a=composedMandatePreparation(r,year(r,2006)),b=composedMandatePreparation(r,year(r,2008));
  assert.ok(a);assert.ok(b);assert.equal(a.trace.pooledService.amountDays,341);assert.equal(b.trace.pooledService.amountDays,332);
  const p=prepareSimplifiedPdf(r,accepted(r,...a.scopes,...b.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305-24-34);
  assert.equal(year(p,2006).row.days,365);assert.equal(year(p,2008).row.days,366);
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...a.scopes,...b.scopes.filter(s=>s.rule!=='composed-mandate-pooled-service'))),2008).status,'unavailable');
});
for(const [gross,amount,threshold] of [[700000,341,false],[749999,365,false],[750000,365,true]])test(`phase 288 pooled UI threshold ${gross}`,async()=>{
  const l=concurrentMandateCareer(2006);l.earnings.find(e=>e.start==='2006-01-01').regular=gross-150000;
  const view=await renderPreview(get(l)),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2006: megbízás feltételes számítása');assert.ok(action);
  const thresholdText=threshold?/Az összeg eléri az éves minimálbért/:/Az összeg nem éri el az éves minimálbért/;
  const daysText=new RegExp(`felfelé kerekítve: ${amount} nap`);
  assert.match(previewText(view),thresholdText);assert.match(previewText(view),daysText);
  const legacy=previewFind(view,n=>n.tag==='button'&&n.textContent==='Megbízási jövedelem feltételes számítása');
  assert.equal(!!legacy,false); // the legacy UI action is retired for every threshold
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();const text=previewText(view.replacement);assert.match(text,thresholdText);assert.match(text,daysText);assert.match(text,/365 osztónap/);
    assert.match(text,new RegExp(`Feltételezett arányos szolgálatiidő-csökkentés: ${365-amount} nap`));
    assert.match(text,amount<365?/szolgálati idő: 19 év 346 nap/:/szolgálati idő: 20 év 5 nap/);
  } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 289: no speculative alternative regime from the broad source label.
// A private-fund rate, possible separate fee, rounding difference or tiny
// positive amount cannot bypass the shared standard-contribution screen.
for(const contribution of [1,3000,16000,18999,19001,20000])for(const extra of [0,4])test(`phase 289 other-work contribution ${contribution}, deficit ${extra} stays unresolved`,async()=>{
  const l=mixed2010UnexplainedCareer(extra),m=l.earnings.at(-2);m.paidPensionContribution=contribution;
  const r=get(l),copy=structuredClone(r),entry=year(r,2010);
  assert.equal(frozenMandateObservation(r,entry),undefined);
  assert.equal(composedMandatePreparation(r,entry),undefined);
  assert.equal(composedMixedRegimePreparation(r,entry),undefined);
  const d=year(blockedYearProbe(r),2010);
  assert.equal(d.composedMandateCheck,'mandate-contribution-unresolved');
  assert.equal(d.concurrentMandateScenarioAvailable,false);
  assert.ok(!('paidPensionContribution' in d));
  const scope=legacyAuditScope(r,2010,'concurrent-mandate');
  for(const a of [[2010],{confirmations:[],legacyYears:[2010]},accepted(r,scope)]) {
    assert.equal(year(prepareSimplifiedPdf(r,a),2010).status,'unavailable');
    assert.equal(estimatePdfComparison(r,a).status,'unavailable');
  }
  assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
  const view=await renderPreview(r);
  assert.equal(!!previewFind(view,n=>n.tag==='button'&&['Megbízási jövedelem feltételes számítása','2010: megbízás feltételes számítása'].includes(n.textContent)),false);
  assert.deepEqual(r,copy);
});
// An exact rounded rate remains a screen, not proof; neither path uses the
// observed contribution as a replacement for statutory notional deductions.
for(const [base,contribution,available] of [[200000,19000,true],[200001,19000,true],[200005,19000,true],[200006,19001,true],[200006,19000,false]])test(`phase 289 rounded other-work corroboration ${base}/${contribution}`,()=>{
  const l=mixed2010Career(),m=l.earnings.at(-2);Object.assign(m,{contributionBase:base,paidPensionContribution:contribution});
  const r=get(l),entry=year(r,2010),old=frozenMandateObservation(r,entry),next=composedMandatePreparation(r,entry);
  assert.equal(!!old,available);assert.equal(!!next,available);
  if(available){const {capDays,...row}=next.row;assert.deepEqual(row,old.row);assert.equal(next.trace.mandateBase,base);}
});

// Expanded retirement matrix: vary cardinality, exact/contained reporting
// windows, absence placement and larger unexplained deficits. The pre-change
// observations are frozen in LEGACY-RETIREMENT.md, not a second executable path.
test('phase 290 expanded concurrent mandate domain',()=>{
  const counts={},byYear={};
  function check(l,y) {
    const r=get(l),entry=year(r,y),old=frozenMandateObservation(r,entry),next=composedMandatePreparation(r,entry);
    const outcome=old?(next?'both':'legacy-only'):(next?'composed-only':'neither');
    counts[outcome]=(counts[outcome]??0)+1;byYear[y]??={};byYear[y][outcome]=(byYear[y][outcome]??0)+1;
    if(old&&next) {
      const {capDays,...row}=next.row;assert.deepEqual(row,old.row);assert.equal(capDays,old.row.days);
      assert.equal(next.trace.historicalCeiling,old.trace.annualLimit);
      assert.equal(next.trace.mandateBase,old.trace.mandateBase);
      assert.equal(next.trace.monetaryCells.length,sourceRecordsForYear(r,y).earnings.length*monetaryFields.length);
      assert.ok(!next.trace.pooledService||next.trace.pooledService.amountDays===next.trace.pooledService.insuredDays);
    }
    assert.ok(!old||next,'Every retained Phase 291 legacy observation has a composed equivalent');
  }
  for(const y of [1997,1998,2006])for(const gross of [1,600000,900000])for(const dates of [['01-01','12-31'],['02-01','02-01'],['02-01','04-30'],['04-01','06-30']])for(const base of [1,60000,90000,150000])for(const count of [1,2,3]) {
    const l=concurrentMandateCareer(y),w=l.earnings.find(e=>e.start===`${y}-01-01`);w.regular=gross;
    const m=l.earnings.at(-1);Object.assign(m,{start:`${y}-${dates[0]}`,end:`${y}-${dates[1]}`,contributionBase:base});
    if(count===1)l.earnings.splice(-2,1);
    if(count===3)l.earnings.push({...m,serial:83,contributionBase:base+1});
    check(l,y);
  }
  for(const gross of [600000,1200000,4000000])for(const absence of [['01-01','01-10'],['02-01','02-10'],['12-22','12-31'],['02-01','02-29']])for(const base of [1,100000,500000])for(const count of [1,2,3]) {
    const l=partialMandateCareer(gross),a=l.earnings.at(-2),m=l.earnings.at(-1);
    Object.assign(a,{start:`2004-${absence[0]}`,end:`2004-${absence[1]}`});a.unpaidDays=days(a.start,a.end);
    l.insurance.at(-1).recognisedDays=366-a.unpaidDays;resetComposedService(l);m.contributionBase=base;
    for(let i=1;i<count;i++)l.earnings.push({...m,serial:73+i,contributionBase:base+i});
    check(l,2004);
  }
  for(const extra of [0,1,4,30])for(const bonus of [0,100000])for(const base of [1,200000,1000000])for(const count of [2,3,4])for(const dates of [['01-11','08-31'],['06-01','06-30'],['01-11','12-31']]) {
    const l=mixed2010UnexplainedCareer(extra),w=l.earnings.find(e=>e.start==='2010-01-01'),m=l.earnings.at(-2),e=l.earnings.at(-1);w.bonus=bonus;
    Object.assign(m,{start:`2010-${dates[0]}`,end:`2010-${dates[1]}`,contributionBase:base,paidPensionContribution:Math.max(1,Math.round(base*.095))});
    for(let i=2;i<count;i++)l.earnings.push({...e,serial:83+i,regular:e.regular+i});
    check(l,2010);
  }
  assert.deepEqual(counts,{both:236,'composed-only':281,neither:239});
  assert.deepEqual(byYear,{
    1997:{both:46,'composed-only':72,neither:26},
    1998:{both:44,'composed-only':79,neither:21},
    2004:{both:27,'composed-only':36,neither:45},
    2006:{both:29,'composed-only':88,neither:27},
    2010:{both:90,'composed-only':6,neither:120},
  });
});

// A legacy confirmation must not grant an unreduced service result even when
// a same-window group requires a separately confirmed composed alternative.
for(const y of [1997,1998,2006])test(`phase 290 same-window low-pay legacy guard ${y}`,async()=>{
  const l=concurrentMandateCareer(y),w=l.earnings.find(e=>e.start===`${y}-01-01`),a=l.earnings.at(-2),b=l.earnings.at(-1);
  Object.assign(b,{start:a.start,end:a.end});w.regular=1;
  const r=get(l),entry=year(r,y),copy=structuredClone(r);
  const composed=composedMandatePreparation(r,entry);assert.ok(composed?.trace.pooledService);
  assert.ok(composed.trace.pooledService.amountDays<composed.trace.pooledService.insuredDays);
  assert.equal(frozenMandateObservation(r,entry),undefined);
  for(const acceptance of [[y],{confirmations:[],legacyYears:[y]},accepted(r,legacyAuditScope(r,y,'concurrent-mandate'))]) {
    assert.equal(year(prepareSimplifiedPdf(r,acceptance),y).status,'unavailable');
    assert.equal(estimatePdfComparison(r,acceptance).status,'unavailable');
  }
  assert.equal(year(blockedYearProbe(r),y).concurrentMandateScenarioAvailable,true);
  assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.equal(estimatePdfComparison(r,accepted(r,...composed.scopes)).status,'calculated');
  const view=await renderPreview(r);assert.ok(previewFind(view,n=>n.tag==='button'&&n.textContent===`${y}: megbízás feltételes számítása`));
  assert.match(previewText(view),/Az azonos időszakra közölt, eltérő megbízási alapokat/);
  assert.deepEqual(r,copy);
  // Higher wages do not establish payment identity either.
  w.regular=900000;const q=get(l);assert.equal(frozenMandateObservation(q,year(q,y)),undefined);assert.ok(composedMandatePreparation(q,year(q,y)));
});

// Unknown dates could occupy all of the extra wage window. Its complete
// monetary amount, including bonus, must fit the conservative lower bound.
for(const [extra,regular,bonus,available] of [[22,150000,0,true],[23,150000,0,false],[29,20420,0,true],[29,20419,1,true],[29,20420,1,false],[30,1,0,false]])test(`phase 290 residual wage cap ${extra}/${regular}/${bonus}`,async()=>{
  const l=mixed2010UnexplainedCareer(extra),w=l.earnings.at(-1);Object.assign(w,{regular,bonus});resetComposedService(l);
  const r=get(l),entry=year(r,2010),copy=structuredClone(r),next=composedMandatePreparation(r,entry);
  assert.equal(!!frozenMandateObservation(r,entry),available);assert.equal(!!next,available);
  const probe=year(blockedYearProbe(r),2010);assert.equal(probe.composedMandateCheck,available?'available':'unresolved');
  assert.equal(probe.concurrentMandateScenarioAvailable,available);
  for(const acceptance of [[2010],{confirmations:[],legacyYears:[2010]},accepted(r,legacyAuditScope(r,2010,'concurrent-mandate'))]) {
    assert.equal(year(prepareSimplifiedPdf(r,acceptance),2010).status,'unavailable');
  }
  assert.equal(coverageAudit(r).allExistingScenarios.status,available?'calculated':'unavailable');
  if(next) {assert.equal(estimatePdfComparison(r,accepted(r,...next.scopes)).status,'calculated');assert.throws(()=>privateMakFill(r,accepted(r,...next.scopes)),/mandate scenario/i);}
  else {
    const view=await renderPreview(r);assert.equal(!!previewFind(view,n=>n.tag==='button'&&['Megbízási jövedelem feltételes számítása','2010: megbízás feltételes számítása'].includes(n.textContent)),false);
  }
  assert.deepEqual(r,copy);
});

// Phase 291: identical reporting dates need their own distinctness assumption.
const sameMandateRule='distinct-mandate-same-window';
for(const y of [1997,1998,2006])test(`phase 291 exact-window mandate ${y} requires its own scope`,()=>{
  const l=concurrentMandateCareer(y),[m,n]=l.earnings.slice(-2);Object.assign(n,{start:m.start,end:m.end});
  const r=get(l),copy=structuredClone(r),c=composedMandatePreparation(r,year(r,y));assert.ok(c);assert.equal(c.trace.sameWindowMandateGroups,1);
  assert.equal(c.trace.mandateBase,150000);assert.equal(c.row.days,365);assert.equal(c.row.capDays,365);
  assert.equal(c.trace.monetaryCells.length,sourceRecordsForYear(r,y).earnings.length*monetaryFields.length);
  const scope=c.scopes.find(s=>s.rule===sameMandateRule);assert.ok(scope);assert.deepEqual(scope.sources.map(s=>s.table).sort(),['earnings','earnings','insurance']);
  assert.ok(!c.scopes.some(s=>s.rule==='distinct-overlapping-mandate-payments'));
  for(const a of [[y],accepted(r,legacyAuditScope(r,y,'concurrent-mandate')),accepted(r,...c.scopes.filter(s=>s!==scope)),accepted(r,...c.scopes.filter(s=>s!==scope),{...scope,sources:scope.sources.slice(1)})])assert.equal(year(prepareSimplifiedPdf(r,a),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.ok(p.assumptions.includes('confirmed-distinct-mandate-same-window'));
  const result=estimatePdfComparison(r,a);assert.equal(result.status,'calculated');assert.throws(()=>privateMakFill(r,a));assert.deepEqual(r,copy);
  l.earnings.reverse();const q=get(l),d=composedMandatePreparation(q,year(q,y));assert.ok(d);assert.deepEqual(estimatePdfComparison(q,accepted(q,...d.scopes)).result,result.result);
});
for(const y of [2013,2018,2020,2021,2026])test(`phase 291 mixed same-window mandate ${y}`,()=>{
  const l=mixedRegimeCareer(y,['contractor','ekho']),m=l.earnings.find(e=>e.category==='contractor');
  l.earnings.push({...m,serial:98,contributionBase:100000,paidPensionContribution:10000});
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c);assert.equal(c.trace.sameWindowMandateGroups,1);assert.equal(c.trace.mandateBase,350000);
  assert.equal(c.row.days,y===2026?273:days(`${y}-01-01`,`${y}-12-31`));
  const a=accepted(r,...c.scopes);assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.throws(()=>privateMakFill(r,a));
  assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!==sameMandateRule))),y).status,'unavailable');
  if(y===2020)assert.equal(c.trace.oldLawBase,350000);
});
for(const family of ['mandate','mixed'])test(`phase 291 other-work ${family} same-window needs both assumptions`,()=>{
  const l=otherWorkCareer(2012,family),m=l.earnings.find(e=>e.category==='other-work');
  l.earnings.push({...m,serial:998,contributionBase:200000,paidPensionContribution:20000});
  const r=get(l),c=(family==='mixed'?composedMixedRegimePreparation:composedMandatePreparation)(r,year(r,2012));assert.ok(c);assert.equal(c.trace.mandateBase,450000);
  for(const rule of [sameMandateRule,otherWorkRule]){assert.ok(c.scopes.some(s=>s.rule===rule));assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!==rule))),2012).status,'unavailable');}
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('phase 291 shared window ceiling is not multiplied by payment count',()=>{
  const l=concurrentMandateCareer(1998),[m,n]=l.earnings.slice(-2);
  Object.assign(m,{start:'1998-02-01',end:'1998-02-01',contributionBase:2000});Object.assign(n,{start:m.start,end:m.end,contributionBase:2290});
  let r=get(l),c=composedMandatePreparation(r,year(r,1998));assert.ok(c);assert.equal(c.trace.mandateBase,4290);assert.equal(c.trace.mandateWindowExcesses,undefined);
  n.contributionBase++;r=get(l);assert.equal(composedMandatePreparation(r,year(r,1998)),undefined);assert.equal(frozenMandateObservation(r,year(r,1998)),undefined);
  n.contributionBase=2000;r=get(l);assert.equal(composedMandatePreparation(r,year(r,1998)),undefined);
});
test('phase 291 partial recognition uses one reduced window and one annual cap',()=>{
  const l=partialMandateCareer(),m=l.earnings.at(-1),a=l.earnings.at(-2);
  Object.assign(m,{start:a.start,end:'2004-02-11',contributionBase:7000});const n={...m,serial:98,contributionBase:7500};l.earnings.push(n);
  let r=get(l),c=composedMandatePreparation(r,year(r,2004));assert.ok(c);assert.equal(c.trace.mandateBase,14500);assert.equal(c.row.days,356);assert.equal(c.trace.historicalCeiling,5162000);
  assert.ok(c.scopes.some(s=>s.rule==='special-payment-absence-envelope'));
  n.contributionBase++;r=get(l);assert.equal(composedMandatePreparation(r,year(r,2004)),undefined);
});
test('phase 291 same-window with a third overlapping payment requires both scopes',()=>{
  const l=concurrentMandateCareer(1998),[m,n]=l.earnings.slice(-2);l.earnings.push({...m,serial:98,contributionBase:20000});
  const r=get(l),c=composedMandatePreparation(r,year(r,1998));assert.ok(c);assert.equal(c.trace.mandateBase,170000);
  for(const rule of [sameMandateRule,'distinct-overlapping-mandate-payments']){assert.ok(c.scopes.some(s=>s.rule===rule));assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!==rule))),1998).status,'unavailable');}
});
test('phase 291 same-window UI discloses assumption before and after acceptance',async()=>{
  const l=concurrentMandateCareer(1998),[m,n]=l.earnings.slice(-2);Object.assign(n,{start:m.start,end:m.end});
  const r=get(l),view=await renderPreview(r),text=/Az azonos időszakra közölt, eltérő megbízási alapokat/;assert.match(previewText(view),text);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='1998: megbízás feltételes számítása');assert.ok(action);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),text);}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('phase 291 same-window group respects the residual unknown-day lower bound',()=>{
  const l=mixed2010UnexplainedCareer(29),m=l.earnings.at(-2),w=l.earnings.at(-1);
  Object.assign(w,{regular:1,paidPensionContribution:1});
  Object.assign(m,{start:w.start,end:w.end,contributionBase:10000,paidPensionContribution:950});
  const n={...m,serial:98,contributionBase:10420,paidPensionContribution:990};l.earnings.push(n);
  let r=get(l),c=composedMandatePreparation(r,year(r,2010));assert.ok(c);assert.equal(c.trace.mandateBase,20420);assert.equal(c.row.days,326);assert.equal(c.trace.unexplainedExcludedDays,29);
  for(const rule of [sameMandateRule,otherWorkRule,'unexplained-recognition-deficit']){assert.ok(c.scopes.some(s=>s.rule===rule));assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s.rule!==rule))),2010).status,'unavailable');}
  n.contributionBase++;r=get(l);assert.equal(composedMandatePreparation(r,year(r,2010)),undefined);
});
for(const y of [2006,2012])test(`phase 291 capped mixed same-window group ${y} preserves annual ceiling`,()=>{
  const l=historicalMixedCareer(y,['contractor','ekho']),m=l.earnings.find(e=>e.category==='contractor'),w=l.earnings.find(e=>e.start===`${y}-01-01`),e=l.earnings.find(e=>e.category==='ekho');
  Object.assign(m,{contributionBase:60000,paidPensionContribution:6000});l.earnings.push({...m,serial:98,contributionBase:90000,paidPensionContribution:9000});
  const cap=mixedDailyCeiling(y)*days(w.start,w.end);w.regular=cap-150000-(y<=2007?e.contributionBase/2:e.contributionBase);
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c);assert.equal(c.trace.mandateBase,150000);assert.equal(c.trace.historicalCeiling,cap);assert.equal(c.row.capDays,c.row.days);
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
  w.regular++;r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,y)),undefined);
});

// Phase 293: independently invented original legacy observations. Freeze the
// numerical reference, not the current absence of a composed implementation.
// A future migration must compare against these values, not recompute the
// expected values from the adapter under test.
const ekhoRetirementCheckpoints=[
  {y:2011,fixture:mixedEkho2011Career,regular:4610000,originalBase:1000000,salary:3600000,mandateBase:400000,days:360,cap:7560000,service:7305,simplified:[3231966,11082411,279010],detailed:[3236747,11098805,279040]},
  {y:2012,fixture:cappedEkhoCareer,regular:4732000,originalBase:1200000,salary:4000000,mandateBase:0,days:358,cap:7768600,service:7300,simplified:[3251174,10923945,279545],detailed:[3251174,10923945,279545]},
  {y:2013,fixture:ekhoLeaveCareer,regular:4732000,originalBase:1200000,salary:4000000,mandateBase:0,days:357,cap:null,service:7305,simplified:[3319462,10628917,279580],detailed:[3319462,10628917,279580]},
  {y:2014,fixture:overlappingEkhoCareer,regular:4732000,originalBase:1200000,salary:4000000,mandateBase:0,days:365,cap:null,service:7305,simplified:[3319462,10320207,279180],detailed:[3319462,10320207,279180]},
];
for(const x of ekhoRetirementCheckpoints)test(`phase 293 frozen original EKHO checkpoint ${x.y}`,()=>{
  const {y,fixture,regular,originalBase,salary,mandateBase,days,cap,service}=x;
  const r=get(fixture()),copy=structuredClone(r),entry=year(r,y),legacy=frozenEkhoObservation(r,entry);
  assert.ok(legacy);
  const a=ekhoAcceptance(r,y),p=prepareSimplifiedPdf(r,a),c=estimatePdfComparison(r,a);
  assert.equal(p.status,'prepared');assert.equal(c.status,'calculated');
  assert.equal(c.result.detailed.status,'conditional-calculated');
  assert.deepEqual(year(p,y).row,{year:y,regular,bonus:0,exempt:0,days,assumedEkhoBase:originalBase,...(cap===null?{}:{capAlreadyApplied:true}),...(y===2011?{capDays:days,assumedCappedMixedRegime:true}:{})});
  assert.equal(legacy.trace.salary,salary);assert.equal(legacy.trace.mandateBase??0,mandateBase);
  assert.equal(legacy.trace.historicalCeiling??null,cap);
  assert.equal(p.input.serviceDays,service);assert.equal(p.input.amountServiceDays,service);
  for(const [calc,expected] of [[c.result.simplified,x.simplified],[c.result.detailed.calculation,x.detailed]]) {
    const annual=year({years:calc.annual},y);
    assert.equal(annual.days,days);assert.equal(annual.ceiling,cap);assert.equal(annual.eligibleGross,regular);
    assert.deepEqual([annual.net,annual.valorised,calc.final],expected);
  }
  if(y===2011)assert.equal(year(c.result.detailed,y).row.assumedMandatePeriod,'1997-2012-composed-standard');
  assert.equal(year(prepareSimplifiedPdf(r),y).status,'unavailable');
  assert.throws(()=>privateMakFill(r,a),/EKHO scenario not representable/);
  assert.deepEqual(r,copy);
});
test('phase 293 unchanged 2014 composes with separate payment and cross-relationship scopes',()=>{
  const y=2014,r=get(overlappingEkhoCareer()),copy=structuredClone(r),{next}=auditComparable(r,y,'ekho',frozenEkhoObservation,composedEkhoPreparation);
  assert.deepEqual(next.scopes.map(s=>s.rule).sort(),['composed-ekho-netting','distinct-overlapping-wage-payments','special-payment-cross-relationship'].sort());
  assert.equal(next.trace.monetaryCells.length,sourceRecordsForYear(r,y).earnings.length*monetaryFields.length);
  assert.throws(()=>privateMakFill(r,accepted(r,...next.scopes)),/EKHO scenario not representable/);
  assert.deepEqual(r,copy);
});
// Counterfactual synthetic histories isolate the recognition conflict; they
// are NOT proposed repairs to a source PDF or evidence of equivalent service.
for(const [y,fixture,owner,leave,service,divisor] of [
  [2012,cappedEkhoCareer,'2012-07-01',3,7297,358],
  [2013,ekhoLeaveCareer,'2013-01-01',8,7297,357],
])test(`phase 293 EKHO recognition-conflict isolation ${y}`,()=>{
  const l=fixture(),original=get(l),entry=year(original,y),old=frozenEkhoObservation(original,entry);
  assert.ok(old);assert.ok(composedEkhoPreparation(original,entry).scopes.some(s=>s.rule==='recognition-preserving-leave'));
  const i=l.insurance.find(i=>i.start===owner);assert.equal(i.recognisedDays,days(i.start,i.end));
  i.recognisedDays-=leave;
  const total=l.insurance.reduce((n,i)=>n+i.recognisedDays,0);
  Object.assign(l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});
  const r=get(l),copy=structuredClone(r),next=composedEkhoPreparation(r,year(r,y));assert.ok(next);
  assert.deepEqual(next.row,old.row);assert.equal(next.row.days,divisor);
  assert.ok(!next.scopes.some(s=>s.rule==='recognition-preserving-leave'));
  const a=accepted(r,...next.scopes),p=prepareSimplifiedPdf(r,a);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,service);assert.equal(p.input.amountServiceDays,service);
  assert.ok(next.scopes.some(s=>s.rule==='distinct-wage-exact-absences'));
  assert.ok(next.scopes.some(s=>s.rule==='special-payment-absence-envelope'));
  assert.equal(next.scopes.some(s=>s.rule==='unidentified-non-earning-absence'),y===2012);
  for(const scope of next.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...next.scopes.filter(s=>s!==scope))),y).status,'unavailable',scope.rule);
  assert.deepEqual(r,copy);
});
test('phase 293 mixed EKHO 2011 absence-free counterfactual already composes cross-owner payments',()=>{
  const l=mixedEkho2011Career(),original=get(l),y=2011;
  assert.ok(composedMixedRegimePreparation(original,year(original,y)));
  // Exact non-overlapping wage anchors now reconcile without an
  // overlapping-wage or cross-owner wage hypothesis.
  const exact=structuredClone(l);exact.earnings.find(e=>e.serial===301).start='2011-05-01';
  const q=get(exact),exactPrepared=composedMixedRegimePreparation(q,year(q,y));assert.ok(exactPrepared);
  assert.deepEqual(exactPrepared.row,composedMixedRegimePreparation(original,year(original,y)).row);
  assert.ok(exactPrepared.scopes.some(s=>s.rule==='distinct-wage-exact-absences'));
  assert.ok(!exactPrepared.scopes.some(s=>s.rule===crossOwnerRule||s.rule==='distinct-overlapping-wage-payments'));
  l.earnings=l.earnings.filter(e=>!(e.start.startsWith('2011')&&e.category==='unpaid'));
  const r=get(l),next=composedMixedRegimePreparation(r,year(r,y));assert.ok(next);
  assert.equal(next.row.days,365);assert.equal(next.row.regular,4610000);
  assert.equal(next.trace.mandateBase,400000);assert.equal(next.trace.ekhoOriginalBase,1000000);
  for(const rule of ['other-work-standard-mandate-regime','distinct-wage-cross-owner-envelope','special-payment-cross-relationship','distinct-overlapping-mandate-payments','mixed-regime-historical-ceiling'])assert.ok(next.scopes.some(s=>s.rule===rule),rule);
  const p=prepareSimplifiedPdf(r,accepted(r,...next.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);
  assert.equal(estimatePdfComparison(r,accepted(r,...next.scopes)).status,'calculated');
  // Neither the legacy adapter nor the otherwise composable absence-free
  // counterfactual may accept a positive but contradictory contribution.
  const bad=mixedEkho2011Career();bad.earnings.find(e=>e.serial===302).paidPensionContribution=1;
  const b=get(bad);assert.equal(frozenEkhoObservation(b,year(b,y)),undefined);
  bad.earnings=bad.earnings.filter(e=>!(e.start.startsWith('2011')&&e.category==='unpaid'));
  const s=get(bad);assert.equal(composedMixedRegimePreparation(s,year(s,y)),undefined);
});

// Phase 295: the 2011 legacy mixed EKHO adapter shares the exact rounded
// standard other-work screen. Neither acceptance API can repair evidence.
for(const [serial,contribution] of [
  [302,1],[302,3600],[302,19200],[302,22800],[302,23999],[302,24001],
  [303,1],[303,15999],[303,16001],[303,24000],
])test(`phase 295 mixed EKHO unresolved other-work ${serial}/${contribution}`,async()=>{
  const l=mixedEkho2011Career(),y=2011;
  l.earnings.find(e=>e.serial===serial).paidPensionContribution=contribution;
  const r=get(l),entry=year(r,y),copy=structuredClone(r);
  let reason;assert.equal(frozenEkhoObservation(r,entry,x=>{reason=x;}),undefined);
  assert.equal(reason,'mandate-contribution-unresolved');
  const d=year(blockedYearProbe(r),y);
  assert.equal(d.composedEkhoCheck,'composed-evidence-unresolved');assert.equal(d.ekhoScenarioAvailable,false);
  assert.ok(!('paidPensionContribution' in d));
  assert.equal(composedEkhoPreparation(r,entry),undefined);
  assert.equal(composedMixedRegimePreparation(r,entry),undefined);
  for(const a of [[y],{confirmations:[],legacyYears:[y]},accepted(r,legacyAuditScope(r,y,'ekho'))]) {
    assert.equal(year(prepareSimplifiedPdf(r,a),y).status,'unavailable');
    assert.equal(estimatePdfComparison(r,a).status,'unavailable');
    assert.throws(()=>privateMakFill(r,a),/Preparation unavailable/);
    assert.throws(()=>privateModeComparison(r,a),/Comparison unavailable/);
  }
  assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
  const view=await renderPreview(r);
  assert.equal(!!previewFind(view,n=>n.tag==='button'&&['EKHO feltételes számítása','2011: EKHO feltételes számítása'].includes(n.textContent)),false);
  assert.deepEqual(r,copy);
  // Isolate corroboration from the still-unresolved leave issue.
  l.earnings=l.earnings.filter(e=>!(e.start.startsWith('2011')&&e.category==='unpaid'));
  const withoutLeave=get(l);
  assert.equal(composedMixedRegimePreparation(withoutLeave,year(withoutLeave,y)),undefined);
});
for(const [base,contribution,available] of [
  [240000,24000,true],[240004,24000,true],[240005,24001,true],
  [240005,24000,false],[240004,24001,false],
])test(`phase 295 mixed EKHO exact other-work rounding ${base}/${contribution}`,()=>{
  const l=mixedEkho2011Career(),y=2011;
  Object.assign(l.earnings.find(e=>e.serial===302),{contributionBase:base,paidPensionContribution:contribution});
  const r=get(l),entry=year(r,y),old=frozenEkhoObservation(r,entry);
  assert.equal(!!old,available);
  if(available) {
    assert.equal(old.trace.mandateBase,base+160000);assert.equal(old.row.days,360);
    assert.equal(estimatePdfComparison(r,acceptMixed2011(r)).status,'calculated');
  }
  l.earnings=l.earnings.filter(e=>!(e.start.startsWith('2011')&&e.category==='unpaid'));
  const withoutLeave=get(l),next=composedMixedRegimePreparation(withoutLeave,year(withoutLeave,y));
  assert.equal(!!next,available);
  if(available)assert.equal(next.trace.mandateBase,base+160000);
});

// Phase 298: document-neutral estimation, not a statutory leave exception.
for(const x of ekhoRetirementCheckpoints.filter(x=>[2012,2013].includes(x.y)))test(`phase 298 original EKHO ${x.y} preserves reported service through composed scopes`,()=>{
  const {y,fixture,service,days,cap}=x,r=get(fixture()),copy=structuredClone(r),c=composedEkhoPreparation(r,year(r,y));assert.ok(c);
  assert.deepEqual(c.row,frozenEkhoObservation(r,year(r,y)).row);
  assert.equal(c.trace.recognitionPreservedLeaveDays,y===2012?3:8);
  assert.equal(c.trace.historicalCeiling??null,cap);
  assert.equal(c.row.days,days);
  assert.equal(c.trace.monetaryCells.length,sourceRecordsForYear(r,y).earnings.length*monetaryFields.length);
  const scope=c.scopes.find(s=>s.rule==='recognition-preserving-leave');assert.ok(scope);assert.deepEqual(scope.sources,annualSourceRefs(r,y));
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==s))),y).status,'unavailable',s.rule);
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a),q=estimatePdfComparison(r,a);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,service);assert.equal(p.input.amountServiceDays,service);
  assert.ok(p.assumptions.includes('confirmed-recognition-preserving-leave'));
  assert.equal(q.status,'calculated');
  for(const [calc,expected] of [[q.result.simplified,x.simplified],[q.result.detailed.calculation,x.detailed]]){
    const annual=year({years:calc.annual},y);assert.deepEqual([annual.net,annual.valorised,calc.final],expected);
  }
  assert.throws(()=>privateMakFill(r,a),/EKHO scenario not representable/);
  assert.equal(prepareSimplifiedPdf(get(fixture()),a).status,'unavailable');
  assert.deepEqual(r,copy);
});
function recognitionPreservingEkhoCareer(y){
  const l=ekhoCareer(y);if(y<=2007)l.earnings.at(-1).paidPensionContribution=40000;
  l.earnings.push(wage(y,{serial:91,category:'unpaid',unpaidLeave:true,start:`${y}-04-08`,end:`${y}-04-12`,regular:null,unpaidDays:5}));
  return l;
}
for(const y of [2006,2007,2008,2010,2012,2013,2016,2019])test(`phase 298 recognition preservation ${y}`,()=>{
  const r=get(recognitionPreservingEkhoCareer(y)),c=composedEkhoPreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.equal(c.trace.recognitionPreservedLeaveDays,5);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`)-5);
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
});
for(const [name,mutate] of [
  ['count-only leave',l=>{l.earnings.at(-1).unpaidDays=4;}],
  ['monetary leave',l=>{l.earnings.at(-1).paidPensionContribution=1;}],
  ['overlapping leave',l=>{l.earnings.push({...l.earnings.at(-1),serial:92});}],
  ['partial recognition mismatch',l=>{l.insurance.find(i=>i.start==='2013-01-01').recognisedDays--;resetComposedService(l);}],
  ['unidentified leave',l=>{l.earnings.at(-1).unpaidLeave=false;}],
  ['additional independent insurance',l=>{l.insurance.push(insurance(l.earnings.find(e=>e.category==='ekho'),{category:'ekho',ekhoEvidence:true}));resetComposedService(l);}],
  ['regular pay reaches reduced minimum only',l=>{l.earnings.find(e=>e.start==='2013-01-01').regular=1170000;}],
  ['bonus cannot establish full service',l=>{const w=l.earnings.find(e=>e.start==='2013-01-01');w.regular=1170000;w.bonus=100000;}],
])test(`phase 298 rejects ${name}`,()=>{
  const l=recognitionPreservingEkhoCareer(2013);mutate(l);const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2013)),undefined);
});
test('phase 298 modern floor regime remains outside the new assumption',()=>{
  const r=get(recognitionPreservingEkhoCareer(2021));assert.equal(composedEkhoPreparation(r,year(r,2021)),undefined);
});
test('phase 298 recognition conflict is disclosed before and after composed confirmation',async()=>{
  const r=get(ekhoLeaveCareer()),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2013: EKHO feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/8 nap eltérés\. A közölt elismert szolgálati idő/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try{action.click();assert.match(previewText(view.replacement),/8 nap eltérés\. A közölt elismert szolgálati idő/);}
  finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('phase 298 full-period regular minimum is an exact monetary boundary',()=>{
  const l=recognitionPreservingEkhoCareer(2013),w=l.earnings.find(e=>e.start==='2013-01-01');w.regular=12*98000;
  let r=get(l),c=composedEkhoPreparation(r,year(r,2013));assert.ok(c);assert.equal(c.trace.recognitionPreservedLeaveDays,5);
  w.regular--;r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2013)),undefined);
});
test('phase 298 historical ceiling is reduced even when reported service is preserved',()=>{
  const l=recognitionPreservingEkhoCareer(2012),w=l.earnings.find(e=>e.start==='2012-01-01'),cap=361*21700;
  w.regular=cap-1000000;
  let r=get(l),c=composedEkhoPreparation(r,year(r,2012));assert.ok(c);assert.equal(c.trace.historicalCeiling,cap);
  w.regular++;r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2012)),undefined);
});

// Phase 299: a cross-owner wage envelope is money-only, including when
// its actual owner or its exact-anchor neighbour has documented absences.
function crossOwnerAbsenceCareer(y,family,kind,owner='neighbour') {
  const l=crossOwnerWageCareer(y,family),start=owner==='neighbour'?`${y}-01-10`:`${y}-11-10`,end=start.slice(0,8)+'14';
  l.earnings.push(wage(y,{serial:999,category:'unpaid',start,end,regular:null,unpaidDays:5,...(kind==='sickness'?{sicknessBenefit:true}:{unpaidLeave:true})}));
  if(kind==='leave')l.insurance.find(i=>i.start===`${y}-${owner==='neighbour'?'01':'07'}-01`).recognisedDays-=5;
  resetComposedService(l);
  return l;
}
for(const family of ['ordinary','mandate','ekho','efo','mixed'])for(const [y,kind,owner] of [[2012,'leave','neighbour'],[2018,'sickness','owner']])test(`phase 299 ${family} ${y} ${kind} ${owner}`,()=>{
  const l=crossOwnerAbsenceCareer(y,family,kind,owner),r=get(l),before=structuredClone(r),c=phase269Prepare[family](r,year(r,y));
  assert.ok(c,JSON.stringify(year(r,y).issues));assert.equal(c.trace.crossOwnerEnvelopes,1);
  assert.equal(c.trace.salary??c.trace.regular,3600000);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`)-5);
  assert.deepEqual(c.trace.wageAbsences,{leaveDays:kind==='leave'?5:0,sicknessDays:kind==='sickness'?5:0});
  assert.equal(c.trace.monetaryCells.length,year(r,y).sources.length*monetaryFields.length);
  assert.equal(c.trace.monetaryCells.filter(x=>x.source.serial===999).length,monetaryFields.length);
  const scope=c.scopes.find(s=>s.rule===crossOwnerRule);assert.ok(scope.sources.some(s=>s.table==='earnings'&&s.serial===999));
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==s))),y).status,'unavailable',s.rule);
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.deepEqual(year(p,y).row,c.row);
  assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.throws(()=>privateMakFill(r,a));assert.deepEqual(r,before);
});
for(const owner of ['neighbour','owner'])for(const family of ['ekho','mixed'])test(`phase 299 ${family} recognition-preserving leave in ${owner}`,()=>{
  const y=2012,l=crossOwnerAbsenceCareer(y,family,'preserved',owner),r=get(l),c=phase269Prepare[family](r,year(r,y));assert.ok(c);
  assert.equal(c.row.days,361);assert.equal(c.trace.recognitionPreservedLeaveDays,5);
  const scope=c.scopes.find(s=>s.rule==='recognition-preserving-leave');assert.deepEqual(scope.sources,annualSourceRefs(r,y));
  const p=prepareSimplifiedPdf(r,accepted(r,...c.scopes));assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  assert.ok(p.assumptions.includes('confirmed-recognition-preserving-leave'));assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable');
});
for(const [name,mutate] of [
  ['overlapping absence',l=>l.earnings.push({...l.earnings.at(-1),serial:998})],
  ['unknown absence',l=>{l.earnings.at(-1).unpaidLeave=false;}],
  ['count-only absence',l=>{l.earnings.at(-1).unpaidDays=4;}],
  ['unexplained recognition deficit',l=>{l.insurance.find(i=>i.start==='2012-07-01').recognisedDays--;resetComposedService(l);}],
  ['cross-boundary absence',l=>{Object.assign(l.earnings.at(-1),{start:'2012-06-29',end:'2012-07-03'});}],
  ['positive absence money',l=>{l.earnings.at(-1).bonus=1;}],
])test(`phase 299 rejects ${name}`,()=>{
  const l=crossOwnerAbsenceCareer(2012,'mixed','leave');mutate(l);const r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,2012)),undefined);
});
test('phase 299 modern cross-owner absence floor remains unresolved',()=>{
  const r=get(crossOwnerAbsenceCareer(2021,'ekho','leave'));assert.equal(composedEkhoPreparation(r,year(r,2021)),undefined);
});
test('phase 299 reduced actual owner ceiling includes bonus, not spill days',()=>{
  const y=2012,l=crossOwnerAbsenceCareer(y,'ekho','leave','owner'),w=l.earnings.find(e=>e.serial===986);
  w.regular=(184-5)*21700-1;w.bonus=1;
  let r=get(l),c=composedEkhoPreparation(r,year(r,y));assert.ok(c);assert.equal(c.row.days,361);
  w.bonus++;r=get(l);assert.equal(composedEkhoPreparation(r,year(r,y)),undefined);
});
test('phase 299 preserved service requires actual owner full-period minimum',()=>{
  const y=2012,l=crossOwnerAbsenceCareer(y,'mixed','preserved','owner'),w=l.earnings.find(e=>e.serial===986);
  w.regular=6*93000;
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c);
  w.regular--;w.bonus=1;r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,y)),undefined);
});
test('phase 299 original 2011 wage records compose unchanged with special cross-absence payments',()=>{
  const y=2011,l=mixedEkho2011Career(),r=get(l),before=structuredClone(r),records=sourceRecordsForYear(r,y);
  const wages=records.earnings.filter(e=>e.category==='employee'),absences=records.earnings.filter(e=>e.category==='unpaid');
  const group=distinctOverlappingWages(y,records.insurance,wages,absences,false,true);assert.ok(group);
  assert.equal(group.crossOwnerEnvelopes,1);assert.equal([...group.components.values()].reduce((n,c)=>n+c.row.days,0),360);
  assert.equal([...group.components.values()].reduce((n,c)=>n+(c.trace.recognitionPreservedLeaveDays??0),0),5);
  const original=composedMixedRegimePreparation(r,year(r,y));assert.ok(original);assert.deepEqual(r,before);
  // Independently constructed counterfactual: both mandate reports start
  // inside the second owner and do not cross the five leave days.
  l.earnings.find(e=>e.serial===302).start='2011-05-01';l.earnings.find(e=>e.serial===303).start='2011-05-02';
  const q=get(l),c=composedMixedRegimePreparation(q,year(q,y));assert.ok(c);assert.equal(c.row.days,360);assert.equal(c.row.regular,4610000);assert.equal(c.trace.historicalCeiling,7560000);assert.deepEqual(c.row,original.row);
  const p=estimatePdfComparison(q,accepted(q,...c.scopes));assert.equal(p.status,'calculated');assert.equal(p.result.simplified.final,279010);assert.equal(p.result.detailed.calculation.final,279040);
});
test('phase 299 spill into neighbour leave does not restore paid days or consume absence twice',()=>{
  const y=2012,l=crossOwnerAbsenceCareer(y,'ordinary','leave');Object.assign(l.earnings.at(-1),{start:'2012-06-20',end:'2012-06-24'});
  const r=get(l),c=composedOverlappingWagePreparation(r,year(r,y));assert.ok(c);assert.equal(c.row.days,361);assert.equal(c.row.regular,3600000);
  assert.equal(c.trace.monetaryCells.filter(x=>x.source.serial===999).length,monetaryFields.length);
  assert.ok(c.scopes.find(s=>s.rule===crossOwnerRule).sources.some(s=>s.table==='earnings'&&s.serial===999));
});
test('phase 299 forward spill with leave uses unmatched first owner days',()=>{
  const y=2012,l=crossOwnerAbsenceCareer(y,'ordinary','leave'),a=l.earnings.find(e=>e.start==='2012-01-01'),b=l.earnings.find(e=>e.serial===986);
  a.end='2012-07-12';b.start='2012-07-01';const r=get(l),c=composedOverlappingWagePreparation(r,year(r,y));assert.ok(c);assert.equal(c.row.days,361);
  a.regular=(182-5)*21700+1;const q=get(l);assert.equal(composedOverlappingWagePreparation(q,year(q,y)),undefined);
});
test('phase 299 mixed recognition-preserving leave disclosed before and after confirmation',async()=>{
  const r=get(crossOwnerAbsenceCareer(2012,'mixed','preserved','owner')),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2012: vegyes keresetek feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/5 nap eltérés\. A közölt elismert szolgálati idő/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try{action.click();assert.match(previewText(view.replacement),/5 nap eltérés\. A közölt elismert szolgálati idő/);}
  finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

// Phase 300: compose the two existing money-only special-payment hypotheses.
// Independent absences on each side of the owner boundary are not extra days.
function crossSpecialAbsenceCareer(y,family,kind='leave') {
  const l=crossOwnerWageCareer(y,family);
  if(y<2010)l.earnings=l.earnings.filter(e=>e.category!=='casual-employment');
  for(const [serial,start,end] of [[998,`${y}-06-29`,`${y}-06-30`],[999,`${y}-07-01`,`${y}-07-02`]]) {
    l.earnings.push(wage(y,{serial,category:'unpaid',start,end,regular:null,unpaidDays:2,...(kind==='sickness'?{sicknessBenefit:true}:{unpaidLeave:true})}));
    if(kind==='leave')l.insurance.find(i=>i.start<=start&&i.end>=end).recognisedDays-=2;
  }
  for(const e of l.earnings.filter(e=>['contractor','ekho'].includes(e.category)))Object.assign(e,{start:`${y}-06-20`,end:`${y}-07-10`,...(e.category==='ekho'?{contributionBase:200000,paidPensionContribution:y<=2007?8000:7800}:{})});
  resetComposedService(l);return l;
}
for(const family of ['mandate','ekho','mixed'])for(const [y,kind] of [[2012,'leave'],[2018,'sickness']])test(`phase 300 ${family} ${y} ${kind} on both sides of the owner boundary`,()=>{
  const l=crossSpecialAbsenceCareer(y,family,kind),r=get(l),copy=structuredClone(r),c=phase269Prepare[family](r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  const expected=days(`${y}-01-01`,`${y}-12-31`)-4;
  assert.equal(c.row.days,expected);assert.equal(c.trace.salary,3600000);assert.ok(c.trace.specialCrossRelationship);assert.ok(c.trace.specialAbsenceEnvelope);
  if(y<=2012)assert.equal(c.trace.historicalCeiling,expected*21700);
  const cross=c.scopes.find(s=>s.rule===specialCrossRule),absence=c.scopes.find(s=>s.rule===specialEnvelopeRule);
  assert.equal(cross.sources.filter(s=>s.table==='insurance').length,2);assert.equal(absence.sources.filter(s=>s.table==='insurance').length,2);
  for(const serial of [998,999])assert.ok(absence.sources.some(s=>s.table==='earnings'&&s.serial===serial));
  assert.equal(c.trace.monetaryCells.length,year(r,y).sources.length*monetaryFields.length);
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope))),y).status,'unavailable',scope.rule);
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.ok(p.assumptions.includes('confirmed-special-payment-cross-relationship'));assert.ok(p.assumptions.includes('confirmed-special-payment-absence-envelope'));
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');assert.throws(()=>privateMakFill(r,a));assert.deepEqual(r,copy);
});
for(const family of ['mandate','ekho','mixed'])for(const [name,mutate] of [
  ['fully absent special window',(l,e)=>Object.assign(e,{start:'2012-06-29',end:'2012-07-02'})],
  ['cross-boundary absence',(l,e)=>{Object.assign(l.earnings.find(a=>a.serial===998),{start:'2012-06-30',end:'2012-07-01'});}],
  ['count-only absence',(l,e)=>{l.earnings.find(a=>a.serial===998).unpaidDays=1;}],
  ['one-day uninsured gap',(l,e)=>{const i=l.insurance.find(i=>i.start==='2012-07-01');i.start='2012-07-02';i.recognisedDays--; }],
  ['separate special insurance',(l,e)=>l.insurance.push(insurance(e,{category:e.category,ekhoEvidence:e.ekhoEvidence}))],
])test(`phase 300 ${family} rejects ${name}`,()=>{
  const l=crossSpecialAbsenceCareer(2012,family),e=l.earnings.find(e=>e.category===(family==='ekho'?'ekho':'contractor'));mutate(l,e);resetComposedService(l);const r=get(l);assert.equal(phase269Prepare[family](r,year(r,2012)),undefined);
});
for(const [y,family] of [[2007,'ekho'],[2008,'ekho'],[2012,'mandate'],[2012,'ekho'],[2012,'mixed']])test(`phase 300 ${family} ${y} paid-window ceiling boundary`,()=>{
  const l=crossSpecialAbsenceCareer(y,family),e=l.earnings.find(e=>e.category===(family==='mandate'?'contractor':'ekho'));
  const cap=17*mixedDailyCeiling(y)*(e.category==='ekho'&&y<=2007?2:1);
  Object.assign(e,{contributionBase:cap,paidPensionContribution:Math.round(cap*(e.category==='ekho'?(y<=2007?.04:.039):.1))});
  let r=get(l),c=phase269Prepare[family](r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  e.contributionBase++;e.paidPensionContribution=Math.round(e.contributionBase*(e.category==='ekho'?(y<=2007?.04:.039):.1));r=get(l);assert.equal(phase269Prepare[family](r,year(r,y)),undefined);
});
test('phase 300 same-window mandate group across owners shares reduced ceiling',()=>{
  const y=2012,l=crossSpecialAbsenceCareer(y,'mandate'),m=l.earnings.find(e=>e.category==='contractor');
  const limit=17*21700;
  Object.assign(m,{contributionBase:100000,paidPensionContribution:10000});const n={...m,serial:997,contributionBase:limit-100000,paidPensionContribution:Math.round((limit-100000)/10)};l.earnings.push(n);
  let r=get(l),c=composedMandatePreparation(r,year(r,y));assert.ok(c);assert.equal(c.trace.mandateBase,limit);assert.equal(c.trace.sameWindowMandateGroups,1);
  n.contributionBase++;r=get(l);assert.equal(composedMandatePreparation(r,year(r,y)),undefined);
});
test('phase 300 unchanged mixed 2011 has full scoped parity and no legacy bypass',()=>{
  const y=2011,r=get(mixedEkho2011Career()),copy=structuredClone(r),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c);
  assert.equal(c.trace.recognitionPreservedLeaveDays,5);assert.equal(c.trace.salary,3600000);assert.equal(c.trace.mandateBase,400000);assert.equal(c.trace.ekhoOriginalBase,1000000);assert.equal(c.trace.historicalCeiling,7560000);assert.equal(c.row.days,360);
  for(const rule of [specialCrossRule,specialEnvelopeRule,'recognition-preserving-leave','other-work-standard-mandate-regime','distinct-overlapping-mandate-payments',crossOwnerRule])assert.ok(c.scopes.some(s=>s.rule===rule),rule);
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==s))),y).status,'unavailable',s.rule);
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a),v=estimatePdfComparison(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);assert.equal(v.status,'calculated');assert.equal(v.result.simplified.final,279010);assert.equal(v.result.detailed.calculation.final,279040);
  for(const t of [[y],{confirmations:[],legacyYears:[y]},accepted(r,legacyAuditScope(r,y,'ekho')),accepted(get(mixedEkho2011Career()),...c.scopes)])assert.equal(year(prepareSimplifiedPdf(r,t),y).status,'unavailable');
  const scope=c.scopes.find(s=>s.rule===specialEnvelopeRule);assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope),{...scope,sources:scope.sources.filter(s=>s.serial!==306)})),y).status,'unavailable');
  assert.throws(()=>privateModeComparison(r,{confirmations:[...a.confirmations,a.confirmations[0]]}),/Unmatched confirmation/);assert.throws(()=>privateMakFill(r,a),/EKHO scenario not representable/);
  assert.deepEqual(r,copy);
});

// Phase 301: finite synthetic EKHO domain audit. Vary one group of evidence
// at a time; the direct legacy function is deliberately distinguished from
// the public preparation dispatcher (mixed preparation takes precedence).
function* phase301EkhoCases() {
  const originals=[[2011,mixedEkho2011Career],[2012,cappedEkhoCareer],[2013,ekhoLeaveCareer],[2014,overlappingEkhoCareer],...[2015,2016,2017,2018,2019,2020,2021].map(y=>[y,()=>ekhoCareer(y)])];
  for(const [y,fixture] of originals) {
    const make=()=>{const l=fixture();return {l,e:l.earnings.filter(r=>r.start.startsWith(`${y}-`)&&r.category==='ekho'),w:l.earnings.filter(r=>r.start.startsWith(`${y}-`)&&r.category==='employee'),i:l.insurance.filter(r=>r.start.startsWith(`${y}-`)),a:l.earnings.filter(r=>r.start.startsWith(`${y}-`)&&r.category==='unpaid')};};
    const emit=(label,change)=>{const x=make();change(x);const total=x.l.insurance.reduce((n,i)=>n+i.recognisedDays,0);Object.assign(x.l.serviceStatements[0],{years:Math.floor(total/365),days:total%365});return {y,label,l:x.l};};
    for(const shape of ['original','same-window','nested','disjoint','cross-owner','one-day'])for(const count of [1,2,3])for(const ratio of [39,150])yield emit(`payments/${shape}/${count}/${ratio}`,({l,e})=>{
      l.earnings=l.earnings.filter(r=>!e.includes(r));
      for(let k=0;k<count;k++) {
        const [from,to]=shape==='original'?[e[k%e.length].start.slice(5),e[k%e.length].end.slice(5)]:shape==='same-window'?['02-01','09-30']:shape==='nested'?[`0${2+k}-01`,`0${9-k}-28`]:shape==='disjoint'?[`0${2+k*2}-01`,`0${3+k*2}-28`]:shape==='cross-owner'?['04-01','08-31']:['08-15','08-15'];
        const base=shape==='one-day'?5000+k*2000:200000+k*100000;
        l.earnings.push({...e[0],serial:500+k,start:`${y}-${from}`,end:`${y}-${to}`,contributionBase:base,paidPensionContribution:Math.round(base*ratio/1000)});
      }
    });
    for(const base of [1,4,5,10,26,100,1000,1000000])for(const ratio of [1,38,39,95,111,150])yield emit(`ratio/${base}/${ratio}`,({e})=>{Object.assign(e[0],{contributionBase:base,paidPensionContribution:Math.max(1,Math.round(base*ratio/1000))});});
    for(const bonus of [0,100000])for(const regular of [1,600000,1200000,3600000,7200000])yield emit(`wage/${regular}/${bonus}`,({w})=>Object.assign(w[0],{regular,bonus}));
    for(const kind of ['missing-marker','duplicate-same-base','duplicate-source','ten-hour','bad-contribution'])yield emit(`structure/${kind}`,({l,e,i})=>{
      if(kind==='missing-marker')e[0].ekhoEvidence=false;
      if(kind==='duplicate-same-base')l.earnings.push({...e[0],serial:599,paidPensionContribution:Math.round(e[0].contributionBase*(e[0].paidPensionContribution===Math.round(e[0].contributionBase*.039)?.15:.039))});
      if(kind==='duplicate-source')l.earnings.push({...e[0],contributionBase:e[0].contributionBase+100000,paidPensionContribution:Math.round((e[0].contributionBase+100000)*.039)});
      if(kind==='ten-hour')i[0].tenHourWorkdays=1;
      if(kind==='bad-contribution')e[0].paidPensionContribution=1;
    });
    if(y<=2013)for(const mode of ['preserved','exact','extra-deficit','partial-mismatch'])for(const placement of ['original','inside-payment','owner-boundary','multiple-unidentified'])yield emit(`absence/${mode}/${placement}`,({l,a,i})=>{
      if(placement==='inside-payment')Object.assign(a[0],{start:`${y}-03-10`,end:`${y}-03-12`,unpaidDays:3});
      if(placement==='owner-boundary')Object.assign(a[0],{start:`${y}-${y===2011?'04-29':'06-29'}`,end:`${y}-${y===2011?'05-02':'07-02'}`,unpaidDays:4});
      if(placement==='multiple-unidentified')a.forEach(r=>delete r.unpaidLeave);
      for(const owner of i) {const absent=a.filter(r=>r.start>=owner.start&&r.end<=owner.end).reduce((n,r)=>n+r.unpaidDays,0);owner.recognisedDays=days(owner.start,owner.end)-(mode==='preserved'?0:mode==='exact'?absent:mode==='extra-deficit'?absent+4:Math.max(0,absent-1));}
    });
    // Cross-factor subset: payment counts, bonuses and exact or preserved
    // recognition on the same invented absence histories.
    if(y<=2013)for(const count of [1,2,3])for(const bonus of [0,100000])for(const mode of ['original','exact','preserved'])for(const window of ['original','crossing'])yield emit(`interaction/${count}/${bonus}/${mode}/${window}`,({l,e,w,i,a})=>{
      w[0].bonus=bonus;
      if(mode!=='original')for(const owner of i)owner.recognisedDays=days(owner.start,owner.end)-(mode==='exact'?a.filter(r=>r.start>=owner.start&&r.end<=owner.end).reduce((n,r)=>n+r.unpaidDays,0):0);
      l.earnings=l.earnings.filter(r=>!e.includes(r));
      for(let k=0;k<count;k++) {const base=200000+k*100000;const template=e[k%e.length];l.earnings.push({...template,serial:510+k,...(window==='crossing'?{start:`${y}-03-01`,end:`${y}-09-30`}:{}),contributionBase:base,paidPensionContribution:Math.round(base*.039)});}
    });
    // Later legacy years also accept disjoint exact wage/insurance owners;
    // exercise actual gaps rather than only the original full-year owner.
    if(y>=2015)for(const gap of [false,true])for(const window of ['contained','crossing','gap'])for(const bonus of [0,100000])yield emit(`owners/${gap}/${window}/${bonus}`,({l,e,w,i})=>{
      w[0].end=`${y}-06-30`;w[0].regular=1800000;w[0].paidPensionContribution=180000;w[0].bonus=bonus;
      i[0].end=w[0].end;i[0].recognisedDays=days(i[0].start,i[0].end);
      const second=wage(y,{serial:520,start:`${y}-${gap?'08':'07'}-01`,regular:1800000,paidPensionContribution:180000});l.earnings.push(second);l.insurance.push(insurance(second));
      Object.assign(e[0],{start:`${y}-${window==='contained'?'02':window==='crossing'?'05':'07'}-01`,end:`${y}-${window==='contained'?'04':window==='crossing'?'09':'07'}-31`});
      if(window==='contained')e[0].end=`${y}-04-30`;
      if(window==='crossing')e[0].end=`${y}-09-30`;
    });
    if(y<=2012)for(const window of ['annual','short','same-window'])for(const delta of [-1,0,1])yield emit(`cap/${window}/${delta}`,({e,w,a})=>{
      const limit=y===2011?21000:21700;
      if(window==='annual') {const cap=limit*(days(`${y}-01-01`,`${y}-12-31`)-a.reduce((n,r)=>n+r.unpaidDays,0));const mandates=y===2011?400000:0;w[0].regular=cap-mandates-e.reduce((n,r)=>n+r.contributionBase,0)-w.slice(1).reduce((n,r)=>n+r.regular,0)+delta;}
      else {Object.assign(e[0],{start:`${y}-08-15`,end:`${y}-08-15`});if(window==='same-window')Object.assign(e[1],{start:e[0].start,end:e[0].end,contributionBase:5000,paidPensionContribution:195});e[0].contributionBase=limit-(window==='same-window'?5000:0)+delta;e[0].paidPensionContribution=Math.round(e[0].contributionBase*.039);}
    });
  }
}
function phase301EkhoObservation(r,y) {
  const entry=year(r,y),old=frozenEkhoObservation(r,entry),next=composedMixedRegimePreparation(r,entry)??composedEkhoPreparation(r,entry);
  const normalize=({capDays,assumedCappedMixedRegime,...row})=>row;
  if(old&&next) {
    assert.deepEqual(normalize(next.row),normalize(old.row),`annual row mismatch ${y}`);
    assert.deepEqual(netEarnings(next.row),netEarnings(old.row),`simplified annual netting mismatch ${y}`);
  }
  return {outcome:old?(next?'both':'legacy-only'):(next?'composed-only':'neither'),old:old?.row??null,next:next?.row??null};
}
test('phase 312 expanded EKHO retirement audit against immutable phase 301 and 311 observations',()=>{
  const expected=JSON.parse(readFileSync(new URL('./fixtures/phase-301-ekho-observations.json',import.meta.url),'utf8'));
  const counts={both:0,'legacy-only':0,'composed-only':0,neither:0};
  const inputs=new Set(),closed={structure:0,ratio:0,lowWage:0,ownerCap:0};let total=0;
  for(const {y,label,l} of phase301EkhoCases()) {
    const r=get(l),o=phase301EkhoObservation(r,y);inputs.add(mandateHash([r,y]));
    const key=`${y}/${label}`,before=expected.results[key];assert.ok(before,key);total++;
    const group=label.split('/')[0];
    if(before.outcome==='legacy-only') {
      const reason=['structure','ratio'].includes(group)?group:group==='cap'||(y===2011&&label==='wage/3600000/0')?'ownerCap':'lowWage';
      closed[reason]++;
      assert.deepEqual(o,{outcome:'neither',old:null,next:null},key);
      for(const a of [[y],{confirmations:[],legacyYears:[y]}])assert.equal(year(prepareSimplifiedPdf(r,a),y).status,'unavailable',key);
      const scope=legacyAuditScope(r,y,'ekho');
      if(label==='structure/duplicate-source')assert.throws(()=>accepted(r,scope),/Invalid preparation assumption scope/);
      else assert.equal(year(prepareSimplifiedPdf(r,accepted(r,scope)),y).status,'unavailable',key);
    } else assert.deepEqual(o,before,key);
    if(o.next) {
      assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable',key);
      assert.equal(year(prepareSimplifiedPdf(r,accepted(r,legacyAuditScope(r,y,'ekho'))),y).status,'unavailable',key);
      const p=prepareSimplifiedPdf(r,ekhoAcceptance(r,y));
      assert.deepEqual(year(p,y).row,o.next,key);
    }
    counts[o.outcome]++;
  }
  assert.equal(total,1347);assert.equal(inputs.size,1030);
  assert.deepEqual(closed,{structure:29,ratio:22,lowWage:49,ownerCap:5});
  assert.deepEqual(counts,{both:803,'legacy-only':0,'composed-only':57,neither:487});
});

function phase301FrozenLegacyRow(y,label) {
  return JSON.parse(readFileSync(new URL('./fixtures/phase-301-ekho-observations.json',import.meta.url),'utf8')).results[`${y}/${label}`].old;
}

// A legacy annual-cap success need not establish each ordinary owner's
// conservative paid-window cap. Keep the aggregate unchanged and redistribute
// ONLY invented wages to isolate the stricter owner-level screen.
for(const [y,ownerCap] of [[2011,115*21000],[2012,177*21700]])test(`phase 301 ${y} annual-cap versus owner-window screen`,()=>{
  const {l}=Array.from(phase301EkhoCases()).find(x=>x.y===y&&x.label==='cap/annual/0');
  const oldReview=get(l),entry=year(oldReview,y),old=phase301FrozenLegacyRow(y,'cap/annual/0');assert.ok(old);
  assert.equal(frozenEkhoObservation(oldReview,entry),undefined);
  assert.equal(composedMixedRegimePreparation(oldReview,entry)??composedEkhoPreparation(oldReview,entry),undefined);
  const first=l.earnings.find(r=>r.start===`${y}-01-01`),second=l.earnings.find(r=>r.serial===(y===2011?301:201));
  assert.ok(first.regular>ownerCap);second.regular+=first.regular-ownerCap;first.regular=ownerCap;
  const r=get(l),e=year(r,y),next=composedMixedRegimePreparation(r,e)??composedEkhoPreparation(r,e);assert.ok(next);
  assert.equal(next.trace.historicalCeiling, y===2011?7560000:7768600);
  assert.deepEqual(netEarnings(next.row),netEarnings(old));
  assert.equal(estimatePdfComparison(r,accepted(r,...next.scopes)).status,'calculated');
});

// Phase 302: each structural or ratio failure must be withheld throughout
// the existing legacy workflow, not merely in the direct helper.
for(const [y,label,reason] of [
  [2011,'structure/missing-marker','ekho-fields-or-ratio'],
  [2012,'structure/duplicate-source','source-records'],
  [2011,'ratio/5/150','ekho-ratio-ambiguous'],
  [2012,'ratio/26/39','ekho-ratio-ambiguous'],
  [2012,'ratio/100/39','ekho-ratio-ambiguous'],
  [2015,'structure/duplicate-same-base','duplicate-ekho'],
  [2021,'structure/missing-marker','ekho-fields-or-ratio'],
  [2021,'structure/duplicate-source','source-records'],
  [2021,'structure/duplicate-same-base','duplicate-ekho'],
])test(`phase 302 EKHO safeguards ${y}/${label}`,async()=>{
  const {l}=Array.from(phase301EkhoCases()).find(x=>x.y===y&&x.label===label);
  const r=get(l),entry=year(r,y),copy=structuredClone(r);
  let failure;assert.equal(frozenEkhoObservation(r,entry,x=>{failure=x;}),undefined);
  assert.equal(failure,reason);
  assert.equal(composedEkhoPreparation(r,entry),undefined);
  assert.equal(composedMixedRegimePreparation(r,entry),undefined);
  const probe=year(blockedYearProbe(r),y);
  assert.equal(probe.ekhoScenarioAvailable,false);
  if(y<=2012)assert.equal(probe[`ekho${y}ScenarioCheck`],'composed-evidence-unresolved');
  const scope=legacyAuditScope(r,y,'ekho'),acceptances=[[y],{confirmations:[],legacyYears:[y]}];
  if(label==='structure/duplicate-source')assert.throws(()=>accepted(r,scope),/Invalid preparation assumption scope/);
  else acceptances.push(accepted(r,scope));
  for(const a of acceptances) {
    assert.equal(year(prepareSimplifiedPdf(r,a),y).status,'unavailable');
    assert.equal(estimatePdfComparison(r,a).status,'unavailable');
    assert.throws(()=>privateMakFill(r,a),/Preparation unavailable/);
    assert.throws(()=>privateModeComparison(r,a),/Comparison unavailable/);
  }
  assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
  const view=await renderPreview(r);
  assert.equal(!!previewFind(view,n=>n.tag==='button'&&['EKHO feltételes számítása',`${y}: EKHO feltételes számítása`].includes(n.textContent)),false);
  assert.deepEqual(r,copy);
});

// Phase 303: arithmetic sensitivity only, NOT an EKHO service-base rule.
// A different numerator must not be silently selected by migration.
test('phase 303 hypothetical EKHO service-base sensitivity',()=>{
  const cases=[
    [2007,600000,200000,100000,786000,365,[279,326,365]],
    [2008,600000,200000,122000,828000,366,[266,320,354]],
    [2017,600000,1000000,610000,1530000,365,[144,289,365]],
    [2015,1300000,1000000,610000,1260000,365,[365,365,365]],
  ];
  for(const [y,ordinary,original,converted,minimum,insured,expected] of cases) {
    const traces=[0,converted,original].map(extra=>wholeMonthService(`${y}-01-01`,`${y}-12-31`,ordinary+extra));
    assert.ok(traces.every(t=>t.minimumWageTotal===minimum&&t.insuredDays===insured));
    assert.deepEqual(traces.map(t=>t.amountDays),expected,String(y));
  }
});

test('phase 303 partition low-wage audit and pre-floor arithmetic sensitivity',()=>{
  const baseline=JSON.parse(readFileSync(new URL('./fixtures/phase-301-ekho-observations.json',import.meta.url),'utf8'));
  const groups={complex:0,preFloor:0,modernFloor:0,ownerCap:0};
  const full=[0,0,0,0],distinct=[0,0,0,0];
  const minima={2015:1260000,2016:1332000,2017:1530000,2018:1656000,2019:1788000};
  for(const {y,label,l} of phase301EkhoCases()) {
    if(!label.startsWith('wage/')||baseline.results[`${y}/${label}`].outcome!=='legacy-only')continue;
    if(y===2011&&label==='wage/3600000/0'){groups.ownerCap++;continue;}
    if(y<2015){groups.complex++;continue;}
    if(y>=2020){groups.modernFloor++;continue;}
    groups.preFloor++;
    const wage=l.earnings.find(r=>r.start.startsWith(`${y}-`)&&r.category==='employee');
    const ekho=l.earnings.find(r=>r.start.startsWith(`${y}-`)&&r.category==='ekho');
    // These are synthetic amount variations, not corroborated payroll bases.
    assert.equal(wage.paidPensionContribution,360000);
    assert.equal(ekho.contributionBase,1000000);
    const ordinary=wage.regular+wage.bonus,insured=y===2016?366:365;
    const traces=[0,610000,1000000].map(extra=>wholeMonthService(`${y}-01-01`,`${y}-12-31`,ordinary+extra));
    assert.ok(traces.every(t=>t.minimumWageTotal===minima[y]&&t.insuredDays===insured));
    const values=traces.map(t=>t.amountDays);
    full[values.filter(d=>d===insured).length]++;
    distinct[new Set(values).size]++;
    const r=get(l),entry=year(r,y);
    assert.equal(frozenEkhoObservation(r,entry),undefined);
    assert.equal(composedEkhoPreparation(r,entry),undefined);
    assert.equal(composedMixedRegimePreparation(r,entry),undefined);
  }
  assert.deepEqual(groups,{complex:7,preFloor:30,modernFloor:12,ownerCap:1});
  assert.deepEqual(full,[13,6,10,1]);
  assert.deepEqual(distinct,[0,1,10,19]);
});

// Phase 304: full-service ordinary bonus threshold, independently of EKHO.
// Invent consistently corroborated contribution fields rather than altering
// the immutable Phase 301 wage sensitivity matrix.
function bonusFullServiceCareer(y,regular,bonus,contribution=Math.round((regular+bonus)/10)) {
  const l=ekhoCareer(y),w=l.earnings.find(e=>e.start===`${y}-01-01`);
  Object.assign(w,{regular,bonus,paidPensionContribution:contribution});
  return l;
}
for(const [y,minimum] of [[2013,1176000],[2014,1218000],[2015,1260000],[2016,1332000],[2017,1530000],[2018,1656000],[2019,1788000]])test(`phase 304 corroborated bonus full service ${y}`,()=>{
  const regular=minimum-100000,bonus=100000,l=bonusFullServiceCareer(y,regular,bonus),r=get(l),before=structuredClone(r),entry=year(r,y),c=composedEkhoPreparation(r,entry);
  assert.ok(c,JSON.stringify(entry.issues));
  assert.deepEqual(c.trace.bonusService,wholeMonthService(`${y}-01-01`,`${y}-12-31`,minimum));
  assert.equal(c.row.regular,regular+610000);assert.equal(c.row.bonus,bonus);assert.equal(c.row.days,days(`${y}-01-01`,`${y}-12-31`));
  assert.equal(c.trace.monetaryCells.filter(x=>x.source.field==='bonus'&&x.role==='bonus').length,1);
  const scope=c.scopes.find(s=>s.rule==='ordinary-bonus-full-service');assert.deepEqual(scope.sources,annualSourceRefs(r,y));
  for(const a of [[y],{confirmations:[],legacyYears:[y]},accepted(r,legacyAuditScope(r,y,'ekho')),accepted(r,...c.scopes.filter(s=>s!==scope))])assert.equal(year(prepareSimplifiedPdf(r,a),y).status,'unavailable');
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);
  assert.equal(p.status,'prepared');assert.deepEqual(year(p,y).row,c.row);assert.equal(p.input.serviceDays,7305);assert.equal(p.input.amountServiceDays,7305);
  assert.ok(p.assumptions.includes('confirmed-ordinary-bonus-full-service'));
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.throws(()=>privateMakFill(r,a));assert.deepEqual(r,before);
});
for(const [name,mutate] of [
  ['one forint below',w=>{w.bonus--;w.paidPensionContribution=Math.round((w.regular+w.bonus)/10);}],
  ['ordinary-only contribution',w=>{w.paidPensionContribution=w.regular/10;}],
  ['missing contribution',w=>{w.paidPensionContribution=null;}],
  ['contradictory contribution',w=>{w.paidPensionContribution=360000;}],
  ['one forint excess contribution',w=>{w.paidPensionContribution++;}],
  ['exempt bonus',w=>{w.exemptBonus=w.bonus;w.bonus=null;}],
  ['separate reported base',w=>{w.contributionBase=w.regular+w.bonus;}],
])test(`phase 304 rejects ${name}`,()=>{
  const l=bonusFullServiceCareer(2015,1200000,60000),w=l.earnings.find(e=>e.start==='2015-01-01');mutate(w);
  const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2015)),undefined);
});
for(const [y,minimum] of [[2012,1116000],[2020,1932000],[2021,2008800]])test(`phase 304 does not extend bonus screen to ${y}`,()=>{
  const r=get(bonusFullServiceCareer(y,minimum-100000,100000));assert.equal(composedEkhoPreparation(r,year(r,y)),undefined);
});
test('phase 304 original sensitivity case remains uncorroborated; corrected independent example preserves full service',()=>{
  const {l}=Array.from(phase301EkhoCases()).find(x=>x.y===2015&&x.label==='wage/1200000/100000'),r=get(l);
  assert.equal(composedEkhoPreparation(r,year(r,2015)),undefined);
  const valid=get(bonusFullServiceCareer(2015,1200000,100000)),c=composedEkhoPreparation(valid,year(valid,2015));assert.ok(c);
  assert.equal(c.trace.bonusService.gross,1300000);assert.equal(c.trace.bonusService.minimumWageTotal,1260000);
  assert.equal(c.trace.bonusService.amountDays,365);
});
test('phase 304 bonus threshold explicitly disclosed in UI',async()=>{
  const r=get(bonusFullServiceCareer(2015,1200000,100000)),view=await renderPreview(r);
  const action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2015: EKHO feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/együttes, 10%-os járulékával egyezik/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try{action.click();assert.match(previewText(view.replacement),/együttes, 10%-os járulékával egyezik/);}
  finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('phase 304 partial-period threshold uses the actual insured period',()=>{
  const y=2015,l=bonusFullServiceCareer(y,550000,80000),w=l.earnings.find(e=>e.start===`${y}-01-01`),i=l.insurance.find(e=>e.start===w.start),ekho=l.earnings.find(e=>e.category==='ekho');
  w.end=i.end=`${y}-06-30`;ekho.end=`${y}-06-30`;i.recognisedDays=181;resetComposedService(l);
  const r=get(l),c=composedEkhoPreparation(r,year(r,y));assert.ok(c,JSON.stringify(year(r,y).issues));
  assert.deepEqual(c.trace.bonusService,wholeMonthService(w.start,w.end,630000));assert.equal(c.row.days,181);
  const a=accepted(r,...c.scopes);assert.equal(year(prepareSimplifiedPdf(r,a),y).status,'ekho-scenario');
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
});
test('phase 304 does not extend recognition-preserving leave to bonus threshold',()=>{
  const l=recognitionPreservingEkhoCareer(2015),w=l.earnings.find(e=>e.start==='2015-01-01');Object.assign(w,{regular:1200000,bonus:100000,paidPensionContribution:130000});
  const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2015)),undefined);
});
test('phase 304 does not pool bonuses across multiple wage records',()=>{
  const l=bonusFullServiceCareer(2015,1200000,100000);l.earnings.push(wage(2015,{serial:999,regular:10000,paidPensionContribution:1000,start:'2015-06-01',end:'2015-06-30'}));
  const r=get(l);assert.equal(composedEkhoPreparation(r,year(r,2015)),undefined);
});

// Phase 305: independently invented, internally corroborated pre-floor
// variants. Do not repair or replace the immutable Phase 301 observations.
test('phase 305 low-wage service ambiguity survives ordinary contribution corroboration',()=>{
  const baseline=JSON.parse(readFileSync(new URL('./fixtures/phase-301-ekho-observations.json',import.meta.url),'utf8'));
  const outcomes={legacyOnly:0,composedOnly:0,neither:0};
  const multiplierSensitive=[];
  for(const {y,label,l} of phase301EkhoCases()) {
    if(y<2015||y>2019||!label.startsWith('wage/')||baseline.results[`${y}/${label}`].outcome!=='legacy-only')continue;
    const w=l.earnings.find(e=>e.start===`${y}-01-01`&&e.category==='employee');
    const ordinary=w.regular+w.bonus;
    const corrected=get(bonusFullServiceCareer(y,w.regular,w.bonus));
    const entry=year(corrected,y),legacy=frozenEkhoObservation(corrected,entry),composed=composedEkhoPreparation(corrected,entry);
    assert.equal(composedMixedRegimePreparation(corrected,entry),undefined);
    if(y===2015&&ordinary===1300000) {
      assert.ok(composed?.trace.bonusService);assert.equal(legacy,undefined);outcomes.composedOnly++;
    } else {
      assert.equal(legacy,undefined,`${y}/${label}`);assert.equal(composed,undefined,`${y}/${label}`);outcomes.neither++;
    }
    const insured=days(`${y}-01-01`,`${y}-12-31`);
    const years=[0,610000,1000000].map(extra=>Math.floor((7305-insured+wholeMonthService(`${y}-01-01`,`${y}-12-31`,ordinary+extra).amountDays)/365));
    assert.ok(years.every(n=>n===19||n===20));
    if(new Set(years).size>1)multiplierSensitive.push(`${y}/${label}`);
  }
  assert.deepEqual(outcomes,{legacyOnly:0,composedOnly:1,neither:29});
  assert.equal(multiplierSensitive.length,16);
});

// Phase 306: exact wage anchors, not an overlapping-wage hypothesis.
function exactMixedAbsenceCareer(y,kind='leave') {
  const l=crossSpecialAbsenceCareer(y,'mixed',kind==='preserved'?'sickness':kind);
  l.earnings.find(e=>e.serial===986).start=`${y}-07-01`;
  if(kind==='preserved')for(const a of l.earnings.filter(e=>[998,999].includes(e.serial))) {
    delete a.sicknessBenefit;a.unpaidLeave=true;
  }
  return l;
}
for(const [y,kind] of [[2007,'leave'],[2008,'leave'],[2012,'leave'],[2013,'sickness'],[2016,'sickness'],[2019,'leave'],[2011,'preserved'],[2018,'preserved']])test(`phase 306 exact mixed wage anchors ${y}/${kind}`,()=>{
  const l=exactMixedAbsenceCareer(y,kind),r=get(l),entry=year(r,y),before=structuredClone(r),c=composedMixedRegimePreparation(r,entry);
  assert.ok(c,JSON.stringify(entry.issues));
  const calendar=days(`${y}-01-01`,`${y}-12-31`);
  assert.equal(c.row.days,calendar-4);assert.equal(c.trace.salary,3600000);
  assert.deepEqual(c.trace.wageAbsences,{leaveDays:kind==='sickness'?0:4,sicknessDays:kind==='sickness'?4:0});
  assert.equal(c.trace.recognitionPreservedLeaveDays,kind==='preserved'?4:undefined);
  assert.equal(c.trace.monetaryCells.length,entry.sources.length*monetaryFields.length);
  assert.ok(!c.scopes.some(s=>[crossOwnerRule,'distinct-overlapping-wage-payments',partitionRule].includes(s.rule)));
  const scope=c.scopes.find(s=>s.rule==='distinct-wage-exact-absences');assert.ok(scope);assert.equal(scope.sources.length,6);
  for(const serial of [998,999])assert.ok(scope.sources.some(s=>s.table==='earnings'&&s.serial===serial));
  assert.ok(c.scopes.some(s=>s.rule===specialCrossRule));assert.ok(c.scopes.some(s=>s.rule===specialEnvelopeRule));
  for(const s of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==s))),y).status,'unavailable',s.rule);
  const a=accepted(r,...c.scopes),p=prepareSimplifiedPdf(r,a);
  assert.equal(p.status,'prepared');assert.equal(p.input.serviceDays,r.recognisedDays);assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.ok(p.assumptions.includes('confirmed-distinct-wage-exact-absences'));
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.throws(()=>privateMakFill(r,a));
  // Only the reporting geometry differs from the already-supported wage spill.
  const q=structuredClone(l);q.earnings.find(e=>e.serial===986).start=`${y}-06-15`;
  const other=get(q),d=composedMixedRegimePreparation(other,year(other,y));assert.ok(d);assert.deepEqual(c.row,d.row);
  assert.deepEqual(estimatePdfComparison(r,a).result,estimatePdfComparison(other,accepted(other,...d.scopes)).result);
  assert.deepEqual(r,before);
});
for(const [label,mutate] of [
  ['count-only',l=>{l.earnings.find(e=>e.serial===998).unpaidDays=1;}],
  ['overlapping absence',l=>l.earnings.push({...l.earnings.find(e=>e.serial===998),serial:997})],
  ['cross-owner absence',l=>Object.assign(l.earnings.find(e=>e.serial===998),{start:'2012-06-30',end:'2012-07-01'})],
  ['positive absence money',l=>{l.earnings.find(e=>e.serial===998).bonus=1;}],
  ['unexplained service deficit',l=>{l.insurance.find(i=>i.start==='2012-01-01').recognisedDays--;}],
  ['low ordinary pay',l=>{l.earnings.find(e=>e.start==='2012-01-01').regular=100;}],
  ['missing wage contribution',l=>{l.earnings.find(e=>e.serial===986).paidPensionContribution=null;}],
  ['separate special insurance',l=>{const e=l.earnings.find(e=>e.category==='contractor');l.insurance.push(insurance(e,{category:e.category}));}],
  ['owner ceiling exceeded',l=>{l.earnings.find(e=>e.start==='2012-01-01').regular=180*21700+1;}],
])test(`phase 306 exact anchors reject ${label}`,()=>{
  const l=exactMixedAbsenceCareer(2012);mutate(l);resetComposedService(l);const r=get(l);
  assert.equal(composedMixedRegimePreparation(r,year(r,2012)),undefined);
});
test('phase 306 modern exact absence path remains out of scope',()=>{
  const r=get(exactMixedAbsenceCareer(2021));assert.equal(composedMixedRegimePreparation(r,year(r,2021)),undefined);
});
test('phase 306 exact absence disclosure and acceptance in mixed UI',async()=>{
  const r=get(exactMixedAbsenceCareer(2018,'preserved')),view=await renderPreview(r),action=previewFind(view,n=>n.tag==='button'&&n.textContent==='2018: vegyes keresetek feltételes számítása');assert.ok(action);
  assert.match(previewText(view),/4 nap eltérés\. A közölt elismert szolgálati idő/);
  assert.match(previewText(view),/pontosan dátumozott, egyeztetett távolléti napokat/);
  const previous=globalThis.document;globalThis.document={createElement:tag=>new PreviewElement(tag)};
  try {action.click();assert.match(previewText(view.replacement),/4 nap eltérés\. A közölt elismert szolgálati idő/);}
  finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('phase 306 single exact owner with a documented absence and multiple special families',()=>{
  const y=2012,l=exactMixedAbsenceCareer(y),a=l.earnings.find(e=>e.start===`${y}-01-01`),b=l.earnings.find(e=>e.serial===986),i=l.insurance.find(i=>i.start===a.start),j=l.insurance.find(i=>i.start===b.start);
  a.end=b.end;a.regular+=b.regular;a.paidPensionContribution+=b.paidPensionContribution;i.end=j.end;i.recognisedDays+=j.recognisedDays;
  l.earnings=l.earnings.filter(e=>e!==b);l.insurance=l.insurance.filter(e=>e!==j);
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c);assert.equal(c.row.days,362);assert.equal(c.trace.salary,3600000);
  assert.ok(c.scopes.some(s=>s.rule==='distinct-wage-exact-absences'));assert.ok(!c.scopes.some(s=>s.rule===specialCrossRule));
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('phase 306 exact unidentified absence needs its own confirmation',()=>{
  const y=2012,l=exactMixedAbsenceCareer(y),a=l.earnings.find(e=>e.serial===998);delete a.unpaidLeave;a.category='other';
  const r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c);assert.equal(c.trace.assumedUnidentifiedAbsenceDays,2);
  const s=c.scopes.find(s=>s.rule===unknownRule);assert.ok(s);assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(t=>t!==s))),y).status,'unavailable');
  assert.equal(estimatePdfComparison(r,accepted(r,...c.scopes)).status,'calculated');
});
test('phase 306 preserved leave needs the full ordinary owner minimum',()=>{
  const y=2018,l=exactMixedAbsenceCareer(y,'preserved'),w=l.earnings.find(e=>e.start===`${y}-01-01`);
  w.regular=828000;w.paidPensionContribution=82800;
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c);assert.equal(c.trace.recognitionPreservedLeaveDays,4);
  w.regular--;r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,y)),undefined);
});
test('phase 306 exact owner historical ceiling includes bonuses and rejects one forint excess',()=>{
  const y=2012,l=exactMixedAbsenceCareer(y),w=l.earnings.find(e=>e.start===`${y}-01-01`);
  w.bonus=100000;w.regular=180*21700-w.bonus;
  let r=get(l),c=composedMixedRegimePreparation(r,year(r,y));assert.ok(c);assert.equal(c.row.bonus,100000);assert.equal(c.row.capDays,362);
  w.bonus++;r=get(l);assert.equal(composedMixedRegimePreparation(r,year(r,y)),undefined);
});

// Phase 307: annual ceiling success does not establish a complete, eligible
// ordinary base for a shorter insurance owner. Preserve the original matrix;
// the contribution sensitivity variant is independently synthetic, not a
// correction to a registry record or an assertion of the actual settled base.
for(const [y,label,firstGross,reportedContribution,calendar,paid,annualGross,annualCap] of [
  [2011,'wage/3600000/0',3600000,120000,120,115,7400000,7560000],
  [2011,'cap/annual/-1',3759999,120000,120,115,7559999,7560000],
  [2011,'cap/annual/0',3760000,120000,120,115,7560000,7560000],
  [2012,'cap/annual/-1',4368599,180000,182,177,7768599,7768600],
  [2012,'cap/annual/0',4368600,180000,182,177,7768600,7768600],
])test(`phase 307 ${y}/${label} annual and individual ceiling evidence`,()=>{
  const {l}=Array.from(phase301EkhoCases()).find(x=>x.y===y&&x.label===label);
  const first=l.earnings.find(w=>w.start===`${y}-01-01`),owner=l.insurance.find(i=>i.start===first.start);
  assert.equal(first.end,owner.end);assert.equal(days(owner.start,owner.end),calendar);
  const absenceDays=l.earnings.filter(a=>a.category==='unpaid'&&a.start>=owner.start&&a.end<=owner.end).reduce((n,a)=>n+a.unpaidDays,0);
  assert.equal(calendar-absenceDays,paid);
  assert.equal(first.regular,firstGross);assert.equal(first.paidPensionContribution,reportedContribution);
  const rawWindow=ordinaryDailyCeiling(y,calendar,0,firstGross),paidWindow=ordinaryDailyCeiling(y,calendar,absenceDays,firstGross);
  assert.equal(rawWindow.withinCeiling,false);assert.equal(paidWindow.withinCeiling,false);
  assert.equal(paidWindow.ceiling,paid*mixedDailyCeiling(y));
  const r=get(l),copy=structuredClone(r),entry=year(r,y),old=phase301FrozenLegacyRow(y,label);assert.ok(old);
  assert.equal(frozenEkhoObservation(r,entry),undefined);
  assert.equal(old.regular+old.bonus-old.assumedEkhoBase*.61+old.assumedEkhoBase,annualGross);
  assert.equal(old.days*mixedDailyCeiling(y),annualCap);
  assert.ok(annualGross<=annualCap);
  assert.equal(composedEkhoPreparation(r,entry),undefined);
  assert.equal(composedMixedRegimePreparation(r,entry),undefined);
  assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
  assert.deepEqual(r,copy);
  // The unchanged contribution was copied from the original low-gross
  // control. Neither a hypothetical uncapped 10% contribution nor a
  // hypothetical contribution at the owner's reduced ceiling supplies
  // evidence that the full reported gross is eligible for pension earnings.
  for(const amount of [Math.round(firstGross/10),Math.round(paidWindow.ceiling/10)]) {
    assert.notEqual(amount,reportedContribution);
    const alternative=structuredClone(l);
    alternative.earnings.find(w=>w.start===first.start).paidPensionContribution=amount;
    const q=get(alternative),e=year(q,y);
    assert.equal(composedEkhoPreparation(q,e),undefined);
    assert.equal(composedMixedRegimePreparation(q,e),undefined);
  }
});

// Phase 308: audit arithmetic only. Full calendar year, ordinary non-exempt
// employment, complete pre-floor monthly contribution-bearing earnings.
// Do not distribute real annual money, infer payroll reporting conventions,
// or select an EKHO numerator from these hypothetical bounds.
const phase308Floors={2020:[...Array(8).fill(0),...Array(4).fill(48300)],2021:[48300,...Array(11).fill(50220)]};
function phase308FloorSensitivity(y,annual) {
  const floors=phase308Floors[y],total=floors.reduce((a,b)=>a+b,0);
  return {lower:Math.max(annual,total),upper:annual+total-Math.min(annual,...floors)};
}
function phase308MonthlyBase(y,pay) {
  assert.equal(pay.length,12);
  return pay.reduce((sum,n,k)=>sum+Math.max(n,phase308Floors[y][k]),0);
}
for(const [y,minimum,totalFloor,expected] of [
  [2020,1932000,193200,[600000,793200]],
  [2021,2002400,600720,[600720,1152420]],
])test(`phase 308 ${y} monthly floor sensitivity with identical annual pay`,()=>{
  const floors=phase308Floors[y];
  assert.equal(floors.reduce((a,b)=>a+b,0),totalFloor);
  assert.equal(wholeMonthService(`${y}-01-01`,`${y}-12-31`,600000).minimumWageTotal,minimum);
  const bounds=phase308FloorSensitivity(y,600000);
  assert.deepEqual([bounds.lower,bounds.upper],expected);
  const lower=y===2020?Array(12).fill(50000):[48300,...Array(10).fill(50220),49500];
  const upper=[600000,...Array(11).fill(0)];
  for(const pay of [lower,upper])assert.equal(pay.reduce((a,b)=>a+b,0),600000);
  assert.equal(phase308MonthlyBase(y,lower),bounds.lower);
  assert.equal(phase308MonthlyBase(y,upper),bounds.upper);
  // Even a full annual minimum does not prove that each month met its floor.
  const high=[minimum,...Array(11).fill(0)];
  assert.ok(phase308MonthlyBase(y,high)>minimum);
  assert.deepEqual(ordinaryModernFloor({start:`${y}-01-01`,end:`${y}-12-31`},days(`${y}-01-01`,`${y}-12-31`),minimum,true),{mode:'assumed-no-monthly-uplift'});
});

test('phase 308 all twelve modern EKHO wage probes remain below ordinary full-service threshold even with maximal hypothetical uplift',()=>{
  const baseline=JSON.parse(readFileSync(new URL('./fixtures/phase-301-ekho-observations.json',import.meta.url),'utf8'));
  const counts={2020:0,2021:0};
  for(const {y,label,l} of phase301EkhoCases()) {
    if(y<2020||!label.startsWith('wage/')||baseline.results[`${y}/${label}`].outcome!=='legacy-only')continue;
    counts[y]++;
    const w=l.earnings.find(e=>e.start===`${y}-01-01`&&e.category==='employee');
    const r=get(l),entry=year(r,y),before=structuredClone(r);
    assert.equal(w.paidPensionContribution,360000); // original stale synthetic contribution
    const annual=w.regular+w.bonus;
    const {lower,upper}=phase308FloorSensitivity(y,annual);
    const service=wholeMonthService(w.start,w.end,upper);
    assert.ok(lower<=upper&&annual<=lower);
    assert.ok(upper<service.minimumWageTotal);
    assert.ok(service.amountDays<service.insuredDays); // hypothetical ordinary-only ratio
    assert.equal(composedEkhoPreparation(r,entry),undefined);
    assert.equal(composedMixedRegimePreparation(r,entry),undefined);
    assert.equal(frozenEkhoObservation(r,entry),undefined);
    assert.equal(year(prepareSimplifiedPdf(r,[y]),y).status,'unavailable');
    assert.deepEqual(r,before);
  }
  assert.deepEqual(counts,{2020:6,2021:6});
});


// Phase 311: removal of unsupported legacy-only estimates is deliberate.
// A positive reported contribution, a year-wide confirmation or an annual
// cap success is not a substitute for the composed service/ceiling screens.
for(const [y,label] of [
  [2011,'wage/1/0'],[2011,'wage/3600000/0'],[2012,'cap/annual/0'],
  [2014,'wage/600000/100000'],[2015,'wage/1200000/100000'],
  [2017,'wage/600000/0'],[2020,'wage/1200000/0'],[2021,'wage/1200000/100000'],
])test(`phase 311 unresolved legacy EKHO ${y}/${label}`,async()=>{
  const {l}=Array.from(phase301EkhoCases()).find(x=>x.y===y&&x.label===label);
  const r=get(l),entry=year(r,y),before=structuredClone(r);
  assert.ok(phase301FrozenLegacyRow(y,label));
  let reason;assert.equal(frozenEkhoObservation(r,entry,x=>{reason=x;}),undefined);
  assert.equal(reason,'composed-evidence-unresolved');
  assert.equal(composedEkhoPreparation(r,entry),undefined);
  assert.equal(composedMixedRegimePreparation(r,entry),undefined);
  const probe=year(blockedYearProbe(r),y);
  assert.equal(probe.ekhoScenarioAvailable,false);
  assert.equal(probe.composedEkhoCheck,reason);
  if(y<=2012)assert.equal(probe[`ekho${y}ScenarioCheck`],'composed-evidence-unresolved');
  for(const a of [[y],{confirmations:[],legacyYears:[y]},accepted(r,legacyAuditScope(r,y,'ekho'))]) {
    assert.equal(year(prepareSimplifiedPdf(r,a),y).status,'unavailable');
    assert.equal(estimatePdfComparison(r,a).status,'unavailable');
    assert.throws(()=>privateMakFill(r,a),/Preparation unavailable/);
    assert.throws(()=>privateModeComparison(r,a),/Comparison unavailable/);
  }
  assert.equal(coverageAudit(r).allExistingScenarios.status,'unavailable');
  const view=await renderPreview(r);
  assert.equal(!!previewFind(view,n=>n.tag==='button'&&['EKHO feltételes számítása',`${y}: EKHO feltételes számítása`].includes(n.textContent)),false);
  assert.deepEqual(r,before);
});

// Phase 312: retired acceptance cannot bypass scoped EKHO preparation.
for(const y of [2012,2013,2014,2021])test(`phase 312 EKHO ${y} scoped private comparison and retired acceptance`,async()=>{
  const r=get(y===2012?cappedEkhoCareer():y===2013?ekhoLeaveCareer():y===2014?overlappingEkhoCareer():ekhoCareer(y));
  const e=year(r,y),c=composedEkhoPreparation(r,e);assert.ok(c);
  assertRetiredEkhoAcceptance(r,y);
  const a=accepted(r,...c.scopes),report=privateModeComparison(r,a);
  assert.deepEqual(report.confirmedYears,[y]);assert.deepEqual(report.makForm.ekhoYears,[y]);
  assert.equal(report.makForm.status,'not-supported-by-private-helper');
  const result=estimatePdfComparison(r,a);assert.equal(result.status,'calculated');
  assert.equal(report.simplified.final,result.result.simplified.final);
  assert.equal(report.detailed.final,result.result.detailed.calculation.final);
  assert.throws(()=>privateMakFill(r,a),/EKHO scenario not representable/);
  const old=accepted(r,legacyAuditScope(r,y,'ekho')).confirmations[0];
  for(const extra of [old,a.confirmations[0]])assert.throws(()=>privateModeComparison(r,{confirmations:[...a.confirmations,extra]}),/Unmatched confirmation/);
  for(const scope of c.scopes)assert.equal(year(prepareSimplifiedPdf(r,accepted(r,...c.scopes.filter(s=>s!==scope),legacyAuditScope(r,y,'ekho'))),y).status,'unavailable',scope.rule);
  const view=await renderPreview(r);
  assert.ok(!previewFind(view,n=>n.tag==='button'&&n.textContent==='EKHO feltételes számítása'));
  assert.ok(previewFind(view,n=>n.tag==='button'&&n.textContent===`${y}: EKHO feltételes számítása`));
});

// The final service gate recognises distinct mixed-category 2020 overlaps
// even without EKHO in that year. A later monthly EKHO proposal may coexist
// with that proof without extending the non-monthly EKHO eligibility guard.
test('phase 313 monthly EKHO after reconciled mixed 2020 overlap without EKHO',()=>{
  const l=independentMixedCareer(2020,['contractor','casual-employment']);
  moveMixedPair(l,'contractor','2020-06-01','2020-06-30',400000);
  moveMixedPair(l,'casual-employment','2020-06-15','2020-06-16');resetEkhoUniqueService(l);
  const control=get(l),original=composedMixedRegimePreparation(control,year(control,2020));assert.ok(original);
  const jan=wage(2021,{serial:201,end:'2021-01-31',regular:278180,paidPensionContribution:51463});
  const feb=wage(2021,{serial:202,start:'2021-02-01',end:'2021-02-28',regular:41920,paidPensionContribution:7755});
  const e=wage(2021,{serial:203,start:feb.start,end:feb.start,category:'ekho',ekhoEvidence:true,regular:null,contributionBase:1000000,paidPensionContribution:39000});
  l.earnings=l.earnings.filter(w=>!w.start.startsWith('2021'));l.earnings.push(jan,feb,e);
  l.insurance=l.insurance.filter(i=>!i.start.startsWith('2021'));l.insurance.push(insurance({...jan,end:feb.end}));resetEkhoUniqueService(l);
  const r=get(l),mixed=composedMixedRegimePreparation(r,year(r,2020)),ekho=composedEkhoPreparation(r,year(r,2021));
  assert.deepEqual(mixed,original);assert.ok(ekho);assert.equal(ekho.trace.monthlyFloor.adjustment,8300);
  const a=accepted(r,...mixed.scopes,...ekho.scopes),p=prepareSimplifiedPdf(r,a);assert.equal(p.status,'prepared');assert.equal(p.input.amountServiceDays,r.recognisedDays);
  assert.deepEqual(year(p,2020).row,mixed.row);assert.deepEqual(year(p,2021).row,ekho.row);
  assert.equal(estimatePdfComparison(r,a).status,'calculated');assert.equal(coverageAudit(r).allExistingScenarios.status,'calculated');
  assert.equal(estimatePdfComparison(r,accepted(r,...mixed.scopes.filter(s=>s.rule!=='mixed-regime-overlap-paid'),...ekho.scopes)).status,'unavailable');
});
