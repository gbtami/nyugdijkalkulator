import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { get } from './pdf-estimate-fixtures.mjs';
import { discoveryCases, observeDiscovery } from './pdf-proposal-discovery-audit-fixtures.mjs';

import { releaseParity } from './release-parity-helpers.mjs';
const parity = await releaseParity(process.env.NYUGDIJ_PARITY_BASELINE);

// Frozen against the Phase 329 production tree. Do not regenerate to make
// a refactor pass: examine and explicitly document any intended differences.
const observations = JSON.parse(
    readFileSync(new URL('./fixtures/phase-330-proposal-discovery-observations.json', import.meta.url), 'utf8'),
);
for (const [name, make] of discoveryCases)
    test(`phase 330 discovery and consumer policy: ${name}`, () => {
        const layout = make(),
            r = get(layout),
            before = structuredClone(r);
        const observed = observeDiscovery(r);
        assert.deepEqual(observed, observations[name]);
        if (parity) {
            const scopes = [
                ...new Map(
                    observed.discovered
                        .flatMap((p) => p.scopes)
                        .map((s) => [
                            JSON.stringify([
                                s.year,
                                s.rule,
                                s.sources.map((r) => `${r.table}/${r.page}/${r.serial}`).sort(),
                            ]),
                            s,
                        ]),
                ).values(),
            ];
            const oldReview = parity.compare(layout, scopes, { ui: true });
            assert.deepEqual(observed, parity.observe(oldReview), 'old discovery and private consumer parity');
        }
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
