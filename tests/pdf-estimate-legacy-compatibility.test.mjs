import { missingEarningsConfirmation } from './pdf-estimate-fixtures.mjs';
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { composedEfoPreparation } from '../dist/pdf/efo-composition.js';
import { ordinaryAbsencePreparation } from '../dist/pdf/ordinary-absence.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import {
    accepted,
    cappedEkhoCareer,
    concurrentEfoFixture,
    concurrentMandateCareer,
    efoConfirmation,
    ekhoCareer,
    ekhoLeaveCareer,
    get,
    missingWageHistory,
    mixed2010UnexplainedCareer,
    mixedEkho2011Career,
    year,
} from './pdf-estimate-fixtures.mjs';
import {
    auditComparable,
    frozenEkhoObservation,
    frozenMandateObservation,
    legacyAuditScope,
} from './pdf-estimate-retirement-fixtures.mjs';

// Frozen synthetic observations from phase 262, captured by executing the
// old adapter before deletion. These are regression checkpoints, not MÁK data.
for (const [y, final, valorised] of [
    [2017, 274625, 6187245],
    [2021, 274580, 4184598],
    [2022, 274565, 3560822],
])
    test(`legacy retirement audit: frozen EFO calculation ${y}`, () => {
        const r = get(concurrentEfoFixture(y).layout),
            next = composedEfoPreparation(r, year(r, y));
        assert.ok(next);
        const a = efoConfirmation(r, y),
            p = prepareSimplifiedPdf(r, a),
            e = estimatePdfComparison(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'calculated');
        assert.deepEqual(year(p, y).row, { year: y, regular: 3605480, bonus: 40000, exempt: 0, days: 365 });
        assert.equal(p.input.serviceDays, 7305);
        assert.equal(p.input.amountServiceDays, 7305);
        assert.equal(next.trace.efoBase, 5480);
        assert.equal(next.trace.efoDays, 2);
        assert.equal(next.trace.days, 365);
        assert.equal(next.trace.assumedOrdinaryFloor, y >= 2020);
        assert.equal(next.trace.monetaryCells.length, 14);
        assert.equal(e.result.detailed.status, 'conditional-calculated');
        assert.equal(year(e.result.detailed, y).status, 'simplified');
        for (const calc of [e.result.simplified, e.result.detailed.calculation]) {
            assert.equal(calc.final, final);
            const annual = year({ years: calc.annual }, y);
            assert.equal(annual.eligibleGross, 3645480);
            assert.equal(annual.regularAfterContributions, 2938466);
            assert.equal(annual.bonusAfterContributions, 32600);
            assert.equal(annual.tax, 445660);
            assert.equal(annual.net, 2525406);
            assert.equal(annual.valorised, valorised);
        }
    });

for (const y of [2015, 2016, 2017, 2018, 2019, 2020, 2021])
    test(`legacy retirement audit: EKHO common case ${y}`, () => {
        const r = get(ekhoCareer(y)),
            { old, next } = auditComparable(r, y, 'ekho', frozenEkhoObservation, composedEkhoPreparation);
        assert.deepEqual(old.row, next.row);
        for (const field of ['salary', 'bonus', 'originalBase', 'gross', 'afterContributions', 'days'])
            assert.equal(old.trace[field], next.trace[field], field);
        assert.equal(next.trace.assumedOrdinaryFloor, y >= 2020);
    });

for (const y of [1997, 1998, 2006])
    test(`legacy retirement audit: mandate common disjoint payments ${y}`, () => {
        const l = concurrentMandateCareer(y);
        l.earnings.at(-1).start = `${y}-05-01`;
        if (y === 2006) l.earnings.find((w) => w.start === `${y}-01-01`).regular = 900000;
        const r = get(l),
            { old, next } = auditComparable(
                r,
                y,
                'concurrent-mandate',
                frozenMandateObservation,
                composedMandatePreparation,
            );
        assert.equal(old.trace.mandateBase, next.trace.mandateBase);
        assert.equal(old.trace.annualLimit, next.trace.historicalCeiling);
    });

test('legacy retirement audit: mixed EKHO 2011 now requires composed scopes', () => {
    const r = get(mixedEkho2011Career()),
        y = 2011,
        entry = year(r, y),
        old = frozenEkhoObservation(r, entry),
        next = composedMixedRegimePreparation(r, entry);
    assert.ok(old);
    assert.ok(next);
    assert.equal(composedEkhoPreparation(r, entry), undefined);
    for (const a of [[y], accepted(r, legacyAuditScope(r, y, 'ekho')), { confirmations: [] }])
        assert.equal(year(prepareSimplifiedPdf(r, a), y).status, 'unavailable');
    const a = accepted(r, ...next.scopes);
    assert.equal(estimatePdfComparison(r, a).status, 'calculated');
});

for (const [y, fixture] of [
    [2012, cappedEkhoCareer],
    [2013, ekhoLeaveCareer],
])
    test(`legacy retirement audit: newly composed recognition-preserving EKHO ${y}`, () => {
        const r = get(fixture()),
            { old, next } = auditComparable(r, y, 'ekho', frozenEkhoObservation, composedEkhoPreparation);
        assert.deepEqual(next.row, old.row);
        assert.ok(next.scopes.some((s) => s.rule === 'recognition-preserving-leave'));
        assert.equal(composedMixedRegimePreparation(r, year(r, y)), undefined);
    });

test('legacy retirement audit: newly composed concurrent-mandate case 2010 residual deficit', () => {
    const r = get(mixed2010UnexplainedCareer()),
        { old, next } = auditComparable(
            r,
            2010,
            'concurrent-mandate',
            frozenMandateObservation,
            composedMandatePreparation,
        );
    assert.equal(old.trace.unexplainedExcludedDays, next.trace.unexplainedExcludedDays);
    assert.equal(old.trace.annualLimit, next.trace.historicalCeiling);
});

test('legacy retirement audit: missing earnings is not an empty monetary ledger', () => {
    const r = get(missingWageHistory()),
        ys = [1994, 1995];
    for (const y of ys) {
        const entry = year(r, y);
        for (const prepare of [
            composedEfoPreparation,
            composedEkhoPreparation,
            composedMandatePreparation,
            composedMixedRegimePreparation,
        ])
            assert.equal(prepare(r, entry), undefined);
        assert.notEqual(ordinaryAbsencePreparation(r, entry).status, 'prepared');
    }
    const p = prepareSimplifiedPdf(r, missingEarningsConfirmation(r, ys));
    assert.equal(p.status, 'prepared');
    assert.ok(p.assumptions.includes('confirmed-missing-earnings-scenario'));
    for (const y of ys) {
        assert.equal(year(p, y).status, 'missing-earnings-scenario');
        assert.ok(!p.input.earnings.some((e) => e.year === y));
        assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
    }
});

test('legacy retirement audit: 2006 disjoint mandate payments preserve rounded full service', () => {
    const l = concurrentMandateCareer(2006);
    l.earnings.at(-1).start = '2006-05-01';
    const r = get(l),
        { next } = auditComparable(r, 2006, 'concurrent-mandate', frozenMandateObservation, composedMandatePreparation);
    assert.equal(next.trace.pooledService.gross, 750000);
    l.earnings.at(-1).contributionBase--;
    const q = get(l),
        entry = year(q, 2006);
    assert.ok(frozenMandateObservation(q, entry));
    const rounded = composedMandatePreparation(q, entry);
    assert.ok(rounded);
    assert.equal(rounded.trace.pooledService.gross, 749999);
    assert.equal(rounded.trace.pooledService.amountDays, 365);
});

test('legacy retirement audit: common EKHO rejection cases', () => {
    for (const [y, rule, fixture, legacy, composed] of [
        [2021, 'ekho', () => ekhoCareer(2021), frozenEkhoObservation, composedEkhoPreparation],
    ])
        for (const mutate of [
            (l) => (l.earnings.at(-1).paidPensionContribution = null),
            (l) => (l.earnings.at(-1).regular = 1),
            (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 999 }),
        ]) {
            const l = fixture();
            mutate(l);
            const r = get(l),
                entry = year(r, y);
            assert.equal(legacy(r, entry), undefined);
            assert.equal(composed(r, entry), undefined);
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, legacyAuditScope(r, y, rule))), y).status,
                'unavailable',
            );
        }
});
