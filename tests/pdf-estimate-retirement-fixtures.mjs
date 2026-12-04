// Immutable pre-retirement observations and comparison helpers. No tests registered.
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { annualSourceRefs, monetaryFields } from '../dist/pdf/preparation-contracts.js';
import { sourceRecordsForYear } from '../dist/pdf/source-records.js';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { netEarnings } from '../dist/net-earnings.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { accepted, year } from './pdf-estimate-fixtures.mjs';

// Phase 261: explicit legacy/composed path comparisons on synthetic fixtures.
// Phase 311 observations captured by executing the old adapter before deletion.
// This helper reads immutable synthetic data; it is not a preparation path.
export const ekhoObservations = JSON.parse(
    readFileSync(new URL('./fixtures/phase-311-ekho-retirement-observations.json', import.meta.url), 'utf8'),
);

export function frozenEkhoObservation(r, e, onHistoricalFailure) {
    const observation = ekhoObservations[mandateHash([r, e.year])];
    assert.ok(observation, `Missing Phase 311 synthetic EKHO observation for ${e.year}`);
    const next = composedMixedRegimePreparation(r, e) ?? composedEkhoPreparation(r, e);
    assert.equal(next ? mandateHash(next) : null, observation.next, 'Phase 311 composed EKHO preparation changed');
    if (observation.reason) onHistoricalFailure?.(observation.reason);
    return observation.old ?? undefined;
}

export function ekhoAcceptance(r, y) {
    const e = year(r, y),
        c = composedMixedRegimePreparation(r, e) ?? composedEkhoPreparation(r, e);
    return c ? accepted(r, ...c.scopes) : { confirmations: [] };
}

export function assertRetiredEkhoAcceptance(r, y) {
    for (const a of [[y], { confirmations: [], legacyYears: [y] }, accepted(r, legacyAuditScope(r, y, 'ekho'))]) {
        assert.equal(year(prepareSimplifiedPdf(r, a), y).status, 'unavailable');
        assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
        assert.throws(() => privateMakFill(r, a), /Preparation unavailable/);
        assert.throws(() => privateModeComparison(r, a), /Comparison unavailable/);
    }
}

// Phase 291 frozen observations, captured before deleting the legacy adapter.
// Test data only: there is no executable legacy preparation path.
export const mandateObservations = JSON.parse(
    readFileSync(new URL('./fixtures/phase-291-mandate-observations.json', import.meta.url), 'utf8'),
);

export const mandateHash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export function frozenMandateObservation(r, e) {
    const observation = mandateObservations[mandateHash([r, e.year])];
    assert.ok(observation, `Missing Phase 291 synthetic observation for ${e.year}`);
    const next = composedMandatePreparation(r, e);
    assert.equal(next ? mandateHash(next) : null, observation.next, 'Phase 291 composed preparation changed');
    return observation.old ?? undefined;
}

export function mandateAcceptance(r, y) {
    const c = composedMandatePreparation(r, year(r, y));
    return c ? accepted(r, ...c.scopes) : { confirmations: [] };
}

export function assertRetiredMandateAcceptance(r, y) {
    for (const a of [
        [y],
        { confirmations: [], legacyYears: [y] },
        accepted(r, legacyAuditScope(r, y, 'concurrent-mandate')),
    ]) {
        assert.equal(year(prepareSimplifiedPdf(r, a), y).status, 'unavailable');
        assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
        assert.throws(() => privateMakFill(r, a), /Preparation unavailable/);
    }
}

export const legacyAuditScope = (r, y, rule) => ({ year: y, rule, sources: annualSourceRefs(r, y) });

export function auditComparable(r, y, rule, legacy, composed) {
    const entry = year(r, y),
        old = legacy(r, entry),
        next = composed(r, entry);
    assert.ok(old, 'legacy path');
    assert.ok(next, 'composed path');
    const componentAcceptance = accepted(r, ...next.scopes);
    if (rule === 'concurrent-mandate') {
        assertRetiredMandateAcceptance(r, y);
        const q = prepareSimplifiedPdf(r, componentAcceptance),
            b = estimatePdfComparison(r, componentAcceptance);
        assert.equal(q.status, 'prepared');
        assert.deepEqual(year(q, y).row, next.row);
        const { capDays, ...row } = next.row;
        assert.deepEqual(row, old.row);
        assert.equal(capDays, old.row.days);
        assert.equal(q.input.serviceDays, q.input.amountServiceDays);
        assert.equal(b.status, 'calculated');
        assert.equal(b.result.detailed.status, 'conditional-calculated');
        const plan = year(b.result.detailed, y);
        assert.equal(plan.row.assumedMandateBase, old.trace.mandateBase);
        assert.equal(plan.row.assumedMandatePeriod, '1997-2012-composed-standard');
        assert.equal(plan.row.capDays, old.row.days);
        for (const scope of next.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...next.scopes.filter((s) => s !== scope))), y).status,
                'unavailable',
                scope.rule,
            );
        assert.equal(
            next.trace.monetaryCells.length,
            sourceRecordsForYear(r, y).earnings.length * monetaryFields.length,
        );
        return { old, next, q };
    }
    assert.equal(rule, 'ekho');
    assertRetiredEkhoAcceptance(r, y);
    const q = prepareSimplifiedPdf(r, componentAcceptance);
    assert.equal(q.status, 'prepared');
    assert.deepEqual(year(q, y).row, next.row);
    assert.equal(q.input.serviceDays, q.input.amountServiceDays);
    assert.equal(old.row.days, next.row.days);
    assert.deepEqual(netEarnings(old.row), netEarnings(next.row));
    const b = estimatePdfComparison(r, componentAcceptance);
    assert.equal(b.status, 'calculated');
    assert.equal(b.result.detailed.status, 'conditional-calculated');
    for (const scope of next.scopes)
        assert.equal(
            year(prepareSimplifiedPdf(r, accepted(r, ...next.scopes.filter((s) => s !== scope))), y).status,
            'unavailable',
            scope.rule,
        );
    assert.equal(next.trace.monetaryCells.length, sourceRecordsForYear(r, y).earnings.length * monetaryFields.length);
    return { old, next, q };
}
