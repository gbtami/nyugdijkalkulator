import {availableDays, calculateForm, demoFields, emptyRows, FormError, parseInteger, type FormFields, type RowFields} from './form-data.js';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing UI element: ${id}`);
  return el as T;
}
const input = (id: string) => byId<HTMLInputElement>(id);
const form = byId<HTMLFormElement>('calculator');
const rows = byId<HTMLTableSectionElement>('rows');
const result = byId('result');
const error = byId('error');
const status = byId('status');
const number = new Intl.NumberFormat('hu-HU');
const decimal = new Intl.NumberFormat('hu-HU', {maximumFractionDigits: 3});
const money = (n: number) => `${number.format(n)} Ft`;
const moneyDecimal = (n: number) => `${new Intl.NumberFormat('hu-HU', {maximumFractionDigits: 2}).format(n)} Ft`;
const keys = ['regular', 'bonus', 'exempt', 'days'] as const;
const labels = {regular: 'kereset jutalom nélkül, forint', bonus: 'jutalom, forint', exempt: 'adómentes járulékköteles kereset, forint', days: 'osztónapok'};
function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = ''): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function buildRows() {
  for (const {year} of emptyRows()) {
    const tr = make('tr');
    const heading = make('th', String(year)); heading.scope = 'row'; tr.append(heading);
    if (year === 1992 || year === 1993) {
      const label = make('label'); label.className = 'cap-check';
      const box = make('input'); box.type = 'checkbox'; box.id = `cap-${year}`; box.setAttribute('aria-label', `${year}: felsőhatár szerint ellenőrzött összegek`);
      label.append(box, 'Plafon ellenőrizve'); heading.append(label);
    }
    for (const key of keys) {
      const cell = make('td'); tr.append(cell);
      if (key === 'exempt' && year > 1990) {
        const dash = make('span', '—'); dash.className = 'dash'; dash.setAttribute('aria-label', 'Nem alkalmazható'); cell.append(dash); continue;
      }
      const field = make('input'); field.type = 'text'; field.inputMode = 'numeric'; field.id = `${key}-${year}`; field.maxLength = key === 'days' ? 3 : 17; field.placeholder = '0'; field.setAttribute('aria-label', `${year}: ${labels[key]}`); field.spellcheck = false; cell.append(field);
      if (key === 'days') {
        cell.className = 'day-cell'; const hint = make('small'); hint.id = `limit-${year}`; cell.append(hint); field.setAttribute('aria-describedby', hint.id);
      }
    }
    rows.append(tr);
  }
}
function readRows(): RowFields[] {
  return emptyRows().map(r => ({year: r.year, regular: input(`regular-${r.year}`).value, bonus: input(`bonus-${r.year}`).value,
    exempt: r.year <= 1990 ? input(`exempt-${r.year}`).value : '', days: input(`days-${r.year}`).value,
    capConfirmed: (r.year === 1992 || r.year === 1993) && input(`cap-${r.year}`).checked}));
}
function readFields(): FormFields {
  return {start: input('start').value, years: input('years').value, days: input('days').value, reduced: input('reduced').checked,
    amountYears: input('amount-years').value, amountDays: input('amount-days').value, rows: readRows(), confirmed: input('confirmed').checked};
}
function syncFields() {
  const reduced = input('reduced').checked;
  const advanced = byId<HTMLFieldSetElement>('amount-fields'); advanced.hidden = !reduced; advanced.disabled = !reduced;
  let total = 0, invalid = false;
  for (const r of readRows()) {
    const max = availableDays(r.year, input('start').value);
    byId(`limit-${r.year}`).textContent = `max. ${max} nap`;
    try { total += parseInteger(r.days, '', '', 0, max, true); } catch { invalid = true; }
  }
  byId('day-summary').textContent = invalid ? 'Az osztónapok között hibás érték van.' : `Megadott osztónapok: ${number.format(total)}`;
}
function clearResult() {
  result.hidden = true;
  for (const id of ['pension', 'result-context', 'breakdown', 'annual']) byId(id).replaceChildren();
  byId<HTMLDetailsElement>('annual-details').open = false;
}
function clearError() {
  error.hidden = true; error.textContent = '';
  for (const el of form.querySelectorAll('[aria-invalid]')) { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-errormessage'); }
}
function writeFields(fields: FormFields) {
  input('start').value = fields.start; input('years').value = fields.years; input('days').value = fields.days;
  input('reduced').checked = fields.reduced; input('amount-years').value = fields.amountYears; input('amount-days').value = fields.amountDays;
  input('confirmed').checked = fields.confirmed;
  for (const r of fields.rows) {
    for (const key of keys) if (key !== 'exempt' || r.year <= 1990) input(`${key}-${r.year}`).value = r[key];
    if (r.year === 1992 || r.year === 1993) input(`cap-${r.year}`).checked = r.capConfirmed;
  }
  clearResult(); clearError(); syncFields();
  byId('earnings').scrollTo(0, 0);
}
function showResult(calc: ReturnType<typeof calculateForm>, fields: FormFields) {
  byId('pension').textContent = money(calc.final);
  byId('result-context').textContent = `${fields.start.replaceAll('-', '. ')}. · ${Number(fields.years) >= 20 ? 'Teljes nyugdíj' : 'Résznyugdíj'} (a megadott szolgálati idő alapján)`;
  const items: [string, string][] = [
    ['Minimálisan szükséges osztónapok', number.format(calc.requiredDays)], ['Figyelembe vett osztónapok', number.format(calc.days)],
    ['Összes valorizált nettó kereset', money(calc.total)], ['Napi átlagkereset', moneyDecimal(calc.daily)], ['Havi átlagkereset', money(calc.monthly)],
    ['Degresszió utáni havi átlag', money(calc.degressed)], ['Összeghez figyelembe vett teljes évek', number.format(calc.serviceYears)],
    ['Szolgálati idő szerinti szorzó', `${decimal.format(calc.percent)}%`], ['Szorzó alkalmazása után', moneyDecimal(calc.scaled)],
    ['Minimumszabály alkalmazható', calc.minimumEligible ? 'Igen' : 'Nem'], ['Minimumszabály utáni, kerekített alap', money(calc.base)], ['Felfelé kerekítés 5 Ft-ra', money(calc.final)],
  ];
  const dl = byId('breakdown');
  for (const [label, value] of items) dl.append(make('dt', label), make('dd', value));
  const annual = byId('annual');
  for (const r of calc.annual) {
    const tr = make('tr'); const th = make('th', String(r.year)); th.scope = 'row'; tr.append(th);
    const values = [r.days, r.eligibleGross, r.regularAfterContributions + r.bonusAfterContributions + r.exemptAfterContributions, r.tax, r.net];
    for (const v of values) tr.append(make('td', number.format(v)));
    tr.append(make('td', decimal.format(r.factorThousandths / 1000)), make('td', number.format(r.valorised))); annual.append(tr);
  }
  result.hidden = false;
  status.textContent = 'A tesztszámítás elkészült.';
  byId('result-title').focus();
}
buildRows(); syncFields();
form.addEventListener('input', event => {
  clearResult(); clearError(); status.textContent = '';
  if (event.target !== input('confirmed')) input('confirmed').checked = false;
  syncFields();
});
form.addEventListener('submit', event => {
  event.preventDefault(); clearError(); clearResult(); status.textContent = '';
  try { const fields = readFields(); showResult(calculateForm(fields), fields); }
  catch (e) {
    // Do not expose raw engine errors, values or stack traces in the UI or console.
    error.textContent = e instanceof FormError ? e.message : 'A megadott adatokkal a számítás nem végezhető el. Ellenőrizze a kereseteket, a történeti felsőhatárokat és az előnézet korlátait.';
    error.hidden = false;
    const target = e instanceof FormError ? document.getElementById(e.field) : null;
    if (target) { target.setAttribute('aria-invalid', 'true'); target.setAttribute('aria-errormessage', 'error'); target.focus(); }
    else { error.tabIndex = -1; error.focus(); }
  }
});
byId('demo').addEventListener('click', () => {
  if (readRows().some(r => keys.some(k => r[k].trim()) || r.capConfirmed) || input('years').value || input('amount-years').value || input('days').value || input('amount-days').value) {
    if (!window.confirm('A mintaadatok felülírják a jelenlegi adatokat. Folytatja?')) return;
  }
  writeFields(demoFields()); status.textContent = 'A kitalált mintaadatok betöltve. Erősítse meg a feltételeket, majd indítsa el a számítást.';
  const region = byId('earnings');
  const firstDemoRow = byId('regular-2006').closest('tr')!;
  region.scrollTop = Math.max(0, firstDemoRow.getBoundingClientRect().top - region.getBoundingClientRect().top - region.querySelector('thead')!.getBoundingClientRect().height);
});
byId('clear').addEventListener('click', () => {
  writeFields({start: '', years: '', days: '', reduced: false, amountYears: '', amountDays: '', rows: emptyRows(), confirmed: false});
  status.textContent = 'A megadott adatok és az eredmény törölve.'; input('start').focus();
});
// Disabled in static HTML until all event listeners are installed.
for (const id of ['demo', 'clear', 'calculate']) byId<HTMLButtonElement>(id).disabled = false;
