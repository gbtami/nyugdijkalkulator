import test from 'node:test';
import assert from 'node:assert/strict';
import {kataMonthlyReference,kataFullYearReference} from '../dist/pdf/kata-reference.js';

for(const [y,m,standard,higher] of [
 [2012,12,undefined,undefined],[2013,1,81300,undefined],[2013,12,81300,undefined],
 [2014,1,81300,136250],[2016,12,81300,136250],[2017,1,90000,150000],
 [2017,12,90000,150000],[2018,1,94400,158400],[2019,6,94400,158400],
 [2019,7,98100,164000],[2020,6,98100,164000],[2020,7,102000,170000],
 [2021,12,102000,170000],[2022,1,108000,179000],[2022,8,108000,179000],
 [2022,9,108000,undefined],[2026,12,108000,undefined],[2027,1,undefined,undefined],
 [2020,0,undefined,undefined],[2020,13,undefined,undefined],
])test(`KATA monthly reference ${y}/${m}`,()=>{
 assert.equal(kataMonthlyReference(y,m,'standard'),standard);assert.equal(kataMonthlyReference(y,m,'higher'),higher);
});
test('MÁK 2015 example 3: annual benefit base and proportional days',()=>{
 const t=kataFullYearReference(2015,'standard');assert.equal(t.gross,975600);assert.equal(t.minimumWageTotal,1260000);assert.equal(t.amountDays,283);assert.equal(t.insuredDays,365);
});
for(const [y,base,amount] of [[2013,975600,303],[2014,975600,293],[2017,1080000,258],[2018,1132800,250],[2019,1155000,236],[2020,1200600,228],[2022,1296000,198]])test(`MÁK full-year reference ${y}`,()=>{
 const t=kataFullYearReference(y,'standard');assert.equal(t.gross,base);assert.equal(t.amountDays,amount);
});
test('record the 2016 and 2021 discrepancies; do not fit the published day counts',()=>{
 assert.equal(kataFullYearReference(2016,'standard').amountDays,269);assert.equal(kataFullYearReference(2021,'standard').amountDays,224);
});
test('higher tier cannot be extrapolated across abolition',()=>{
 assert.equal(kataFullYearReference(2013,'higher'),undefined);assert.equal(kataFullYearReference(2022,'higher'),undefined);
 assert.equal(kataFullYearReference(2023,'higher'),undefined);assert.equal(kataFullYearReference(2019,'higher').amountDays,365);
});
