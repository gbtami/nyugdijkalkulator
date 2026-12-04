import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { wholeMonthService, proportionalPeriodService } from '../dist/pdf/proportional-service.js';
import { calculateEstimates } from '../dist/estimates.js';
import {
    baseCareer,
    career,
    concurrentCareer,
    days,
    get,
    insurance,
    normal,
    sicknessCareer,
    start,
    wage,
    withheld,
    year,
} from './pdf-estimate-fixtures.mjs';

test('automatic sickness example reduces amount time by 68 days, not 125', () => {
    const l = sicknessCareer(),
        r = get(l),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7237);
    assert.equal(year(p, 2014).row.days, 308);
    assert.equal(year(p, 2014).proportionalService.amountDays, 297);
    assert.equal(r.sourceRecords.earnings.find((e) => e.serial === 99).sicknessBenefit, true);
    const e = estimatePdfComparison(r);
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.simplified.days, 7248);
    assert.equal(e.result.simplified.serviceYears, 19);
    const unreduced = calculateEstimates({ ...p.input, amountServiceDays: 7305 }).simplified;
    assert.equal(e.result.simplified.total, unreduced.total);
    assert.ok(e.result.simplified.final < unreduced.final);
});

test('partial employment months automatically reduce only fully recognised matched service', () => {
    const wages = career().earnings;
    const w = wages.find((e) => e.start === '2014-01-01');
    Object.assign(w, { start: '2014-01-17', end: '2014-02-28', regular: 76125 });
    const p = prepareSimplifiedPdf(get(career(wages)));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 6983);
    assert.equal(p.input.amountServiceDays, 6962);
    assert.equal(year(p, 2014).row.days, 43);
    assert.equal(year(p, 2014).proportionalService.amountDays, 22);
});

for (const [name, change] of [
    ['unclassified absence', (l) => delete l.earnings.at(-1).sicknessBenefit],
    ['duplicate sickness row', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 100 })],
])
    test(`phase 279 generic sickness preparation rejects ${name}`, () => {
        const l = sicknessCareer();
        change(l);
        const r = get(l);
        withheld(r, 'unresolved-years');
        assert.ok(year(r, 2014).issues.includes('absence-recognition-unresolved'));
    });

test('sickness service retains no-reduction assumption for salary bonus', () => {
    const l = sicknessCareer();
    l.earnings.find((e) => e.start === '2014-01-01').bonus = 100;
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, p.input.serviceDays);
    assert.equal(year(p, 2014).proportionalService, undefined);
});

test('partly recognised insurance with sickness does not bypass the ordinary coverage guard', () => {
    const l = sicknessCareer();
    l.insurance.find((i) => i.start === '2014-01-01').recognisedDays--;
    l.serviceStatements[0].days--;
    withheld(get(l), 'unresolved-years');
});

// KSH STADAT 20.1.1.62 statistical cross-check only; primary-law audit pending.
const historicalMinimums = [
    17000, 19500, 22500, 25500, 40000, 50000, 50000, 53000, 57000, 62500, 65500, 69000, 71500, 73500, 78000, 93000,
    98000,
];

for (const [offset, minimum] of historicalMinimums.entries())
    test(`historical proportional service ${1997 + offset}: minimum wage and threshold`, () => {
        const y = 1997 + offset,
            a = `${y}-01-01`,
            b = `${y}-12-31`,
            n = days(a, b);
        assert.deepEqual(wholeMonthService(a, b, minimum * 6), {
            gross: minimum * 6,
            minimumWageTotal: minimum * 12,
            months: 12,
            insuredDays: n,
            amountDays: 183,
        });
        assert.equal(wholeMonthService(a, b, minimum * 12).amountDays, n);
        assert.equal(wholeMonthService(a, b, minimum * 12 + 1).amountDays, n);
        // Just below the minimum, upward rounding still yields full days.
        assert.equal(wholeMonthService(a, b, minimum * 12 - 1).amountDays, n);
    });

test('1997 is the first historical period; earlier years remain outside scope', () => {
    assert.equal(proportionalPeriodService('1996-12-01', '1996-12-31', 10000), undefined);
    assert.equal(proportionalPeriodService('1997-01-16', '1997-01-31', 4533).amountDays, 8);
    assert.equal(proportionalPeriodService('2020-01-01', '2020-12-31', 966000).amountDays, 183);
});

test('historical sickness days retain full service in the matched scenario', () => {
    const t = proportionalPeriodService('2000-01-01', '2000-12-31', 140250, [
        { start: '2000-02-01', end: '2000-02-29' },
    ]);
    assert.equal(t.minimumWageTotal, 280500);
    assert.equal(t.amountDays, 198);
    assert.deepEqual(t.paidPeriod, { days: 337, partialMonthDays: 0, sicknessDays: 29, amountDays: 169 });
});

test('historical PDF reductions preserve earnings, entitlement and divisor days', () => {
    const l = career();
    for (const e of l.earnings)
        if (e.start === '2006-01-01') e.regular = 375000;
        else if (e.start === '2013-01-01') e.regular = 588000;
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 6941);
    assert.equal(year(p, 2006).row.days, 365);
    assert.equal(year(p, 2013).row.days, 365);
    assert.equal(year(p, 2006).proportionalService.amountDays, 183);
    assert.equal(year(p, 2013).proportionalService.amountDays, 183);
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.simplified.days, 7305);
    assert.equal(e.result.simplified.serviceYears, 19);
});

// 367/2019 Korm. rendelet §2(1); Tbj 104(7) and Tny 22(1)(h).
test('2020 statutory minimum wage and leap-year arithmetic with a known base', () => {
    assert.deepEqual(wholeMonthService('2020-01-01', '2020-08-31', 644000), {
        gross: 644000,
        minimumWageTotal: 1288000,
        months: 8,
        insuredDays: 244,
        amountDays: 122,
    });
    assert.equal(wholeMonthService('2020-02-01', '2020-02-29', 80500).amountDays, 15);
    assert.equal(wholeMonthService('2020-01-01', '2020-08-31', 1288000).amountDays, 244);
});

test('2020 pandemic relief does not turn a reported wage into zero contribution base', () => {
    const wages = career().earnings;
    Object.assign(
        wages.find((e) => e.start === '2020-01-01'),
        { end: '2020-08-31', regular: 644000, paidPensionContribution: 0 },
    );
    const r = get(career(wages)),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7183);
    assert.equal(p.input.amountServiceDays, 7061);
    assert.equal(year(p, 2020).row.days, 244);
    assert.equal(year(p, 2020).proportionalService.amountDays, 122);
    const e = estimatePdfComparison(r);
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.simplified.days, 7183);
    assert.equal(e.result.simplified.serviceYears, 19);
    assert.equal(e.result.simplified.final, 261560);
});

for (const [a, b] of [
    ['2020-01-01', '2020-09-01'],
    ['2020-09-01', '2020-12-31'],
    ['2020-01-01', '2020-12-31'],
])
    test(`2020 contribution floor uncertainty preserves baseline for ${a}–${b}`, () => {
        const wages = career().earnings;
        Object.assign(
            wages.find((e) => e.start === '2020-01-01'),
            { start: a, end: b, regular: 10000 },
        );
        const p = prepareSimplifiedPdf(get(career(wages)));
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, p.input.amountServiceDays);
        assert.equal(year(p, 2020).proportionalService, undefined);
    });

// Statutory monthly minimum, not a 30% annual floor. The complete single
// month is the only supported source allocation in this phase.
function floorCareer(a, b, regular) {
    const wages = career().earnings;
    Object.assign(
        wages.find((e) => e.start.startsWith(a.slice(0, 4))),
        { start: a, end: b, regular },
    );
    return career(wages);
}

for (const [a, b, floor] of [
    ['2020-09-01', '2020-09-30', 48300],
    ['2020-10-01', '2020-10-31', 48300],
    ['2021-01-01', '2021-01-31', 48300],
    ['2021-02-01', '2021-02-28', 50220],
    ['2022-01-01', '2022-01-31', 60000],
    ['2023-11-01', '2023-11-30', 69600],
    ['2023-12-01', '2023-12-31', 80040],
    ['2024-02-01', '2024-02-29', 80040],
    ['2025-01-01', '2025-01-31', 87240],
])
    test(`complete monthly floor ${a}: statutory threshold and original record`, () => {
        const y = Number(a.slice(0, 4));
        for (const wage of [floor - 1, floor, floor + 1]) {
            const r = get(floorCareer(a, b, wage)),
                copy = structuredClone(r),
                p = prepareSimplifiedPdf(r);
            assert.equal(p.status, 'prepared');
            const entry = year(p, y),
                t = entry.contributionFloor;
            assert.equal(t.reportedWage, wage);
            assert.equal(t.floor, floor);
            assert.equal(t.pensionBase, Math.max(wage, floor));
            assert.equal(entry.row.regular, t.pensionBase);
            assert.equal(entry.row.days, days(a, b));
            assert.equal(entry.proportionalService.amountDays, Math.ceil((days(a, b) * t.pensionBase) / (floor / 0.3)));
            assert.equal(
                p.input.amountServiceDays,
                p.input.serviceDays - days(a, b) + entry.proportionalService.amountDays,
            );
            assert.ok(p.assumptions.includes('assumed-contribution-floor'));
            assert.equal(entry.contributionFloorUnresolved, undefined);
            assert.deepEqual(r, copy);
        }
    });

test('August 2020 is not topped up, while September uses the assumed floor in both earnings and service', () => {
    const a = prepareSimplifiedPdf(get(floorCareer('2020-08-01', '2020-08-31', 16100)));
    assert.equal(year(a, 2020).contributionFloor, undefined);
    assert.equal(year(a, 2020).row.regular, 16100);
    assert.equal(year(a, 2020).proportionalService.amountDays, 4);
    const r = get(floorCareer('2020-09-01', '2020-09-30', 16100)),
        p = prepareSimplifiedPdf(r),
        e = estimatePdfComparison(r);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 6969);
    assert.equal(p.input.amountServiceDays, 6948);
    assert.equal(year(p, 2020).row.regular, 48300);
    assert.equal(year(p, 2020).proportionalService.amountDays, 9);
    assert.equal(e.status, 'calculated');
    assert.deepEqual(e.result.simplified, calculateEstimates(p.input).simplified);
    assert.equal(e.result.simplified.days, 6969);
    const independent = {
        start,
        historyConfirmed: true,
        pensionType: 'partial',
        delayDays: 0,
        serviceDays: 6969,
        amountServiceDays: 6948,
        earnings: Array.from({ length: 20 }, (_, i) => ({
            year: 2006 + i,
            regular: i === 14 ? 48300 : 3600000,
            bonus: 0,
            exempt: 0,
            days: i === 14 ? 30 : (2006 + i) % 4 === 0 ? 366 : 365,
        })),
    };
    assert.deepEqual(e.result.simplified, calculateEstimates(independent).simplified);
    assert.equal(e.result.simplified.final, 267025);
});

for (const [a, b] of [
    ['2020-09-02', '2020-09-30'],
    ['2020-09-01', '2020-10-31'],
    ['2024-01-01', '2024-12-31'],
])
    test(`unknown monthly allocation or partial month ${a}–${b} retains explicit fallback`, () => {
        const y = Number(a.slice(0, 4)),
            p = prepareSimplifiedPdf(get(floorCareer(a, b, 10000)));
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, y).contributionFloor, undefined);
        assert.equal(year(p, y).row.regular, 10000);
        assert.equal(year(p, y).contributionFloorUnresolved, true);
        assert.ok(p.assumptions.includes('unresolved-contribution-floor'));
    });

test('monthly floor is not inferred for a bonus or sickness period', () => {
    for (const kind of ['bonus', 'sickness']) {
        const l = floorCareer('2024-02-01', '2024-02-29', 20000),
            e = l.earnings.find((e) => e.start === '2024-02-01');
        if (kind === 'bonus') e.bonus = 1000;
        else
            l.earnings.push(
                wage(2024, {
                    serial: 99,
                    category: 'unpaid',
                    sicknessBenefit: true,
                    start: '2024-02-01',
                    end: '2024-02-02',
                    regular: null,
                    unpaidDays: 2,
                }),
            );
        const p = prepareSimplifiedPdf(get(l));
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, 2024).contributionFloor, undefined);
        assert.equal(year(p, 2024).row.regular, 20000);
    }
});

test('2026 floor uses the 426/2025 decree, without assuming future earnings', () => {
    const l = career(),
        w = wage(2026, { end: '2026-01-31', regular: 30000 });
    l.earnings.push(w);
    l.insurance.push(insurance(w));
    l.serviceStatements[0].end = w.end;
    l.serviceStatements[0].days += 31;
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2026).contributionFloor.floor, 96840);
    assert.equal(year(p, 2026).row.regular, 96840);
});

test('detailed mandate comparison shares the prepared contribution floor and reduced service', () => {
    const l = baseCareer(2019, 'contractor');
    const w = l.earnings.find((e) => e.start === '2020-01-01'),
        i = l.insurance.find((e) => e.start === '2020-01-01');
    Object.assign(w, { start: '2020-09-01', end: '2020-09-30', regular: 16100 });
    Object.assign(i, { start: w.start, end: w.end, recognisedDays: 30 });
    l.serviceStatements[0].years = 19;
    l.serviceStatements[0].days = 34;
    const r = get(l),
        p = prepareSimplifiedPdf(r),
        e = estimatePdfComparison(r);
    assert.equal(p.status, 'prepared');
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'calculated');
    assert.equal(p.input.amountServiceDays, 6948);
    assert.equal(e.result.detailed.years.find((y) => y.year === 2020).status, 'simplified');
    for (const result of [e.result.simplified, e.result.detailed.calculation]) {
        assert.equal(result.annual.find((a) => a.year === 2020).eligibleGross, 48300);
        assert.equal(result.serviceYears, 19);
        assert.equal(result.days, 6969);
    }
});

// Phase 76: hypothetical alternatives demonstrate the unresolved legal
// grouping issue; none is adopted as a statutory concurrent formula.
for (const [base, individual, combined, cappedSum] of [
    [894000, 183, 365, 365],
    [600000, 123, 245, 246],
])
    test(`coextensive low wage and mandate (${base} each): grouping unresolved`, () => {
        const l = concurrentCareer(2019);
        l.earnings.find((w) => w.start === '2019-01-01').regular = base;
        const extra = l.earnings.at(-1),
            i = l.insurance.at(-1);
        extra.start = i.start = '2019-01-01';
        extra.end = i.end = '2019-12-31';
        extra.contributionBase = base;
        i.recognisedDays = 365;
        const r = get(l),
            copy = structuredClone(r),
            p = prepareSimplifiedPdf(r);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, 7305);
        assert.equal(p.input.amountServiceDays, 7305);
        assert.equal(year(p, 2019).row.regular, 2 * base);
        assert.equal(year(p, 2019).row.days, 365);
        assert.equal(year(p, 2019).trace.concurrentDays, 365);
        assert.equal(year(p, 2019).proportionalService, undefined);
        assert.ok(p.assumptions.includes('unresolved-concurrent-proportional-service'));
        // Pure single-period arithmetic only, not a legal rule for overlaps.
        const service = (b) => wholeMonthService('2019-01-01', '2019-12-31', b).amountDays;
        assert.equal(service(base), individual);
        assert.equal(service(2 * base), combined);
        assert.equal(Math.min(365, 2 * service(base)), cappedSum);
        const e = estimatePdfComparison(r);
        assert.equal(e.status, 'calculated');
        assert.equal(e.result.detailed.status, 'calculated');
        assert.equal(e.result.simplified.percent, 53);
        assert.equal(e.result.detailed.calculation.percent, 53);
        const hypothetical = calculateEstimates({ ...p.input, amountServiceDays: 7305 - 365 + individual }).simplified;
        assert.equal(hypothetical.percent, 51);
        assert.equal(hypothetical.days, e.result.simplified.days);
        assert.ok(hypothetical.final < e.result.simplified.final);
        assert.deepEqual(r, copy);
    });

test('concurrent service warning survives independently supported proportional reduction', () => {
    const l = concurrentCareer(2019);
    l.earnings.find((w) => w.start === '2017-01-01').regular = 1250000;
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7239);
    assert.equal(year(p, 2017).proportionalService.amountDays, 299);
    assert.equal(year(p, 2019).proportionalService, undefined);
    assert.ok(p.assumptions.includes('unresolved-concurrent-proportional-service'));
    assert.ok(p.assumptions.includes('assumed-proportional-service'));
    assert.ok(!prepareSimplifiedPdf(normal()).assumptions.includes('unresolved-concurrent-proportional-service'));
});

test('unmatched contractual earnings never vanish from an automatic estimate', () => {
    for (const category of ['contractor', 'other-work']) {
        const l = career();
        l.earnings.push(
            wage(2016, {
                serial: 50,
                category,
                start: '2016-05-01',
                end: '2016-05-31',
                regular: null,
                contributionBase: 24000,
                paidPensionContribution: 0,
            }),
        );
        const result = withheld(get(l), 'unresolved-years');
        assert.ok(year(result, 2016).issues.includes('contractual-coverage-unconfirmed'));
    }
});

test('even fully matched broad work relationships cannot use the ordinary mandate regime', () => {
    const l = career();
    Object.assign(l.earnings[10], { category: 'other-work', regular: null, contributionBase: 2400000 });
    l.insurance[10].category = 'other-work';
    const r = get(l);
    assert.ok(!year(r, 2016).issues.includes('contractual-coverage-unconfirmed'));
    assert.ok(year(withheld(r, 'unresolved-years'), 2016).issues.includes('unrecognised-category'));
});

test('EKHO never uses the ordinary or concurrent automatic baseline, regardless of the reported amount', () => {
    for (const y of [2006, 2007, 2008, 2016, 2022]) {
        for (const table of ['insurance', 'earnings', 'both']) {
            const l = career();
            if (table !== 'earnings') l.insurance.find((r) => r.start.startsWith(String(y))).category = 'ekho';
            if (table !== 'insurance')
                Object.assign(
                    l.earnings.find((r) => r.start.startsWith(String(y))),
                    { category: 'ekho', regular: null, contributionBase: 610000 },
                );
            const result = withheld(get(l), 'unresolved-years');
            assert.ok(year(result, y).issues.includes('ekho-unresolved'));
        }
    }
});
