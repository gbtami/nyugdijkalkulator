import test from 'node:test';
import assert from 'node:assert/strict';
import {
    agriculturalProducerServiceReference as reference,
    agriculturalProducerFullYearNettingReference as netting,
} from '../dist/pdf/agricultural-producer-reference.js';

for (const [base, amount] of [
    [894000, 183],
    [1788000, 365],
    [2000000, 365],
    [1, 1],
])
    test(`2019 confirmed agricultural base ${base}`, () => {
        const t = reference('2019-01-01', '2019-12-31', base, 365);
        assert.equal(t.minimumWageTotal, 1788000);
        assert.equal(t.insuredDays, 365);
        assert.equal(t.amountDays, amount);
    });
test('2008 leap-year boundary accepts a confirmed half-minimum base', () => {
    const t = reference('2008-01-01', '2008-12-31', 414000, 366);
    assert.equal(t.minimumWageTotal, 828000);
    assert.equal(t.amountDays, 183);
});
test('partial month uses the existing daily reference', () => {
    const t = reference('2019-02-01', '2019-02-10', 25000, 10);
    assert.equal(t.amountDays, 6);
    assert.equal(t.insuredDays, 10);
});
for (const [a, b, g, d] of [
    ['2007-01-01', '2007-12-31', 400000, 365],
    ['2020-01-01', '2020-12-31', 1000000, 366],
    ['2027-01-01', '2027-12-31', 1000000, 365],
    ['2019-01-01', '2020-01-01', 894000, 366],
    ['2019-02-30', '2019-03-10', 20000, 10],
    ['2019-01-01', '2019-12-31', 894000, 364],
    ['2019-01-01', '2019-12-31', 0, 365],
    ['2019-01-01', '2019-12-31', -1, 365],
    ['2019-01-01', '2019-12-31', 1.5, 365],
])
    test(`reject unsupported agricultural reference ${a} ${b} ${g} ${d}`, () =>
        assert.equal(reference(a, b, g, d), undefined));

// Phase 99: a 2026 award uses the confirmed eligible base, not the repealed
// 6%-of-revenue rule. Candidate rates are compared, never chosen automatically.
for (const [year, days, baselineNet, ordinaryNet, reducedNet] of [
    [2013, 365, 684600, 697200, 722400],
    [2015, 365, 684600, 697200, 722400],
    [2016, 366, 692750, 705500, 731000],
    [2019, 365, 692750, 705500, 731000],
])
    test(`producer netting comparison ${year}`, () => {
        const t = netting(year, 1000000, days);
        assert.equal(t.service.gross, 1000000);
        assert.equal(t.service.insuredDays, days);
        assert.equal(t.baseline.eligibleGross, 1000000);
        assert.equal(t.baseline.days, days);
        assert.equal(t.baseline.contributionRate, 18.5);
        assert.equal(t.baseline.net, baselineNet);
        assert.equal(t.candidates.ordinaryOrHigherBase.rate, 17);
        assert.equal(t.candidates.ordinaryOrHigherBase.net, ordinaryNet);
        assert.equal(t.candidates.reducedBase.rate, 14);
        assert.equal(t.candidates.reducedBase.net, reducedNet);
        assert.equal(t.candidates.ordinaryOrHigherBase.afterContributions, 830000);
        assert.equal(t.candidates.reducedBase.afterContributions, 860000);
        assert.equal(
            t.candidates.reducedBase.valorised,
            Math.round((reducedNet * t.baseline.factorThousandths) / 1000),
        );
    });
test('producer comparison retains proportional service separately from earnings', () => {
    const t = netting(2019, 894000, 365);
    assert.equal(t.service.amountDays, 183);
    assert.equal(t.baseline.days, 365);
    assert.equal(t.baseline.eligibleGross, 894000);
    assert.equal(t.baseline.net, 619318);
    assert.equal(t.candidates.ordinaryOrHigherBase.net, 630717);
    assert.equal(t.candidates.reducedBase.net, 653514);
});
for (const [year, base, days] of [
    [2012, 1000000, 366],
    [2020, 1000000, 366],
    [2026, 1000000, 365],
    [2027, 1000000, 365],
    [2019, 1000000, 364],
    [2016, 1000000, 365],
    [2019, 0, 365],
    [2019, -1, 365],
    [2019, 0.5, 365],
    [2019, 1e12 + 1, 365],
    [2019.5, 1000000, 365],
])
    test(`reject unsupported producer netting comparison ${year} ${base} ${days}`, () =>
        assert.equal(netting(year, base, days), undefined));
