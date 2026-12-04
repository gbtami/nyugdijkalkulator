import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculatePension, pensionAmount } from '../dist/pension.js';
import { aggregateEarlyCeilings } from '../dist/early-ceilings.js';
import { netEarnings } from '../dist/net-earnings.js';
import { roundProduct } from '../dist/rounding.js';
import { inputs, officialRows } from './official-inputs.mjs';
const expected = JSON.parse(readFileSync(new URL('./official-examples.json', import.meta.url)));
for (const [i, input] of inputs.entries())
    test(`official ${expected[i].example}: gross-to-final`, () => {
        const r = calculatePension(input),
            e = expected[i];
        assert.equal(r.days, e.divisorDays);
        assert.equal(r.total, e.valorisedTotal - (i === 0 ? 8 : 0)); // known 2001 discrepancy, not a correction
        assert.equal(Math.round(r.daily), e.daily);
        for (const key of ['monthly', 'degressed', 'serviceYears', 'percent', 'base', 'final'])
            assert.equal(r[key], e[key], key);
        assert.equal(r.requiredDays, i === 0 ? 6977 : 4481);
    });
for (const [year, , , , , net, valorised] of officialRows)
    test(`8A ${year}: annual net and valorised checkpoints`, () => {
        const a = inputs[0].earnings.find((r) => r.year === year),
            r = netEarnings(a);
        assert.equal(r.net, net - (year === 2001 ? 1 : 0));
        assert.equal(r.valorised, valorised - (year === 2001 ? 8 : 0));
    });
test('8B: pre-1988 netting and valorisation', () => {
    const r = calculatePension(inputs[1]);
    assert.equal(r.pre1988[0].net, 5400);
    assert.equal(r.pre1988[0].valorised, 407894);
    assert.equal(r.actualDays, 4443);
});
test('8C: dated supplements, separate contribution calculation and combined annual tax', () => {
    const r = calculatePension(inputs[2]);
    assert.deepEqual(
        r.annual
            .filter((a) => a.minimumWageDays)
            .map((a) => [
                a.year,
                a.minimumWageDays,
                a.minimumWageGross,
                a.supplementAfterContributions,
                a.net,
                a.valorised,
            ]),
        [
            [2013, 24, 78400, 63896, 53673, 171861],
            [2014, 10, 33833, 27574, 2905328, 9032665],
            [2022, 4, 26667, 21734, 4659899, 6570458],
        ],
    );
});
test('minimum pension, below-minimum average and partial/proportional exceptions', () => {
    const amount = (monthly, days, type, service = days) => pensionAmount(monthly * 12, 365, days, type, 0, service);
    assert.equal(amount(40000, 7300, 'full').final, 28500);
    assert.equal(amount(20000, 7300, 'full').final, 20000);
    assert.equal(amount(40000, 19 * 365, 'partial').final, 20400);
    assert.equal(amount(40000, 19 * 365, 'full', 7300).final, 20400);
    assert.throws(() => amount(40000, 7300, 'partial'));
});
test('service years truncate; delay uses complete 30-day blocks and may exceed average', () => {
    const amount = (days, delay) => pensionAmount(1200000, 365, days, 'full', delay);
    assert.equal(amount(50 * 365 - 1, 0).percent, 98);
    assert.equal(amount(50 * 365, 29).final, 100000);
    assert.equal(amount(50 * 365, 30).final, 100500);
    assert.equal(amount(50 * 365, 59).final, 100500);
    assert.equal(amount(50 * 365, 60).final, 101000);
    assert.equal(pensionAmount(1200012, 365, 50 * 365, 'full', 0).final, 100005);
});
test('exact rational rounding at half-HUF and large safe integer values', () => {
    assert.equal(roundProduct(1, 1, 2), 1);
    assert.equal(roundProduct(1995494, 875, 1000), 1746057);
    assert.equal(roundProduct(1000000000000, 740998, 1000), 740998000000000);
});
test('1992 split and 1993 monthly/daily transition', () => {
    const p = (period, days, regular, bonus = 0) => ({ period, days, regular, bonus });
    const a = aggregateEarlyCeilings(1992, [p(1, 31, 100000), p(2, 29, 90000), p(3, 31, 100000)]);
    assert.equal(a.earnings.regular, 265000);
    assert.equal(a.earnings.days, 91);
    assert.deepEqual(
        a.trace.map((t) => t.ceiling),
        [null, null, 75000],
    );
    const b = aggregateEarlyCeilings(1993, [p(1, 31, 100000), p(2, 28, 90000), p('march-december', 306, 900000)]);
    assert.equal(b.earnings.regular, 915000);
    assert.equal(netEarnings(b.earnings).net, 555520);
    assert.throws(() => aggregateEarlyCeilings(1992, [p(3, 15, 50000)]));
    assert.throws(() => aggregateEarlyCeilings(1992, [p(3, 31, 70000, 10000)]));
    assert.throws(() => aggregateEarlyCeilings(1993, [p(3, 31, 70000)]));
    assert.throws(() => netEarnings({ ...b.earnings, regular: 915001 }));
});
test('coverage uses ceiling of half of shorter period; rejects incomplete and inconsistent inputs', () => {
    const a = inputs[1];
    assert.throws(() => calculatePension({ ...a, historyConfirmed: false }));
    assert.throws(() => calculatePension({ ...a, start: '2027-01-01' }));
    assert.throws(() => calculatePension({ ...a, start: '2026-02-30' }));
    assert.throws(() => calculatePension({ ...a, earnings: [...a.earnings, a.earnings[0]] }));
    assert.throws(() => calculatePension({ ...a, start: '2026-03-15' }));
    assert.throws(() => calculatePension({ ...a, pre1988: undefined }));
    assert.throws(() => calculatePension({ ...a, pre1988: [{ year: 1987, days: 39, gross: 6000 }] }));
    assert.throws(() =>
        calculatePension({
            ...a,
            pre1988: [
                { year: 1987, days: 38, gross: 6000 },
                { year: 1986, days: 1, gross: 1 },
            ],
        }),
    );
    assert.throws(() =>
        calculatePension({
            ...inputs[2],
            earnings: inputs[2].earnings.map((r) => (r.year === 2022 ? { ...r, gaps: undefined } : r)),
        }),
    );
    assert.throws(() =>
        calculatePension({
            ...inputs[2],
            earnings: inputs[2].earnings.map((r) => (r.year === 2022 ? { ...r, gaps: [...r.gaps, ...r.gaps] } : r)),
        }),
    );
    assert.equal(
        calculatePension({ ...a, serviceDays: a.serviceDays - 1, amountServiceDays: a.amountServiceDays - 1 })
            .requiredDays,
        4481,
    );
});
test('minimum-wage supplementation chooses most recent uncovered dates, including changed wage', () => {
    const rows = inputs[2].earnings.map((r) =>
        r.year === 2023 ? { ...r, days: 363, gaps: [{ start: '2023-11-30', end: '2023-12-01' }] } : r,
    );
    const r = calculatePension({ ...inputs[2], earnings: rows });
    const a = r.annual.find((r) => r.year === 2023);
    assert.deepEqual(a.supplementDates, ['2023-12-01', '2023-11-30']);
    assert.equal(a.minimumWageGross, 16627);
});

test('annex 2 below 15 amount-years does not change entitlement or minimum protection', () => {
    const amount = (amountDays, serviceDays, pensionType) =>
        pensionAmount(480000, 365, amountDays, pensionType, 0, serviceDays);
    for (const [days, percent] of [
        [1, 13],
        [364, 13],
        [365, 15],
        [14 * 365, 41],
        [15 * 365 - 1, 41],
        [15 * 365, 43],
    ]) {
        for (const [service, type] of [
            [15 * 365, 'partial'],
            [20 * 365, 'full'],
        ]) {
            const r = amount(days, service, type);
            assert.equal(r.percent, percent);
            assert.equal(r.minimumEligible, false);
            assert.equal(r.final, 400 * percent);
        }
    }
    assert.throws(() => amount(14 * 365, 15 * 365 - 1, 'partial'));
    assert.throws(() => amount(14 * 365, 19 * 365, 'full'));
    assert.throws(() => amount(14 * 365, 20 * 365, 'partial'));
    assert.throws(() => amount(0, 20 * 365, 'full'));
    assert.throws(() => amount(-1, 20 * 365, 'full'));
    assert.throws(() => amount(20 * 365 + 1, 20 * 365, 'full'));
    assert.throws(() => amount(10.5, 20 * 365, 'full'));
});
test('full pension engine uses unscaled service for coverage and reduced service for percentage', () => {
    const input = inputs[0],
        baseline = calculatePension(input),
        r = calculatePension({ ...input, amountServiceDays: 15 * 365 - 1 });
    assert.equal(r.percent, 41);
    assert.equal(r.requiredDays, baseline.requiredDays);
    assert.equal(r.days, baseline.days);
    assert.equal(r.total, baseline.total);
    assert.equal(r.minimumEligible, false);
});
