import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {monetaryExtractionCases,monetaryFields} from './pdf-monetary-extraction-fixtures.mjs';
import {observeMonetaryExtraction} from './pdf-monetary-extraction-audit-observer.mjs';

// Preserve the frozen pre-fix observations as independent evidence. Clean
// controls and existing structural blockers retain exact parity; the formerly
// unflagged losses must now be blocked throughout the pipeline.
const observations=JSON.parse(readFileSync(new URL('./fixtures/phase-336-monetary-extraction-observations.json',import.meta.url),'utf8'));
for(const fixture of monetaryExtractionCases)test(`phase 337 monetary ownership: ${fixture.name}`,async()=>{
  const before=observations[fixture.name];
  const after=await observeMonetaryExtraction(fixture);
  if(before.classification!=='unflagged-loss'){
    assert.deepEqual(after,before);
    return;
  }
  assert.equal(after.classification,'structural-blocker');
  assert.deepEqual(after.layoutIssues,[{page:3,code:'unanchored-cell'}]);
  // This phase does not guess values or attempt to recover displaced cells.
  assert.deepEqual(after.differences,before.differences);
  assert.equal(after.preparation,'unavailable');
  assert.equal(after.simplified.status,'unavailable');
  assert.equal(after.comparison.status,'unavailable');
  assert.equal(after.accepted.status,'unavailable');
  assert.deepEqual(after.coverage,['unavailable','unavailable']);
  assert.deepEqual(after.amounts,[]);
  assert.deepEqual(after.acceptedAmounts,[]);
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

// A numeric group can start with punctuation, and a detached sign contains
// no digit at all. These are additional independent PDF fixtures, not a
// rewrite of the Phase 336 printed-data or observed-data oracles.
for(const {name,value,parts} of [
  {name:'detached thousands separator',value:500000,parts:[{text:'500',dx:-9,dy:0},{text:'.000',dx:9,dy:5}]},
  {name:'detached negative sign',value:-500000,parts:[{text:'-',dx:-16,dy:5},{text:'500000',dx:0,dy:0}]},
])test(`phase 337 blocks ${name} in an unruled financial cell`,async()=>{
  const after=await observeMonetaryExtraction({name,grid:'none',extra:[{field:'bonus',row:19,value,parts}]});
  assert.deepEqual(after.layoutIssues,[{page:3,code:'unanchored-cell'}]);
  assert.equal(after.classification,'structural-blocker');
  assert.equal(after.comparison.status,'unavailable');
  assert.deepEqual(after.amounts,[]);
});
