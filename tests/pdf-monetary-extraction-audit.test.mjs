import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {monetaryExtractionCases,monetaryFields} from './pdf-monetary-extraction-fixtures.mjs';
import {observeMonetaryExtraction} from './pdf-monetary-extraction-audit-observer.mjs';

// Pre-fix observations, NOT desired behaviour. Keep this baseline immutable;
// Phase 337 should replace parity for the known defects with an explicit
// complete-ownership-or-structural-blocker contract. Preserve clean controls.
const observations=JSON.parse(readFileSync(new URL('./fixtures/phase-336-monetary-extraction-observations.json',import.meta.url),'utf8'));
for(const fixture of monetaryExtractionCases)test(`phase 336 pre-fix monetary extraction: ${fixture.name}`,async()=>{
  assert.deepEqual(await observeMonetaryExtraction(fixture),observations[fixture.name]);
});
test('phase 336 audit classification and financial column coverage',()=>{
  assert.deepEqual(Object.keys(observations),monetaryExtractionCases.map(f=>f.name));
  const all=Object.values(observations);
  assert.equal(all.length,38);
  assert.equal(all.filter(o=>o.classification==='complete').length,17);
  assert.equal(all.filter(o=>o.classification==='unflagged-loss').length,15);
  assert.equal(all.filter(o=>o.classification==='structural-blocker').length,6);
  assert.equal(all.filter(o=>o.classification==='unflagged-loss'&&o.comparison.status==='calculated').length,14);
  assert.deepEqual([...new Set(all.flatMap(o=>o.differences.map(d=>d.field)))].sort(),[...monetaryFields].sort());
});
test('phase 336 independently reproduces the legal review counterexample and partial fragment loss',()=>{
  const aligned=observations['unruled-aligned'],shifted=observations['unruled-plus-5'],split=observations['unruled-split-shifted'];
  assert.equal(aligned.simplified.final,275100);
  assert.equal(shifted.simplified.final,274490);
  assert.equal(aligned.simplified.final-shifted.simplified.final,610);
  assert.deepEqual(shifted.differences,[{year:2025,field:'bonus',printed:500000,extracted:null}]);
  assert.deepEqual(split.differences,[{year:2025,field:'bonus',printed:500000,extracted:500}]);
  assert.deepEqual(shifted.layoutIssues,[]);assert.deepEqual(split.layoutIssues,[]);
  assert.equal(observations['ruled-shifted'].comparison.status,'unavailable');
  assert.equal(observations['ruled-split-shifted'].comparison.status,'unavailable');
});
