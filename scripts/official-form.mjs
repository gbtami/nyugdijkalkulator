// This function is printed as a snippet; never executed by Node or shipped in dist.
// Do not submit forms automatically; the developer must review and press Számol.
export function fillOfficialForm(rows, endDate, years, privateInput=false) {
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
  if(!confirm(privateInput ? 'Fill your private earnings into this external site? The site may receive or retain these values. Continue only if you accept this. Review before submitting.' : 'Fill fictitious test values only? Review all fields before submitting.')) return;
  for(const r of rows) {
    const inputs=fields.get(r.period);
    const values=inputs.length===4?[r.regular,r.bonus,r.exempt,r.days]:[r.regular,r.bonus,r.days];
    for(let i=0;i<inputs.length;i++) inputs[i].value=String(values[i]);
  }
  // The live JSF calendar rejected a directly assigned text date even though
  // it looked correct. Do not guess its converter format or bypass the widget.
  // Leave the calendar to the user; preserve an already selected matching date.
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
    if(!privateInput && menus.length===1) {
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
  console.info(`${privateInput?'Private earnings':'Synthetic earnings'} filled. ${selected ? `Service years selected: ${years}.` : `Set service years manually to ${years}.`} ${dateReady ? `Period end date already selected: ${endDate.replaceAll('-','.')}.` : `Set the 2026 period end date manually to ${endDate.replaceAll('-','.')}.`} Verify all fields, then press Számol yourself.`);
}
