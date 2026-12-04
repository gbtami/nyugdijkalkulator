import test from 'node:test';
import assert from 'node:assert/strict';
import { historicalGyesNettingReference as ref } from '../dist/historical-gyes-netting.js';
const base = { year: 1998, gross: 240000, days: 365, assumptionsConfirmed: true };
for (const [year, days, rate, after, tax, net, valorised] of [
    [1998, 365, 7, 223200, 0, 223200, 2438460],
    [1999, 365, 8, 220800, 17664, 203136, 1968997],
    [2000, 366, 8, 220800, 17664, 203136, 1767283],
])
    test(`historical GYES candidate ${year}`, () => {
        const r = ref({ ...base, year, days });
        assert.equal(r.benefit.pensionContributionRate, rate);
        assert.equal(r.benefit.afterContributions, after);
        assert.equal(r.included.tax, tax);
        assert.equal(r.included.net, net);
        assert.equal(r.included.valorised, valorised);
        assert.equal(r.included.days, days);
        assert.equal(r.excluded, null);
    });
const wage = {
    year: 1998,
    regular: 380000,
    bonus: 0,
    exempt: 0,
    days: 153,
    capAlreadyApplied: true,
    assumedMandateBase: 80000,
    assumedMandatePeriod: '1998-standard',
};
test('1998 complete annual candidate reuses detailed wage contribution components and recomputes PIT once', () => {
    const input = { ...base, gross: 105000, days: 212, wage },
        before = structuredClone(input),
        r = ref(input);
    assert.deepEqual(r.excluded, { net: 266442, days: 153, valorised: 2910879 });
    assert.deepEqual(r.included, {
        eligibleGross: 485000,
        days: 365,
        afterContributions: 435150,
        annualised: 435150,
        taxBeforeCredit: 102897,
        credit: 58015,
        annualTax: 44882,
        tax: 44882,
        net: 390268,
        valorised: 4263678,
    });
    assert.deepEqual(input, before);
});
test('partial GYES period is annualised and tax is scaled back to actual days', () => {
    const r = ref({ ...base, gross: 100000, days: 100 });
    assert.equal(r.included.annualised, 339450);
    assert.equal(r.included.days, 100);
    assert.equal(r.included.afterContributions, 93000);
    assert.equal(r.included.net, 93000 - r.included.tax);
});
for (const [label, extra] of [
    ['unconfirmed', { assumptionsConfirmed: false }],
    ['earlier year', { year: 1997 }],
    ['later year', { year: 2001 }],
    ['missing amount', { gross: null }],
    ['zero amount', { gross: 0 }],
    ['fractional amount', { gross: 2.5 }],
    ['zero days', { days: 0 }],
    ['extra days', { days: 366 }],
    ['fractional days', { days: 100.5 }],
    ['above benefit cap', { gross: 429001, days: 100 }],
    ['incompatible wage year', { days: 212, wage: { ...wage, year: 1999 } }],
    ['overlapping days', { days: 213, wage }],
    ['wage bonus', { days: 212, wage: { ...wage, bonus: 1 } }],
    ['unconfirmed cap', { days: 212, wage: { ...wage, capAlreadyApplied: false } }],
    ['wage above cap', { days: 212, wage: { ...wage, regular: 656371 } }],
    ['other contribution scenario', { days: 212, wage: { ...wage, assumedEarlyEntrepreneurBase: 10 } }],
])
    test(`historical GYES reference rejects ${label}`, () =>
        assert.throws(() => ref({ ...base, ...extra }), RangeError));
