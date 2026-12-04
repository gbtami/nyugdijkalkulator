import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { get } from './pdf-estimate-fixtures.mjs';
import { discoveryCases, observeDiscovery } from './pdf-proposal-discovery-audit-fixtures.mjs';

// Frozen against the Phase 329 production tree. Do not regenerate to make
// a refactor pass: examine and explicitly document any intended differences.
const observations = JSON.parse(
    readFileSync(new URL('./fixtures/phase-330-proposal-discovery-observations.json', import.meta.url), 'utf8'),
);
for (const [name, make] of discoveryCases)
    test(`phase 330 discovery and consumer policy: ${name}`, () => {
        const r = get(make()),
            before = structuredClone(r);
        assert.deepEqual(observeDiscovery(r), observations[name]);
        assert.deepEqual(r, before, 'proposal discovery and consumers must not mutate evidence');
    });
test('phase 330 matrix covers every current conditional proposal family', () => {
    assert.deepEqual(
        Object.keys(observations),
        discoveryCases.map(([name]) => name),
    );
    assert.deepEqual([...new Set(Object.values(observations).flatMap((o) => o.discovered.map((p) => p.kind)))].sort(), [
        'absence',
        'cooperative',
        'efo',
        'ekho',
        'jenyi',
        'mandate',
        'missing',
        'mixed',
        'mixed1998',
        'monthly',
        'sequential',
        'wage',
    ]);
});
