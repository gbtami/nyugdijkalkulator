import test from 'node:test';
import assert from 'node:assert/strict';
import { netAssumedBenefit, netIsolatedBenefit } from '../dist/benefit-netting.js';
import { isolatedBenefitYear, isolatedGyesYear, compareFavourable } from '../dist/favourable.js';
import { netEarnings } from '../dist/net-earnings.js';
import { yearDays } from '../dist/historical.js';
const input = (kind, year, overrides = {}) => ({
    kind,
    year,
    gross: 120000,
    days: yearDays(year),
    isolatedConfirmed: true,
    ...overrides,
});
for (const year of [2013, 2014, 2015, 2016, 2019, 2020, 2021, 2026]) {
    for (const kind of ['gyes', 'gyet'])
        test(`${kind} ${year} uses only pension contributions`, () => {
            const r = netIsolatedBenefit(input(kind, year));
            assert.equal(r.pensionContribution, 12000);
            assert.equal(r.tax, 0);
            assert.equal(r.net, 108000);
            assert.equal(r.taxExempt, true);
        });
}
for (const [year, tax, net] of [
    [2013, 17280, 90720],
    [2014, 17280, 90720],
    [2015, 17280, 90720],
    [2016, 16200, 91800],
    [2020, 16200, 91800],
    [2024, 16200, 91800],
]) {
    for (const kind of ['gyed', 'jobseekerAllowance'])
        test(`${kind} ${year} deducts notional tax after pension contributions`, () => {
            const r = netIsolatedBenefit(input(kind, year));
            assert.equal(r.pensionContribution, 12000);
            assert.equal(r.tax, tax);
            assert.equal(r.net, net);
            assert.equal(r.taxExempt, false);
            assert.notEqual(
                r.net,
                netEarnings({ year, days: yearDays(year), regular: 120000, bonus: 0, exempt: 0 }).net,
            );
        });
}
test('partial leap year annualisation and tax prorating use existing rounding convention', () => {
    const r = netIsolatedBenefit(input('gyed', 2016, { gross: 100003, days: 73 }));
    assert.equal(r.afterContributions, 90003);
    assert.equal(r.annualised, 451248);
    assert.equal(r.annualTax, 67687);
    assert.equal(r.tax, 13500);
    assert.equal(r.net, 76503);
});
test('ordinary jobseeker allowance remains supported in 2026; no other jobseeker benefit inferred', () => {
    assert.equal(netIsolatedBenefit(input('jobseekerAllowance', 2026)).net, 91800);
    assert.throws(() => netIsolatedBenefit(input('preRetirementAllowance', 2026)));
});
test('invalid or historically unverified inputs fail closed', () => {
    for (const r of [
        input('gyes', 2012),
        input('gyed', 2025),
        input('gyed', 2026),
        input('unemployment', 2014),
        input('gyet', 2024, { isolatedConfirmed: false }),
        input('gyes', 2024, { gross: 0 }),
        input('gyes', 2024, { gross: 1.5 }),
        input('gyes', 2024, { days: 367 }),
        input('gyes', 2024, { days: 0 }),
        input('gyes', 2024, { days: 2.5 }),
        input('gyes', 2024, { year: 2027 }),
    ])
        assert.throws(() => netIsolatedBenefit(r), RangeError);
});
test('adapter returns a complete annual alternative and preserves GYES compatibility', () => {
    assert.deepEqual(isolatedBenefitYear(input('gyed', 2014)), {
        year: 2014,
        included: { net: 90720, days: 365 },
        excluded: null,
    });
    assert.deepEqual(isolatedGyesYear(input('gyes', 2014)), isolatedBenefitYear(input('gyes', 2014)));
});
test('benefit alternative flows through full comparison without changing service duration', () => {
    const common = {
        start: '2026-12-01',
        historyConfirmed: true,
        serviceDays: 20 * 365,
        amountServiceDays: 20 * 365,
        pensionType: 'full',
        delayDays: 0,
        earnings: Array.from({ length: 11 }, (_, i) => ({
            year: 2015 + i,
            days: yearDays(2015 + i),
            regular: 3600000,
            bonus: 0,
            exempt: 0,
        })),
    };
    const benefit = isolatedBenefitYear(input('gyed', 2014));
    const result = compareFavourable(common, { alternativesConfirmed: true, years: [benefit] });
    assert.equal(result.included.days - result.excluded.days, 365);
    assert.equal(result.included.annual[0].net, 90720);
    assert.equal(result.included.serviceYears, result.excluded.serviceYears);
    assert.equal(result.preferred, 'excluded');
});

test('automatic assumed benefits enforce their narrower period and category bounds without manual confirmations', () => {
    const valid = { kind: 'jobseekerAllowance', year: 2024, gross: 600000, days: 90 };
    assert.equal(netAssumedBenefit(valid).net, 459000);
    for (const overrides of [
        { days: 91 },
        { days: 0 },
        { days: 1.5 },
        { year: 2020 },
        { year: 2026 },
        { kind: 'gyed' },
        { kind: 'preRetirementAllowance' },
        { kind: 'gyet', days: 365 },
        { kind: 'gyed', year: 2025, days: 365 },
    ])
        assert.throws(() => netAssumedBenefit({ ...valid, ...overrides }), RangeError);
});

test('broad historical unemployment source classification never implies an included-netting regime', () => {
    assert.throws(() => netIsolatedBenefit(input('historicalUnemploymentBenefit', 2024)), RangeError);
    assert.throws(() => netAssumedBenefit(input('historicalUnemploymentBenefit', 2024)), RangeError);
});

test('combined historical unemployment label does not authorize included netting', () => {
    assert.throws(() => netIsolatedBenefit(input('unemploymentAllowanceOrEarningsReplacement', 2024)), RangeError);
    assert.throws(() => netAssumedBenefit(input('unemploymentAllowanceOrEarningsReplacement', 2024)), RangeError);
});

test('taxable unemployment reporting family does not authorize included netting', () => {
    assert.throws(() => netIsolatedBenefit(input('taxableUnemploymentBenefit', 2024)), RangeError);
    assert.throws(() => netAssumedBenefit(input('taxableUnemploymentBenefit', 2024)), RangeError);
});
