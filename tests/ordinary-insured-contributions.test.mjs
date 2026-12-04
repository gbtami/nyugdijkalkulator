import test from 'node:test';
import assert from 'node:assert/strict';
import { ordinaryInsuredContribution } from '../dist/ordinary-insured-contributions.js';
import { netEarnings } from '../dist/net-earnings.js';
import { calculatePension } from '../dist/pension.js';
import { yearDays } from '../dist/historical.js';

// All amounts, intervals and combinations are invented; these are arithmetic
// regression tests, not official worked examples or evidence of legal parity.
const sole = {
    kind: 'primary-sole-proprietor',
    paymentFrom: '1995-05-01',
    paymentTo: '1995-08-31',
    gross: 160000,
    regimeConfirmed: true,
};
const company = {
    kind: 'primary-company-member',
    paymentFrom: '1996-07-01',
    paymentTo: '1996-12-31',
    gross: 200000,
    regimeConfirmed: true,
};
const row = {
    year: 1996,
    days: 366,
    regular: 180000,
    bonus: 10000,
    exempt: 0,
    capAlreadyApplied: true,
    ordinaryInsuredIncome: company,
};

test('primary sole proprietor 1995: personal contributions only', () => {
    const r = ordinaryInsuredContribution(sole);
    assert.equal(r.rate, 10);
    assert.equal(r.afterContributions, 144000);
    assert.equal(r.contributions, 16000);
});
test('primary company member 1996: personal contributions only', () => {
    assert.equal(ordinaryInsuredContribution(company).afterContributions, 180000);
});
test('documented interval boundaries are explicit, not extrapolated', () => {
    assert.equal(ordinaryInsuredContribution({ ...sole, paymentFrom: '1995-04-01', paymentTo: '1995-12-31' }).rate, 10);
    assert.equal(
        ordinaryInsuredContribution({ ...company, paymentFrom: '1996-01-01', paymentTo: '1996-12-31' }).rate,
        10,
    );
    for (const x of [
        { ...sole, paymentFrom: '1995-03-31' },
        { ...sole, paymentTo: '1996-01-01' },
        { ...company, paymentFrom: '1995-12-31' },
        { ...company, paymentTo: '1997-01-01' },
        { ...sole, kind: 'mixed-insured' },
        { ...sole, paymentFrom: '1995-02-30' },
        { ...sole, paymentTo: '1995-04-01' },
        { ...sole, gross: 0 },
        { ...sole, gross: 1.5 },
        { ...sole, regimeConfirmed: false },
    ])
        assert.throws(() => ordinaryInsuredContribution(x));
});
test('different ordinary contribution regimes are combined before annual tax, not taxed separately', () => {
    const r = netEarnings(row);
    assert.equal(r.eligibleGross, 390000);
    assert.equal(r.regularAfterContributions, 159300 + 180000);
    assert.equal(r.bonusAfterContributions, 8850);
    assert.equal(r.annualised, 348150);
    // 1996 annual progressive table: 150000*20% + 70000*25% + 128150*35%.
    assert.equal(r.tax, 92353);
    assert.equal(r.net, 255797);
    assert.equal(r.ordinaryInsuredContribution.rate, 10);
    assert.equal(r.contributionRate, 11.5);
});
test('isolated reviewed nonemployee gross can enter the ordinary pension pipeline', () => {
    const isolated = {
        year: 1995,
        days: 123,
        regular: 0,
        bonus: 0,
        exempt: 0,
        capAlreadyApplied: true,
        ordinaryInsuredIncome: sole,
    };
    const r = netEarnings(isolated);
    assert.equal(r.eligibleGross, 160000);
    assert.equal(r.regularAfterContributions, 144000);
    const common = Array.from({ length: 12 }, (_, i) => ({
        year: 2013 + i,
        days: yearDays(2013 + i),
        regular: 3600000,
        bonus: 0,
        exempt: 0,
    }));
    const input = {
        start: '2026-12-01',
        historyConfirmed: true,
        earnings: common,
        serviceDays: 7300,
        amountServiceDays: 7300,
        pensionType: 'full',
        delayDays: 0,
    };
    const base = calculatePension(input),
        mixed = calculatePension({ ...input, earnings: [...common, isolated, row] });
    assert.equal(mixed.days, base.days + 123 + 366);
    assert.equal(mixed.total, base.total + r.valorised + netEarnings(row).valorised);
});
test('combined cap, matching year and confirmation are required', () => {
    for (const x of [
        { ...row, capAlreadyApplied: false },
        { ...row, ordinaryInsuredIncome: sole },
        { ...row, regular: 900000 },
        { ...row, days: 1 },
        { ...row, ordinaryInsuredIncome: { ...company, regimeConfirmed: false } },
        { ...row, days: 0 },
    ])
        assert.throws(() => netEarnings(x));
});

const reviewed = (kind, from, to, gross = 100000) => ({
    kind,
    paymentFrom: from,
    paymentTo: to,
    gross,
    regimeConfirmed: true,
});
for (const [year, rate, net, last] of [
    [2005, 16.5, 83500, '12-31'],
    [2006, 17.1, 82900, '12-31'],
    [2007, 19.5, 80500, '12-31'],
    [2008, 19.5, 80500, '12-31'],
    [2009, 19.5, 80500, '06-30'],
]) {
    test(`standard entrepreneur ${year}: MÁK annex 2, exact deduction`, () => {
        const r = ordinaryInsuredContribution(reviewed('standard-entrepreneur', `${year}-01-01`, `${year}-${last}`));
        assert.equal(r.rate, rate);
        assert.equal(r.afterContributions, net);
        assert.equal(r.contributions, 100000 - net);
    });
}
test('entrepreneur regime rejects unverified years and 2009 threshold transition', () => {
    for (const [from, to] of [
        ['1996-01-01', '1996-12-31'],
        ['2009-06-01', '2009-07-01'],
        ['2009-07-01', '2009-12-31'],
        ['2010-01-01', '2010-01-10'],
    ])
        assert.throws(() => ordinaryInsuredContribution(reviewed('standard-entrepreneur', from, to)), /Unsupported/);
});
for (const year of [2020, 2021, 2022, 2023, 2024, 2025, 2026]) {
    test(`unified insured regime ${year}: 18.5%`, () => {
        const r = ordinaryInsuredContribution(
            reviewed('standard-unified-insured', year === 2020 ? '2020-07-01' : `${year}-01-01`, `${year}-12-31`),
        );
        assert.equal(r.rate, 18.5);
        assert.equal(r.afterContributions, 81500);
    });
}
test('unified regime rejects pre-transition, cross-year and future payments', () => {
    for (const [from, to] of [
        ['2020-06-30', '2020-07-01'],
        ['2019-01-01', '2019-12-31'],
        ['2025-12-31', '2026-01-01'],
        ['2027-01-01', '2027-12-31'],
    ])
        assert.throws(() => ordinaryInsuredContribution(reviewed('standard-unified-insured', from, to)));
});
test('historical entrepreneur mixed annual netting applies different rates before annual tax', () => {
    const r = netEarnings({
        year: 2007,
        days: 365,
        regular: 1000000,
        bonus: 0,
        exempt: 0,
        capAlreadyApplied: true,
        capDays: 365,
        ordinaryInsuredIncome: reviewed('standard-entrepreneur', '2007-07-01', '2007-12-31', 1000000),
    });
    assert.equal(r.regularAfterContributions, 1635000);
    assert.equal(r.annualised, 1635000);
    assert.equal(r.taxBeforeCredit, 294300);
    assert.equal(r.credit, 108000);
    assert.equal(r.net, 1448700);
});
test('modern reviewed mixed income netting, with no historical cap', () => {
    const r = netEarnings({
        year: 2024,
        days: 366,
        regular: 1000000,
        bonus: 0,
        exempt: 0,
        capAlreadyApplied: true,
        ordinaryInsuredIncome: reviewed('standard-unified-insured', '2024-07-01', '2024-12-31', 1000000),
    });
    assert.equal(r.ceiling, null);
    assert.equal(r.regularAfterContributions, 1630000);
    assert.equal(r.tax, 244500);
    assert.equal(r.net, 1385500);
});

for (const year of Array.from({ length: 10 }, (_, i) => 2010 + i)) {
    test(`standard entrepreneur ${year}: reviewed same-base contributions`, () => {
        const rate = year === 2010 ? 17 : year === 2011 ? 17.5 : 18.5;
        const r = ordinaryInsuredContribution(
            reviewed('standard-entrepreneur', year === 2010 ? '2010-01-11' : `${year}-01-01`, `${year}-12-31`),
        );
        assert.equal(r.rate, rate);
        assert.equal(r.afterContributions, 100000 - rate * 1000);
    });
}
test('2010 transition and 2020 H1 remain blocked; confirmation required', () => {
    for (const [from, to] of [
        ['2010-01-10', '2010-01-11'],
        ['2009-12-31', '2010-01-11'],
        ['2019-12-31', '2020-01-01'],
        ['2020-01-01', '2020-06-30'],
    ])
        assert.throws(() => ordinaryInsuredContribution(reviewed('standard-entrepreneur', from, to)));
    assert.throws(() =>
        ordinaryInsuredContribution({
            ...reviewed('standard-entrepreneur', '2019-01-01', '2019-12-31'),
            regimeConfirmed: false,
        }),
    );
});
test('2012 versus 2013 reviewed entrepreneur cap and tax transition', () => {
    const input = { days: 365, regular: 0, bonus: 0, exempt: 0, capAlreadyApplied: true, capDays: 365 };
    const component = (year) => reviewed('standard-entrepreneur', `${year}-01-01`, `${year}-12-31`, 9000000);
    assert.throws(() => netEarnings({ ...input, year: 2012, ordinaryInsuredIncome: component(2012) }));
    const r = netEarnings({ ...input, year: 2013, ordinaryInsuredIncome: component(2013) });
    assert.equal(r.ceiling, null);
    assert.equal(r.regularAfterContributions, 7335000);
    assert.equal(r.supplement, 0);
});

for (const year of Array.from({ length: 10 }, (_, i) => 2010 + i)) {
    test(`standard insured mandate ${year}: no labour-market contribution`, () => {
        const rate = year === 2010 ? 15.5 : year === 2011 ? 16 : 17;
        const r = ordinaryInsuredContribution(
            reviewed('standard-insured-mandate', year === 2010 ? '2010-01-11' : `${year}-01-01`, `${year}-12-31`),
        );
        assert.equal(r.rate, rate);
        assert.equal(r.afterContributions, 100000 - rate * 1000);
    });
}
test('mandate regime rejects unsupported, transitional and unconfirmed payments', () => {
    for (const [from, to] of [
        ['1996-01-01', '1996-12-31'],
        ['2010-01-10', '2010-01-11'],
        ['2019-12-31', '2020-01-01'],
        ['2020-01-01', '2020-06-30'],
        ['2020-07-01', '2020-12-31'],
    ])
        assert.throws(() => ordinaryInsuredContribution(reviewed('standard-insured-mandate', from, to)));
    assert.throws(() =>
        ordinaryInsuredContribution({
            ...reviewed('standard-insured-mandate', '2019-01-01', '2019-12-31'),
            regimeConfirmed: false,
        }),
    );
});
test('reviewed mandate and employee netting combine before annual tax', () => {
    const r = netEarnings({
        year: 2019,
        days: 365,
        regular: 1000000,
        bonus: 0,
        exempt: 0,
        capAlreadyApplied: true,
        ordinaryInsuredIncome: reviewed('standard-insured-mandate', '2019-07-01', '2019-12-31', 1000000),
    });
    assert.equal(r.regularAfterContributions, 1645000);
    assert.equal(r.tax, 246750);
    assert.equal(r.net, 1398250);
});
test('mandate cap transition is not bypassed by a reviewed contribution rate', () => {
    const base = { days: 365, regular: 0, bonus: 0, exempt: 0, capAlreadyApplied: true, capDays: 365 };
    const component = (year) => reviewed('standard-insured-mandate', `${year}-01-01`, `${year}-12-31`, 9000000);
    assert.throws(() => netEarnings({ ...base, year: 2012, ordinaryInsuredIncome: component(2012) }));
    assert.equal(
        netEarnings({ ...base, year: 2013, ordinaryInsuredIncome: component(2013) }).regularAfterContributions,
        7470000,
    );
});

// Earlier ordinary regimes, under the explicitly reviewed common-base contract.
for (const [year, rate] of [
    [1997, 10],
    [1998, 10],
    [1999, 11],
    [2000, 11],
    [2001, 11],
    [2002, 11],
    [2003, 11.5],
    [2004, 12.5],
]) {
    for (const kind of ['standard-entrepreneur', 'standard-insured-mandate']) {
        test(`${kind} ${year}: documented common-base personal deductions`, () => {
            const r = ordinaryInsuredContribution(reviewed(kind, `${year}-01-01`, `${year}-12-31`));
            assert.equal(r.rate, rate);
            assert.equal(r.afterContributions, 100000 - rate * 1000);
            assert.equal(ordinaryInsuredContribution(reviewed(kind, `${year}-06-01`, `${year}-06-30`)).rate, rate);
        });
    }
}
test('earlier ordinary income refuses cross-year payments and unsupported regime boundaries', () => {
    for (const kind of ['standard-entrepreneur', 'standard-insured-mandate']) {
        assert.throws(() => ordinaryInsuredContribution(reviewed(kind, '1996-12-31', '1997-01-01')));
        assert.throws(() => ordinaryInsuredContribution(reviewed(kind, '2003-12-31', '2004-01-01')));
        assert.throws(() => ordinaryInsuredContribution(reviewed(kind, '2004-12-31', '2005-01-01')));
        assert.throws(() =>
            ordinaryInsuredContribution({ ...reviewed(kind, '1998-01-01', '1998-12-31'), regimeConfirmed: false }),
        );
    }
    assert.throws(() => ordinaryInsuredContribution(reviewed('standard-insured-mandate', '2005-12-31', '2006-01-01')));
});
test('1998 mixed ordinary netting uses a single annual tax calculation and verified cap', () => {
    const component = reviewed('standard-insured-mandate', '1998-07-01', '1998-12-31', 200000);
    const input = {
        year: 1998,
        days: 365,
        regular: 300000,
        bonus: 0,
        exempt: 0,
        capDays: 365,
        capAlreadyApplied: true,
        ordinaryInsuredIncome: component,
    };
    const r = netEarnings(input);
    assert.equal(r.eligibleGross, 500000);
    assert.equal(r.regularAfterContributions, 445500);
    assert.equal(r.annualised, 445500);
    assert.equal(r.ordinaryInsuredContribution.rate, 10);
    assert.throws(() => netEarnings({ ...input, capAlreadyApplied: false }));
    assert.throws(() => netEarnings({ ...input, capDays: 1 }));
    // Tax is the existing pension-specific notional-tax model, not actual payroll tax.
});

// Phase 134: pension-specific standard mandate deductions, not payroll rates.
for (const [year, rate] of [
    [2005, 12.5],
    [2006, 13.1],
    [2007, 15.5],
    [2008, 15.5],
    [2009, 15.5],
])
    test(`standard mandate ${year}: no employee or entrepreneur levy`, () => {
        const result = ordinaryInsuredContribution(
            reviewed('standard-insured-mandate', `${year}-01-01`, `${year}-12-31`),
        );
        assert.equal(result.rate, rate);
        assert.equal(result.afterContributions, 100000 - rate * 1000);
    });
for (const [year, from, to, rate] of [
    [2006, '01-01', '08-31', 13.1],
    [2006, '09-01', '12-31', 13.1],
    [2006, '08-31', '09-01', 13.1],
    [2009, '01-01', '06-30', 15.5],
    [2009, '07-01', '12-31', 15.5],
    [2009, '06-30', '07-01', 15.5],
])
    test(`mandate pension rate ${year}-${from} to ${to} does not change at payroll/entrepreneur transition`, () => {
        assert.equal(
            ordinaryInsuredContribution(reviewed('standard-insured-mandate', `${year}-${from}`, `${year}-${to}`)).rate,
            rate,
        );
    });

// The pension-specific health override is independent of the September payroll transition.
for (const [from, to] of [
    ['01-01', '08-31'],
    ['09-01', '12-31'],
    ['08-31', '09-01'],
])
    test(`2006 entrepreneur ${from}–${to} uses the pension-specific rate`, () => {
        const r = ordinaryInsuredContribution(reviewed('standard-entrepreneur', `2006-${from}`, `2006-${to}`));
        assert.equal(r.rate, 17.1);
        assert.equal(r.afterContributions, 82900);
        assert.equal(r.contributions, 17100);
    });
