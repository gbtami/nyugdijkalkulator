import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { cases, formRows } from './oracle/cases.mjs';
import { calculatePension, pensionAmount } from '../dist/pension.js';
const byId=id=>cases.find(c=>c.id===id);
const run=id=>calculatePension(byId(id).input);
const ledger=JSON.parse(readFileSync(new URL('./oracle/observations.json',import.meta.url),'utf8'));

test('unique, form-representable synthetic cases and no silent supplementation',()=>{
  assert.equal(new Set(cases.map(c=>c.id)).size,cases.length);
  for(const c of cases){
    const r=calculatePension(c.input), rows=formRows(c);
    assert.ok(r.actualDays>=r.requiredDays,c.id);
    assert.equal(r.actualDays,r.days,c.id);
    assert.equal(r.final%5,0,c.id);
    assert.equal(c.input.amountServiceDays,c.input.serviceDays,c.id);
    assert.equal(c.input.delayDays,0,c.id);
    assert.equal(new Set(rows.map(r=>r.period)).size,rows.length,c.id);
    for(const field of ['days','regular','bonus','exempt']) assert.equal(rows.reduce((sum,r)=>sum+r[field],0),c.input.earnings.reduce((sum,r)=>sum+r[field],0),`${c.id}: ${field}`);
  }
});
test('service multiplier scenarios isolate the multiplier within each cohort',()=>{
  for(const [ids,percentages] of [[[15,19,20,25,26],[43,51,53,63,64]],[[36,37,40,41,49,50],[74,75.5,80,82,98,100]]]){
    const results=ids.map(y=>run(`service-${y}`));
    assert.deepEqual(results.map(r=>r.percent),percentages);
    assert.equal(new Set(results.map(r=>r.total)).size,1);
    assert.equal(new Set(results.map(r=>r.days)).size,1);
  }
});
test('low earnings scenarios exercise distinct minimum branches',()=>{
  assert.equal(run('minimum-partial').minimumEligible,false);
  assert.equal(run('minimum-full').base,28500);
  assert.equal(run('below-minimum').base,run('below-minimum').degressed);
  assert.ok(run('below-minimum').base<28500);
});
test('degression cases actually span all three bands',()=>{
  const a=run('degression-low'),b=run('degression-mid'),c=run('degression-high');
  assert.ok(a.monthly<372000); assert.ok(b.monthly>372000&&b.monthly<421000); assert.ok(c.monthly>421000);
});
test('rounding probe discriminates the known 8 HUF annual total difference',()=>{
  const c=byId('rounding-2001'), r=calculatePension(c.input);
  const alternative=pensionAmount(r.total+8,r.days,c.input.amountServiceDays,c.input.pensionType,0,c.input.serviceDays);
  assert.equal(r.final,172665); assert.equal(alternative.final,172670);
});
test('recorded observations are tied to the exact immutable synthetic input',()=>{
  for(const [id,o] of Object.entries(ledger.observations)){
    const c=byId(id);assert.ok(c,id);assert.equal(o.start,c.input.start);assert.equal(o.serviceYears,c.input.amountServiceDays/365);
    assert.deepEqual(o.rows,formRows(c));assert.ok(Number.isSafeInteger(o.amount)&&o.amount>0);assert.match(o.observedOn,/^2026-\d\d-\d\d$/);
  }
});
test('offline comparison reports every pending observation and never passes incomplete evidence',()=>{
  const p=spawnSync(process.execPath,['scripts/oracle.mjs','compare'],{encoding:'utf8'});
  const observations=Object.entries(ledger.observations);
  const differences=observations.filter(([id,o])=>run(id).final!==o.amount).length;
  assert.equal(p.status,differences?1:observations.length<cases.length?2:0,p.stderr);
  assert.match(p.stdout,new RegExp(`${differences} differed; ${cases.length-observations.length} pending`));
});
test('browser helper fills only a fresh, structurally matching synthetic form and does not submit',()=>{
  const p=spawnSync(process.execPath,['scripts/oracle.mjs','fill','split-1992'],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
  const trs=[];
  for(let y=1988;y<=2026;y++) for(const m of y===1992?['01','03']:['01']){
    const inputs=Array.from({length:y<=1990?4:3},()=>({type:'text',value:'',getClientRects:()=>[{}]}));
    trs.push({cells:[{textContent:`${y}.${m}.01 -`}],querySelectorAll:()=>inputs});
  }
  const ctx={location:{origin:'https://kalkulator.onyf.hu',pathname:'/kalkulacio.xhtml'},document:{querySelectorAll:()=>trs},confirm:()=>true,console:{info(){}}};
  vm.runInNewContext(p.stdout,ctx);
  assert.deepEqual(trs[4].querySelectorAll().map(i=>i.value),['70000','0','60']);
  assert.deepEqual(trs[5].querySelectorAll().map(i=>i.value),['350000','20000','306']);
  assert.throws(()=>vm.runInNewContext(p.stdout,ctx),/fresh, empty form/);
});


test('browser helper tolerates inactive omitted award-year fields but rejects nonempty data',()=>{
  const p=spawnSync(process.execPath,['scripts/oracle.mjs','fill','service-20'],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
  const trs=[];
  for(let y=1988;y<=2026;y++) for(const m of y===1992?['01','03']:['01']){
    const inputs=Array.from({length:y<=1990?4:3},()=>({type:'text',value:'',disabled:y===2026,getClientRects:()=>[{}]}));
    trs.push({cells:[{textContent:`${y}.${m}.01 -`}],querySelectorAll:()=>inputs});
  }
  const ctx={location:{origin:'https://kalkulator.onyf.hu',pathname:'/kalkulacio.xhtml'},document:{querySelectorAll:()=>trs},confirm:()=>true,console:{info(){}}};
  const last=trs.at(-1).querySelectorAll();
  last[0].value='123';
  assert.throws(()=>vm.runInNewContext(p.stdout,ctx),/fresh, empty form/);
  last[0].value='';
  vm.runInNewContext(p.stdout,ctx);
  assert.deepEqual(last.map(e=>e.value),['','','']);
  assert.deepEqual(trs.at(-2).querySelectorAll().map(e=>e.value),['3600000','0','365']);
});
