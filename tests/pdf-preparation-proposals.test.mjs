import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { annualProposalInventory, preparationProposalKinds } from '../dist/pdf/preparation-proposals.js';
import { ordinaryAbsencePreparation, ordinaryAbsenceScope } from '../dist/pdf/ordinary-absence.js';
import { composedJenyiSicknessPreparation } from '../dist/pdf/jenyi-baseline.js';
import {
    confirmPreparationAssumption,
    missingPreparationAssumptions,
    preparationScopeValid,
} from '../dist/pdf/preparation-contracts.js';
import { prepareSimplifiedPdf } from '../dist/pdf/simplified-estimate.js';
import { get } from './pdf-estimate-fixtures.mjs';
import { discoveryCases } from './pdf-proposal-discovery-audit-fixtures.mjs';

// Keep the independent direct-preparer audit and its Phase 329 observations
// unchanged. This test exercises the new inventory without using it to
// construct the expected results or changing any existing consumer.
const observations = JSON.parse(
    readFileSync(new URL('./fixtures/phase-330-proposal-discovery-observations.json', import.meta.url), 'utf8'),
);
const hash = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const reviewFor = (name) => get(discoveryCases.find(([n]) => n === name)[1]());
const inventoryFor = (r, y) =>
    annualProposalInventory(
        r,
        r.years.find((e) => e.year === y),
    );
const summary = ({ kind, year, scopes, payload }) => ({
    kind,
    year,
    scopes,
    proposalHash: hash(kind === 'absence' ? scopes[0] : payload),
});

for (const [name, make] of discoveryCases)
    test(`phase 331 inventory matches frozen discovery: ${name}`, () => {
        const r = get(make()),
            before = structuredClone(r),
            discovered = [];
        for (const entry of r.years) {
            const inventory = annualProposalInventory(r, entry);
            assert.equal(inventory.year, entry.year);
            const proposals = inventory.all();
            assert.equal(new Set(proposals.map((p) => p.kind)).size, proposals.length);
            for (const kind of preparationProposalKinds)
                assert.equal(
                    inventory.get(kind),
                    proposals.find((p) => p.kind === kind),
                );
            assert.deepEqual(inventory.all(), proposals);
            for (const p of proposals) {
                assert.equal(p.year, entry.year);
                assert.ok(p.scopes.length > 0);
                assert.ok(p.scopes.every((s) => s.year === entry.year && preparationScopeValid(r, s)));
                if (p.kind === 'absence') {
                    assert.equal(p.payload, inventory.ordinaryAbsence());
                    assert.deepEqual(p.payload, ordinaryAbsencePreparation(r, entry));
                    assert.deepEqual(p.scopes, [ordinaryAbsenceScope(r, entry)]);
                } else if (p.kind === 'monthly') assert.deepEqual(p.scopes, [p.payload.scope]);
                else assert.deepEqual(p.scopes, p.payload.scopes);
                if (p.kind === 'missing') {
                    assert.deepEqual(p.payload.evidence, {
                        status: 'incomplete',
                        earnings: 'unknown',
                        additionalDivisorDays: 0,
                    });
                    assert.ok(p.payload.recognisedDays > 0);
                    assert.equal('row' in p.payload, false);
                    assert.equal('trace' in p.payload, false);
                    assert.ok(p.scopes.every((s) => s.sources.every((ref) => ref.table === 'insurance')));
                } else assert.equal(p.payload.row.year, entry.year);
                discovered.push(summary(p));
            }
        }
        assert.deepEqual(discovered, observations[name].discovered);
        assert.deepEqual(r, before, 'inventory must not mutate evidence');
    });

test('phase 331 enumerates the twelve frozen families and the two newer research families', () => {
    const kinds = [...new Set(Object.values(observations).flatMap((o) => o.discovered.map((p) => p.kind)))].sort();
    assert.deepEqual(preparationProposalKinds, [...kinds, 'historicalUnemployment', 'taxableUnemploymentEfo'].sort());
    assert.equal(Object.values(observations).flatMap((o) => o.discovered).length, 50);
    assert.equal(Object.values(observations).flatMap((o) => o.discovered.flatMap((p) => p.scopes)).length, 107);
});

test('phase 331 optional proposals remain visible but discovery never issues acceptance', () => {
    const r = reviewFor('monthly-reduced'),
        inventory = inventoryFor(r, 2021),
        p = inventory.get('monthly');
    assert.ok(p);
    assert.equal(prepareSimplifiedPdf(r).status, 'prepared');
    assert.deepEqual(missingPreparationAssumptions(r, p.scopes, { confirmations: [] }), p.scopes);
    // The actual scope object is not an issued token, even with exact contents.
    assert.deepEqual(missingPreparationAssumptions(r, p.scopes, { confirmations: p.scopes }), p.scopes);
    const a = { confirmations: p.scopes.map((s) => confirmPreparationAssumption(r, s)) };
    assert.deepEqual(missingPreparationAssumptions(r, p.scopes, a), []);
    const fresh = reviewFor('monthly-reduced'),
        other = inventoryFor(fresh, 2021).get('monthly');
    assert.deepEqual(missingPreparationAssumptions(fresh, other.scopes, a), other.scopes);
    assert.notEqual(other, p);
});

test('phase 331 absence preparation retains automatic and unresolved decisions separately', () => {
    const automatic = reviewFor('automatic-absence');
    const entries = automatic.years.filter((e) => ordinaryAbsencePreparation(automatic, e).status === 'prepared');
    assert.ok(entries.length > 0);
    for (const e of entries) {
        const inv = annualProposalInventory(automatic, e);
        assert.deepEqual(inv.ordinaryAbsence(), ordinaryAbsencePreparation(automatic, e));
        assert.equal(inv.get('absence'), undefined);
    }
    // Synthesize a higher-than-ceiling wage without changing absence geometry.
    const r = reviewFor('absence-capped');
    const p = r.years.map((e) => inventoryFor(r, e.year).get('absence')).find(Boolean);
    assert.ok(p);
    const e = r.years.find((e) => e.year === p.year);
    const wage = r.sourceRecords.earnings.find(
        (w) => w.category === 'employee' && e.sources.some((s) => s.page === w.page && s.serial === w.serial),
    );
    wage.regular = 1e9;
    const inv = annualProposalInventory(r, e);
    const direct = ordinaryAbsencePreparation(r, e);
    assert.equal(direct.status, 'unresolved');
    assert.deepEqual(inv.ordinaryAbsence(), direct);
    assert.equal(inv.get('absence'), undefined);
});

test('phase 331 JENYI failure reason remains distinct from proposal availability', () => {
    for (const name of ['ordinary-jenyi', 'jenyi-sickness', 'ordinary-invalid-review']) {
        const r = reviewFor(name),
            entry = r.years.find((e) => e.year === 1993);
        const inv = annualProposalInventory(r, entry);
        let failure;
        const payload = composedJenyiSicknessPreparation(r, entry, (reason) => {
            failure = reason;
        });
        assert.equal(inv.jenyiFailure(), failure);
        assert.deepEqual(inv.get('jenyi')?.payload, payload);
    }
});

test('phase 331 caches successful and unavailable lookups only within one inventory', () => {
    for (const name of ['monthly-reduced', 'monthly-invalid']) {
        const r = reviewFor(name),
            entry = r.years.find((e) => e.year === 2021);
        const issues = entry.issues,
            records = r.sourceRecords;
        let reads = 0;
        Object.defineProperty(entry, 'issues', {
            get() {
                reads++;
                return issues;
            },
        });
        Object.defineProperty(r, 'sourceRecords', {
            get() {
                reads++;
                return records;
            },
        });
        const inv = annualProposalInventory(r, entry);
        assert.equal(reads, 0, 'factory must not run component discovery');
        const first = inv.get('monthly'),
            after = reads;
        assert.equal(!!first, name === 'monthly-reduced');
        assert.ok(after > 0);
        assert.equal(inv.get('monthly'), first);
        assert.equal(reads, after, 'including negative result');
        const fresh = annualProposalInventory(r, entry);
        assert.deepEqual(fresh.get('monthly'), first);
        assert.ok(reads > after, 'no cross-inventory cache');
        assert.throws(() => annualProposalInventory(r, structuredClone(entry)), /does not belong to review/);
    }
});
