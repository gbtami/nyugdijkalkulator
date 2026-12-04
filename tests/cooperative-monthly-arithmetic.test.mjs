import test from 'node:test';
import assert from 'node:assert/strict';
import {
    cooperativeMonthlyAverageReferences,
    historicalCooperativeTaxReference as ref,
} from '../dist/historical-cooperative-netting.js';

// Independent numerical expression of the existing fractional-month hypothesis.
// This is not a legal oracle: the bracket schedule and fixed credit are the
// existing historical references, and intermediate rounding is intentionally
// omitted here. Scale bracket thresholds to the period rather than income to
// the year. All numerators are small exact integers for these synthetic cases.
const bands = {
    1991: [
        [0, 0],
        [55000, 12],
        [90000, 18],
        [120000, 30],
        [150000, 32],
        [300000, 40],
        [500000, 50],
    ],
    1992: [
        [0, 0],
        [100000, 25],
        [200000, 35],
        [500000, 40],
    ],
};
function scaledBracketTax(year, S, R) {
    const b = bands[year],
        period = 360 * R;
    let tax = 0;
    for (let i = 0; i < b.length; i++) {
        const [lower, rate] = b[i];
        const upper = i + 1 < b.length ? b[i + 1][0] * S : period;
        tax += Math.max(0, Math.min(period, upper) - lower * S) * rate;
    }
    if (year === 1991) tax -= 3000 * S * 100;
    return Math.round(Math.max(0, tax) / 36000);
}
for (const year of [1991, 1992])
    test(`${year} fractional-month candidate agrees with independent scaled brackets within staged rounding`, () => {
        const Y = year === 1992 ? 366 : 365;
        for (let S = 1; S <= Y; S++)
            for (const R of [0, 1, 123, 9999, 50000, 99999, 100000, 149999, 180001, 300001, 700003]) {
                const input = {
                    year,
                    membershipDays: Y,
                    recognisedDays: S,
                    divisorDays: S,
                    taxableAfterContributions: R,
                    taxPeriodModel: 'thirty-day-proportional',
                };
                const a = ref(input),
                    b = ref({ ...input, divisorDays: Math.max(1, S - 30) });
                assert.ok(Math.abs(a.tax - scaledBracketTax(year, S, R)) <= 1, `${year} S=${S} R=${R}`);
                assert.equal(a.tax, b.tax);
                assert.equal(a.net, b.net);
                assert.equal(a.taxPeriodDays, S);
                assert.equal(a.taxReferenceDays, 360);
            }
    });

test('monthly conversion candidate has exact ordinary and special limiting cases', () => {
    for (const days of [1, 30, 59, 60, 365, 366, 2000])
        for (const total of [0, 1, 1234567, 9000000]) {
            const a = cooperativeMonthlyAverageReferences(total, days, 0);
            assert.equal(a.calendarMonthly, a.weightedMonthly);
            assert.equal(a.difference, 0);
            const b = cooperativeMonthlyAverageReferences(total, days, days);
            assert.equal(b.weightedMonthly, Math.round((total * 30) / days));
            assert.ok(b.difference <= 0);
        }
    for (const args of [
        [-1, 365, 0],
        [10, 0, 0],
        [10, 365, 366],
        [10, 365, -1],
        [10, 365, 0.5],
        [1.5, 365, 30],
        [10, 30001, 1],
    ])
        assert.throws(() => cooperativeMonthlyAverageReferences(...args), RangeError);
});
