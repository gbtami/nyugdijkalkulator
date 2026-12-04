import test from 'node:test';
import assert from 'node:assert/strict';
import { compareFavourable, favourableDemo, isolatedGyesYear, isolatedBenefitYear } from '../dist/favourable.js';
import { calculatePension } from '../dist/pension.js';
import { yearDays } from '../dist/historical.js';
import { factorThousandths } from '../dist/valorisation-2026.js';
import { roundProduct } from '../dist/rounding.js';
const common = () => ({
    start: '2026-12-01',
    historyConfirmed: true,
    serviceDays: 20 * 365,
    amountServiceDays: 20 * 365,
    pensionType: 'full',
    delayDays: 0,
    earnings: Array.from({ length: 11 }, (_, i) => ({
        year: 2013 + i,
        days: yearDays(2013 + i),
        regular: 3600000,
        bonus: 0,
        exempt: 0,
    })),
});
const gyes = () => isolatedGyesYear({ year: 2024, gross: 342000, days: 366, isolatedConfirmed: true });
const group = (...years) => ({ alternativesConfirmed: true, years });
test('isolated GYES uses pension contribution only and no personal income tax', () => {
    assert.deepEqual(gyes(), { year: 2024, included: { net: 307800, days: 366 }, excluded: null });
});
test('inclusion and exclusion independently compute pension; service time does not change', () => {
    const r = favourableDemo(),
        base = calculatePension(common());
    assert.equal(r.excluded.final, 239640);
    assert.equal(r.included.final, 224130);
    assert.equal(r.preferred, 'excluded');
    assert.equal(r.difference, 15510);
    assert.equal(r.excluded.total, base.total);
    assert.equal(r.excluded.days, base.days);
    assert.equal(r.included.days - base.days, 366);
    assert.equal(r.included.total - base.total, roundProduct(307800, factorThousandths(2024), 1000));
    assert.equal(r.included.serviceYears, r.excluded.serviceYears);
    assert.equal(r.included.percent, r.excluded.percent);
});
test('a favourable inclusion wins, including for an independently reviewed historical annual alternative', () => {
    const r = compareFavourable(common(), group({ year: 1991, included: { net: 1000000, days: 365 }, excluded: null }));
    assert.equal(r.preferred, 'included');
    assert.ok(r.included.final > r.excluded.final);
});
test('mixed annual alternatives are complete replacements, not added gross or double counted days', () => {
    const r = compareFavourable(
        common(),
        group({ year: 2000, included: { net: 123456, days: 366 }, excluded: { net: 100000, days: 200 } }),
    );
    assert.equal(r.included.days - r.excluded.days, 166);
    assert.equal(
        r.included.total - r.excluded.total,
        roundProduct(123456, factorThousandths(2000), 1000) - roundProduct(100000, factorThousandths(2000), 1000),
    );
});
test('group compared as a whole across years; no independent cherry picking', () => {
    const r = compareFavourable(
        common(),
        group(gyes(), { year: 2025, included: { net: 20000000, days: 365 }, excluded: null }),
    );
    assert.equal(r.included.annual.length, 2);
    assert.equal(r.excluded.annual.length, 0);
    assert.equal(r.preferred, 'included');
});
test('identical or rounding-equivalent results are a tie', () => {
    const r = compareFavourable(
        common(),
        group({ year: 2024, included: { net: 100000, days: 100 }, excluded: { net: 100000, days: 100 } }),
    );
    assert.equal(r.preferred, 'tie');
    assert.equal(r.difference, 0);
});
test('unconfirmed group or isolated benefit cannot be evaluated', () => {
    assert.throws(() => compareFavourable(common(), { alternativesConfirmed: false, years: [gyes()] }));
    assert.throws(() => isolatedGyesYear({ year: 2024, gross: 342000, days: 366, isolatedConfirmed: false }));
    assert.throws(() => isolatedGyesYear({ year: 1999, gross: 100000, days: 365, isolatedConfirmed: true }));
});
test('invalid earnings, dates, duplicates and overlapping years rejected', () => {
    for (const row of [
        { ...gyes(), year: 2013 },
        { ...gyes(), year: 2027 },
        { ...gyes(), included: { net: -1, days: 1 } },
        { ...gyes(), included: { net: 1, days: 367 } },
        { ...gyes(), year: 2026, included: { net: 1, days: 365 } },
        { ...gyes(), excluded: { net: 100, days: 0 } },
    ])
        assert.throws(() => compareFavourable(common(), group(row)));
    assert.throws(() => compareFavourable(common(), group(gyes(), gyes())));
    assert.throws(() => compareFavourable({ ...common(), start: '2027-01-01' }, group(gyes())));
    assert.throws(() => compareFavourable(common(), group()));
});
test('insufficient common coverage and supplementation fail closed', () => {
    assert.throws(() => compareFavourable({ ...common(), earnings: common().earnings.slice(0, 1) }, group(gyes())));
    assert.throws(() => compareFavourable({ ...common(), pre1988Exhausted: true }, group(gyes())));
});

test('mixed benefit comparison checks coverage on the entire excluded baseline', async () => {
    const { compareAssumedBenefit } = await import('../dist/favourable.js');
    const wage = { year: 2024, regular: 2700000, bonus: 0, exempt: 0, days: 276 };
    const earnings = Array.from({ length: 10 }, (_, i) => ({
        year: 2013 + i,
        regular: 3600000,
        bonus: 0,
        exempt: 0,
        days: 365,
    }));
    const common = {
        start: '2026-12-01',
        historyConfirmed: true,
        earnings: [...earnings, wage],
        serviceDays: 7600,
        amountServiceDays: 7600,
        pensionType: 'full',
        delayDays: 0,
    };
    const benefit = { kind: 'jobseekerAllowance', year: 2024, gross: 600000, days: 90 };
    const c = compareAssumedBenefit(common, benefit, wage);
    assert.equal(c.requiredDays, 3800);
    assert.equal(c.excluded.days, 3926);
    assert.equal(c.included.days, 4016);
    assert.equal(c.commonAnnual.length, 10);
    assert.throws(() => compareAssumedBenefit(common, benefit, { ...wage, regular: 1 }), RangeError);
    assert.throws(() => compareAssumedBenefit(common, benefit, { ...wage, days: 277 }), RangeError);
    assert.throws(() => compareAssumedBenefit({ ...common, earnings }, benefit, wage), RangeError);
});

// Numerical sensitivity only: the separate calls below are counterfactual
// groupings, NOT a rule allowing automatic selection of individual periods.
test('collective childcare inclusion can lose even when GYED alone would win', () => {
    const input = {
        ...common(),
        earnings: Array.from({ length: 11 }, (_, i) => ({
            year: 2012 + i,
            days: yearDays(2012 + i),
            regular: 1200000,
            bonus: 0,
            exempt: 0,
        })),
    };
    const low = isolatedBenefitYear({ year: 2023, kind: 'gyes', gross: 342000, days: 365, isolatedConfirmed: true });
    const high = isolatedBenefitYear({ year: 2024, kind: 'gyed', gross: 4000000, days: 366, isolatedConfirmed: true });
    const both = compareFavourable(input, group(low, high));
    const onlyLow = compareFavourable(input, group(low)),
        onlyHigh = compareFavourable(input, group(high));
    assert.equal(both.excluded.final, 89275);
    assert.equal(both.included.final, 88145);
    assert.equal(onlyLow.included.final, 83240);
    assert.equal(onlyHigh.included.final, 94085);
    assert.equal(both.preferred, 'excluded');
    assert.equal(onlyHigh.preferred, 'included');
    assert.equal(both.included.days - both.excluded.days, 731);
    assert.equal(both.included.serviceYears, both.excluded.serviceYears);
    assert.deepEqual(compareFavourable(input, group(high, low)), both);
});

// December review F3 and F4. The inputs are already-classified actual days;
// no supplementation, no new grouping rule and no PDF evidence inference.
const boundaryCommon = (days, amountServiceDays = 7300) => ({
    start: '2026-01-01',
    historyConfirmed: true,
    serviceDays: 7300,
    amountServiceDays,
    pensionType: 'full',
    delayDays: 0,
    earnings: Array.from({ length: Math.ceil(days / 365) }, (_, i) => ({
        year: 2000 + i,
        days: Math.min(365, days - i * 365),
        regular: 1800000,
        bonus: 0,
        exempt: 0,
    })),
});
const boundaryPair = (included, excluded) =>
    group({ year: 2025, included: { net: 250000, days: included }, excluded: { net: 120000, days: excluded } });
test('phase 384 F3 validates coverage on complete alternatives, not common rows', () => {
    const input = boundaryCommon(3649),
        r = compareFavourable(input, boundaryPair(2, 1));
    assert.equal(r.requiredDays, 3650);
    assert.equal(r.included.days, 3651);
    assert.equal(r.excluded.days, 3650);
    const a = calculatePension({ ...boundaryCommon(3650), earnings: boundaryCommon(3650).earnings });
    assert.equal(a.requiredDays, 3650);
    assert.equal(
        r.commonAnnual.reduce((n, y) => n + y.days, 0),
        3649,
    );
    assert.throws(() => calculatePension(input), /Confirm pre-1988/);
    assert.throws(
        () => compareFavourable(boundaryCommon(3648), boundaryPair(2, 1)),
        /Insufficient earnings coverage in alternative/,
    );
    assert.throws(
        () => compareFavourable(boundaryCommon(3648), boundaryPair(1, 2)),
        /Insufficient earnings coverage in alternative/,
    );
});
test('phase 384 F4 rejects either over-service alternative, not proportional amount service', () => {
    assert.throws(() => compareFavourable(boundaryCommon(7300), boundaryPair(2, 1)), /exceed recognised service/);
    assert.throws(() => compareFavourable(boundaryCommon(7299), boundaryPair(1, 2)), /exceed recognised service/);
    const r = compareFavourable(boundaryCommon(7298, 6500), boundaryPair(2, 1));
    assert.equal(r.included.days, 7300);
    assert.equal(r.excluded.days, 7299);
    assert.equal(r.included.serviceYears, 17);
    assert.equal(r.excluded.serviceYears, 17);
});
