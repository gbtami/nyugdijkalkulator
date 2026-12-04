import test from 'node:test';
import assert from 'node:assert/strict';
import { historicalCooperativeResidualChecks } from '../dist/pdf/historical-cooperative-probe.js';
import { coverageAudit, residualBlockerAudit } from '../scripts/pdf-coverage-audit.mjs';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { get, cooperativeCareer, year, wage, insurance } from './pdf-estimate-fixtures.mjs';

// Independently invented amounts. No authentic workday counts or values.
function layout(y = 1991, units = 170, overrides = {}, iOverrides = {}) {
    const l = cooperativeCareer(
        y,
        {
            regular: 187650,
            contributionBase: 0,
            paidPensionContribution: 18765,
            agriculturalCooperativeEvidence: true,
            ...overrides,
        },
        { tenHourWorkdays: units, agriculturalCooperativeEvidence: true, ...iOverrides },
    );
    l.serviceStatements[0].start = l.insurance[0].start;
    const n = l.insurance.reduce((a, r) => a + r.recognisedDays, 0);
    l.serviceStatements[0].years = Math.floor(n / 365);
    l.serviceStatements[0].days = n % 365;
    return l;
}
const examine = (l) => {
    const r = get(l);
    return historicalCooperativeResidualChecks(r, Number(l.earnings[0].start.slice(0, 4)));
};
const expected = {
    status: 'compared',
    fullYear: true,
    recognition: 'full',
    workdayServiceReferenceMatch: 'both',
    fullYearWorkdayThresholds: 'both',
    incomeShape: 'regular-only',
    regularOnly: true,
    paidContributionPresent: true,
    regularTenPercentReferenceMatch: true,
    baseTenPercentReferenceMatch: null,
    divisorEvidence: 'not-established',
    taxPeriod: 'special-thirty-day-rule',
};
for (const y of [1988, 1989, 1990, 1991])
    test(`isolated historical cooperative screen ${y}`, () => assert.deepEqual(examine(layout(y)), expected));
for (const [units, recognisedDays, threshold, match] of [
    [150, 365, 'both', 'both'],
    [149, 365, 'one', 'one'],
    [100, 365, 'one', 'one'],
    [99, 365, 'neither', 'neither'],
    [99, 210, 'neither', 'one'],
    [104, 240, 'one', 'one'],
    [1, 0, 'neither', 'both'],
    [1, 1, 'neither', 'neither'],
])
    test(`workday references ${units}/${recognisedDays}`, () => {
        const c = examine(layout(1991, units, {}, { recognisedDays }));
        assert.equal(c.status, 'compared');
        assert.equal(c.fullYearWorkdayThresholds, threshold);
        assert.equal(c.workdayServiceReferenceMatch, match);
        assert.equal(c.divisorEvidence, 'not-established');
    });
for (const [name, mutate, status] of [
    ['zero workdays', (l) => (l.insurance[0].tenHourWorkdays = 0), 'workdays-unresolved'],
    ['blank workdays', (l) => (l.insurance[0].tenHourWorkdays = null), 'workdays-unresolved'],
    ['absent workdays', (l) => delete l.insurance[0].tenHourWorkdays, 'workdays-unresolved'],
    ['negative workdays', (l) => (l.insurance[0].tenHourWorkdays = -2), 'workdays-unresolved'],
    ['fractional workdays', (l) => (l.insurance[0].tenHourWorkdays = 130.5), 'workdays-unresolved'],
    ['conflicting subtype', (l) => (l.earnings[0].cooperativeSubtype = 'employment'), 'category-unresolved'],
    ['invalid money', (l) => (l.earnings[0].paidPensionContribution = -2), 'fields-unresolved'],
    ['invalid leave', (l) => (l.earnings[0].unpaidDays = 2), 'fields-unresolved'],
    ['mismatched dates', (l) => (l.earnings[0].start = '1991-01-02'), 'interval-unresolved'],
    ['malformed reference', (l) => (l.earnings[0].page = 0), 'review-unresolved'],
    ['layout blocker', (l) => l.issues.push({ page: 1, code: 'unanchored-cell' }), undefined],
])
    test(`historical cooperative ${name}`, () => {
        const l = layout();
        mutate(l);
        assert.equal(examine(l)?.status, status);
    });

test('1992 transition is not treated as a pre-March isolated period', () => {
    assert.equal(examine(layout(1992)).status, 'march-1992-transition-or-later');
    const l = layout(1992, 26, { end: '1992-02-29' });
    const c = examine(l);
    assert.equal(c.status, 'compared');
    assert.equal(c.fullYear, false);
    assert.equal(c.workdayServiceReferenceMatch, 'both');
    assert.equal(c.fullYearWorkdayThresholds, 'not-applicable');
    assert.equal(examine(layout(1993)), undefined);
});
test('part-year block reference is capped at membership duration', () => {
    const c = examine(layout(1991, 26, { start: '1991-02-01', end: '1991-02-28' }));
    assert.equal(c.recognition, 'full');
    assert.equal(c.workdayServiceReferenceMatch, 'both');
    assert.equal(c.fullYear, false);
});
test('monetary comparisons do not equate paid contributions and pension netting', () => {
    for (const [changes, shape, regularMatch, baseMatch] of [
        [{ paidPensionContribution: 18764 }, 'regular-only', false, null],
        [{ contributionBase: 187650 }, 'matching-columns', true, true],
        [{ contributionBase: 200000, paidPensionContribution: 20000 }, 'different-columns', false, true],
        [{ regular: 0, contributionBase: 200000, paidPensionContribution: 20000 }, 'base-only', null, true],
        [{ bonus: 500 }, 'regular-only', null, null],
        [{ paidPensionContribution: null }, 'regular-only', null, null],
    ]) {
        const c = examine(layout(1991, 170, changes));
        assert.equal(c.incomeShape, shape);
        assert.equal(c.regularTenPercentReferenceMatch, regularMatch);
        assert.equal(c.baseTenPercentReferenceMatch, baseMatch);
    }
});
test('multiple disjoint relationships remain outside isolated screen', () => {
    const l = layout(1991, 80, { end: '1991-05-31' }),
        w = wage(1991, { serial: 91, start: '1991-06-01', end: '1991-12-31', regular: 100000 });
    l.earnings.push(w);
    l.insurance.push(insurance(w));
    const n = l.insurance.reduce((a, r) => a + r.recognisedDays, 0);
    l.serviceStatements[0].years = Math.floor(n / 365);
    l.serviceStatements[0].days = n % 365;
    assert.equal(examine(l).status, 'not-isolated');
});
test('residual projection is amount-free and cannot enable preparation or change coverage', () => {
    const l = layout(
        1991,
        167,
        { regular: 123456780, paidPensionContribution: 12345678, serial: 987654, page: 987653 },
        { serial: 876543, page: 876542 },
    );
    const r = get(l),
        before = structuredClone(r),
        a = coverageAudit(r),
        { residualYears, ...summary } = residualBlockerAudit(r);
    assert.deepEqual(summary, a);
    assert.equal(residualYears.length, 1);
    assert.equal(residualYears[0].historicalCooperativeChecks.status, 'compared');
    assert.equal(residualYears[0].hypotheticalProposalKind, null);
    assert.equal(annualProposalInventory(r, year(r, 1991)).all().length, 0);
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
    const json = JSON.stringify(residualYears[0].historicalCooperativeChecks);
    for (const forbidden of [
        '123456780',
        '12345678',
        '987654',
        '987653',
        '876543',
        '876542',
        '"recognisedDays"',
        '"tenHourWorkdays"',
        '"sources"',
        '"page"',
        '"serial"',
    ])
        assert.ok(!json.includes(forbidden), forbidden);
    assert.doesNotMatch(json, /\d{4}-\d{2}-\d{2}/);
    assert.deepEqual(r, before);
});
