import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareSimplifiedPdf, estimateSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { proportionalPeriodService } from '../dist/pdf/proportional-service.js';
import { calculateEstimates } from '../dist/estimates.js';
import {
    baseCareer,
    cappedBaseReview,
    career,
    days,
    get,
    historicBonusCareer,
    insurance,
    partialLeaveCareer,
    sicknessCareer,
    wage,
    withheld,
    year,
} from './pdf-estimate-fixtures.mjs';

for (const y of [2013, 2016, 2019])
    test(`reconciled unpaid leave ${y} uses the reported service and independently derived divisor`, () => {
        const l = partialLeaveCareer(y),
            r = get(l),
            before = structuredClone(r),
            p = prepareSimplifiedPdf(r);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, 7295);
        assert.equal(p.input.amountServiceDays, 7295);
        assert.equal(p.input.pensionType, 'partial');
        const entry = year(p, y),
            n = y === 2016 ? 366 : 365;
        assert.equal(entry.status, 'partial-insurance-baseline');
        assert.deepEqual(entry.row, { year: y, regular: 3600000, bonus: 0, exempt: 0, days: n - 10 });
        assert.equal(entry.trace.calendarDays, n);
        assert.equal(entry.trace.recognisedDays, n - 10);
        assert.equal(entry.trace.unpaidLeaveDays, 10);
        assert.ok(p.assumptions.includes('reconciled-unpaid-leave'));
        assert.equal(entry.proportionalService, undefined);
        const e = estimatePdfComparison(r);
        assert.equal(e.status, 'calculated');
        assert.equal(e.result.simplified.days, 7295);
        assert.equal(
            e.result.simplified.final,
            calculateEstimates({
                ...p.input,
                earnings: p.input.earnings.map((row) =>
                    row.year === y ? { year: y, regular: 3600000, bonus: 0, exempt: 0, days: n - 10 } : row,
                ),
            }).simplified.final,
        );
        assert.deepEqual(r, before);
    });

for (const y of [2012, 2020, 2021])
    test(`partial leave ${y} stays outside the narrow audited scenario`, () =>
        withheld(get(partialLeaveCareer(y)), 'unresolved-years'));

for (const [name, modify] of [
    ['generic absence', (l) => delete l.earnings.at(-1).unpaidLeave],
    [
        'sickness',
        (l) => {
            delete l.earnings.at(-1).unpaidLeave;
            l.earnings.at(-1).sicknessBenefit = true;
        },
    ],
    ['short absence', (l) => Object.assign(l.earnings.at(-1), { end: '2016-02-09', unpaidDays: 9 })],
    ['incorrect absence count', (l) => (l.earnings.at(-1).unpaidDays = 9)],
    ['duplicate absence', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 51 })],
    ['paid absence', (l) => (l.earnings.at(-1).regular = 100)],
    ['zero wage', (l) => (l.earnings.find((w) => w.start === '2016-01-01').regular = 0)],
    [
        'bonus with unresolved low-pay service',
        (l) =>
            Object.assign(
                l.earnings.find((w) => w.start === '2016-01-01'),
                { regular: 10000, bonus: 100 },
            ),
    ],
    ['EKHO hint', (l) => (l.earnings.at(-1).ekhoEvidence = true)],
    ['other insurance', (l) => l.insurance.push({ ...l.insurance[10], serial: 51, recognisedDays: 0 })],
    ['cross-year insurance', (l) => (l.insurance[10].start = '2015-12-31')],
])
    test(`partial insurance refuses ${name}`, () => {
        const l = partialLeaveCareer();
        modify(l);
        const r = get(l);
        const e = withheld(r, 'unresolved-years');
        assert.ok(year(e, 2016).issues.includes('partially-recognised-insurance'));
    });

test('partial insurance does not override the authority total mismatch', () => {
    const l = partialLeaveCareer();
    l.serviceStatements[0].days--;
    withheld(get(l), 'service-unavailable');
});

test('two distinct explicit leave periods reconcile exactly without double subtraction', () => {
    const l = partialLeaveCareer();
    Object.assign(l.earnings.at(-1), { end: '2016-02-05', unpaidDays: 5 });
    l.earnings.push({ ...l.earnings.at(-1), serial: 51, start: '2016-06-01', end: '2016-06-05' });
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2016).row.days, 356);
    assert.equal(p.input.serviceDays, 7295);
});

test('explicit 1988 exempt bonus reaches the published MÁK annual checkpoint through PDF preparation', () => {
    const r = get(historicBonusCareer(1988)),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1988).status, 'reported');
    assert.deepEqual(year(p, 1988).row, { year: 1988, regular: 93000, bonus: 0, exempt: 7000, days: 366 });
    const e = estimateSimplifiedPdf(r);
    assert.equal(e.status, 'calculated');
    const n = e.result.simplified.annual.find((x) => x.year === 1988);
    assert.equal(n.ceiling, null);
    assert.equal(n.regularAfterContributions, 83700);
    assert.equal(n.exemptAfterContributions, 6300);
    assert.equal(n.taxBase, 71700);
    assert.equal(n.tax, 4825);
    assert.equal(n.net, 85175);
    assert.equal(n.valorised, 5859614);
    const b = estimateSimplifiedPdf(get(historicBonusCareer(1988, { exemptBonus: 0 })));
    assert.equal(b.status, 'calculated');
    assert.equal(b.result.simplified.annual.find((x) => x.year === 1988).tax, n.tax);
    assert.equal(b.result.simplified.days, e.result.simplified.days);
    assert.ok(e.result.simplified.final > b.result.simplified.final);
});

test('partial historical boundary year retains both exempt amounts without annualising or adding days for the bonus', () => {
    const l = historicBonusCareer(1990, {
        start: '1990-07-01',
        regular: 60000,
        bonus: 10000,
        exemptRegular: 2000,
        exemptBonus: 5000,
    });
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1990).status, 'reported-partial-year');
    assert.deepEqual(year(p, 1990).row, { year: 1990, regular: 60000, bonus: 10000, exempt: 7000, days: 184 });
    const e = estimateSimplifiedPdf(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.simplified.annual.find((x) => x.year === 1990).exemptAfterContributions, 6300);
});

test('1991 exempt bonus withholds the complete automatic estimate', () => {
    const e = withheld(get(historicBonusCareer(1991)), 'unresolved-years');
    assert.ok(year(e, 1991).issues.includes('exempt-bonus'));
});

for (const category of ['employee', 'contractor', 'self-employed', 'company-member'])
    test(`automatic comparison withholds identical-looking ${category} records without changing recognised service`, () => {
        const l = career(),
            a = l.earnings[10];
        a.category = l.insurance[10].category = category;
        if (category !== 'employee') {
            a.contributionBase = a.regular;
            a.regular = null;
        }
        l.earnings.push({ ...a, serial: 99, page: 3 });
        const r = get(l),
            copy = structuredClone(r);
        assert.equal(r.recognisedDays, 7305);
        assert.deepEqual(r.serviceIssues, []);
        const e = withheld(r, 'unresolved-years');
        assert.ok(year(e, 2016).issues.includes('identical-looking-earnings'));
        const comparison = estimatePdfComparison(r);
        assert.equal(comparison.status, 'unavailable');
        assert.deepEqual(r, copy);
    });

test('historical profit sharing uses nonregular netting, including in a boundary year', () => {
    const l = historicBonusCareer(1990, {
        start: '1990-07-01',
        regular: 60000,
        bonus: 10000,
        profitShare: 5000,
        exemptBonus: 0,
    });
    const r = get(l),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.ok(p.assumptions.includes('historical-profit-share'));
    assert.equal(year(p, 1990).profitShareGross, 5000);
    assert.deepEqual(year(p, 1990).row, { year: 1990, regular: 60000, bonus: 15000, exempt: 0, days: 184 });
    const e = estimateSimplifiedPdf(r);
    assert.equal(e.status, 'calculated');
    const n = e.result.simplified.annual.find((x) => x.year === 1990);
    assert.equal(n.regularAfterContributions, 54000);
    assert.equal(n.bonusAfterContributions, 13500);
    assert.equal(n.annualised, Math.round((54000 * 365) / 184) + 13500);
    const reference = estimateSimplifiedPdf(
        get(
            historicBonusCareer(1990, {
                start: '1990-07-01',
                regular: 60000,
                bonus: 15000,
                profitShare: null,
                exemptBonus: 0,
            }),
        ),
    );
    assert.deepEqual(e.result, reference.result);
});

test('historical standalone profit sharing cannot be silently included or dropped', () => {
    const e = withheld(
        get(historicBonusCareer(1988, { regular: 0, profitShare: 5000, exemptBonus: 0 })),
        'unresolved-years',
    );
    assert.ok(year(e, 1988).issues.includes('profit-share'));
});

// Phase 85: recognised service and divisor are independently reconciled.
function mixedAbsenceCareer(y = 2016) {
    const l = partialLeaveCareer(y);
    l.earnings.push(
        wage(y, {
            serial: 51,
            category: 'unpaid',
            sicknessBenefit: true,
            start: `${y}-03-01`,
            end: `${y}-03-20`,
            regular: null,
            unpaidDays: 20,
        }),
    );
    return l;
}

for (const y of [2013, 2016, 2019])
    test(`mixed explicit sickness and unpaid leave ${y} retain sickness service`, () => {
        const l = mixedAbsenceCareer(y),
            r = get(l),
            before = structuredClone(r),
            p = prepareSimplifiedPdf(r);
        assert.equal(p.status, 'prepared');
        const entry = year(p, y),
            n = y === 2016 ? 366 : 365;
        assert.equal(entry.status, 'partial-insurance-baseline');
        assert.deepEqual(entry.row, { year: y, regular: 3600000, bonus: 0, exempt: 0, days: n - 30 });
        assert.equal(entry.trace.recognisedDays, n - 10);
        assert.equal(entry.trace.unpaidLeaveDays, 10);
        assert.equal(entry.trace.sicknessDays, 20);
        assert.equal(p.input.serviceDays, 7295);
        assert.equal(p.input.amountServiceDays, 7295);
        const e = estimatePdfComparison(r);
        assert.equal(e.status, 'calculated');
        assert.equal(e.result.simplified.days, 7275);
        assert.deepEqual(r, before);
    });

for (const y of [2012, 2020, 2021])
    test(`mixed absences ${y} stay outside the supported partial insurance window`, () =>
        withheld(get(mixedAbsenceCareer(y)), 'unresolved-years'));

for (const [name, modify] of [
    ['overlap', (l) => Object.assign(l.earnings.at(-1), { start: '2016-02-05', end: '2016-02-24' })],
    ['duplicate', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 52 })],
    ['unknown', (l) => delete l.earnings.at(-1).sicknessBenefit],
    ['contradictory hints', (l) => (l.earnings.at(-1).unpaidLeave = true)],
    ['reported benefit money', (l) => (l.earnings.at(-1).regular = 20000)],
    ['wrong day count', (l) => (l.earnings.at(-1).unpaidDays = 19)],
    ['zero wage', (l) => (l.earnings.find((w) => w.start === '2016-01-01').regular = 0)],
    [
        'service deficit includes sickness',
        (l) => {
            l.insurance.find((w) => w.start === '2016-01-01').recognisedDays -= 20;
            l.serviceStatements[0].days -= 20;
            if (l.serviceStatements[0].days < 0) {
                l.serviceStatements[0].years--;
                l.serviceStatements[0].days += 365;
            }
        },
    ],
    ['paid sick leave evidence', (l) => (l.earnings.at(-1).paidSickLeaveEvidence = true)],
])
    test(`mixed absence preparation refuses ${name}`, () =>
        withheld(
            get(
                (() => {
                    const l = mixedAbsenceCareer();
                    modify(l);
                    return l;
                })(),
            ),
            'unresolved-years',
        ));

for (const table of ['insurance', 'earnings'])
    test(`separate paid sick leave hint in ${table} blocks automatic and partial preparation`, () => {
        const l = career();
        l[table][10].paidSickLeaveEvidence = true;
        const r = get(l),
            entry = year(r, 2016);
        assert.ok(entry.issues.includes('paid-sick-leave-unresolved'));
        assert.equal(entry.candidate, null);
        assert.equal(entry.partialCandidate, undefined);
        assert.equal(r.sourceRecords[table][10].paidSickLeaveEvidence, true);
        withheld(r, 'unresolved-years');
    });

test('MÁK divisor guide example 1: 87 sickness days in 2012 leave 279 divisor days', () => {
    const l = career();
    l.earnings.find((w) => w.start === '2012-01-01').regular = 1200000;
    l.earnings.push(
        wage(2012, {
            serial: 99,
            category: 'unpaid',
            sicknessBenefit: true,
            start: '2012-03-20',
            end: '2012-06-14',
            regular: null,
            unpaidDays: 87,
        }),
    );
    const r = get(l);
    assert.equal(year(r, 2012).candidate.days, 279);
    const p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2012).row.days, 279);
    assert.equal(p.input.serviceDays, 7305);
});

function fullSicknessCareer(y = 2016, zeroWage = false) {
    const l = career(),
        w = l.earnings.find((r) => r.start === `${y}-01-01`);
    l.earnings = l.earnings.filter((r) => r !== w);
    if (zeroWage) l.earnings.push({ ...w, regular: 0 });
    l.earnings.push(
        wage(y, {
            serial: 99,
            category: 'unpaid',
            sicknessBenefit: true,
            regular: null,
            unpaidDays: days(w.start, w.end),
        }),
    );
    return l;
}

for (const y of [2013, 2016, 2019])
    for (const zero of [false, true])
        test(`full sickness year ${y}, explicit zero wage ${zero}`, () => {
            const l = fullSicknessCareer(y, zero),
                r = get(l),
                copy = structuredClone(r),
                p = prepareSimplifiedPdf(r);
            assert.equal(p.status, 'prepared');
            const n = days(`${y}-01-01`, `${y}-12-31`);
            assert.deepEqual(year(p, y), {
                year: y,
                status: 'full-year-sickness',
                trace: {
                    recognisedDays: n,
                    sicknessDays: n,
                    divisorDays: 0,
                    pensionEarnings: 0,
                    absenceRows: 1,
                    explicitZeroWage: zero,
                },
            });
            assert.ok(p.assumptions.includes('full-year-sickness'));
            assert.equal(p.input.serviceDays, 7305);
            assert.equal(p.input.amountServiceDays, 7305);
            assert.equal(p.input.earnings.length, 19);
            assert.ok(!p.input.earnings.some((e) => e.year === y));
            const e = estimatePdfComparison(r);
            assert.equal(e.status, 'calculated');
            assert.equal(e.result.simplified.days, 7305 - n);
            assert.equal(e.result.simplified.percent, 53);
            assert.deepEqual(e.result.simplified, calculateEstimates(p.input).simplified);
            assert.deepEqual(r, copy);
        });

test('adjacent exact sickness rows can cover the entire year', () => {
    const l = fullSicknessCareer();
    Object.assign(l.earnings.at(-1), { end: '2016-06-30', unpaidDays: 182 });
    l.earnings.push({ ...l.earnings.at(-1), serial: 100, start: '2016-07-01', end: '2016-12-31', unpaidDays: 184 });
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2016).trace.absenceRows, 2);
});

for (const y of [2012, 2020, 2021])
    test(`full sickness year ${y} outside initial window`, () =>
        withheld(get(fullSicknessCareer(y)), 'unresolved-years'));

for (const [name, change] of [
    ['no absence evidence', (l) => l.earnings.pop()],
    ['generic absence', (l) => delete l.earnings.at(-1).sicknessBenefit],
    ['conflicting leave hint', (l) => (l.earnings.at(-1).unpaidLeave = true)],
    ['paid sick leave', (l) => (l.earnings.at(-1).paidSickLeaveEvidence = true)],
    ['EKHO evidence', (l) => (l.earnings.at(-1).ekhoEvidence = true)],
    ['short interval', (l) => Object.assign(l.earnings.at(-1), { end: '2016-12-30', unpaidDays: 365 })],
    ['wrong day count', (l) => (l.earnings.at(-1).unpaidDays = 365)],
    ['duplicate absence', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 100 })],
    ['cross-year absence', (l) => Object.assign(l.earnings.at(-1), { start: '2015-12-31', unpaidDays: 367 })],
    ['positive contribution base', (l) => (l.earnings.at(-1).contributionBase = 100)],
    ['positive contribution', (l) => (l.earnings.at(-1).paidPensionContribution = 100)],
    ['negative money', (l) => (l.earnings.at(-1).regular = -1)],
    ['standalone bonus', (l) => l.earnings.push(wage(2016, { serial: 101, regular: 0, bonus: 100 }))],
    ['unrecognised insurance', (l) => (l.insurance.find((i) => i.start === '2016-01-01').category = 'other')],
    [
        'incomplete insurance',
        (l) => {
            l.insurance.find((i) => i.start === '2016-01-01').recognisedDays--;
            l.serviceStatements[0].days--;
        },
    ],
    ['missing explicit zero wage amount', (l) => l.earnings.push(wage(2016, { serial: 101, regular: null }))],
    [
        'gap between absences',
        (l) => {
            Object.assign(l.earnings.at(-1), { end: '2016-06-30', unpaidDays: 182 });
            l.earnings.push({
                ...l.earnings.at(-1),
                serial: 100,
                start: '2016-07-02',
                end: '2016-12-31',
                unpaidDays: 183,
            });
        },
    ],
    [
        'overlapping absences',
        (l) => {
            Object.assign(l.earnings.at(-1), { end: '2016-06-30', unpaidDays: 182 });
            l.earnings.push({
                ...l.earnings.at(-1),
                serial: 100,
                start: '2016-06-30',
                end: '2016-12-31',
                unpaidDays: 185,
            });
        },
    ],
])
    test(`full sickness rejects ${name}`, () => {
        const l = fullSicknessCareer();
        change(l);
        withheld(get(l), 'unresolved-years');
    });

test('full-year sickness retains service in a separate detailed mandate refinement', () => {
    const l = fullSicknessCareer(),
        w = l.earnings.find((r) => r.start === '2019-01-01'),
        i = l.insurance.find((r) => r.start === w.start);
    Object.assign(w, { category: 'contractor', regular: null, contributionBase: 4800000 });
    i.category = 'contractor';
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'calculated');
    assert.equal(e.result.detailed.calculation.days, 6939);
    assert.equal(e.result.detailed.calculation.percent, 53);
    assert.ok(!e.result.detailed.years.some((y) => y.year === 2016));
});

test('full-year sickness retains half-coverage service requirement', () => {
    const l = fullSicknessCareer();
    const old = insurance(wage(1980, { serial: 99, end: '1987-12-31' }));
    // Use only pre-1988 service here; remove later ordinary earning years and
    // keep enough total service but too few actual divisor days.
    l.insurance = l.insurance.filter((i) => i.start >= '2016-01-01');
    l.earnings = l.earnings.filter((e) => e.start >= '2016-01-01');
    l.insurance.push(old);
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    // Add further pre-1988 service so actual nine earning years fail coverage.
    const earlier = insurance(wage(1970, { serial: 98, end: '1979-12-31' }));
    l.insurance.push(earlier);
    const service = total + earlier.recognisedDays;
    l.serviceStatements = [
        { start: earlier.start, end: '2025-12-31', years: Math.floor(service / 365), days: service % 365 },
    ];
    const e = withheld(get(l), 'insufficient-coverage');
    assert.equal(year(e, 2016).status, 'full-year-sickness');
});

// Phase 87: accident benefit keeps a separate lexical hint but shares
// the recognised noncontributory sickness-day preparation in 2013–19.
function accident(l) {
    const a = l.earnings.at(-1);
    delete a.sicknessBenefit;
    a.accidentSicknessBenefit = true;
    return l;
}

test('accident sickness uses the same proportional-service arithmetic as ordinary sickness', () => {
    const r = get(accident(sicknessCareer())),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7237);
    assert.equal(year(p, 2014).row.days, 308);
    assert.equal(year(p, 2014).proportionalService.amountDays, 297);
    const a = r.sourceRecords.earnings.find((e) => e.serial === 99);
    assert.equal(a.accidentSicknessBenefit, true);
    assert.equal(a.sicknessBenefit, undefined);
    assert.deepEqual(estimatePdfComparison(r).result, estimatePdfComparison(get(sicknessCareer())).result);
});

for (const y of [2013, 2016, 2019]) {
    test(`accident sickness with unpaid leave ${y}`, () => {
        const p = prepareSimplifiedPdf(get(accident(mixedAbsenceCareer(y))));
        assert.equal(p.status, 'prepared');
        const e = year(p, y);
        assert.equal(e.trace.sicknessDays, 20);
        assert.equal(e.trace.unpaidLeaveDays, 10);
        assert.equal(e.row.days, days(`${y}-01-01`, `${y}-12-31`) - 30);
        assert.equal(p.input.serviceDays, 7295);
    });
    for (const zero of [false, true])
        test(`full accident sickness ${y} zero wage ${zero}`, () => {
            const r = get(accident(fullSicknessCareer(y, zero))),
                p = prepareSimplifiedPdf(r);
            assert.equal(p.status, 'prepared');
            assert.equal(year(p, y).status, 'full-year-sickness');
            assert.equal(p.input.amountServiceDays, 7305);
            assert.equal(year(p, y).trace.divisorDays, 0);
            assert.equal(estimatePdfComparison(r).status, 'calculated');
        });
}

for (const y of [2012, 2020, 2021]) {
    test(`full accident sickness outside window ${y}`, () =>
        withheld(get(accident(fullSicknessCareer(y))), 'unresolved-years'));
    test(`mixed accident sickness outside window ${y}`, () =>
        withheld(get(accident(mixedAbsenceCareer(y))), 'unresolved-years'));
}

test('ordinary and accident sickness can cover a full year together', () => {
    const l = fullSicknessCareer();
    Object.assign(l.earnings.at(-1), { end: '2016-06-30', unpaidDays: 182 });
    l.earnings.push({ ...l.earnings.at(-1), serial: 100, start: '2016-07-01', end: '2016-12-31', unpaidDays: 184 });
    accident(l);
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2016).trace.absenceRows, 2);
});

for (const [name, modify] of [
    ['contradictory ordinary hint', (a) => (a.sicknessBenefit = true)],
    ['unpaid leave hint', (a) => (a.unpaidLeave = true)],
    ['nonzero money', (a) => (a.regular = 1)],
    ['wrong count', (a) => a.unpaidDays--],
    ['paid sick leave', (a) => (a.paidSickLeaveEvidence = true)],
])
    test(`full accident sickness refuses ${name}`, () => {
        const l = accident(fullSicknessCareer());
        modify(l.earnings.at(-1));
        withheld(get(l), 'unresolved-years');
    });

for (const y of [2012, 2021])
    test(`phase 279 accident sickness outside supported window ${y} cannot use generic fallback`, () => {
        const l = career();
        l.earnings.find((e) => e.start === `${y}-01-01`).regular = 800000;
        l.earnings.push(
            wage(y, {
                serial: 99,
                category: 'unpaid',
                accidentSicknessBenefit: true,
                start: `${y}-08-05`,
                end: `${y}-09-30`,
                regular: null,
                unpaidDays: 57,
            }),
        );
        const r = get(l);
        withheld(r, 'unresolved-years');
        assert.ok(year(r, y).issues.includes('absence-recognition-unresolved'));
    });

test('accident sickness and ordinary sickness overlap cannot reconcile partial insurance', () => {
    const l = accident(mixedAbsenceCareer());
    l.earnings.push({ ...l.earnings.at(-1), serial: 52, accidentSicknessBenefit: undefined, sicknessBenefit: true });
    withheld(get(l), 'unresolved-years');
});

function passiveCareer({ y = 2010, mixed = true, explicit = true } = {}) {
    const l = career(),
        w = l.earnings.find((e) => e.start.startsWith(`${y}-`));
    const wages = l.earnings.filter((e) => e !== w);
    const insured = l.insurance.filter((e) => e.serial !== w.serial);
    const p = wage(y, {
        serial: 99,
        category: 'passive-sickness',
        passiveSicknessBenefit: true,
        start: `${y}-06-01`,
        end: `${y}-06-30`,
        regular: null,
        unpaidDays: 30,
    });
    if (mixed) {
        const salary = { ...w, end: `${y}-05-31`, regular: 1500000 };
        wages.push(salary);
        insured.push(insurance(salary));
    }
    if (explicit) wages.push(p);
    insured.push(insurance(p, { category: 'passive-sickness', passiveSicknessBenefit: true }));
    return career(wages, { insurance: insured });
}

for (const y of [2006, 2008, 2010, 2011])
    for (const mixed of [true, false])
        for (const explicit of [true, false])
            test(`passive sickness ${y}, mixed ${mixed}, earnings row ${explicit}`, () => {
                const l = passiveCareer({ y, mixed, explicit }),
                    r = get(l),
                    p = prepareSimplifiedPdf(r);
                assert.equal(p.status, 'prepared');
                const a = p.years.find((e) => e.year === y);
                assert.equal(a.status, mixed ? 'mixed-passive-sickness' : 'passive-sickness');
                assert.equal(a.trace.passiveDays, 30);
                assert.equal(a.trace.explicitBenefitRow, explicit);
                assert.equal(p.input.serviceDays, r.recognisedDays);
                assert.equal(p.input.amountServiceDays, r.recognisedDays);
                const row = p.input.earnings.find((e) => e.year === y);
                if (mixed)
                    assert.deepEqual(row, {
                        year: y,
                        regular: 1500000,
                        bonus: 0,
                        exempt: 0,
                        days: days(`${y}-01-01`, `${y}-05-31`),
                    });
                else assert.equal(row, undefined);
                assert.ok(p.assumptions.includes('passive-sickness'));
                assert.equal(year(r, y).partialCandidate, undefined);
                assert.equal(estimatePdfComparison(r).status, 'calculated');
            });

for (const [label, mutate] of [
    ['untrusted insurance', (l) => delete l.insurance.at(-1).passiveSicknessBenefit],
    ['untrusted earnings', (l) => delete l.earnings.at(-1).passiveSicknessBenefit],
    ['positive benefit money', (l) => (l.earnings.at(-1).regular = 1)],
    ['positive benefit contribution', (l) => (l.earnings.at(-1).paidPensionContribution = 1)],
    ['incorrect absence count', (l) => (l.earnings.at(-1).unpaidDays = 29)],
    ['unmatched benefit dates', (l) => (l.earnings.at(-1).start = '2010-06-02')],
    ['partial service', (l) => l.insurance.at(-1).recognisedDays--],
    ['duplicate benefit', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 100 })],
    [
        'overlapping wages',
        (l) => {
            l.earnings.at(-2).end = '2010-06-01';
            l.insurance.at(-2).end = '2010-06-01';
            l.insurance.at(-2).recognisedDays++;
        },
    ],
    ['unmatched salary', (l) => l.earnings.splice(-2, 1)],
    ['low wages', (l) => (l.earnings.at(-2).regular = 1000)],
    ['over cap', (l) => (l.earnings.at(-2).regular = 100000000)],
    ['bonus', (l) => (l.earnings.at(-2).bonus = 1)],
    ['other benefit', (l) => (l.earnings.at(-1).benefitKind = 'gyed')],
    ['EKHO evidence', (l) => (l.earnings.at(-1).ekhoEvidence = true)],
    ['service statement mismatch', (l) => l.serviceStatements[0].days++],
])
    test(`passive sickness blocks ${label}`, () => {
        const l = passiveCareer();
        mutate(l);
        const r = get(l);
        assert.equal(year(r, 2010).partialCandidate, undefined);
        withheld(r, label === 'service statement mismatch' ? 'service-unavailable' : 'unresolved-years');
    });

test('passive sickness outside the pre-abolition window stays unresolved, not discarded', () => {
    const l = passiveCareer({ y: 2011 });
    l.earnings.at(-1).end = '2011-07-01';
    l.insurance.at(-1).end = '2011-07-01';
    l.earnings.at(-1).unpaidDays++;
    l.insurance.at(-1).recognisedDays++;
    const r = get(career(l.earnings, { insurance: l.insurance }));
    withheld(r, 'unresolved-years');
    withheld(get(passiveCareer({ y: 2012 })), 'unresolved-years');
});

test('passive-only lower implementation boundary is explicit', () => {
    for (const y of [1998, 1999]) {
        const l = career(),
            p = wage(y, {
                serial: 99,
                category: 'passive-sickness',
                passiveSicknessBenefit: true,
                start: `${y}-06-01`,
                end: `${y}-06-30`,
                regular: null,
                unpaidDays: 30,
            });
        l.insurance.push(insurance(p, { category: 'passive-sickness', passiveSicknessBenefit: true }));
        const s = career(l.earnings, { insurance: l.insurance });
        s.serviceStatements[0].start = `${y}-01-01`;
        const r = get(s);
        if (y === 1998) withheld(r, 'unresolved-years');
        else {
            const prepared = prepareSimplifiedPdf(r);
            assert.equal(prepared.status, 'prepared');
            assert.equal(prepared.input.serviceDays, 7335);
            assert.equal(prepared.input.amountServiceDays, 7335);
            assert.equal(prepared.input.earnings.length, 20);
        }
    }
});

test('passive sickness changes recognised service but does not change wage input', () => {
    const l = passiveCareer({ explicit: false }),
        p = prepareSimplifiedPdf(get(l));
    const without = prepareSimplifiedPdf(get(career(l.earnings, { insurance: l.insurance.slice(0, -1) })));
    assert.equal(p.status, 'prepared');
    assert.equal(without.status, 'prepared');
    assert.deepEqual(p.input.earnings, without.input.earnings);
    assert.equal(p.input.serviceDays - without.input.serviceDays, 30);
    assert.equal(p.input.amountServiceDays - without.input.amountServiceDays, 30);
});

// Phase 89: child-care sickness is a distinct source hint, not a new tax rule.
function childSickness(l) {
    const a = l.earnings.at(-1);
    delete a.sicknessBenefit;
    a.childCareSicknessBenefit = true;
    return l;
}

test('GYÁP preserves service and gives ordinary sickness proportional arithmetic', () => {
    const r = get(childSickness(sicknessCareer())),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7237);
    assert.equal(year(p, 2014).row.days, 308);
    assert.equal(year(p, 2014).proportionalService.amountDays, 297);
    const a = r.sourceRecords.earnings.find((e) => e.serial === 99);
    assert.equal(a.childCareSicknessBenefit, true);
    assert.equal(a.sicknessBenefit, undefined);
    assert.deepEqual(estimatePdfComparison(r).result, estimatePdfComparison(get(sicknessCareer())).result);
});

for (const y of [2013, 2016, 2019]) {
    test(`GYÁP with unpaid leave ${y}`, () => {
        const p = prepareSimplifiedPdf(get(childSickness(mixedAbsenceCareer(y))));
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, y).trace.sicknessDays, 20);
        assert.equal(year(p, y).trace.unpaidLeaveDays, 10);
        assert.equal(p.input.serviceDays, 7295);
        assert.equal(year(p, y).row.days, days(`${y}-01-01`, `${y}-12-31`) - 30);
    });
    for (const zero of [false, true])
        test(`complete recognised sickness year with a GYÁP interval ${y}, zero wage ${zero}`, () => {
            const l = fullSicknessCareer(y, zero);
            Object.assign(l.earnings.at(-1), { end: `${y}-01-10`, unpaidDays: 10 });
            childSickness(l);
            l.earnings.push(
                wage(y, {
                    serial: 100,
                    category: 'unpaid',
                    sicknessBenefit: true,
                    start: `${y}-01-11`,
                    regular: null,
                    unpaidDays: days(`${y}-01-11`, `${y}-12-31`),
                }),
            );
            const r = get(l),
                p = prepareSimplifiedPdf(r);
            assert.equal(p.status, 'prepared');
            assert.equal(year(p, y).status, 'full-year-sickness');
            assert.equal(p.input.amountServiceDays, 7305);
            assert.equal(year(p, y).trace.divisorDays, 0);
            assert.equal(estimatePdfComparison(r).status, 'calculated');
        });
}

for (const y of [2012, 2020, 2021])
    test(`GYÁP outside supported window ${y}`, () =>
        withheld(get(childSickness(mixedAbsenceCareer(y))), 'unresolved-years'));

for (const [label, mutate] of [
    ['ordinary sickness conflict', (l) => (l.earnings.at(-1).sicknessBenefit = true)],
    ['accident conflict', (l) => (l.earnings.at(-1).accidentSicknessBenefit = true)],
    ['unpaid leave conflict', (l) => (l.earnings.at(-1).unpaidLeave = true)],
    ['nonzero money', (l) => (l.earnings.at(-1).regular = 1)],
    ['wrong count', (l) => l.earnings.at(-1).unpaidDays--],
    ['overlap', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 100 })],
    ['paid sick leave conflict', (l) => (l.earnings.at(-1).paidSickLeaveEvidence = true)],
])
    test(`GYÁP ordinary preparation refuses ${label}`, () => {
        const l = childSickness(sicknessCareer());
        mutate(l);
        const r = get(l);
        assert.equal(year(r, 2014).partialCandidate, undefined);
        withheld(r, 'unresolved-years');
    });

test('GYÁP plus unpaid leave refuses contradictory fully recognised service', () => {
    const l = childSickness(sicknessCareer());
    l.earnings.push(
        wage(2014, {
            serial: 100,
            category: 'unpaid',
            unpaidLeave: true,
            start: '2014-01-01',
            end: '2014-01-10',
            regular: null,
            unpaidDays: 10,
        }),
    );
    withheld(get(l), 'unresolved-years');
});

test('GYÁP full-wage baseline refuses competing insurance', () => {
    const l = childSickness(sicknessCareer());
    l.insurance.push(insurance(wage(2014, { serial: 100 }), { category: 'contractor' }));
    const r = get(l);
    assert.ok(year(r, 2014).issues.includes('unpaid-ambiguous'));
    assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
});

// Phase 90: only the paid-day shortfall reduces already recognised service.
const leave2016 = { start: '2016-02-01', end: '2016-02-10' };

const sick2016 = { start: '2016-03-01', end: '2016-03-20' };

test('combined proportional arithmetic excludes both absences but restores only sickness', () => {
    const t = proportionalPeriodService('2016-01-01', '2016-12-31', 610500, [sick2016], [leave2016]);
    assert.deepEqual(t, {
        gross: 610500,
        minimumWageTotal: 1221000,
        months: 10,
        insuredDays: 356,
        amountDays: 188,
        paidPeriod: { days: 336, partialMonthDays: 30, sicknessDays: 20, amountDays: 168 },
    });
});

for (const [gross, amount] of [
    [610500, 188],
    [610501, 189],
    [1221000, 356],
    [1221001, 356],
    [1, 21],
])
    test(`mixed absences: exact service arithmetic for base ${gross}`, () => {
        const l = mixedAbsenceCareer();
        l.earnings.find((w) => w.start === '2016-01-01').regular = gross;
        const r = get(l),
            before = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            entry = year(p, 2016);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, 7295);
        assert.equal(p.input.amountServiceDays, 7295 - 356 + amount);
        assert.equal(entry.row.days, 336);
        assert.equal(entry.row.regular, gross);
        assert.equal(entry.trace.paidPeriodMinimum, 1221000);
        assert.equal(entry.proportionalService?.amountDays, amount === 356 ? undefined : amount);
        assert.equal(p.assumptions.includes('assumed-proportional-service'), amount < 356);
        assert.equal(p.assumptions.includes('amount-service-equals-entitlement'), amount === 356);
        const e = estimatePdfComparison(r);
        assert.equal(e.status, 'calculated');
        assert.equal(e.result.simplified.days, 7275);
        assert.deepEqual(r, before);
    });

test('unpaid leave alone gets no full-value add-back', () => {
    const l = partialLeaveCareer();
    l.earnings.find((w) => w.start === '2016-01-01').regular = 645650;
    const p = prepareSimplifiedPdf(get(l)),
        t = year(p, 2016).proportionalService;
    assert.equal(p.status, 'prepared');
    assert.equal(t.minimumWageTotal, 1291300);
    assert.equal(t.insuredDays, 356);
    assert.equal(t.amountDays, 178);
    assert.equal(t.paidPeriod.sicknessDays, 0);
    assert.equal(p.input.amountServiceDays, 7117);
});

for (const flag of ['accidentSicknessBenefit', 'childCareSicknessBenefit'])
    test(`mixed low pay supports ${flag}`, () => {
        const l = mixedAbsenceCareer();
        delete l.earnings.at(-1).sicknessBenefit;
        l.earnings.at(-1)[flag] = true;
        l.earnings.find((w) => w.start === '2016-01-01').regular = 610500;
        const p = prepareSimplifiedPdf(get(l));
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, 2016).proportionalService.amountDays, 188);
        assert.equal(p.input.amountServiceDays, 7127);
    });

for (const y of [2013, 2019])
    test(`mixed low pay supported boundary ${y}`, () => {
        const l = mixedAbsenceCareer(y);
        l.earnings.find((w) => w.start === `${y}-01-01`).regular = 500000;
        const p = prepareSimplifiedPdf(get(l)),
            t = year(p, y).proportionalService;
        assert.equal(p.status, 'prepared');
        assert.equal(t.insuredDays, 355);
        assert.equal(t.paidPeriod.days, 335);
        assert.equal(p.input.amountServiceDays, 7295 - 355 + t.amountDays);
    });

for (const y of [2012, 2020, 2021])
    test(`mixed low pay unsupported boundary ${y}`, () => {
        const l = mixedAbsenceCareer(y);
        l.earnings.find((w) => w.start === `${y}-01-01`).regular = 500000;
        withheld(get(l), 'unresolved-years');
    });

for (const [label, sick, leave] of [
    ['overlap', [sick2016], [sick2016]],
    ['duplicate leave', [], [leave2016, leave2016]],
    ['outside', [], [{ start: '2015-12-31', end: '2016-01-01' }]],
    ['invalid date', [], [{ start: '2016-02-30', end: '2016-03-01' }]],
    ['all days', [], [{ start: '2016-01-01', end: '2016-12-31' }]],
])
    test(`proportional arithmetic refuses ${label}`, () =>
        assert.equal(proportionalPeriodService('2016-01-01', '2016-12-31', 610500, sick, leave), undefined));

test('partial insurance reduction accumulates with another independently proportional year', () => {
    const l = mixedAbsenceCareer();
    l.earnings.find((w) => w.start === '2016-01-01').regular = 610500;
    l.earnings.find((w) => w.start === '2017-01-01').regular = 1250000;
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, 7295 - 168 - 66);
    assert.equal(p.input.serviceDays, 7295);
});

test('mixed low pay and detailed mandate refinement use the same service and divisor', () => {
    const l = mixedAbsenceCareer();
    l.earnings.find((w) => w.start === '2016-01-01').regular = 610500;
    const w = l.earnings.find((w) => w.start === '2019-01-01');
    Object.assign(w, { category: 'contractor', regular: null, contributionBase: 6000000 });
    l.insurance.find((i) => i.start === w.start).category = 'contractor';
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'calculated');
    for (const c of [e.result.simplified, e.result.detailed.calculation]) {
        assert.equal(c.days, 7275);
        assert.equal(c.serviceYears, 19);
        assert.equal(c.percent, 51);
    }
});

test('fractional reference and partial month retain exact thirtieths', () => {
    const t = proportionalPeriodService(
        '2014-08-01',
        '2014-08-10',
        10150,
        [{ start: '2014-08-03', end: '2014-08-05' }],
        [{ start: '2014-08-06', end: '2014-08-07' }],
    );
    assert.equal(t.minimumWageTotal, (101500 * 5) / 30);
    assert.equal(t.insuredDays, 8);
    assert.equal(t.amountDays, 6);
    assert.deepEqual(t.paidPeriod, { days: 5, partialMonthDays: 5, sicknessDays: 3, amountDays: 3 });
});

// Phase 92: mandate insurance recognition and amount service are independent.
for (const [base, amount] of [
    [536400, 110],
    [894000, 183],
    [1788000, 365],
    [2000000, 365],
])
    test(`single insured 2019 mandate: reported base ${base}`, () => {
        const r = get(baseCareer(2019, 'contractor', { contributionBase: base })),
            before = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            e = year(p, 2019);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, 7305);
        assert.equal(p.input.amountServiceDays, 7305 - 365 + amount);
        assert.equal(e.row.regular, base);
        assert.equal(e.row.days, 365);
        assert.equal(e.proportionalService.gross, base);
        assert.equal(e.proportionalService.minimumWageTotal, 1788000);
        assert.equal(e.proportionalService.amountDays, amount);
        assert.ok(p.assumptions.includes('assumed-mandate-service'));
        assert.ok(!p.assumptions.includes('unresolved-mandate-service'));
        assert.equal(p.assumptions.includes('assumed-proportional-service'), amount < 365);
        const c = estimatePdfComparison(r);
        assert.equal(c.status, 'calculated');
        assert.equal(c.result.detailed.status, 'calculated');
        for (const a of [c.result.simplified, c.result.detailed.calculation]) {
            assert.equal(a.days, 7305);
            assert.equal(a.serviceYears, amount === 365 ? 20 : 19);
            assert.equal(a.percent, amount === 365 ? 53 : 51);
        }
        assert.equal(c.result.detailed.years.find((y) => y.year === 2019).row.assumedMandateBase, base);
        assert.deepEqual(r, before);
    });

for (const [y, base, amount] of [
    [2013, 588000, 183],
    [2016, 666000, 183],
])
    test(`single mandate supported year ${y}`, () => {
        const p = prepareSimplifiedPdf(get(baseCareer(y, 'contractor', { contributionBase: base }))),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.proportionalService.amountDays, amount);
        assert.equal(p.input.amountServiceDays, 7305 - e.row.days + amount);
    });

test('below aggregate mandate plausibility threshold preserves explicit fallback, not an eligibility decision', () => {
    const p = prepareSimplifiedPdf(get(baseCareer(2019, 'contractor', { contributionBase: 536399 }))),
        e = year(p, 2019);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.regular, 536399);
    assert.equal(e.proportionalService, undefined);
    assert.equal(e.mandateServiceUnresolved, true);
    assert.equal(p.input.serviceDays, p.input.amountServiceDays);
});

test('partial-month mandate uses daily reference without changing reported service', () => {
    const l = baseCareer(2019, 'contractor', { start: '2019-02-11', end: '2019-02-20', contributionBase: 25000 });
    const p = prepareSimplifiedPdf(get(l)),
        e = year(p, 2019);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.days, 10);
    assert.equal(e.proportionalService.minimumWageTotal, 149000 / 3);
    assert.equal(e.proportionalService.amountDays, 6);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays - 4);
});

test('split same-year mandate bases retain explicit unresolved service fallback', () => {
    const l = baseCareer(2019, 'contractor', { end: '2019-06-30', contributionBase: 447000 }),
        w = l.earnings[13];
    const next = { ...w, serial: 50, start: '2019-07-01', end: '2019-12-31' };
    l.earnings.push(next);
    l.insurance.push(insurance(next, { category: 'contractor' }));
    l.serviceStatements[0].days += 184;
    l.serviceStatements[0].years += Math.floor(l.serviceStatements[0].days / 365);
    l.serviceStatements[0].days %= 365;
    const p = prepareSimplifiedPdf(get(l)),
        e = year(p, 2019);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.regular, 894000);
    assert.equal(e.proportionalService, undefined);
    assert.equal(e.mandateServiceUnresolved, true);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays);
});

test('ordinary and mandate reductions accumulate in both estimates', () => {
    const l = baseCareer(2019, 'contractor', { contributionBase: 894000 });
    l.earnings[11].regular = 1250000;
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, 7305 - 182 - 66);
    assert.equal(p.input.serviceDays, 7305);
    const c = estimatePdfComparison(get(l));
    assert.equal(c.status, 'calculated');
    assert.equal(c.result.detailed.status, 'calculated');
    assert.equal(c.result.simplified.serviceYears, 19);
    assert.equal(c.result.detailed.calculation.serviceYears, 19);
});

for (const category of ['company-member', 'primary-company-member'])
    test(`mandate rule does not extend to ${category}`, () => {
        const p = prepareSimplifiedPdf(get(baseCareer(2019, category, { contributionBase: 894000 })));
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, 2019).proportionalService, undefined);
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        assert.ok(!p.assumptions.includes('assumed-mandate-service'));
    });

for (const [label, change] of [
    ['EKHO', (l) => (l.earnings[13].ekhoEvidence = true)],
    ['unpaid days', (l) => (l.earnings[13].unpaidDays = 10)],
    ['mixed wage', (l) => (l.earnings[13].regular = 100)],
    ['wrong category', (l) => (l.insurance[13].category = 'employee')],
    ['unrecognised days', (l) => l.insurance[13].recognisedDays--],
    ['overlapping mandate', (l) => l.earnings.push({ ...l.earnings[13], serial: 50 })],
])
    test(`mandate proportional service cannot bypass existing ${label} guard`, () => {
        const l = baseCareer(2019, 'contractor', { contributionBase: 894000 });
        change(l);
        const p = prepareSimplifiedPdf(get(l));
        assert.equal(p.status, 'unavailable');
        assert.equal(year(p, 2019)?.proportionalService, undefined);
    });

// Phase 93: company entrepreneur is a distinct insurance category, not a mandate.
for (const category of ['company-member', 'primary-company-member'])
    for (const [y, base] of [
        [2013, 588000],
        [2016, 666000],
        [2019, 894000],
        [2019, 2000000],
    ])
        test(`ordinary company service trace ${category} ${y} ${base}`, () => {
            const r = get(baseCareer(y, category, { contributionBase: base })),
                before = structuredClone(r),
                p = prepareSimplifiedPdf(r),
                e = year(p, y);
            assert.equal(p.status, 'prepared');
            assert.equal(e.ordinaryCompanyService, true);
            assert.ok(p.assumptions.includes('ordinary-company-service'));
            assert.equal(e.proportionalService, undefined);
            assert.equal(e.row.regular, base);
            assert.equal(p.input.amountServiceDays, 7305);
            assert.equal(p.input.serviceDays, 7305);
            const c = estimatePdfComparison(r);
            assert.equal(c.status, 'calculated');
            assert.equal(c.result.simplified.serviceYears, 20);
            assert.equal(c.result.simplified.percent, 53);
            assert.deepEqual(r, before);
        });

for (const y of [2012, 2020, 2021, 2025])
    test(`company service trace outside audited preparation window ${y}`, () => {
        const p = prepareSimplifiedPdf(get(baseCareer(y, 'company-member', { contributionBase: 900000 })));
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, y).ordinaryCompanyService, undefined);
        assert.ok(!p.assumptions.includes('ordinary-company-service'));
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
    });

test('partial-month company service retains all recognised days', () => {
    const p = prepareSimplifiedPdf(
            get(
                baseCareer(2019, 'company-member', { start: '2019-02-11', end: '2019-02-20', contributionBase: 25000 }),
            ),
        ),
        e = year(p, 2019);
    assert.equal(p.status, 'prepared');
    assert.equal(e.ordinaryCompanyService, true);
    assert.equal(e.row.days, 10);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays);
});

test('company service trace coexists with mandate proportional reduction', () => {
    const l = baseCareer(2019, 'company-member', { contributionBase: 894000 }),
        w = l.earnings.find((w) => w.start === '2017-01-01');
    Object.assign(w, { category: 'contractor', regular: null, contributionBase: 765000 });
    l.insurance.find((i) => i.start === w.start).category = 'contractor';
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2019).ordinaryCompanyService, true);
    assert.equal(year(p, 2017).proportionalService.amountDays, 183);
    assert.equal(p.input.amountServiceDays, 7123);
    assert.ok(p.assumptions.includes('assumed-mandate-service'));
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'calculated');
    for (const c of [e.result.simplified, e.result.detailed.calculation]) {
        assert.equal(c.days, 7305);
        assert.equal(c.serviceYears, 19);
    }
});

for (const [label, change] of [
    ['EKHO', (l) => (l.earnings[13].ekhoEvidence = true)],
    ['unpaid days', (l) => (l.earnings[13].unpaidDays = 10)],
    ['wrong category', (l) => (l.insurance[13].category = 'employee')],
    ['unrecognised days', (l) => l.insurance[13].recognisedDays--],
    ['overlapping company', (l) => l.earnings.push({ ...l.earnings[13], serial: 50 })],
    [
        'special category',
        (l) => {
            l.earnings[13].category = 'other';
            l.insurance[13].category = 'other';
        },
    ],
])
    test(`company service trace cannot bypass ${label} guard`, () => {
        const l = baseCareer(2019, 'company-member', { contributionBase: 894000 });
        change(l);
        const p = prepareSimplifiedPdf(get(l));
        assert.equal(p.status, 'unavailable');
        assert.equal(year(p, 2019)?.ordinaryCompanyService, undefined);
    });

// Phase 94: ordinary pre-KATA sole proprietorship is not a mandate.
for (const y of [1997, 1998, 2006, 2008, 2012])
    test(`pre-KATA sole proprietor service trace ${y}`, () => {
        const r = cappedBaseReview(y, { category: 'self-employed', contributionBase: 600000 }),
            before = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.ordinarySoleProprietorService, true);
        assert.ok(p.assumptions.includes('ordinary-sole-proprietor-service'));
        assert.equal(e.proportionalService, undefined);
        assert.equal(e.row.regular, 600000);
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        assert.deepEqual(r, before);
        assert.equal(estimatePdfComparison(r).status, 'calculated');
    });

test('1996 sole proprietor retains historical scenario without new service trace', () => {
    const p = prepareSimplifiedPdf(cappedBaseReview(1996, { category: 'self-employed', contributionBase: 600000 }));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1996).ordinarySoleProprietorService, undefined);
    assert.ok(!p.assumptions.includes('ordinary-sole-proprietor-service'));
});

for (const y of [2013, 2019, 2020, 2022, 2025])
    test(`generic sole proprietor ${y} has explicit regime blocker`, () => {
        const r = get(baseCareer(y, 'self-employed', { contributionBase: 4800000 }));
        assert.ok(year(r, y).issues.includes('sole-proprietor-regime-unresolved'));
        assert.equal(year(r, y).partialCandidate, undefined);
        const p = prepareSimplifiedPdf(r);
        assert.equal(p.status, 'unavailable');
        assert.equal(year(p, y).ordinarySoleProprietorService, undefined);
    });

test('sole proprietor no-reduction trace does not cancel separate mandate reduction', () => {
    const l = baseCareer(2019, 'contractor', { contributionBase: 894000 }),
        w = l.earnings.find((w) => w.start === '2012-01-01');
    Object.assign(w, { category: 'self-employed', regular: null, contributionBase: 600000 });
    l.insurance.find((i) => i.start === w.start).category = 'self-employed';
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2012).ordinarySoleProprietorService, true);
    assert.equal(p.input.amountServiceDays, 7123);
    assert.equal(p.input.serviceDays, 7305);
});

for (const table of ['insurance', 'earnings'])
    for (const y of [2012, 2013, 2019, 2022, 2025])
        test(`explicit KATA in ${table}, ${y}, blocks both calculations`, () => {
            const l = career();
            l[table].find((r) => r.start.startsWith(String(y))).kataEvidence = true;
            const r = get(l),
                entry = year(r, y);
            assert.ok(entry.issues.includes('kata-unresolved'));
            assert.equal(entry.candidate, null);
            assert.equal(entry.partialCandidate, undefined);
            assert.equal(r.sourceRecords[table].find((r) => r.start.startsWith(String(y))).kataEvidence, true);
            withheld(r, 'unresolved-years');
            assert.equal(estimatePdfComparison(r).status, 'unavailable');
        });

for (const table of ['insurance', 'earnings'])
    for (const y of [2007, 2008, 2019, 2020, 2025])
        test(`agricultural producer evidence in ${table}, ${y}, blocks both calculations`, () => {
            const l = career();
            l[table].find((r) => r.start.startsWith(String(y))).agriculturalProducerEvidence = true;
            const r = get(l),
                entry = year(r, y);
            assert.ok(entry.issues.includes('agricultural-producer-unresolved'));
            assert.equal(entry.candidate, null);
            assert.equal(entry.partialCandidate, undefined);
            assert.equal(
                r.sourceRecords[table].find((r) => r.start.startsWith(String(y))).agriculturalProducerEvidence,
                true,
            );
            withheld(r, 'unresolved-years');
            assert.equal(estimatePdfComparison(r).status, 'unavailable');
        });

test('agricultural contribution base and recognised period are retained but not used as ordinary wages', () => {
    const l = career(),
        w = l.earnings.find((r) => r.start === '2019-01-01');
    Object.assign(w, { category: 'agricultural-producer', regular: null, contributionBase: 894000 });
    l.insurance.find((r) => r.start === w.start).category = 'agricultural-producer';
    const r = get(l);
    assert.equal(r.recognisedDays, 7305);
    assert.equal(r.sourceRecords.earnings.find((r) => r.start === w.start).contributionBase, 894000);
    assert.ok(year(r, 2019).issues.includes('agricultural-producer-unresolved'));
    withheld(r, 'unresolved-years');
});

for (const table of ['insurance', 'earnings'])
    for (const y of [2007, 2010, 2019, 2022, 2025])
        test(`casual employment evidence in ${table}, ${y}, blocks both calculations`, () => {
            const l = career();
            l[table].find((r) => r.start.startsWith(String(y))).casualEmploymentEvidence = true;
            const r = get(l),
                entry = year(r, y);
            assert.ok(entry.issues.includes('casual-employment-unresolved'));
            assert.equal(entry.candidate, null);
            assert.equal(entry.partialCandidate, undefined);
            assert.equal(
                r.sourceRecords[table].find((r) => r.start.startsWith(String(y))).casualEmploymentEvidence,
                true,
            );
            withheld(r, 'unresolved-years');
            assert.equal(estimatePdfComparison(r).status, 'unavailable');
        });

test('casual employment category alone blocks preparation and preserves amounts', () => {
    const l = career(),
        w = l.earnings.find((r) => r.start === '2019-01-01');
    Object.assign(w, { category: 'casual-employment', regular: null, contributionBase: 27400 });
    l.insurance.find((r) => r.start === w.start).category = 'casual-employment';
    const r = get(l);
    assert.equal(r.recognisedDays, 7305);
    assert.equal(r.sourceRecords.earnings.find((r) => r.start === w.start).contributionBase, 27400);
    assert.ok(year(r, 2019).issues.includes('casual-employment-unresolved'));
    withheld(r, 'unresolved-years');
});
