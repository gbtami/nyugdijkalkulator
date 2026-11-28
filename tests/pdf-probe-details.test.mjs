import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewRegistry} from '../dist/pdf/annual-review.js';
import {blockedYearProbe} from '../dist/pdf/probe-details.js';

const interval={page:987,serial:654,start:'1998-02-13',end:'1998-09-24',category:'conditional-benefit',benefitKind:'gyes'};
const i={...interval,recognisedDays:224};
const e={...interval,regular:null,bonus:0,profitShare:null,exemptRegular:null,exemptBonus:null,contributionBase:1234567,paidPensionContribution:123456,unpaidDays:null};
const make=(insurance=[i],earnings=[e])=>reviewRegistry({insurance,earnings,issues:[],requiresReview:true,serviceStatements:[{start:'1998-01-01',end:'1998-12-31',years:0,days:224}]},'2026-12-01');

test('blocked-year details project only field states and relative intervals without personal source values',()=>{
 const review=make([{...i,privateText:'FICTIONAL NAME'}],[{...e,regular:1,privateText:'FICTIONAL EMPLOYER'}]);
 const before=structuredClone(review),result=blockedYearProbe(review),year=result.years.find(y=>y.year===1998);
 assert.equal(result.preparationStatus,'unavailable');
 assert.ok(result.blockers.includes('unresolved-years'));
 assert.deepEqual(year.insurance,[{category:'conditional-benefit',benefitKind:'gyes',span:'within-year',flags:[],recognition:'full'}]);
 assert.deepEqual(year.earnings,[{category:'conditional-benefit',benefitKind:'gyes',span:'within-year',flags:[],fields:{regular:'positive',bonus:'zero',profitShare:'empty',exemptRegular:'empty',exemptBonus:'empty',contributionBase:'positive',paidPensionContribution:'positive',unpaidDays:'empty'},relationToInsurance:['exact']}]);
 const json=JSON.stringify(result);
 for(const forbidden of ['FICTIONAL','1998-02-13','1998-09-24','1234567','123456','"page"','"serial"','224'])assert.ok(!json.includes(forbidden),forbidden);
 assert.deepEqual(review,before);
});
test('missing earnings and absent benefit subtype remain visible',()=>{
 const r=blockedYearProbe(make([{...i,benefitKind:undefined,recognisedDays:50}],[]));
 const y=r.years.find(y=>y.year===1998);
 assert.deepEqual(y.earnings,[]);assert.equal(y.insurance[0].benefitKind,null);assert.equal(y.insurance[0].recognition,'partial');
 assert.ok(y.issues.includes('no-earnings-record'));
 assert.ok(!r.years.some(y=>y.year===1999));
});
test('relative interval relations retain disjoint and partial overlaps without actual dates',()=>{
 const records=[i,{...i,serial:2,start:'1998-10-01',end:'1998-10-31',recognisedDays:31},{...i,serial:3,start:'1998-02-01',end:'1998-12-31',recognisedDays:334},{...i,serial:4,start:'1998-03-01',end:'1998-03-31',recognisedDays:31},{...i,serial:5,start:'1998-09-01',end:'1998-10-01',recognisedDays:31}];
 const y=blockedYearProbe(make(records)).years.find(y=>y.year===1998);
 assert.deepEqual(y.earnings[0].relationToInsurance,['exact','disjoint','contained','contains','overlap']);
});

test('early sole proprietor diagnostic distinguishes partial months and ceiling failures without values',()=>{
 const row={...e,start:'1995-02-02',end:'1995-02-28',category:'self-employed',benefitKind:undefined,contributionBase:30001,regular:1};
 const insurance={...row,recognisedDays:27};
 function checks(w,i) {
   const r=reviewRegistry({insurance:[i],earnings:[w],issues:[],requiresReview:true,serviceStatements:[{start:'1995-01-01',end:'1995-12-31',years:0,days:i.recognisedDays}]},'2026-12-01');
   const details=blockedYearProbe(r).years.find(y=>y.year===1995);return details.soleProprietorChecks;
 }
 assert.deepEqual(checks(row,insurance),{wholeMonths:false,monthlyAggregateWithinLimit:null,dailyAggregateWithinLimit:true});
 const w={...row,start:'1995-02-01',contributionBase:72001};
 assert.deepEqual(checks(w,{...insurance,start:w.start,recognisedDays:28}),{wholeMonths:true,monthlyAggregateWithinLimit:true,dailyAggregateWithinLimit:false});
 w.contributionBase=80001;
 assert.deepEqual(checks(w,{...insurance,start:w.start,recognisedDays:28}),{wholeMonths:true,monthlyAggregateWithinLimit:false,dailyAggregateWithinLimit:false});
});

test('blocked-year diagnostics report calendar coverage and pairwise relations, not eligibility or amounts',()=>{
 const insurance=[{...i,start:'1996-01-01',end:'1996-06-30',recognisedDays:182,category:'mixed-insured',benefitKind:undefined},{...i,serial:8,start:'1996-07-01',end:'1996-12-31',recognisedDays:184,category:'company-member',benefitKind:undefined}];
 const wages=[{...e,start:insurance[0].start,end:insurance[0].end,category:'mixed-insured',benefitKind:undefined,regular:180000,contributionBase:0},{...e,serial:9,start:'1996-08-01',end:'1996-12-31',category:'primary-company-member',benefitKind:undefined,contributionBase:150000}];
 const review=reviewRegistry({insurance,earnings:wages,issues:[],requiresReview:true,serviceStatements:[{start:'1996-01-01',end:'1996-12-31',years:1,days:1}]},'2026-12-01');
 const y=blockedYearProbe(review).years.find(y=>y.year===1996);
 assert.deepEqual(y.insuranceCalendarCoverage,['full','partial']);
 assert.deepEqual(y.earningsIntervalRelations,[['exact','disjoint'],['disjoint','exact']]);
 assert.deepEqual(y.earningsDailyAggregateWithinLimit,[true,true]);
 assert.deepEqual(y.insuranceIntervalRelations,[['exact','disjoint'],['disjoint','exact']]);
 assert.equal(y.sequential1996ScenarioAvailable,true);
 const json=JSON.stringify(y);for(const forbidden of ['1996-08-01','180000','150000'])assert.ok(!json.includes(forbidden));
});
test('prepared rows half-coverage check is independent of unresolved years and does not change calculation',()=>{
 const insurance=[],earnings=[];
 for(let year=2001;year<=2020;year++){
   const start=`${year}-01-01`,end=`${year}-12-31`,span=(Date.parse(end)-Date.parse(start))/86400000+1;
   insurance.push({page:1,serial:year,start,end,category:'employee',recognisedDays:span});
   if(year!==2001)earnings.push({...e,page:2,serial:year,start,end,category:'employee',benefitKind:undefined,regular:1200000,contributionBase:0});
 }
 const total=insurance.reduce((n,r)=>n+r.recognisedDays,0),layout={insurance,earnings,issues:[],requiresReview:true,serviceStatements:[{start:'2001-01-01',end:'2020-12-31',years:Math.floor(total/365),days:total%365}]};
 const result=blockedYearProbe(reviewRegistry(layout,'2026-12-01'));
 assert.equal(result.preparedRowsMeetHalfCoverage,true);assert.equal(result.preparationStatus,'unavailable');
 assert.ok(result.years.some(y=>y.year===2001&&y.insuranceCalendarCoverage[0]==='none'));
 const short=blockedYearProbe(reviewRegistry({...layout,earnings:earnings.slice(-3)},'2026-12-01'));
 assert.equal(short.preparedRowsMeetHalfCoverage,false);
 const invalid=blockedYearProbe(reviewRegistry({...layout,issues:[{page:1,code:'invalid-row'}]},'2026-12-01'));
 assert.equal(invalid.preparedRowsMeetHalfCoverage,null);
});


test('EKHO ratio probe exposes only arithmetic categories and preserves blockers',()=>{
 for(const year of [2011,2015,2020,2021,2022]) {
  const start=`${year}-01-01`,end=`${year}-12-31`,span=(Date.parse(end)-Date.parse(start))/86400000+1;
  const insurance=[{...i,start,end,category:'employee',benefitKind:undefined,recognisedDays:span}];
  const regular={...e,start,end,category:'employee',benefitKind:undefined,regular:3200000,contributionBase:0};
  const ekho={...regular,category:'ekho',ekhoEvidence:true,regular:null,contributionBase:100019,paidPensionContribution:3901};
  const earnings=[regular,ekho,{...ekho,serial:2,paidPensionContribution:3900},{...ekho,serial:3,paidPensionContribution:3800},{...ekho,serial:4,paidPensionContribution:null},{...ekho,paidPensionContribution:15003},{...ekho,paidPensionContribution:15002}].map((r,index)=>({...r,serial:index+1}));
  const review=reviewRegistry({insurance,earnings,issues:[],requiresReview:true,serviceStatements:[{start,end,years:1,days:span-365}]},'2026-12-01');
  const result=blockedYearProbe(review),y=result.years.find(y=>y.year===year);
  assert.ok(y.issues.includes('ekho-unresolved'));
  assert.equal(result.preparationStatus,'unavailable');
  assert.deepEqual(y.earnings.map(r=>r.ekhoRatioCheck),year===2022?[undefined,...Array(6).fill('unavailable')]:[undefined,'rounded-match','within-one-forint','different','unavailable','different','different']);
  assert.deepEqual(y.earnings.map(r=>r.ekhoFullRateCheck),year===2022?[undefined,...Array(6).fill('unavailable')]:[undefined,'different','different','different','unavailable','rounded-match','within-one-forint']);
  for(const value of ['100019','3901','3900','3800','3200000','15003','15002'])assert.ok(!JSON.stringify(y).includes(value));
 }
});
