import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const devStart=html.indexOf('<details id="developer-tools"');
const devEnd=html.lastIndexOf('</details>',html.indexOf('<footer'));
const primary=html.slice(0,devStart);
const developer=html.slice(devStart,devEnd);

test('PDF workflow and its shared date precede collapsed developer tools',()=>{
  assert.ok(devStart>0&&devEnd>devStart);
  assert.match(developer,/^<details id="developer-tools" class="card developer-tools">/);
  for(const id of ['start','pdf-file','pdf-clear','pdf-status','pdf-estimate']){
    assert.ok(primary.includes(`id="${id}"`),id);
    assert.ok(!developer.includes(`id="${id}"`),id);
  }
  assert.doesNotMatch(primary,/<form\b/);
  assert.match(primary,/<div id="pdf-estimate" aria-live="polite" hidden>/);
});

test('manual review, editable form and result remain inside developer tools',()=>{
  for(const id of ['pdf-review','calculator','years','rows','confirmed','error','status','calculate','clear','result','favourable-demo']){
    assert.ok(developer.includes(`id="${id}"`),id);
    assert.ok(!primary.includes(`id="${id}"`),id);
  }
  assert.match(developer,/<button id="calculate" type="submit"[^>]*>Kézi tesztszámítás<\/button>/);
  assert.match(developer,/<section id="result"[^>]* hidden>/);
});

test('overview distinguishes private offline trials from public synthetic testing and retains 2026 date gate',()=>{
  assert.match(primary,/Csak tesztelésre!/);
  assert.match(primary,/Saját PDF-et csak magáncélú, helyi, internet nélküli kipróbáláskor/);
  assert.match(primary,/Nyilvános vagy megosztott teszteléskor: Kizárólag kitalált adatokat adjon meg/);
  assert.match(developer,/Kizárólag kitalált tesztadatokat adtam meg/);
  assert.match(primary,/id="start"[^>]*min="2026-01-01" max="2026-12-31"/);
  assert.match(primary,/Nyugdíjbiztosítási adatok betöltése/);
  assert.match(developer,/Szakértői nézet/);
});
