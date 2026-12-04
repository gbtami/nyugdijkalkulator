import test from 'node:test';
import assert from 'node:assert/strict';
import { employeeRate, dailyCeiling, minimumWage, taxBrackets } from '../dist/historical.js';
import { netEarnings, progressiveTax } from '../dist/net-earnings.js';
test('historical tables cover every supported year', () => {
    for (let y = 1988; y <= 2026; y++) {
        assert.ok(employeeRate(y) > 0);
        assert.ok(taxBrackets(y).length);
        assert.ok(minimumWage(`${y}-01-01`) > 0);
    }
    assert.equal(employeeRate(1991), 10.2);
    assert.equal(employeeRate(2006), 14.2);
    assert.equal(employeeRate(2026), 18.5);
    assert.equal(dailyCeiling(1999), 5080);
    assert.equal(dailyCeiling(2013), null);
    assert.equal(minimumWage('2023-11-30'), 232000);
    assert.equal(minimumWage('2023-12-01'), 266800);
    assert.throws(() => minimumWage('2024-02-30'));
    assert.equal(progressiveTax(1988, 800000), 361400);
    assert.equal(progressiveTax(2004, 1500000), 326000);
});
// MÁK worked example 1, annual checkpoints, printed pages 7–13.
for (const [year, days, regular, bonus, net] of [
    [1990, 365, 136000, 11000, 117960],
    [1991, 172, 90000, 0, 70225],
    [1992, 366, 550000, 30000, 379720],
    [1993, 365, 915000, 0, 555520],
    [1994, 365, 912000, 0, 580000],
    [1995, 333, 980000, 0, 515396],
    [1996, 366, 895000, 0, 514062],
    [1997, 281, 700000, 0, 472742],
    [1998, 342, 1274000, 0, 826779],
    [1999, 151, 900000, 0, 488952],
    [2000, 366, 1035000, 0, 728050],
    [2002, 365, 2175497, 0, 1420207],
    [2003, 365, 2555000, 0, 1696882],
    [2004, 366, 3307000, 0, 2125544],
    [2005, 364, 3650000, 0, 2364377],
    [2006, 327, 3395000, 0, 2210972],
    [2007, 365, 3850000, 0, 2459120],
    [2008, 366, 3970000, 0, 2550944],
    [2009, 335, 3700000, 0, 2404226],
    [2010, 365, 3865000, 0, 2696554],
    [2011, 365, 3950000, 0, 2741772],
    [2012, 366, 4050000, 0, 2734754],
    [2013, 365, 4210000, 350000, 3121776],
    [2014, 355, 4210000, 0, 2882166],
    [2015, 365, 4500000, 0, 3080700],
    [2016, 366, 4500000, 0, 3117375],
    [2017, 365, 4800000, 0, 3325200],
    [2018, 365, 4800000, 0, 3325200],
    [2019, 365, 4800000, 0, 3325200],
    [2020, 366, 5400000, 0, 3740850],
    [2021, 365, 6000000, 0, 4156500],
])
    test(`official example 1: ${year} annual net`, () => {
        const result = netEarnings({
            year,
            days,
            regular,
            bonus,
            exempt: 0,
            capAlreadyApplied: year === 1992 || year === 1993,
        });
        assert.equal(result.net, net);
    });
test('modern employee and partial-year bonus', () => {
    const r = netEarnings({ year: 2026, days: 74, regular: 2000000, bonus: 500000, exempt: 0 });
    assert.equal(r.regularAfterContributions, 1630000);
    assert.equal(r.bonusAfterContributions, 407500);
});
test('2012 supergross threshold and unsupported inputs', () => {
    const r = netEarnings({ year: 2012, days: 366, regular: 4050000, bonus: 0, exempt: 0 });
    assert.equal(r.supplement, 236723);
    assert.throws(() => netEarnings({ year: 1992, days: 366, regular: 500000, bonus: 0, exempt: 0 }));
    assert.throws(() => netEarnings({ year: 1999, days: 1, regular: 10000, bonus: 1, exempt: 0 }));
});

test('1988 tax-exempt year-end payment', () => {
    const r = netEarnings({ year: 1988, days: 366, regular: 93000, bonus: 0, exempt: 7000 });
    assert.equal(r.net, 85175);
    assert.equal(r.valorised, 5859614);
});
test('1989 taxable year-end payment', () => {
    assert.equal(netEarnings({ year: 1989, days: 365, regular: 120000, bonus: 18000, exempt: 0 }).net, 111212);
});
test('2001 published discrepancy is explicit, not silently corrected', () => {
    const r = netEarnings({ year: 2001, days: 365, regular: 1995494, bonus: 180000, exempt: 0 });
    assert.equal(r.regularAfterContributions, 1746057);
    assert.equal(r.net, 1369205);
    assert.equal(1369206 - r.net, 1); // Published example differs by 1 HUF.
});

test('assumed mandate base is a subset, not extra earnings, and requires a narrow supported scenario', () => {
    const row = { year: 2019, regular: 6000000, bonus: 0, exempt: 0, days: 365, assumedMandateBase: 6000000 };
    const a = netEarnings(row);
    assert.equal(a.eligibleGross, 6000000);
    assert.equal(a.regularAfterContributions, 4980000);
    assert.equal(a.tax, 747000);
    assert.equal(a.net, 4233000);
    for (const invalid of [
        { year: 2012 },
        { year: 2020 },
        { year: 2021 },
        { assumedMandateBase: 0 },
        { assumedMandateBase: -1 },
        { assumedMandateBase: 1.5 },
        { assumedMandateBase: 6000001 },
        { bonus: 1 },
        { exempt: 1 },
        { capDays: 365 },
        { capAlreadyApplied: true },
        { minimumWageSupplement: { days: 1, gross: 10000 }, days: 364 },
    ])
        assert.throws(() => netEarnings({ ...row, ...invalid }), RangeError);
});

test('2020 old-law mandate subset requires explicit half-year scenario and recomputes annual PIT', () => {
    const row = {
        year: 2020,
        regular: 6000000,
        bonus: 0,
        exempt: 0,
        days: 366,
        assumedMandateBase: 2100000,
        assumedMandatePeriod: '2020-H1',
    };
    const a = netEarnings(row);
    assert.equal(a.eligibleGross, 6000000);
    assert.equal(a.regularAfterContributions, 4921500);
    assert.equal(a.tax, 738225);
    assert.equal(a.net, 4183275);
    for (const invalid of [
        { assumedMandatePeriod: undefined },
        { assumedMandatePeriod: '2020-H2' },
        { year: 2019 },
        { year: 2021 },
        { assumedMandateBase: undefined },
        { assumedMandateBase: 6000001 },
        { bonus: 1 },
        { capAlreadyApplied: true },
    ])
        assert.throws(() => netEarnings({ ...row, ...invalid }), RangeError);
});

test('2011–12 concurrent mandate assumption requires a proper subset and verified unchanged cap', () => {
    const row = {
        year: 2012,
        regular: 6000000,
        bonus: 0,
        exempt: 0,
        days: 366,
        capAlreadyApplied: true,
        assumedMandateBase: 2400000,
        assumedMandatePeriod: '2011-2012-concurrent-standard',
    };
    assert.equal(netEarnings(row).regularAfterContributions, 4926000);
    assert.equal(netEarnings({ ...row, year: 2011, days: 365 }).regularAfterContributions, 4986000);
    for (const invalid of [
        { year: 2010, days: 365 },
        { year: 2013, days: 365 },
        { year: 1998, days: 365 },
        { assumedMandatePeriod: undefined },
        { assumedMandateBase: undefined },
        { assumedMandateBase: 0 },
        { assumedMandateBase: 6000000 },
        { capAlreadyApplied: undefined },
        { capDays: 366 },
        { regular: 7942201 },
        { bonus: 1 },
        { assumedHistoricalRegime: 'standard-insured-mandate' },
        { assumedSequentialHistoricalMandateBase: 100 },
    ])
        assert.throws(() => netEarnings({ ...row, ...invalid }), RangeError);
});

test('1997–2004 concurrent mandate marker is restricted to a proper unchanged historical subset', () => {
    const row = {
        year: 2004,
        regular: 800000,
        bonus: 0,
        exempt: 0,
        days: 366,
        capAlreadyApplied: true,
        assumedMandateBase: 400000,
        assumedMandatePeriod: '1997-2004-concurrent-standard',
    };
    assert.equal(netEarnings(row).regularAfterContributions, 696000);
    for (const invalid of [
        { year: 1996 },
        { year: 2005, days: 365 },
        { year: 2011, days: 365 },
        { year: 2013, days: 365 },
        { assumedMandatePeriod: undefined },
        { assumedMandatePeriod: '2011-2012-concurrent-standard' },
        { assumedMandateBase: undefined },
        { assumedMandateBase: 0 },
        { assumedMandateBase: 800000 },
        { capAlreadyApplied: undefined },
        { capDays: 366 },
        { regular: 99999999 },
        { bonus: 1 },
        { assumedHistoricalRegime: 'standard-insured-mandate' },
        { assumedSequentialHistoricalMandateBase: 100 },
    ])
        assert.throws(() => netEarnings({ ...row, ...invalid }), RangeError);
});

test('2005–2009 concurrent mandate marker requires a proper unchanged historical subset', () => {
    const row = {
        year: 2006,
        regular: 800000,
        bonus: 0,
        exempt: 0,
        days: 365,
        capAlreadyApplied: true,
        assumedMandateBase: 400000,
        assumedMandatePeriod: '2005-2009-concurrent-standard',
    };
    assert.equal(netEarnings(row).regularAfterContributions, 690800);
    for (const invalid of [
        { year: 2004, days: 366 },
        { year: 2010 },
        { year: 2011 },
        { year: 2013 },
        { assumedMandatePeriod: undefined },
        { assumedMandatePeriod: '1997-2004-concurrent-standard' },
        { assumedMandateBase: undefined },
        { assumedMandateBase: 0 },
        { assumedMandateBase: 800000 },
        { capAlreadyApplied: undefined },
        { capDays: 365 },
        { regular: 99999999 },
        { bonus: 1 },
        { assumedHistoricalRegime: 'standard-insured-mandate' },
        { assumedSequentialHistoricalMandateBase: 100 },
    ])
        assert.throws(() => netEarnings({ ...row, ...invalid }), RangeError);
});

test('payment-only calendar years cannot manufacture divisor days or borrow synthetic days', () => {
    for (const year of [1988, 1991, 1996, 2009, 2010, 2012, 2013, 2025]) {
        for (const [regular, bonus, exempt] of [
            [10000, 0, 0],
            [0, 10000, 0],
            ...(year === 1988 ? [[0, 0, 10000]] : []),
        ]) {
            const row = { year, days: 0, regular, bonus, exempt };
            assert.throws(() => netEarnings(row), /Invalid actual days/);
            if (year >= 2013)
                assert.throws(
                    () => netEarnings({ ...row, minimumWageSupplement: { days: 30, gross: 100000 } }),
                    /Invalid actual days/,
                );
        }
    }
});

test('verified 2025 irregular payment increases earnings without increasing existing divisor', () => {
    const control = { year: 2025, days: 181, regular: 1800000, bonus: 0, exempt: 0 };
    const base = netEarnings(control),
        extra = netEarnings({ ...control, bonus: 600000 });
    // 18.5% deduction, then 15% notional PIT on the annualised regular
    // amount plus the irregular amount, prorated back to 181 days.
    assert.equal(extra.days, 181);
    assert.equal(extra.actualDays, 181);
    assert.equal(extra.bonusAfterContributions, 489000);
    assert.equal(extra.annualised - base.annualised, 489000);
    assert.equal(extra.net - base.net, 489000 - (extra.tax - base.tax));
    assert.ok(extra.net > base.net);
    assert.throws(() => netEarnings({ ...control, days: 0, regular: 0, bonus: 600000 }), RangeError);
});

test('historical EFO ceiling exclusion preserves whole pension gross and checks ordinary cap separately', () => {
    const row = {
        year: 2012,
        days: 102,
        regular: 2169480,
        bonus: 6000,
        exempt: 0,
        capAlreadyApplied: true,
        capDays: 100,
        assumedEfoOutsideCap: 5480,
    };
    const result = netEarnings(row);
    assert.equal(result.ceiling, 2170000);
    assert.equal(result.eligibleGross, 2175480);
    assert.equal(netEarnings({ ...row, regular: 5480, bonus: 0, days: 2, capDays: 0 }).eligibleGross, 5480);
    for (const invalid of [
        { regular: 2169481 },
        { assumedEfoOutsideCap: undefined },
        { assumedEfoOutsideCap: 0 },
        { assumedEfoOutsideCap: 5481 },
        { capDays: undefined },
        { capDays: 103 },
        { capDays: 0 },
        { capAlreadyApplied: false },
        { year: 2009 },
        { year: 2013 },
        { assumedMandateBase: 100 },
        { assumedEkhoBase: 100 },
    ])
        assert.throws(() => netEarnings({ ...row, ...invalid }), RangeError);
    assert.throws(() => netEarnings({ ...row, regular: 5480, bonus: 1, days: 2, capDays: 0 }), RangeError);
    assert.throws(
        () =>
            netEarnings({
                ...row,
                year: 2010,
                days: 365,
                regular: 2740 * 154,
                bonus: 0,
                capDays: 0,
                assumedEfoOutsideCap: 2740 * 154,
            }),
        RangeError,
    );
});
