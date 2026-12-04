import test from 'node:test';
import assert from 'node:assert/strict';
import { syntheticEfoNettingComparison } from '../scripts/efo-netting-research.mjs';
import { annualNotionalTax, netEarnings } from '../dist/net-earnings.js';
import { yearDays } from '../dist/historical.js';

for (let year = 2010; year <= 2025; year++)
    test(`synthetic EFO deduction sensitivity ${year}`, () => {
        const {
            base,
            alternatives: [ordinary, ten, zero],
        } = syntheticEfoNettingComparison(year);
        assert.ok(base > 0);
        assert.equal(ordinary.delta, 0);
        assert.ok(ordinary.annualNet < ten.annualNet && ten.annualNet < zero.annualNet);
        assert.ok(ordinary.final <= ten.final && ten.final <= zero.final);
    });
test('synthetic EFO research checkpoints, not official observations', () => {
    for (const [year, base, expected] of [
        [2012, 54800, [240810, 240835, 240860]],
        [2019, 54800, [240735, 240745, 240765]],
        [2025, 244000, [240900, 240930, 240965]],
    ]) {
        const result = syntheticEfoNettingComparison(year);
        assert.equal(result.base, base);
        assert.deepEqual(
            result.alternatives.map((a) => a.final),
            expected,
        );
    }
    assert.throws(() => syntheticEfoNettingComparison(2009));
    assert.throws(() => syntheticEfoNettingComparison(2026));
});
test('shared annual tax stage retains partial-year bonus and supergross calculation', () => {
    for (const year of [2010, 2011, 2012, 2013, 2025, 2026]) {
        const days = yearDays(year) - 90;
        const result = netEarnings({ year, days, regular: 1800000, bonus: 600000, exempt: 0 });
        const tax = annualNotionalTax(year, days, result.regularAfterContributions, result.bonusAfterContributions);
        for (const key of Object.keys(tax)) assert.equal(tax[key], result[key]);
    }
    assert.throws(() => annualNotionalTax(2025, 0, 100, 0));
    assert.throws(() => annualNotionalTax(2025, 366, 100, 0));
    assert.throws(() => annualNotionalTax(2025, 365, -1, 0));
});
