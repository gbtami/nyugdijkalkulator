import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { servicePercent, degress, monthlyAverage } from '../dist/core.js';
import { factorThousandths } from '../dist/valorisation-2026.js';
const examples = JSON.parse(readFileSync(new URL('./official-examples.json', import.meta.url)));
test('annex 2 complete scale', () => {
    const expected = [
        43, 45, 47, 49, 51, 53, 55, 57, 59, 61, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75.5, 77, 78.5, 80, 82,
        84, 86, 88, 90, 92, 94, 96, 98, 100,
    ];
    expected.forEach((p, i) => assert.equal(servicePercent(i + 15), p));
    assert.equal(servicePercent(60), 100);
    assert.throws(() => servicePercent(-1));
    assert.throws(() => servicePercent(20.5));
});
test('annex 2 reduced scale below 15 completed amount-years', () => {
    [13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 37, 39, 41].forEach((p, i) => assert.equal(servicePercent(i), p));
});
test('degression marginal thresholds', () => {
    assert.equal(degress(372000), 372000);
    assert.equal(degress(421000), 416100);
    assert.equal(degress(500000), 479300);
    assert.throws(() => degress(-1));
});
test('2026 factors coverage and anchors', () => {
    for (let y = 1950; y <= 2026; y++) assert.ok(factorThousandths(y) >= 1000);
    assert.equal(factorThousandths(1988), 68795);
    assert.equal(factorThousandths(2024), 1090);
    assert.equal(factorThousandths(2026), 1000);
    assert.throws(() => factorThousandths(2027));
});
for (const e of examples)
    test(`${e.example}: checkpoint-only comparison (not end-to-end)`, () => {
        assert.equal(servicePercent(e.serviceYears), e.percent);
        assert.equal(Math.round(e.valorisedTotal / e.divisorDays), e.daily);
        assert.equal(Math.round(monthlyAverage(e.valorisedTotal, e.divisorDays)), e.monthly);
        assert.equal(Math.round(degress(e.monthly)), e.degressed);
    });
