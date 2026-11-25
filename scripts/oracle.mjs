// Developer-only, offline comparison tooling. No network access or real data.
import { readFileSync, writeFileSync } from 'node:fs';
import { cases, formRows } from '../tests/oracle/cases.mjs';
import { calculatePension } from '../dist/pension.js';
const file = new URL('../tests/oracle/observations.json', import.meta.url);
const ledger = JSON.parse(readFileSync(file, 'utf8'));
const [command='list', id, value, observedOn] = process.argv.slice(2);
const get = id => { const c=cases.find(c=>c.id===id); if(!c) throw new Error(`Unknown synthetic case: ${id}`); return c; };
const years = c => c.input.amountServiceDays / 365;
const result = c => calculatePension(c.input);
// This function is printed as a snippet; never executed by Node or shipped in dist.
// Do not submit forms automatically; the developer must review and press Számol.
function fillSynthetic(rows) {
  if(location.origin !== 'https://kalkulator.onyf.hu' || location.pathname !== '/kalkulacio.xhtml') throw Error('Open the official calculator first');
  const fields = new Map();
  const requested = new Set(rows.map(r=>r.period));
  const seen = new Set();
  for(const tr of document.querySelectorAll('tr')) {
    const label = tr.cells[0]?.textContent.trim().match(/^(\d{4})\.(\d{2})\.(\d{2})/);
    if(!label) continue;
    const key = `${label[1]}-${label[2]}-${label[3]}`;
    const inputs = [...tr.querySelectorAll('input')].filter(e=>['text','number','tel'].includes(e.type) && !e.disabled && !e.readOnly && e.getClientRects().length);
    if(seen.has(key)) throw Error(`Duplicate period ${key}; use manual entry instead`);
    seen.add(key);
    // Check omitted periods too, but do not require them to have editable fields.
    const allInputs = [...tr.querySelectorAll('input')].filter(e=>['text','number','tel'].includes(e.type));
    if(allInputs.some(e=>e.value.trim() && !/^0+$/.test(e.value.trim()))) throw Error('Reload a fresh, empty form; never overwrite existing entries');
    if(!requested.has(key)) continue;
    if(inputs.length !== (+label[1]<=1990?4:3)) throw Error(`Unexpected fields for ${key}: found ${inputs.length} editable fields; set commencement date first or use manual entry`);
    fields.set(key,inputs);
  }
  if(seen.size !== 40 || rows.some(r=>!fields.has(r.period))) throw Error('Unexpected official form layout; use manual entry instead');
  if(!confirm('Fill fictitious test values only? Review all fields before submitting.')) return;
  for(const r of rows) {
    const inputs=fields.get(r.period);
    const values=inputs.length===4?[r.regular,r.bonus,r.exempt,r.days]:[r.regular,r.bonus,r.days];
    for(let i=0;i<inputs.length;i++) inputs[i].value=String(values[i]);
  }
  console.info('Synthetic earnings filled. Check all values, set the date and service years manually, then press Számol yourself.');
}
function inspectPage() {
  if(location.origin !== 'https://kalkulator.onyf.hu') throw Error('Open the official calculator first');
  // Only structural evidence. Do not return field values, cookies or view-state tokens.
  return {scripts:[...document.scripts].filter(s=>s.src).map(s=>{const u=new URL(s.src); return u.origin+u.pathname;}),
    forms:[...document.forms].map(f=>({method:f.method,action:new URL(f.action).pathname,
      facesViewState:!!f.querySelector('input[name="javax.faces.ViewState"],input[name="jakarta.faces.ViewState"]')})),
    primeFaces:typeof window.PrimeFaces !== 'undefined',
    currentYearRows:[...document.querySelectorAll('tr')].filter(tr=>/^2026\./.test(tr.cells[0]?.textContent.trim()??'')).map(tr=>({period:tr.cells[0].textContent.trim(),
      inputs:[...tr.querySelectorAll('input')].map(e=>({type:e.type,disabled:e.disabled,readOnly:e.readOnly,visible:!!e.getClientRects().length}))})),
    buttons:[...document.querySelectorAll('button,input[type="submit"]')].filter(b=>/számol/i.test(b.textContent||b.value||'')).map(b=>({type:b.type,handler:(b.getAttribute('onclick')||'').includes('PrimeFaces')?'PrimeFaces':(b.getAttribute('onclick')?'other':'none')}))};
}
switch(command) {
  case 'list':
    console.table(cases.map(c=>({id:c.id,years:years(c),purpose:c.purpose,official:ledger.observations[c.id]?.amount??'pending'}))); break;
  case 'show': {
    const c=get(id); console.log(`${c.id}: ${c.purpose}\nStart: ${c.input.start}; service years: ${years(c)}; omitted rows blank (no earnings).`);
    console.table(formRows(c)); break;
  }
  case 'fill': {const c=get(id); console.log(`(${fillSynthetic.toString()})(${JSON.stringify(formRows(c))})`); break;}
  case 'inspect': console.log(`(${inspectPage.toString()})()`); break;
  case 'record': {
    const c=get(id); const amount=Number(value);
    if(!/^\d+$/.test(value??'')||!Number.isSafeInteger(amount)||amount<=0) throw Error('Enter the observed monthly HUF amount as digits only');
    if(!/^2026-\d\d-\d\d$/.test(observedOn??'')||!Number.isFinite(Date.parse(observedOn))||new Date(observedOn).toISOString().slice(0,10)!==observedOn) throw Error('Provide actual observation date (YYYY-MM-DD, 2026)');
    if(ledger.observations[id]) throw Error('Observation already exists; preserve evidence and edit the ledger explicitly if correcting an error');
    ledger.observations[id]={amount,observedOn,start:c.input.start,serviceYears:years(c),rows:formRows(c)};
    writeFileSync(file,JSON.stringify(ledger,null,2)+'\n'); console.log(`Recorded ${id}: ${amount} HUF (user-observed, not automatically verified)`); break;
  }
  case 'compare': {
    const comparison=cases.map(c=>{const r=result(c),o=ledger.observations[c.id];
      if(o&&(o.start!==c.input.start||o.serviceYears!==years(c)||JSON.stringify(o.rows)!==JSON.stringify(formRows(c)))) throw Error(`Stale observation for ${c.id}; review input changes`);
      return {id:c.id,monthly:r.monthly,local:r.final,official:o?.amount??'pending',delta:o?r.final-o.amount:'—',status:o?(r.final===o.amount?'MATCH':'DIFF'):'PENDING'};});
    console.table(comparison);
    const matched=comparison.filter(x=>x.status==='MATCH').length, diff=comparison.filter(x=>x.status==='DIFF').length;
    console.log(`${matched} matched; ${diff} differed; ${comparison.length-matched-diff} pending. Pending is not a pass.`);
    if(diff) process.exitCode=1; else if(matched!==comparison.length) process.exitCode=2; break;
  }
  default: throw Error('Use list, show ID, fill ID, inspect, record ID HUF YYYY-MM-DD, or compare');
}
