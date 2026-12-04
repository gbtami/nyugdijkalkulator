import test from 'node:test';
import assert from 'node:assert/strict';
import {
    calendarCoverage,
    withinCalendarYear,
    emptyOrZero,
    nonnegativeMoney,
    positiveMoney,
} from '../dist/pdf/preparation-evidence.js';
import { reviewedDivisorDays } from '../dist/divisor-days.js';
import { fixedEfoIntervalBaseCandidates } from '../dist/pdf/casual-employment-reference.js';

const interval = (start, end) => ({ start, end });
// Geometry is invariant across all income years, not only the years in the
// private test PDFs. These fixtures are independently invented.
for (let year = 1988; year <= 2026; year++)
    test(`calendar geometry with sequential anchors and nested interval in ${year}`, () => {
        const insurance = [interval(`${year}-01-01`, `${year}-03-31`), interval(`${year}-04-01`, `${year}-12-31`)];
        const earnings = [...insurance, interval(`${year}-02-01`, `${year}-02-28`)];
        const days = year % 4 === 0 ? 366 : 365;
        const expected = {
            insuranceDays: days,
            earningsDays: days,
            overlappingInsuranceDays: 0,
            overlappingEarningsDays: 28,
            uncoveredInsuranceDays: 0,
            uncoveredEarningsDays: 0,
        };
        assert.deepEqual(calendarCoverage(year, insurance, earnings), expected);
        assert.deepEqual(calendarCoverage(year, [...insurance].reverse(), [...earnings].reverse()), expected);
    });
test('calendar geometry reports uncovered and overlapping days independently', () => {
    const i = [interval('2018-01-01', '2018-01-10'), interval('2018-01-08', '2018-01-15')];
    const e = [interval('2018-01-03', '2018-01-09'), interval('2018-01-09', '2018-01-16')];
    assert.deepEqual(calendarCoverage(2018, i, e), {
        insuranceDays: 15,
        earningsDays: 14,
        overlappingInsuranceDays: 3,
        overlappingEarningsDays: 1,
        uncoveredInsuranceDays: 2,
        uncoveredEarningsDays: 1,
    });
});
test('aggregate calendar coverage is NOT the reviewed divisor of concurrent jobs', () => {
    const a = interval('2018-01-01', '2018-01-10'),
        b = interval('2018-01-05', '2018-01-15');
    const paid = interval('2018-01-08', '2018-01-15');
    assert.equal(calendarCoverage(2018, [a, b], [a, paid]).earningsDays, 15);
    assert.equal(
        reviewedDivisorDays(2018, interval('2018-01-01', '2018-01-15'), [
            { insurance: a, earnings: [a] },
            { insurance: b, earnings: [paid] },
        ]).days,
        12,
    );
});
for (const r of [
    interval('2019-02-29', '2019-03-01'),
    interval('2019-02-02', '2019-02-01'),
    interval('2018-12-31', '2019-01-02'),
    interval('2019-01-01', '2020-01-01'),
    interval('2019-1-01', '2019-01-02'),
])
    test(`invalid annual calendar ${r.start} ${r.end}`, () => {
        assert.equal(withinCalendarYear(r, 2019), false);
        assert.equal(calendarCoverage(2019, [r], []), undefined);
        assert.equal(calendarCoverage(2019, [], [r]), undefined);
    });
test('calendar evidence keeps missing amounts distinct from explicit zero and invalid values', () => {
    assert.equal(emptyOrZero(null), true);
    assert.equal(emptyOrZero(0), true);
    assert.equal(nonnegativeMoney(null), false);
    assert.equal(nonnegativeMoney(0), true);
    assert.equal(positiveMoney(0), false);
    for (const n of [-1, 0.5, NaN, Infinity, 1e12 + 1]) assert.equal(nonnegativeMoney(n), false);
});
for (let year = 2010; year <= 2022; year++)
    test(`fixed EFO reference aggregates by date, including unobserved year ${year}`, () => {
        const month = year === 2010 ? '08' : '05';
        assert.deepEqual(fixedEfoIntervalBaseCandidates(`${year}-${month}-10`, `${year}-${month}-12`), [4110, 8220]);
    });
for (const [start, end] of [
    ['2010-07-31', '2010-08-01'],
    ['2022-06-30', '2022-07-01'],
    ['2023-01-01', '2023-01-02'],
    ['2020-02-30', '2020-03-01'],
    ['2020-02-02', '2020-02-01'],
])
    test(`fixed EFO rejects nonmatching effective interval ${start} ${end}`, () => {
        assert.deepEqual(fixedEfoIntervalBaseCandidates(start, end), []);
    });
