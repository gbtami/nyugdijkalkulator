import test from 'node:test';
import assert from 'node:assert/strict';
import {kataMonthlyReference,kataFullYearReference,kataFullYearBaselineNetting} from '../dist/pdf/kata-reference.js';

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

// Phase 96: MÁK-method arithmetic checkpoints, NOT independent observations.
for(const [year,tier,gross,after,tax,net,amount] of [
 [2013,'standard',975600,795114,127218,667896,303],
 [2015,'standard',975600,795114,127218,667896,283],
 [2016,'standard',975600,795114,119267,675847,269],
 [2019,'standard',1155000,941325,141199,800126,236],
 [2019,'higher',1934400,1576536,236480,1340056,365],
 [2020,'standard',1200600,978489,146773,831716,228],
 [2025,'standard',1296000,1056240,158436,897804,136],
 [2026,'standard',1296000,1056240,158436,897804,123],
])test(`KATA simplified netting reference ${year} ${tier}`,()=>{
 const {service,earnings:e}=kataFullYearBaselineNetting(year,tier);
 assert.equal(e.eligibleGross,gross);assert.equal(e.contributionRate,18.5);
 assert.equal(e.regularAfterContributions,after);assert.equal(e.taxBase,after);
 assert.equal(e.tax,tax);assert.equal(e.net,net);assert.equal(service.amountDays,amount);
 assert.equal(e.days,service.insuredDays);assert.equal(e.days,year%4===0?366:365);
});
for(const [year,tier] of [[2012,'standard'],[2013,'higher'],[2022,'higher'],[2023,'higher'],[2027,'standard'],[2020,'unknown'],[2019.5,'standard']])test(`KATA netting refuses ${year} ${tier}`,()=>{
 assert.equal(kataFullYearBaselineNetting(year,tier),undefined);
});
test('new-KATA 2025 simplified netting is sequential, not a single 33.5% gross deduction',()=>{
 const {earnings:e}=kataFullYearBaselineNetting(2025,'standard');
 assert.equal(e.net,12*74817);assert.notEqual(e.net,12*71820);
 assert.notEqual(e.net,12*82620); // hypothetical 10% contribution then 15% PIT
});
