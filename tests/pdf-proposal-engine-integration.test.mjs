import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { get } from './pdf-estimate-fixtures.mjs';
import { discoveryCases, legacyEstimateProjection } from './pdf-proposal-discovery-audit-fixtures.mjs';

// Unlike the Phase 330 independent direct-preparer replay, confirmations
// here originate from the new discovery interface. Keep the pre-refactor
// observations as the numerical/dispatch oracle, including unavailable rows.
const observations = JSON.parse(
    readFileSync(new URL('./fixtures/phase-330-proposal-discovery-observations.json', import.meta.url), 'utf8'),
);
const hash = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const accept = (review, scopes) => ({ confirmations: scopes.map((s) => confirmPreparationAssumption(review, s)) });
function uniqueScopes(proposals) {
    return [
        ...new Map(
            proposals
                .flatMap((p) => p.scopes)
                .map((s) => [
                    JSON.stringify([s.year, s.rule, s.sources.map((r) => `${r.table}/${r.page}/${r.serial}`).sort()]),
                    s,
                ]),
        ).values(),
    ];
}
function assertState(review, acceptance, expected) {
    const p = prepareSimplifiedPdf(review, acceptance),
        e = estimatePdfComparison(review, acceptance);
    assert.equal(hash(p), expected.preparationHash);
    assert.equal(hash(legacyEstimateProjection(e)), expected.estimateHash);
    if (e.status === 'calculated') {
        assert.equal(p.status, 'prepared');
        assert.equal(e.serviceDays, p.input.serviceDays);
        assert.equal(e.amountServiceDays, p.input.amountServiceDays);
    } else {
        assert.ok(!('serviceDays' in e));
        assert.ok(!('amountServiceDays' in e));
    }
}
for (const [name, make] of discoveryCases)
    test(`phase 332 engine with inventory scopes: ${name}`, () => {
        const r = get(make()),
            before = structuredClone(r),
            expected = observations[name];
        const proposals = r.years.flatMap((entry) => annualProposalInventory(r, entry).all());
        const scopes = uniqueScopes(proposals),
            a = accept(r, scopes);
        assertState(r, { confirmations: [] }, expected.automatic);
        assertState(r, a, expected.hypothetical);
        // Discovery is not acceptance, and copying an issued token loses issuance.
        assertState(r, { confirmations: scopes }, expected.automatic);
        assertState(r, structuredClone(a), expected.automatic);
        // Identical review content is not the same review instance.
        assertState(structuredClone(r), a, expected.automatic);
        // The actual engine must select (or reject) the same annual alternative
        // as before for individual and incomplete multi-scope consent.
        for (const p of proposals) {
            const o = expected.single.find((s) => s.year === p.year && s.kind === p.kind);
            assert.ok(o);
            const rowFor = (ss) => prepareSimplifiedPdf(r, accept(r, ss)).years.find((y) => y.year === p.year);
            assert.equal(hash(rowFor(p.scopes)), o.rowHash);
            if (p.scopes.length > 1)
                for (let i = 0; i < p.scopes.length; i++) {
                    assert.equal(hash(rowFor(p.scopes.filter((_, j) => i !== j))), o.missingOne[i].rowHash);
                }
        }
        // A second operation without consent must not retain an earlier selection.
        assertState(r, { confirmations: [] }, expected.automatic);
        assert.deepEqual(r, before, 'engine and inventory must not mutate evidence');
    });

test('phase 332 invalid annual sequence is rejected before source discovery', () => {
    const r = get(discoveryCases[0][1]());
    r.years = r.years.slice(1);
    Object.defineProperty(r, 'sourceRecords', {
        get() {
            throw Error('invalid review must not discover sources');
        },
    });
    const p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'unavailable');
    assert.deepEqual(p.blockers, ['invalid-review']);
    assert.deepEqual(p.years, []);
});
