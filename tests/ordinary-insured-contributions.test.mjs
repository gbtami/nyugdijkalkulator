import test from 'node:test';
import assert from 'node:assert/strict';
import {ordinaryInsuredContribution} from '../dist/ordinary-insured-contributions.js';
import {netEarnings} from '../dist/net-earnings.js';
import {calculatePension} from '../dist/pension.js';
import {yearDays} from '../dist/historical.js';

// All amounts, intervals and combinations are invented; these are arithmetic
// regression tests, not official worked examples or evidence of legal parity.
const sole={kind:'primary-sole-proprietor',paymentFrom:'1995-05-01',paymentTo:'1995-08-31',gross:160000,regimeConfirmed:true};
const company={kind:'primary-company-member',paymentFrom:'1996-07-01',paymentTo:'1996-12-31',gross:200000,regimeConfirmed:true};
const row={year:1996,days:366,regular:180000,bonus:10000,exempt:0,capAlreadyApplied:true,ordinaryInsuredIncome:company};

test('primary sole proprietor 1995: personal contributions only',()=>{
 const r=ordinaryInsuredContribution(sole);assert.equal(r.rate,10);assert.equal(r.afterContributions,144000);assert.equal(r.contributions,16000);
});
test('primary company member 1996: personal contributions only',()=>{
 assert.equal(ordinaryInsuredContribution(company).afterContributions,180000);
});
test('documented interval boundaries are explicit, not extrapolated',()=>{
 assert.equal(ordinaryInsuredContribution({...sole,paymentFrom:'1995-04-01',paymentTo:'1995-12-31'}).rate,10);
 assert.equal(ordinaryInsuredContribution({...company,paymentFrom:'1996-01-01',paymentTo:'1996-12-31'}).rate,10);
 for(const x of [{...sole,paymentFrom:'1995-03-31'},{...sole,paymentTo:'1996-01-01'},{...company,paymentFrom:'1995-12-31'},{...company,paymentTo:'1997-01-01'},{...sole,kind:'mixed-insured'},{...sole,paymentFrom:'1995-02-30'},{...sole,paymentTo:'1995-04-01'},{...sole,gross:0},{...sole,gross:1.5},{...sole,regimeConfirmed:false}]) assert.throws(()=>ordinaryInsuredContribution(x));
});
test('different ordinary contribution regimes are combined before annual tax, not taxed separately',()=>{
 const r=netEarnings(row);
 assert.equal(r.eligibleGross,390000);
 assert.equal(r.regularAfterContributions,159300+180000);
 assert.equal(r.bonusAfterContributions,8850);
 assert.equal(r.annualised,348150);
 // 1996 annual progressive table: 150000*20% + 70000*25% + 128150*35%.
 assert.equal(r.tax,92353);assert.equal(r.net,255797);
 assert.equal(r.ordinaryInsuredContribution.rate,10);assert.equal(r.contributionRate,11.5);
});
test('isolated reviewed nonemployee gross can enter the ordinary pension pipeline',()=>{
 const isolated={year:1995,days:123,regular:0,bonus:0,exempt:0,capAlreadyApplied:true,ordinaryInsuredIncome:sole};
 const r=netEarnings(isolated);assert.equal(r.eligibleGross,160000);assert.equal(r.regularAfterContributions,144000);
 const common=Array.from({length:12},(_,i)=>({year:2013+i,days:yearDays(2013+i),regular:3600000,bonus:0,exempt:0}));
 const input={start:'2026-12-01',historyConfirmed:true,earnings:common,serviceDays:7300,amountServiceDays:7300,pensionType:'full',delayDays:0};
 const base=calculatePension(input),mixed=calculatePension({...input,earnings:[...common,isolated,row]});
 assert.equal(mixed.days,base.days+123+366);assert.equal(mixed.total,base.total+r.valorised+netEarnings(row).valorised);
});
test('combined cap, matching year and confirmation are required',()=>{
 for(const x of [{...row,capAlreadyApplied:false},{...row,ordinaryInsuredIncome:sole},{...row,regular:900000},{...row,days:1},{...row,ordinaryInsuredIncome:{...company,regimeConfirmed:false}},{...row,days:0}]) assert.throws(()=>netEarnings(x));
});
