import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';
import {cases, formRows} from './oracle/cases.mjs';

function probe(id) {
  const p=spawnSync(process.execPath,['scripts/oracle-zero-days.mjs','fill',id],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
  // Capture the arguments without invoking browser code or contacting a site.
  const suffix=p.stdout.slice(p.stdout.lastIndexOf('})([')+2);
  return JSON.parse(JSON.stringify(vm.runInNewContext('((...args)=>args)'+suffix)));
}
test('zero-day research probes isolate award-year bonus and regular income from the known control',()=>{
  const base=formRows(cases.find(c=>c.id==='service-40'));
  for(const [id,regular,bonus] of [['award-bonus',0,1200000],['award-regular',1200000,0]]) {
    const [rows,date,years]=probe(id);
    assert.deepEqual(rows.slice(0,-1),base);
    assert.deepEqual(rows.at(-1),{period:'2026-01-01',days:0,regular,bonus,exempt:0});
    assert.equal(date,'2026-11-30'); assert.equal(years,40);
  }
});
test('prior-year control and bonus have identical earning days, service and date',()=>{
  const [control,date,years]=probe('prior-control');
  const [rows,date2,years2]=probe('prior-bonus');
  assert.deepEqual(rows.slice(0,-1),control);
  assert.deepEqual(rows.at(-1),{period:'2025-01-01',days:0,regular:0,bonus:1200000,exempt:0});
  assert.equal(date,date2); assert.equal(years,years2);
  assert.equal(control.reduce((s,r)=>s+r.days,0),7305);
  assert.equal(control.some(r=>r.period.startsWith('2025')),false);
});
test('research probes do not enter normal oracle cases or support recording an amount',()=>{
  assert.equal(cases.some(c=>['award-bonus','award-regular','prior-control','prior-bonus'].includes(c.id)),false);
  for(const args of [['fill','not-a-case'],['record','award-bonus','12345']]) {
    const p=spawnSync(process.execPath,['scripts/oracle-zero-days.mjs',...args],{encoding:'utf8'});
    assert.notEqual(p.status,0);
  }
});
