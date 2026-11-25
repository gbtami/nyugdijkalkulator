import test from 'node:test';
import assert from 'node:assert/strict';
import {availableDays, calculateForm, demoFields, emptyRows, FormError, parseInteger, toPensionInput} from '../dist/form-data.js';
import {calculatePension} from '../dist/pension.js';
import {cases} from './oracle/cases.mjs';

const demo = () => ({...demoFields(), confirmed: true});
function fromCase(c) {
  const x = c.input;
  return {start:x.start, years:String(Math.floor(x.serviceDays/365)), days:String(x.serviceDays%365), reduced:false, amountYears:'', amountDays:'', confirmed:true,
    rows:emptyRows().map(r=>{const e=x.earnings.find(e=>e.year===r.year); return e?{year:r.year,regular:String(e.regular),bonus:String(e.bonus),exempt:String(e.exempt),days:String(e.days),capConfirmed:e.capAlreadyApplied===true}:r;})};
}
const change = (fields, year, values) => ({...fields, rows:fields.rows.map(r=>r.year===year?{...r,...values}:r)});
function rejects(fields, id) { assert.throws(()=>calculateForm(fields), e=>e instanceof FormError&&e.field===id); }
test('demo matches verified service-40 amount, with no automatic confirmation',()=>{
  assert.equal(demoFields().confirmed,false);
  assert.equal(calculateForm(demo()).final,414320);
});
for (const c of cases) test(`form preserves ${c.id} input and result`,()=>{
  assert.deepEqual(toPensionInput(fromCase(c)),c.input);
  assert.equal(calculateForm(fromCase(c)).final,calculatePension(c.input).final);
});
test('calendar day limits use the commencement date exclusively',()=>{
  assert.equal(availableDays(2024,'2026-12-01'),366);
  assert.equal(availableDays(2026,'2026-01-01'),0);
  assert.equal(availableDays(2026,'2026-12-01'),334);
  assert.equal(availableDays(2026,'2026-02-29'),0);
  rejects({...demo(),start:'2027-01-01'},'start');
});
test('integer parsing allows grouped HUF, rejects decimal and exponent formats',()=>{
  for (const s of ['3600000','3 600 000','3\u00a0600\u00a0000','3\u202f600\u202f000']) assert.equal(parseInteger(s,'','x',0,1e12),3600000);
  for (const s of ['-1','1.5','1,5','1e3','1 00','Infinity','<script>','']) assert.throws(()=>parseInteger(s,'','x',0,1e12),FormError);
  assert.equal(parseInteger('','','x',0,1e12,true),0);
});
test('confirmation, empty data and half-coverage are explicitly required',()=>{
  rejects({...demo(),confirmed:false},'confirmed');
  rejects({...demo(),rows:emptyRows()},'regular-1988');
  rejects({...demo(),rows:demo().rows.filter(r=>r.year===2025)},'earnings');
});
test('rejects earnings without days, days without earnings and unavailable days',()=>{
  rejects(change(demo(),2006,{days:''}),'days-2006');
  rejects(change(demo(),2006,{regular:''}),'regular-2006');
  rejects(change(demo(),2026,{regular:'100000',days:'335'}),'days-2026');
  rejects(change(demo(),2024,{days:'367'}),'days-2024');
  rejects(change(demo(),2006,{exempt:'1'}),'exempt-2006');
});
test('early cap inputs require verified annual amounts',()=>{
  rejects(change(demo(),1992,{regular:'420000',days:'366'}),'cap-1992');
  assert.equal(toPensionInput(change(demo(),1992,{regular:'420000',days:'366',capConfirmed:true})).earnings[0].capAlreadyApplied,true);
});
test('separate amount-time must be valid and no longer than service time',()=>{
  const f={...demo(),reduced:true,amountYears:'19',amountDays:'364'};
  assert.equal(toPensionInput(f).amountServiceDays,19*365+364);
  assert.equal(calculateForm(f).minimumEligible,false);
  rejects({...f,amountYears:'41'},'amount-years');
  rejects({...f,amountYears:'14'},'amount-years');
  rejects({...demo(),days:'365'},'days');
});
