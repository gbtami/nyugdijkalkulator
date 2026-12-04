import test from 'node:test';
import assert from 'node:assert/strict';
import {
    kataMonthlyReference,
    kataFullYearReference,
    kataFullYearBaselineNetting,
    kataReportedYearReference,
} from '../dist/pdf/kata-reference.js';

for (const [y, m, standard, higher] of [
    [2012, 12, undefined, undefined],
    [2013, 1, 81300, undefined],
    [2013, 12, 81300, undefined],
    [2014, 1, 81300, 136250],
    [2016, 12, 81300, 136250],
    [2017, 1, 90000, 150000],
    [2017, 12, 90000, 150000],
    [2018, 1, 94400, 158400],
    [2019, 6, 94400, 158400],
    [2019, 7, 98100, 164000],
    [2020, 6, 98100, 164000],
    [2020, 7, 102000, 170000],
    [2021, 12, 102000, 170000],
    [2022, 1, 108000, 179000],
    [2022, 8, 108000, 179000],
    [2022, 9, 108000, undefined],
    [2026, 12, 108000, undefined],
    [2027, 1, undefined, undefined],
    [2020, 0, undefined, undefined],
    [2020, 13, undefined, undefined],
])
    test(`KATA monthly reference ${y}/${m}`, () => {
        assert.equal(kataMonthlyReference(y, m, 'standard'), standard);
        assert.equal(kataMonthlyReference(y, m, 'higher'), higher);
    });
test('MÁK 2015 example 3: annual benefit base and proportional days', () => {
    const t = kataFullYearReference(2015, 'standard');
    assert.equal(t.gross, 975600);
    assert.equal(t.minimumWageTotal, 1260000);
    assert.equal(t.amountDays, 283);
    assert.equal(t.insuredDays, 365);
});
for (const [y, base, amount] of [
    [2013, 975600, 303],
    [2014, 975600, 293],
    [2017, 1080000, 258],
    [2018, 1132800, 250],
    [2019, 1155000, 236],
    [2020, 1200600, 228],
    [2022, 1296000, 198],
])
    test(`MÁK full-year reference ${y}`, () => {
        const t = kataFullYearReference(y, 'standard');
        assert.equal(t.gross, base);
        assert.equal(t.amountDays, amount);
    });
test('record the 2016 and 2021 discrepancies; do not fit the published day counts', () => {
    assert.equal(kataFullYearReference(2016, 'standard').amountDays, 269);
    assert.equal(kataFullYearReference(2021, 'standard').amountDays, 224);
});
test('higher tier cannot be extrapolated across abolition', () => {
    assert.equal(kataFullYearReference(2013, 'higher'), undefined);
    assert.equal(kataFullYearReference(2022, 'higher'), undefined);
    assert.equal(kataFullYearReference(2023, 'higher'), undefined);
    assert.equal(kataFullYearReference(2019, 'higher').amountDays, 365);
});

// Phase 96: MÁK-method arithmetic checkpoints, NOT independent observations.
for (const [year, tier, gross, after, tax, net, amount] of [
    [2013, 'standard', 975600, 795114, 127218, 667896, 303],
    [2015, 'standard', 975600, 795114, 127218, 667896, 283],
    [2016, 'standard', 975600, 795114, 119267, 675847, 269],
    [2019, 'standard', 1155000, 941325, 141199, 800126, 236],
    [2019, 'higher', 1934400, 1576536, 236480, 1340056, 365],
    [2020, 'standard', 1200600, 978489, 146773, 831716, 228],
    [2025, 'standard', 1296000, 1056240, 158436, 897804, 136],
    [2026, 'standard', 1296000, 1056240, 158436, 897804, 123],
])
    test(`KATA simplified netting reference ${year} ${tier}`, () => {
        const { service, earnings: e } = kataFullYearBaselineNetting(year, tier);
        assert.equal(e.eligibleGross, gross);
        assert.equal(e.contributionRate, 18.5);
        assert.equal(e.regularAfterContributions, after);
        assert.equal(e.taxBase, after);
        assert.equal(e.tax, tax);
        assert.equal(e.net, net);
        assert.equal(service.amountDays, amount);
        assert.equal(e.days, service.insuredDays);
        assert.equal(e.days, year % 4 === 0 ? 366 : 365);
    });
for (const [year, tier] of [
    [2012, 'standard'],
    [2013, 'higher'],
    [2022, 'higher'],
    [2023, 'higher'],
    [2027, 'standard'],
    [2020, 'unknown'],
    [2019.5, 'standard'],
])
    test(`KATA netting refuses ${year} ${tier}`, () => {
        assert.equal(kataFullYearBaselineNetting(year, tier), undefined);
    });
test('new-KATA 2025 simplified netting is sequential, not a single 33.5% gross deduction', () => {
    const { earnings: e } = kataFullYearBaselineNetting(2025, 'standard');
    assert.equal(e.net, 12 * 74817);
    assert.notEqual(e.net, 12 * 71820);
    assert.notEqual(e.net, 12 * 82620); // hypothetical 10% contribution then 15% PIT
});

// Phase 97: explicit monthly bases and earning-day evidence, not inferred tax payments.
const period = (start, end) => ({ start, end });
const month = (month, base, tier = 'standard') => ({ month, base, tier });
const monthsFor = (first, last, base, tier = 'standard') =>
    Array.from({ length: last - first + 1 }, (_, i) => month(first + i, base, tier));
for (const [tier, base, amount] of [
    ['standard', 108000, 132],
    ['higher', 179000, 218],
])
    test(`MÁK 2022 January–August ${tier} checkpoint`, () => {
        const t = kataReportedYearReference(2022, [period('2022-01-01', '2022-08-31')], monthsFor(1, 8, base, tier));
        assert.equal(t.service.gross, 8 * base);
        assert.equal(t.service.minimumWageTotal, 1600000);
        assert.equal(t.service.amountDays, amount);
        assert.equal(t.divisorDays, 243);
    });
test('MÁK 2022 higher-to-standard transition: annual reference gives 284', () => {
    const t = kataReportedYearReference(
        2022,
        [period('2022-01-01', '2022-08-31'), period('2022-09-01', '2022-12-31')],
        [...monthsFor(1, 8, 179000, 'higher'), ...monthsFor(9, 12, 108000)],
    );
    assert.equal(t.service.gross, 1864000);
    assert.equal(t.service.minimumWageTotal, 2400000);
    assert.equal(t.service.amountDays, 284);
    assert.equal(t.divisorDays, 365);
});
test('partial first and last months preserve confirmed full bases but not full month days', () => {
    const t = kataReportedYearReference(2019, [period('2019-06-20', '2019-07-10')], [month(6, 94400), month(7, 98100)]);
    assert.equal(t.service.gross, 192500);
    assert.equal(t.divisorDays, 21);
    assert.equal(t.service.insuredDays, 21);
    assert.equal(t.service.minimumWageTotal, 104300);
    assert.equal(t.service.amountDays, 21);
});
test('explicit gap excludes suspended days and reference, with no second rounding', () => {
    const t = kataReportedYearReference(
        2015,
        [period('2015-03-01', '2015-03-31'), period('2015-01-01', '2015-01-31')],
        [month(3, 81300), month(1, 81300)],
    );
    assert.equal(t.service.gross, 162600);
    assert.equal(t.service.minimumWageTotal, 210000);
    assert.equal(t.divisorDays, 62);
    assert.equal(t.service.amountDays, 49);
});
for (const [year, bases] of [
    [2020, [...monthsFor(1, 6, 98100), ...monthsFor(7, 12, 102000)]],
    [2021, monthsFor(1, 12, 102000)],
])
    test(`confirmed benefit bases survive potential pandemic relief ${year}`, () => {
        const t = kataReportedYearReference(year, [period(`${year}-01-01`, `${year}-12-31`)], bases);
        assert.deepEqual(t.service, kataFullYearReference(year, 'standard'));
        assert.equal(t.reportedMonths, 12);
    });
const jan = period('2015-01-01', '2015-01-31'),
    janBase = month(1, 81300);
for (const [name, y, p, m] of [
    ['no periods', 2015, [], [janBase]],
    ['no amounts', 2015, [jan], []],
    ['duplicate interval', 2015, [jan, jan], [janBase]],
    ['overlap', 2015, [jan, period('2015-01-31', '2015-02-01')], [janBase, month(2, 81300)]],
    ['cross year', 2015, [period('2014-12-31', '2015-01-31')], [janBase]],
    ['impossible date', 2015, [period('2015-02-30', '2015-03-01')], [month(3, 81300)]],
    ['reversed', 2015, [period('2015-01-31', '2015-01-01')], [janBase]],
    ['missing month', 2015, [period('2015-01-01', '2015-02-01')], [janBase]],
    ['duplicate month', 2015, [jan], [janBase, janBase]],
    ['unrecognised month', 2015, [jan], [janBase, month(2, 81300)]],
    ['prorated base not verified', 2015, [period('2015-01-15', '2015-01-31')], [month(1, 40650)]],
    ['zero base', 2015, [jan], [month(1, 0)]],
    ['unknown tier', 2015, [jan], [month(1, 81300, 'unknown')]],
    ['wrong tier base', 2015, [jan], [month(1, 81300, 'higher')]],
    ['higher after transition', 2022, [period('2022-09-01', '2022-09-30')], [month(9, 179000, 'higher')]],
    ['pre KATA', 2012, [period('2012-01-01', '2012-01-31')], [janBase]],
    ['future reform', 2027, [period('2027-01-01', '2027-01-31')], [month(1, 317000)]],
])
    test(`KATA reported reference rejects ${name}`, () => assert.equal(kataReportedYearReference(y, p, m), undefined));
