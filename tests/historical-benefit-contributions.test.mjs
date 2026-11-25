import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalBenefitContribution} from '../dist/historical-benefit-contributions.js';
import {netIsolatedBenefit} from '../dist/benefit-netting.js';
const input=(kind,year,overrides={})=>({kind,paymentFrom:`${year}-01-01`,paymentTo:`${year}-12-31`,gross:123400,regimeConfirmed:true,...overrides});
for(const [year,rate] of [[1998,7],[1999,8],[2000,8]]) {
  for(const kind of ['gyes','gyet','unemploymentAllowance']) test(`${kind} ${year} contribution stage`,()=>{
    const r=historicalBenefitContribution(input(kind,year));
    assert.equal(r.pensionContributionRate,rate);
    assert.equal(r.pensionContribution,year===1998?8638:9872);
    assert.equal(r.afterContributions+r.pensionContribution,123400);
    assert.equal('net' in r,false);
  });
}
test('2000 GYED reinstatement; do not infer a 1998/99 rule',()=>{
  assert.equal(historicalBenefitContribution(input('gyed',2000)).pensionContributionRate,8);
  for(const year of [1998,1999]) assert.throws(()=>historicalBenefitContribution(input('gyed',year)),RangeError);
});
test('1992 unemployment contribution only from March 1',()=>{
  const r=historicalBenefitContribution(input('unemploymentAllowance',1992,{paymentFrom:'1992-03-01'}));
  assert.equal(r.pensionContribution,7404); assert.equal(r.afterContributions,115996);
  for(const date of ['1992-02-29','1992-01-01']) assert.throws(()=>historicalBenefitContribution(input('unemploymentAllowance',1992,{paymentFrom:date})),RangeError);
});
test('1996 amended GYES regime starts April 15; 1997 remains explicit',()=>{
  assert.equal(historicalBenefitContribution(input('gyes',1996,{paymentFrom:'1996-04-15'})).pensionContributionRate,6);
  assert.equal(historicalBenefitContribution(input('gyes',1997)).pensionContributionRate,6);
  assert.throws(()=>historicalBenefitContribution(input('gyes',1996,{paymentFrom:'1996-04-14'})),RangeError);
});
test('historical contribution support does not imply netting support',()=>{
  for(const year of [1992,1996,1997,1998,1999,2000]) assert.throws(()=>netIsolatedBenefit({kind:'gyes',year,gross:123400,days:100,isolatedConfirmed:true}),RangeError);
});
test('unknown regimes, invalid dates, mixed years and unverified amounts fail closed',()=>{
  for(const value of [input('gyes',1999,{regimeConfirmed:false}),input('gyes',1999,{paymentFrom:'1999-02-29'}),input('gyes',1999,{paymentFrom:'1999-12-31',paymentTo:'1999-12-30'}),input('gyes',1999,{paymentTo:'2000-01-01'}),input('gyes',2001),input('unemploymentAllowance',1991),input('gyet',1997),input('jobseekerAllowance',1999),input('gyes',1999,{gross:0}),input('gyes',1999,{gross:1.5}),input('gyes',1999,{gross:NaN})]) assert.throws(()=>historicalBenefitContribution(value),RangeError);
});
