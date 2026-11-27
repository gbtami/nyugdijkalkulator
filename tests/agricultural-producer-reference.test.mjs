import test from 'node:test';
import assert from 'node:assert/strict';
import {agriculturalProducerServiceReference as reference} from '../dist/pdf/agricultural-producer-reference.js';

for(const [base,amount] of [[894000,183],[1788000,365],[2000000,365],[1,1]])test(`2019 confirmed agricultural base ${base}`,()=>{
 const t=reference('2019-01-01','2019-12-31',base,365);
 assert.equal(t.minimumWageTotal,1788000);assert.equal(t.insuredDays,365);assert.equal(t.amountDays,amount);
});
test('2008 leap-year boundary accepts a confirmed half-minimum base',()=>{
 const t=reference('2008-01-01','2008-12-31',414000,366);assert.equal(t.minimumWageTotal,828000);assert.equal(t.amountDays,183);
});
test('partial month uses the existing daily reference',()=>{
 const t=reference('2019-02-01','2019-02-10',25000,10);assert.equal(t.amountDays,6);assert.equal(t.insuredDays,10);
});
for(const [a,b,g,d] of [
 ['2007-01-01','2007-12-31',400000,365],['2020-01-01','2020-12-31',1000000,366],['2027-01-01','2027-12-31',1000000,365],
 ['2019-01-01','2020-01-01',894000,366],['2019-02-30','2019-03-10',20000,10],['2019-01-01','2019-12-31',894000,364],
 ['2019-01-01','2019-12-31',0,365],['2019-01-01','2019-12-31',-1,365],['2019-01-01','2019-12-31',1.5,365],
])test(`reject unsupported agricultural reference ${a} ${b} ${g} ${d}`,()=>assert.equal(reference(a,b,g,d),undefined));
