import test from 'node:test';
import assert from 'node:assert/strict';
import {calculatePension} from '../dist/pension.js';
import {benefitUpperBounds} from '../dist/benefit-upper-bound.js';
import {compareFavourable} from '../dist/favourable.js';

const common={start:'2026-12-01',historyConfirmed:true,serviceDays:7300,amountServiceDays:7300,pensionType:'full',delayDays:0,
 earnings:Array.from({length:11},(_,i)=>({year:2013+i,regular:3600000,bonus:0,exempt:0,days:365}))};
const base=calculatePension(common);
const low={year:2024,grossUpper:342000,additionalDays:366};
const high={year:2025,grossUpper:20000000,additionalDays:365};
test('isolated gross ceiling proves non-improvement even without any deduction',()=>{
 const result=benefitUpperBounds(base,[low]);
 assert.equal(result.all.status,'cannot-improve');assert.ok(result.all.monthlyUpper<base.monthly);
 const comparison=compareFavourable(common,{alternativesConfirmed:true,years:[{year:2024,included:{net:low.grossUpper,days:366},excluded:null}]});
 assert.equal(result.all.monthlyUpper,comparison.included.monthly);
 assert.notEqual(comparison.preferred,'included');
});
test('large gross remains inconclusive, missing gross prevents aggregate proof',()=>{
 const result=benefitUpperBounds(base,[low,high]);
 assert.equal(result.annual[0].bound.status,'cannot-improve');assert.equal(result.all.status,'inconclusive');
 const missing=benefitUpperBounds(base,[low,{...high,grossUpper:null}]);
 assert.equal(missing.annual[1].bound,null);assert.equal(missing.all,null);
});
test('mixed year bounds the entire annual gross and replaces excluded net',()=>{
 const row=base.annual.find(a=>a.year===2020);
 const mixed=benefitUpperBounds(base,[{year:2020,grossUpper:3700000,additionalDays:1}]);
 assert.equal(mixed.annual[0].bound.increment, mixed.annual[0].bound.valorisedUpper-row.valorised);
 assert.equal(mixed.all.status,'inconclusive');
});
test('exact rational comparison distinguishes rounded monthly ties',()=>{
 // A controlled arithmetic fixture with unity factor and exact baseline ratio.
 const b={...base,total:4000000,days:4000,actualDays:4000,monthly:30417};
 assert.equal(benefitUpperBounds(b,[{year:2025,grossUpper:1000,additionalDays:1}]).all.status,'cannot-improve');
 assert.equal(benefitUpperBounds(b,[{year:2025,grossUpper:1001,additionalDays:1}]).all.status,'inconclusive');
});
test('reject invalid, duplicate, incomplete coverage and impossible mixed inputs',()=>{
 for(const rows of [[low,low],[{...low,grossUpper:0}],[{...low,additionalDays:367}],[{year:2023,grossUpper:1,additionalDays:1}]])assert.throws(()=>benefitUpperBounds(base,rows),RangeError);
 assert.throws(()=>benefitUpperBounds({...base,actualDays:base.days-1},[low]),RangeError);
});
