// Developer-only, offline comparison tooling. No network access or real data.
import { readFileSync, writeFileSync } from 'node:fs';
import { cases, formRows, periodEnd, officialMinimumDays, serviceYears } from '../tests/oracle/cases.mjs';
import { calculatePension } from '../dist/pension.js';
const file = new URL('../tests/oracle/observations.json', import.meta.url);
const ledger = JSON.parse(readFileSync(file, 'utf8'));
const [command='list', id, value, observedOn] = process.argv.slice(2);
const get = id => { const c=cases.find(c=>c.id===id); if(!c) throw new Error(`Unknown synthetic case: ${id}`); return c; };
const years = serviceYears;
const requireOfficial = c => { if(c.localOnly) throw Error(`Local-only case: ${c.localOnly}`); };
const officialCases = cases.filter(c=>!c.localOnly);
const result = c => calculatePension(c.input);
// This function is printed as a snippet; never executed by Node or shipped in dist.
// Do not submit forms automatically; the developer must review and press Számol.
function fillSynthetic(rows, endDate, years) {
  if(location.origin !== 'https://kalkulator.onyf.hu' || location.pathname !== '/kalkulacio.xhtml') throw Error('Open the official calculator first');
  const fields = new Map();
  const requested = new Set(rows.map(r=>r.period));
  const seen = new Set();
  let dateInput;
  for(const tr of document.querySelectorAll('tr')) {
    const label = tr.cells[0]?.textContent.trim().match(/^(\d{4})\.(\d{2})\.(\d{2})/);
    if(!label) continue;
    const key = `${label[1]}-${label[2]}-${label[3]}`;
    if(seen.has(key)) throw Error(`Duplicate period ${key}; use manual entry instead`);
    seen.add(key);
    // The final year's end-date input lives in the first (period) cell, not
    // an earnings cell. Never read it as earnings or overwrite a nonempty date.
    if(tr.cells.length!==6) throw Error(`Unexpected columns for ${key}; use manual entry instead`);
    const numeric = cell => [...cell.querySelectorAll('input')].filter(e=>['text','number','tel'].includes(e.type));
    const columns = [1,2,3,4].map(i=>numeric(tr.cells[i]));
    if(columns.flat().some(e=>e.value.trim() && !/^0+$/.test(e.value.trim()))) throw Error('Reload a fresh, empty form; never overwrite existing entries');
    if(key==='2026-01-01') {
      const dateInputs=[...tr.cells[0].querySelectorAll('input')].filter(e=>['text','date'].includes(e.type) && e.getClientRects().length);
      if(dateInputs.length!==1) throw Error('Unexpected 2026 date field; use manual entry instead');
      dateInput=dateInputs[0];
      const date=dateInput.value.trim();
      if(date && date.replaceAll('.','-').replace(/-$/,'')!==endDate) throw Error(`Set the 2026 period end date to ${endDate} or clear it first`);
    }
    if(!requested.has(key)) continue;
    const editable = col => col.filter(e=>!e.disabled && !e.readOnly && e.getClientRects().length);
    const groups=columns.map(editable);
    const expected=[1,1,+label[1]<=1990?1:0,1];
    if(groups.some((group,i)=>group.length!==expected[i])) throw Error(`Unexpected earnings fields for ${key}; use manual entry instead`);
    const inputs=groups.flat();
    fields.set(key,inputs);
  }
  if(!dateInput || seen.size !== 40 || rows.some(r=>!fields.has(r.period))) throw Error('Unexpected official form layout; use manual entry instead');
  if(!confirm('Fill fictitious test values only? Review all fields before submitting.')) return;
  for(const r of rows) {
    const inputs=fields.get(r.period);
    const values=inputs.length===4?[r.regular,r.bonus,r.exempt,r.days]:[r.regular,r.bonus,r.days];
    for(let i=0;i<inputs.length;i++) inputs[i].value=String(values[i]);
  }
  // Set only a blank, editable date input. Like the earnings fields, this
  // sets the DOM value without invoking widget callbacks or submitting.
  // A read-only calendar or unexpected format remains a manual step.
  if(!dateInput.value.trim() && !dateInput.disabled && !dateInput.readOnly) {
    dateInput.value=dateInput.type==='date'?endDate:endDate.replaceAll('-','.');
  }
  const dateReady=dateInput.value.trim().replaceAll('.','-').replace(/-$/,'')===endDate;
  // Identify the service selector by its complete numeric label range, not
  // by a generated JSF component ID. Never write to a hidden select directly.
  let selected = false;
  try {
    const menus = [...document.querySelectorAll('select')].filter(menu => {
      const labels = [...menu.options].map(o=>o.textContent.trim());
      return !menu.disabled && !menu.multiple &&
        Array.from({length:35},(_,i)=>String(i+15)).every(label=>labels.includes(label));
    });
    if(menus.length===1) {
      const menu=menus[0];
      const options=[...menu.options].filter(o=>!o.disabled &&
        (years===50 ? /^50(?:\s*(?:\+|.*több))?$/i.test(o.textContent.trim()) : o.textContent.trim()===String(years)));
      const root=menu.closest('.ui-selectonemenu');
      if(root && options.length===1) {
        const widgets=Object.values(window.PrimeFaces?.widgets??{}).filter(w=>w?.id===root.id && w.input?.[0]===menu && typeof w.selectValue==='function');
        // Avoid invoking a known AJAX behavior; leave such a menu manual.
        if(widgets.length===1 && !Object.keys(widgets[0].cfg?.behaviors??{}).length && !menu.getAttribute('onchange')) {
          widgets[0].selectValue(options[0].value);
          selected=menu.value===options[0].value && root.querySelector('.ui-selectonemenu-label')?.textContent.trim()===options[0].textContent.trim();
        }
      }
    }
  } catch { /* Unknown widget version: retain manual fallback. */ }
  console.info(`Synthetic earnings filled. ${selected ? `Service years selected: ${years}.` : `Set service years manually to ${years}.`} ${dateReady ? `Period end date filled or already correct: ${endDate.replaceAll('-','.')}.` : `Set the 2026 period end date manually to ${endDate.replaceAll('-','.')}.`} Verify all fields, then press Számol yourself.`);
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
    console.table(cases.map(c=>({id:c.id,years:years(c),purpose:c.purpose,official:c.localOnly?'local only':ledger.observations[c.id]?.amount??'pending'}))); break;
  case 'show': {
    const c=get(id); console.log(`${c.id}: ${c.purpose}\nPension start: ${c.input.start}; official period end: ${periodEnd(c).replaceAll('-','.')}; service years: ${years(c)}; omitted rows blank (no earnings).\nDivisor days: ${result(c).actualDays}; official coverage minimum: ${officialMinimumDays(c)}.${c.localOnly?`\nLOCAL ONLY: ${c.localOnly}`:''}`);
    console.table(formRows(c)); break;
  }
  case 'fill': {const c=get(id); requireOfficial(c); console.log(`(${fillSynthetic.toString()})(${JSON.stringify(formRows(c))}, ${JSON.stringify(periodEnd(c))}, ${years(c)})`); break;}
  case 'inspect': console.log(`(${inspectPage.toString()})()`); break;
  case 'record': {
    const c=get(id); requireOfficial(c); const amount=Number(value);
    if(!/^\d+$/.test(value??'')||!Number.isSafeInteger(amount)||amount<=0) throw Error('Enter the observed monthly HUF amount as digits only');
    if(!/^2026-\d\d-\d\d$/.test(observedOn??'')||!Number.isFinite(Date.parse(observedOn))||new Date(observedOn).toISOString().slice(0,10)!==observedOn) throw Error('Provide actual observation date (YYYY-MM-DD, 2026)');
    if(ledger.observations[id]) throw Error('Observation already exists; preserve evidence and edit the ledger explicitly if correcting an error');
    ledger.observations[id]={amount,observedOn,start:c.input.start,serviceYears:years(c),rows:formRows(c)};
    writeFileSync(file,JSON.stringify(ledger,null,2)+'\n'); console.log(`Recorded ${id}: ${amount} HUF (user-observed, not automatically verified)`); break;
  }
  case 'compare': {
    const comparison=officialCases.map(c=>{const r=result(c),o=ledger.observations[c.id];
      if(o&&(o.start!==c.input.start||o.serviceYears!==years(c)||JSON.stringify(o.rows)!==JSON.stringify(formRows(c)))) throw Error(`Stale observation for ${c.id}; review input changes`);
      return {id:c.id,monthly:r.monthly,local:r.final,official:o?.amount??'pending',delta:o?r.final-o.amount:'—',status:o?(r.final===o.amount?'MATCH':'DIFF'):'PENDING'};});
    console.table(comparison);
    const matched=comparison.filter(x=>x.status==='MATCH').length, diff=comparison.filter(x=>x.status==='DIFF').length;
    console.log(`${matched} matched; ${diff} differed; ${comparison.length-matched-diff} pending; ${cases.length-comparison.length} local only. Pending is not a pass.`);
    if(diff) process.exitCode=1; else if(matched!==comparison.length) process.exitCode=2; break;
  }
  default: throw Error('Use list, show ID, fill ID, inspect, record ID HUF YYYY-MM-DD, or compare');
}
