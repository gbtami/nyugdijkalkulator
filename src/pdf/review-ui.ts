import { readPdfReview } from './browser-reader.js';
import type { RegistryReview, ReviewCode } from './annual-review.js';
import { validStart } from '../form-data.js';

const messages:Record<ReviewCode,string>={
  'layout-issues':'A dokumentum szerkezete nem ellenőrizhető teljesen.',
  'coverage-unconfirmed':'A dokumentum teljes időszaka nem azonosítható.',
  'outside-document':'A dokumentum nem fedi le ezt az évet.',
  'partial-document-year':'A dokumentum az évnek csak egy részét fedi le.',
  'no-earnings-record':'Nincs kereseti sor; ez nem igazolja a nulla keresetet.',
  'unrecognised-category':'A jogcím vagy a többsoros megnevezés kézi ellenőrzést igényel.',
  'conditional-benefit':'Csak kedvezőbb számítás esetén figyelembe vehető ellátás lehet.',
  'conditional-overlap':'Az ellátással átfedő kereset is külön vizsgálandó (Tny. 22. § (2) h) pont).',
  'contribution-base':'A járulékalapot képező összeg értelmezése szükséges.',
  'profit-share':'A részesedés besorolása szükséges.',
  'exempt-bonus':'Az adómentes jutalom besorolása szükséges.',
  'exempt-after-1990':'Az adómentes kereset történeti besorolása szükséges.',
  'missing-regular':'A kereset mező üres, kézi ellenőrzés szükséges.',
  'missing-earnings':'A biztosítási idő egy részéhez nem rendelhető igazolt kereset.',
  'unpaid-ambiguous':'A bér nélküli időszak adatai nem egyértelműek.',
  'unpaid-unmatched':'A bér nélküli időszak nem rendelhető egyetlen kereseti sorhoz.',
  'overlapping-earnings':'Átfedő kereseti időszakok, kézi egyeztetés szükséges.',
  'insurance-coverage':'A kereseti napok biztosítási fedezete nem igazolható.',
  'cross-year-record':'Évhatáron átnyúló sor, nem osztható fel automatikusan.',
  'after-start':'A kereseti sor a nyugdíj kezdőnapján vagy utána is tart.',
  'early-ceiling':'Az 1992–1993. évi felső határ külön ellenőrzendő.',
  'mixed-ceiling':'A járulékplafon és a hozzá tartozó napok ellenőrzendők.',
  'invalid-aggregate':'A javasolt éves összesítés nem érvényes.',
  'unconfirmed-service':'A teljes szolgálati idő nem azonosítható.',
  'service-mismatch':'A biztosítási sorok összege eltér a határozatban szereplő időtől.',
  'overlapping-insurance':'Átfedő biztosítási időszakok.',
  'service-after-start':'A határozat a nyugdíj kezdőnapjáig nem használható teljes egészében.',
};
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text=''):HTMLElementTagNameMap[K] {
  const node=document.createElement(tag);node.textContent=text;return node;
}
const number=new Intl.NumberFormat('hu-HU');

export function installPdfReview() {
  const file=document.querySelector<HTMLInputElement>('#pdf-file')!;
  const start=document.querySelector<HTMLInputElement>('#start')!;
  const status=document.querySelector<HTMLElement>('#pdf-status')!;
  const output=document.querySelector<HTMLElement>('#pdf-review')!;
  const clear=document.querySelector<HTMLButtonElement>('#pdf-clear')!;
  let current:AbortController|undefined;
  function reset() {
    current?.abort();current=undefined;file.value='';output.replaceChildren();output.hidden=true;status.textContent='';clear.disabled=true;
  }
  function render(review:RegistryReview) {
    const count=review.years.filter(y=>y.candidate!==null).length;
    output.replaceChildren(el('h3','Éves adatok ellenőrzése'),el('p',`${count} évhez készült javaslat, ${review.years.length-count} év kézi ellenőrzést igényel. Egyetlen mező sem került a kalkulátorba.`));
    if(review.coverage) output.append(el('p',`A határozatban talált időszak: ${review.coverage.start} – ${review.coverage.end}; jogosultsági szolgálati idő: ${review.coverage.years} év ${review.coverage.days} nap. A későbbi és az összeghez elismert idő külön ellenőrzendő.`));
    for(const code of review.serviceIssues) output.append(el('p',messages[code]));
    if(review.years.some(y=>y.conditionalSources.length)) output.append(el('p','Kedvezőbb számítás: az ellátások és az alattuk szerzett keresetek beszámítását együtt kell jogilag ellenőrizni. Az előnézet nem választ automatikusan, és nem törli a szolgálati időt.'));
    const wrapper=el('div');wrapper.className='table-wrap pdf-table';wrapper.tabIndex=0;wrapper.setAttribute('role','region');wrapper.setAttribute('aria-label','PDF éves adatok ellenőrzése');
    const table=el('table');const thead=el('thead'),tr=el('tr');
    for(const label of ['Év','Kereset (Ft)','Jutalom (Ft)','Adómentes (Ft)','Osztónap','Ellenőrzés']) {const th=el('th',label);th.scope='col';tr.append(th);}
    thead.append(tr);const body=el('tbody');
    for(const y of review.years) {
      const tr=el('tr'),th=el('th',String(y.year));th.scope='row';tr.append(th);
      const c=y.candidate;
      for(const value of c?[c.regular,c.bonus,c.exempt,c.days]:[null,null,null,null]) tr.append(el('td',value===null?'—':number.format(value)));
      const cell=el('td');cell.className=c?'pdf-candidate':'pdf-warning';
      cell.append(el('span',c?'Ellenőrizendő javaslat':y.issues.map(i=>messages[i]).join(' ')));
      if(y.sources.length) {const detail=el('small',`Forrás (oldal/sorszám): ${y.sources.map(s=>`${s.page}/${s.serial}`).join(', ')}`);cell.append(detail);}
      if(y.conditionalSources.length) cell.append(el('small',`Ellátásra utaló sorok (tábla, oldal/sorszám): ${y.conditionalSources.map(s=>`${s.table==='insurance'?'jogviszony':'jövedelem'} ${s.page}/${s.serial}`).join(', ')}`));
      tr.append(cell);body.append(tr);
    }
    table.append(thead,body);wrapper.append(table);output.append(wrapper);output.hidden=false;
  }
  file.addEventListener('change',async()=>{
    const selected=file.files?.[0];reset();if(!selected)return;
    if(!validStart(start.value)){status.textContent='Előbb adjon meg egy 2026. évi nyugdíjkezdő napot.';return;}
    const controller=new AbortController();current=controller;clear.disabled=false;status.textContent='A helyi PDF ellenőrzése folyamatban…';
    try {
      const review=await readPdfReview(selected,start.value,controller.signal);
      if(current!==controller)return;
      render(review);status.textContent='A szerkezeti ellenőrzés elkészült. Az eredmény nem nyugdíjszámítás.';
    } catch {
      if(current===controller) status.textContent='A PDF nem olvasható biztonságosan vagy nem támogatott. Próbálja meg egy másik kitalált tesztdokumentummal.';
    } finally {if(current===controller) current=undefined;}
  });
  clear.addEventListener('click',reset);
  start.addEventListener('input',reset);
  document.querySelector('#clear')!.addEventListener('click',reset);
  // The demo changes the commencement date programmatically.
  document.querySelector('#demo')!.addEventListener('click',reset);
  window.addEventListener('pagehide',reset);
  file.disabled=false;
}
