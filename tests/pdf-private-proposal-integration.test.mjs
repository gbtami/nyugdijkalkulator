import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { get } from './pdf-estimate-fixtures.mjs';
import { privateCases, observePrivateConsumers } from './pdf-private-proposal-integration-fixtures.mjs';
import { selectedProposalKind } from '../scripts/pdf-private-proposal-policy.mjs';

// Frozen against the Phase 333 private helpers, before their integration.
// Hashes include the complete private comparison or generated form expression;
// rejected operations retain their exact error messages and precedence.
const observations = JSON.parse(
    readFileSync(new URL('./fixtures/phase-334-pre-integration-private.json', import.meta.url), 'utf8'),
);
for (const [name, make] of privateCases)
    test(`phase 334 private consumer parity: ${name}`, () => {
        const r = get(make()),
            before = structuredClone(r);
        assert.deepEqual(observePrivateConsumers(r), observations[name]);
        assert.deepEqual(r, before, 'private operations must not mutate evidence');
    });
test('phase 334 selected composed status takes precedence over auxiliary monthly floor trace', () => {
    for (const [status, kind] of [
        ['mixed-regime-scenario', 'mixed'],
        ['ekho-scenario', 'ekho'],
        ['composed-mandate-scenario', 'mandate'],
        ['concurrent-efo-scenario', 'efo'],
    ]) {
        assert.equal(selectedProposalKind({ status, monthlyContributionFloor: {} }), kind);
    }
    assert.equal(selectedProposalKind({ status: 'reported', monthlyContributionFloor: {} }), 'monthly');
    assert.equal(selectedProposalKind({ status: 'partial-insurance-baseline', trace: { modernFloor: {} } }), 'absence');
    assert.equal(selectedProposalKind({ status: 'partial-insurance-baseline', trace: {} }), undefined);
    assert.equal(selectedProposalKind({ status: 'jenyi-baseline', trace: {} }), undefined);
});
test('phase 334 combined export guards preserve rejection precedence', () => {
    for (const [name, reason] of [
        ['monthly-and-ekho', 'Monthly contribution floor scenario not independently verified for official form'],
        ['ekho-and-cooperative', 'EKHO scenario not representable on official form'],
        ['mixed-and-cooperative', 'EKHO scenario not representable on official form'],
        ['efo-and-historical-absence', 'EFO scenario not independently verified for official form'],
    ])
        assert.deepEqual(observations[name].all.mak, { status: 'rejected', reason });
});
