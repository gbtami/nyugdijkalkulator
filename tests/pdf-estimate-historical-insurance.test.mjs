import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareSimplifiedPdf, estimateSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { wholeMonthService, proportionalPeriodService } from '../dist/pdf/proportional-service.js';
import { calculateEstimates } from '../dist/estimates.js';
import {
    annualCaps,
    baseCareer,
    capReview,
    cappedBaseReview,
    career,
    days,
    earlyJenyi1992,
    get,
    gyesCareer,
    insurance,
    jenyiCareer,
    transitionCareer,
    wage,
    withheld,
    year,
} from './pdf-estimate-fixtures.mjs';

test('2020 split mandate bases: annual baseline and H1-only assumed refinement', () => {
    const r = get(transitionCareer()),
        before = structuredClone(r),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.ok(p.assumptions.includes('transition-reported-base'));
    const entry = year(p, 2020);
    assert.equal(entry.row.regular, 6000000);
    assert.equal(entry.row.days, 366);
    assert.deepEqual(
        entry.trace.sources.map((s) => s.standardRate),
        [17, 18.5],
    );
    const e = estimatePdfComparison(r),
        d = e.result.detailed;
    assert.equal(d.status, 'calculated');
    assert.equal(year(d, 2020).row.assumedMandatePeriod, '2020-H1');
    assert.equal(year(d, 2020).row.assumedMandateBase, 2100000);
    const a = d.calculation.annual.find((a) => a.year === 2020),
        b = e.result.simplified.annual.find((a) => a.year === 2020);
    assert.equal(b.net, 4156500);
    assert.equal(a.net, 4183275);
    assert.equal(a.regularAfterContributions - b.regularAfterContributions, 31500);
    assert.equal(d.calculation.days, e.result.simplified.days);
    assert.deepEqual(r, before);
});

test('2020 company-member full-year base has equal standard rates', () => {
    for (const category of ['company-member', 'primary-company-member']) {
        const e = estimatePdfComparison(get(baseCareer(2020, category)));
        assert.equal(e.status, 'calculated');
        assert.equal(year(e, 2020).trace.sources[0].standardRate, 18.5);
        assert.equal(e.result.detailed.status, 'not-prepared');
    }
});

test('unsplit 2020 mandate preserves all earnings without inventing allocation', () => {
    const e = estimatePdfComparison(get(baseCareer(2020)));
    assert.equal(e.status, 'calculated');
    assert.equal(year(e, 2020).trace.sources[0].standardRate, null);
    assert.equal(year(e, 2020).row.regular, 4800000);
    assert.equal(e.result.detailed.status, 'not-prepared');
    assert.equal(e.result.simplified.annual.find((a) => a.year === 2020).eligibleGross, 4800000);
});

test('2020 split company/mandate only refines old-law mandate', () => {
    const e = estimatePdfComparison(get(transitionCareer('contractor', 'company-member')));
    assert.equal(e.result.detailed.status, 'calculated');
    assert.equal(year(e.result.detailed, 2020).row.assumedMandateBase, 2100000);
    const reverse = estimatePdfComparison(get(transitionCareer('company-member', 'contractor')));
    assert.equal(reverse.status, 'calculated');
    assert.equal(reverse.result.detailed.status, 'not-prepared');
});

test('straddling mandate plus a separated H1 base does not guess any allocation', () => {
    const l = transitionCareer();
    l.earnings[14].end = '2020-05-31';
    l.earnings.at(-1).start = '2020-06-01';
    l.insurance[14] = insurance(l.earnings[14], { category: 'contractor' });
    l.insurance[l.insurance.length - 1] = insurance(l.earnings.at(-1), { category: 'contractor' });
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'not-prepared');
    assert.equal(year(e, 2020).row.regular, 6000000);
});

for (const [name, modify] of [
    ['overlap', (l) => (l.earnings.at(-1).start = '2020-06-30')],
    ['missing period', (l) => (l.earnings.at(-1).start = '2020-07-02')],
    ['missing base', (l) => (l.earnings.at(-1).contributionBase = null)],
    ['mixed salary', (l) => (l.earnings.at(-1).regular = 100)],
    ['ambiguous category', (l) => (l.earnings.at(-1).category = 'self-employed')],
])
    test(`2020 transition rejects ${name}`, () => {
        const l = transitionCareer();
        modify(l);
        withheld(get(l), 'unresolved-years');
    });

test('1996 explicit JEL base at the aggregate ceiling uses the simplified rate without confirming a regime', () => {
    const r = cappedBaseReview(1996, { category: 'primary-company-member', contributionBase: 915000 }),
        p = prepareSimplifiedPdf(r),
        e = year(p, 1996);
    assert.equal(p.status, 'prepared');
    assert.equal(e.status, 'reported-base-baseline');
    assert.equal(e.row.regular, 915000);
    assert.equal(e.row.days, 366);
    assert.equal(e.row.capAlreadyApplied, true);
    assert.deepEqual(e.trace.ceiling, { dailyLimit: 2500, days: 366, amount: 915000 });
    assert.equal(e.trace.rate, 11.5);
    assert.equal(e.trace.sources[0].standardRate, 10);
    assert.ok(p.assumptions.includes('primary-jel-base'));
    assert.ok(!p.assumptions.includes('capped-reported-base'));
    assert.equal(year(r, 1996).candidate, null);
    assert.equal(estimatePdfComparison(r).result.detailed.status, 'calculated');
    assert.deepEqual(
        estimateSimplifiedPdf(r).result,
        estimateSimplifiedPdf(capReview(1996, { regular: 915000 })).result,
    );
});

test('1996 JEL base is not clipped and pre-July 1989 remains unsupported', () => {
    withheld(
        cappedBaseReview(1996, { category: 'primary-company-member', contributionBase: 915001 }),
        'unresolved-years',
    );
    withheld(
        cappedBaseReview(1989, { category: 'primary-company-member', contributionBase: 200000 }),
        'unresolved-years',
    );
});

for (const category of ['company-member', 'mixed-insured', 'contractor'])
    test(`1996 does not infer a primary occupation from ${category}`, () => {
        withheld(cappedBaseReview(1996, { category, contributionBase: 500000 }), 'unresolved-years');
    });

function jelCareer() {
    const l = career(),
        w = wage(1996, { category: 'primary-company-member', regular: null, contributionBase: 500000, serial: 50 });
    l.earnings.push(w);
    l.insurance.push(insurance(w, { category: 'company-member' }));
    l.serviceStatements[0].start = w.start;
    l.serviceStatements[0].years++;
    l.serviceStatements[0].days++;
    return l;
}

test('JEL source may match a generic company member insurance interval, without inventing weekly hours', () => {
    const p = prepareSimplifiedPdf(get(jelCareer()));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1996).row.regular, 500000);
});

for (const [name, modify] of [
    ['mixed earnings', (l) => (l.earnings.at(-1).regular = 100)],
    ['missing period', (l) => (l.earnings.at(-1).start = '1996-01-02')],
    ['unpaid days', (l) => (l.earnings.at(-1).unpaidDays = 1)],
    ['wrong insurance type', (l) => (l.insurance.at(-1).category = 'contractor')],
    [
        'overlapping employee',
        (l) => {
            const w = wage(1996, { serial: 51, regular: 100000, start: '1996-04-01', end: '1996-09-30' });
            l.earnings.push(w);
            l.insurance.push(insurance(w));
        },
    ],
    ['overlapping JEL earnings', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 51 })],
])
    test(`1996 JEL rejects ${name}`, () => {
        const l = jelCareer();
        modify(l);
        withheld(get(l), 'unresolved-years');
    });

for (const y of [1994, 1995, 1996])
    test(`matched ${y} JENYI salary and bonus uses the ordinary annual baseline`, () => {
        const r = get(jenyiCareer(y)),
            original = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'jenyi-baseline');
        assert.deepEqual(e.row, {
            year: y,
            regular: 600000,
            bonus: 50000,
            exempt: 0,
            days: days(`${y}-01-01`, `${y}-12-31`),
            capAlreadyApplied: true,
        });
        assert.equal(e.trace.sources[0].bonus, 50000);
        assert.equal(e.trace.ceiling, e.row.days * 2500);
        assert.ok(p.assumptions.includes('jenyi-salary'));
        assert.equal(year(r, y).candidate, null);
        const employee = jenyiCareer(y);
        employee.earnings.at(-1).category = 'employee';
        assert.deepEqual(estimateSimplifiedPdf(r).result, estimateSimplifiedPdf(get(employee)).result);
        assert.equal(estimatePdfComparison(r).result.detailed.status, 'not-prepared');
        assert.deepEqual(r, original);
    });

test('JENYI retains the reported regular/bonus split at the ceiling and refuses allocation above it', () => {
    const l = jenyiCareer();
    l.earnings.at(-1).regular = 862500;
    const e = year(prepareSimplifiedPdf(get(l)), 1995);
    assert.equal(e.status, 'jenyi-baseline');
    assert.equal(e.row.regular + e.row.bonus, 912500);
    l.earnings.at(-1).regular++;
    withheld(get(l), 'unresolved-years');
});

test('JENYI sequential partial-year records use only matched paid days; null bonus is zero in the scenario', () => {
    const l = jenyiCareer(1996, [
        wage(1996, { category: 'mixed-insured', regular: 120000, serial: 50, start: '1996-02-01', end: '1996-03-31' }),
        wage(1996, {
            category: 'mixed-insured',
            regular: 150000,
            bonus: 20000,
            serial: 51,
            start: '1996-07-01',
            end: '1996-09-30',
        }),
    ]);
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    const e = year(p, 1996);
    assert.equal(e.row.days, 152);
    assert.equal(e.row.regular, 270000);
    assert.equal(e.row.bonus, 20000);
    assert.equal(e.trace.sources[0].bonus, null);
});

for (const y of [1991, 1992, 1997])
    test(`JENYI ${y} remains outside the automatic salary scenario`, () =>
        withheld(get(jenyiCareer(y)), 'unresolved-years'));

for (const [name, modify] of [
    ['generic insurance label', (l) => (l.insurance.at(-1).category = 'mixed-insured')],
    ['contractor insurance', (l) => (l.insurance.at(-1).category = 'contractor')],
    [
        'partially recognised insurance',
        (l) => {
            l.insurance.at(-1).recognisedDays--;
            l.serviceStatements[0].days--;
        },
    ],
    ['unmatched insurance day', (l) => (l.earnings.at(-1).start = '1995-01-02')],
    [
        'unmatched earnings day',
        (l) => {
            l.insurance.at(-1).start = '1995-01-02';
            l.insurance.at(-1).recognisedDays--;
            l.serviceStatements[0].days--;
        },
    ],
    [
        'base instead of salary',
        (l) => {
            l.earnings.at(-1).regular = null;
            l.earnings.at(-1).contributionBase = 600000;
        },
    ],
    ['mixed base', (l) => (l.earnings.at(-1).contributionBase = 100)],
    ['profit share', (l) => (l.earnings.at(-1).profitShare = 100)],
    ['exempt income', (l) => (l.earnings.at(-1).exemptRegular = 100)],
    ['unpaid days', (l) => (l.earnings.at(-1).unpaidDays = 5)],
    ['duplicate earnings', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 51 })],
    [
        'competing occupation',
        (l) => {
            const w = wage(1995, { serial: 51, regular: 10000, start: '1995-07-01', end: '1995-07-31' });
            l.earnings.push(w);
            l.insurance.push(insurance(w));
        },
    ],
])
    test(`JENYI refuses ${name}`, () => {
        const l = jenyiCareer();
        modify(l);
        withheld(get(l), 'unresolved-years');
    });

test('1992 separately reported uncapped wages and matched JENYI at the capped limit', () => {
    const l = earlyJenyi1992(),
        r = get(l),
        copy = structuredClone(r),
        p = prepareSimplifiedPdf(r),
        e = year(p, 1992);
    assert.equal(p.status, 'prepared');
    assert.equal(e.status, 'jenyi-baseline');
    assert.deepEqual(e.row, {
        year: 1992,
        regular: 800000,
        bonus: 60000,
        exempt: 0,
        days: 366,
        capAlreadyApplied: true,
    });
    assert.equal(e.trace.ceiling, 750000);
    assert.equal(e.trace.dailyLimit, null);
    assert.deepEqual(e.trace.earlyLimit, { cappedPeriodMonths: 10, dailyPeriodDays: 0, uncappedEarnings: 110000 });
    assert.ok(p.assumptions.includes('early-aggregate-ceilings'));
    assert.ok(p.assumptions.includes('jenyi-salary'));
    assert.deepEqual(r, copy);
    assert.equal(year(r, 1992).candidate, null);
    l.earnings.at(-1).category = 'employee';
    assert.deepEqual(estimateSimplifiedPdf(r).result, estimateSimplifiedPdf(get(l)).result);
});

test('1992 JENYI refuses one forint above the capped limit even with separate uncapped wages', () =>
    withheld(get(earlyJenyi1992(700001)), 'unresolved-years'));

test('1992 JENYI March-only full month uses monthly rather than daily ceiling', () => {
    const l = jenyiCareer(1992, [
        wage(1992, { category: 'mixed-insured', serial: 50, start: '1992-03-01', end: '1992-03-31', regular: 75000 }),
    ]);
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1992).trace.ceiling, 75000);
    l.earnings.at(-1).regular++;
    withheld(get(l), 'unresolved-years');
});

test('1992 JENYI refuses a partial capped month', () =>
    withheld(
        get(
            jenyiCareer(1992, [
                wage(1992, {
                    category: 'mixed-insured',
                    serial: 50,
                    start: '1992-03-02',
                    end: '1992-03-31',
                    regular: 50000,
                }),
            ]),
        ),
        'unresolved-years',
    ));

test('1993 full year JENYI retains wages and bonus at 915000 Ft', () => {
    const l = jenyiCareer(1993, [wage(1993, { category: 'mixed-insured', serial: 50, regular: 865000, bonus: 50000 })]);
    const p = prepareSimplifiedPdf(get(l)),
        e = year(p, 1993);
    assert.equal(p.status, 'prepared');
    assert.equal(e.trace.ceiling, 915000);
    assert.deepEqual(e.trace.earlyLimit, { cappedPeriodMonths: 2, dailyPeriodDays: 306, uncappedEarnings: 0 });
    l.earnings.at(-1).regular++;
    withheld(get(l), 'unresolved-years');
});

for (const [start, end, amount, limit] of [
    ['1993-02-01', '1993-03-01', 77500, 77500],
    ['1993-03-02', '1993-03-03', 5000, 5000],
])
    test(`1993 JENYI period ${start} to ${end} uses exact aggregate ceiling`, () => {
        const l = jenyiCareer(1993, [
            wage(1993, { category: 'mixed-insured', serial: 50, start, end, regular: amount }),
        ]);
        const p = prepareSimplifiedPdf(get(l));
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, 1993).trace.ceiling, limit);
        l.earnings.at(-1).regular++;
        withheld(get(l), 'unresolved-years');
    });

test('1993 JENYI refuses a partial monthly ceiling period', () =>
    withheld(
        get(
            jenyiCareer(1993, [
                wage(1993, {
                    category: 'mixed-insured',
                    serial: 50,
                    start: '1993-02-02',
                    end: '1993-03-31',
                    regular: 50000,
                }),
            ]),
        ),
        'unresolved-years',
    ));

for (const [name, modify] of [
    ['pre-March JENYI label', (l) => (l.earnings.at(-2).category = 'mixed-insured')],
    ['unmatched earnings', (l) => (l.earnings.at(-1).start = '1992-03-02')],
    ['overlapping income', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 52 })],
    ['competing occupation', (l) => (l.insurance.at(-1).category = 'company-member')],
])
    test(`early JENYI refuses ${name}`, () => {
        const l = earlyJenyi1992();
        modify(l);
        withheld(get(l), 'unresolved-years');
    });

function earlyJelCareer(y, records) {
    const l = career();
    l.earnings.push(...records);
    l.insurance.push(...records.map((r) => insurance(r, { category: 'company-member' })));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    l.serviceStatements = [
        {
            start: records.map((r) => r.start).sort()[0],
            end: '2025-12-31',
            years: Math.floor(total / 365),
            days: total % 365,
        },
    ];
    return l;
}

const jel = (y, overrides = {}) =>
    wage(y, { category: 'primary-company-member', regular: null, contributionBase: 500000, serial: 50, ...overrides });

for (const y of [1993, 1994, 1995])
    test(`${y} explicit JEL accepts aggregate limit, rejects excess`, () => {
        const limit = y === 1993 ? 915000 : 912500;
        const r = cappedBaseReview(y, { category: 'primary-company-member', contributionBase: limit }),
            copy = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.row.regular, limit);
        assert.equal(e.row.days, 365);
        assert.equal(e.row.capAlreadyApplied, true);
        assert.equal((e.trace.earlyCeiling ?? e.trace.ceiling).amount, limit);
        assert.equal(e.trace.sources[0].standardRate, null);
        assert.ok(p.assumptions.includes('primary-jel-base'));
        assert.deepEqual(r, copy);
        assert.equal(estimatePdfComparison(r).result.detailed.status, 'not-prepared');
        withheld(
            cappedBaseReview(y, { category: 'primary-company-member', contributionBase: limit + 1 }),
            'unresolved-years',
        );
    });

const splitJel92 = () =>
    earlyJelCareer(1992, [
        jel(1992, { end: '1992-02-29', contributionBase: 40000 }),
        jel(1992, { serial: 51, start: '1992-03-01', contributionBase: 750000 }),
    ]);

test('1992 JEL has a separate Jan–Feb ceiling, unlike employee wages', () => {
    const r = get(splitJel92()),
        p = prepareSimplifiedPdf(r),
        e = year(p, 1992);
    assert.equal(p.status, 'prepared');
    assert.deepEqual(e.row, { year: 1992, regular: 790000, bonus: 0, exempt: 0, days: 366, capAlreadyApplied: true });
    assert.deepEqual(e.trace.earlyCeiling, {
        amount: 790000,
        periods: [
            { label: 'január–február', amount: 40000, reportedBase: 40000 },
            { label: 'március–december', amount: 750000, reportedBase: 750000 },
        ],
    });
    assert.equal(estimatePdfComparison(r).status, 'calculated');
});

for (const [name, modify] of [
    [
        'early excess despite acceptable annual total',
        (l) => {
            l.earnings.at(-2).contributionBase++;
            l.earnings.at(-1).contributionBase--;
        },
    ],
    [
        'late excess despite acceptable annual total',
        (l) => {
            l.earnings.at(-2).contributionBase--;
            l.earnings.at(-1).contributionBase++;
        },
    ],
    ['unclassified company base', (l) => (l.earnings.at(-2).category = 'company-member')],
    ['unpaid period', (l) => (l.earnings.at(-1).unpaidDays = 1)],
])
    test(`1992 JEL rejects ${name}`, () => {
        const l = splitJel92();
        modify(l);
        withheld(get(l), 'unresolved-years');
    });

test('1992 JEL refuses unsplit crossing source even below annual aggregate', () => {
    withheld(
        cappedBaseReview(1992, { category: 'primary-company-member', contributionBase: 500000 }),
        'unresolved-years',
    );
});

for (const [start, end, base, limit] of [
    ['1992-01-01', '1992-01-31', 20000, 20000],
    ['1992-03-01', '1992-03-31', 75000, 75000],
    ['1993-02-01', '1993-03-02', 80000, 80000],
    ['1994-03-02', '1994-03-03', 5000, 5000],
])
    test(`partial JEL ${start} checks aggregate limit`, () => {
        const y = Number(start.slice(0, 4)),
            l = earlyJelCareer(y, [jel(y, { start, end, contributionBase: base })]);
        const p = prepareSimplifiedPdf(get(l)),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal((e.trace.earlyCeiling ?? e.trace.ceiling).amount, limit);
        l.earnings.at(-1).contributionBase++;
        withheld(get(l), 'unresolved-years');
    });

for (const [start, end] of [
    ['1992-01-02', '1992-01-31'],
    ['1992-03-02', '1992-03-31'],
    ['1993-02-02', '1993-03-31'],
])
    test(`JEL refuses partial capped month ${start}`, () => {
        const y = Number(start.slice(0, 4));
        withheld(get(earlyJelCareer(y, [jel(y, { start, end, contributionBase: 10000 })])), 'unresolved-years');
    });

for (const [y, start, end, limit] of [
    [1989, '1989-07-01', '1989-12-31', 120000],
    [1990, '1990-01-01', '1990-12-31', 240000],
    [1991, '1991-01-01', '1991-12-31', 240000],
    [1990, '1990-02-01', '1990-04-30', 60000],
])
    test(`${start}–${end} explicit JEL uses whole-month ceiling`, () => {
        const l = earlyJelCareer(y, [jel(y, { start, end, contributionBase: limit })]),
            r = get(l),
            copy = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'reported-base-baseline');
        assert.equal(e.row.regular, limit);
        assert.equal(e.row.days, days(start, end));
        assert.equal(e.row.capAlreadyApplied, true);
        assert.equal(e.trace.earlyCeiling.amount, limit);
        assert.equal(e.trace.earlyCeiling.periods[0].reportedBase, limit);
        assert.equal(e.trace.rate, y === 1991 ? 10.2 : 10);
        assert.equal(e.trace.sources[0].standardRate, null);
        assert.ok(p.assumptions.includes('primary-jel-base'));
        assert.deepEqual(r, copy);
        assert.equal(estimatePdfComparison(r).status, 'calculated');
        assert.equal(estimatePdfComparison(r).result.detailed.status, 'not-prepared');
        l.earnings.at(-1).contributionBase++;
        withheld(get(l), 'unresolved-years');
    });

test('1990 JEL split records across May replacement use same aggregate ceiling', () => {
    const l = earlyJelCareer(1990, [
        jel(1990, { end: '1990-04-30', contributionBase: 90000 }),
        jel(1990, { serial: 51, start: '1990-05-01', contributionBase: 150000 }),
    ]);
    l.insurance.splice(-2, 2, insurance(jel(1990), { category: 'company-member' }));
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1990).trace.earlyCeiling.amount, 240000);
});

for (const [y, start, end] of [
    [1988, '1988-07-01', '1988-12-31'],
    [1989, '1989-06-01', '1989-06-30'],
    [1989, '1989-06-01', '1989-07-31'],
    [1989, '1989-07-02', '1989-12-31'],
    [1991, '1991-01-01', '1991-02-27'],
])
    test(`early JEL rejects unsupported period ${start}–${end}`, () => {
        withheld(get(earlyJelCareer(y, [jel(y, { start, end, contributionBase: 10000 })])), 'unresolved-years');
    });

for (const [name, modify] of [
    ['generic company base', (l) => (l.earnings.at(-1).category = 'company-member')],
    ['unpaid period', (l) => (l.earnings.at(-1).unpaidDays = 1)],
    ['unmatched earnings', (l) => (l.earnings.at(-1).start = '1991-02-01')],
    ['competing occupation', (l) => (l.insurance.at(-1).category = 'employee')],
])
    test(`early JEL rejects ${name}`, () => {
        const l = earlyJelCareer(1991, [jel(1991, { contributionBase: 200000 })]);
        modify(l);
        withheld(get(l), 'unresolved-years');
    });

test('early JEL does not transfer unused ceiling across distinct insurance intervals', () => {
    const l = earlyJelCareer(1990, [
        jel(1990, { end: '1990-04-30', contributionBase: 90000 }),
        jel(1990, { serial: 51, start: '1990-05-01', contributionBase: 150000 }),
    ]);
    withheld(get(l), 'unresolved-years');
});

for (let y = 1997; y <= 2012; y++)
    test(`sole proprietor ${y} accepts exact ceiling, rejects excess`, () => {
        const cap = annualCaps[y - 1994],
            options = { category: 'self-employed', contributionBase: cap };
        const r = cappedBaseReview(y, options),
            p = prepareSimplifiedPdf(r),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'reported-base-baseline');
        assert.equal(e.row.regular, cap);
        assert.equal(e.row.capAlreadyApplied, true);
        assert.equal(e.trace.sources[0].category, 'self-employed');
        assert.equal(e.trace.ceiling.amount, cap);
        assert.ok(p.assumptions.includes('historical-sole-proprietor-base'));
        assert.equal(year(r, y).candidate, null);
        assert.equal(estimatePdfComparison(r).result.detailed.status, y <= 2008 ? 'calculated' : 'not-prepared');
        assert.deepEqual(estimateSimplifiedPdf(r).result, estimateSimplifiedPdf(capReview(y, { regular: cap })).result);
        withheld(cappedBaseReview(y, { ...options, contributionBase: cap + 1 }), 'unresolved-years');
    });

test('sole proprietor partial year keeps only matched days', () => {
    const options = { category: 'self-employed', start: '1999-07-01', contributionBase: 900000 };
    const p = prepareSimplifiedPdf(cappedBaseReview(1999, options)),
        e = year(p, 1999);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.regular, 900000);
    assert.equal(e.row.days, 184);
    assert.equal(e.trace.ceiling.amount, 934720);
    withheld(cappedBaseReview(1999, { ...options, contributionBase: 934721 }), 'unresolved-years');
});

for (const y of [2013, 2020, 2024])
    test(`generic sole proprietor ${y} is not inferred to be non-KATA`, () =>
        withheld(get(baseCareer(y, 'self-employed')), 'unresolved-years'));

for (const y of [1993, 1994, 1995, 1996])
    test(`early sole proprietor ${y} uses its own 900000 Ft annual limit`, () => {
        const options = { category: 'self-employed', contributionBase: 900000 };
        const r = cappedBaseReview(y, options),
            p = prepareSimplifiedPdf(r),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'reported-base-baseline');
        assert.equal(e.row.regular, 900000);
        assert.equal(e.row.capAlreadyApplied, true);
        assert.equal(e.trace.earlyCeiling.amount, 900000);
        assert.equal(e.trace.sources[0].category, 'self-employed');
        assert.equal(e.trace.sources[0].standardRate, null);
        assert.ok(p.assumptions.includes('historical-sole-proprietor-base'));
        assert.ok(!p.assumptions.includes('primary-jel-base'));
        assert.equal(estimatePdfComparison(r).result.detailed.status, 'not-prepared');
        withheld(cappedBaseReview(y, { ...options, contributionBase: 900001 }), 'unresolved-years');
    });

test('1992 sole proprietor March–December uses the distinct 480000 Ft transitional ceiling', () => {
    const options = { category: 'self-employed', start: '1992-03-01', contributionBase: 480000 };
    const p = prepareSimplifiedPdf(cappedBaseReview(1992, options)),
        e = year(p, 1992);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.days, 306);
    assert.equal(e.row.regular, 480000);
    assert.equal(e.trace.earlyCeiling.amount, 480000);
    withheld(cappedBaseReview(1992, { ...options, contributionBase: 480001 }), 'unresolved-years');
});

for (const [y, start, end, amount] of [
    [1991, '1991-01-01', '1991-12-31', 100000],
    [1992, '1992-01-01', '1992-02-29', 20000],
    [1992, '1992-02-01', '1992-12-31', 100000],
    [1996, '1996-02-01', '1996-02-29', 75000],
    [1993, '1993-04-01', '1993-04-30', 75001],
])
    test(`early sole proprietor rejects ${start}–${end}, ${amount} Ft`, () =>
        withheld(
            cappedBaseReview(y, { category: 'self-employed', start, end, contributionBase: amount }),
            'unresolved-years',
        ));

test('early sole proprietor complete partial-year months retain the reported amount', () => {
    const r = cappedBaseReview(1995, {
            category: 'self-employed',
            start: '1995-04-01',
            end: '1995-06-30',
            contributionBase: 225000,
        }),
        p = prepareSimplifiedPdf(r),
        e = year(p, 1995);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.days, 91);
    assert.equal(e.trace.earlyCeiling.amount, 225000);
});

for (const [name, modify] of [
    ['missing base', (l) => (l.earnings[6].contributionBase = null)],
    ['mixed salary', (l) => (l.earnings[6].regular = 100)],
    ['unpaid days', (l) => (l.earnings[6].unpaidDays = 1)],
    ['missing insurance days', (l) => (l.earnings[6].end = '2012-06-30')],
    ['different insurance category', (l) => (l.insurance[6].category = 'company-member')],
    ['overlapping earnings', (l) => l.earnings.push({ ...l.earnings[6], serial: 50 })],
    [
        'reduced recognised days',
        (l) => {
            l.insurance[6].recognisedDays--;
            l.serviceStatements[0].days--;
        },
    ],
    [
        'mixed sequential occupations',
        (l) => {
            const w = l.earnings[6];
            w.end = '2012-06-30';
            l.insurance[6].end = w.end;
            l.insurance[6].recognisedDays = 182;
            const next = {
                ...w,
                serial: 50,
                start: '2012-07-01',
                end: '2012-12-31',
                category: 'company-member',
                contributionBase: 500000,
            };
            l.earnings.push(next);
            l.insurance.push(insurance(next, { category: next.category }));
        },
    ],
])
    test(`historical sole proprietor rejects ${name}`, () => {
        const l = baseCareer(2012, 'self-employed');
        modify(l);
        withheld(get(l), 'unresolved-years');
    });

test('sole proprietor sequential bases preserve amount despite actual paid contributions', () => {
    const l = baseCareer(2012, 'self-employed'),
        w = l.earnings[6];
    w.end = '2012-06-30';
    w.contributionBase = 2000000;
    w.paidPensionContribution = 0;
    l.earnings.push({
        ...w,
        serial: 50,
        start: '2012-07-01',
        end: '2012-12-31',
        contributionBase: 2800000,
        paidPensionContribution: 900000,
    });
    const p = prepareSimplifiedPdf(get(l)),
        e = year(p, 2012);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.regular, 4800000);
    assert.equal(e.trace.sources.length, 2);
});

test('early sole proprietor refuses multiple insurance intervals even if sequential', () => {
    const w = wage(1995, {
        serial: 50,
        category: 'self-employed',
        regular: null,
        contributionBase: 100000,
        start: '1995-01-01',
        end: '1995-06-30',
    });
    const w2 = { ...w, serial: 51, start: '1995-07-01', end: '1995-12-31' };
    const records = [...career().earnings, w, w2],
        l = career(records, { insurance: records.map((r) => insurance(r, { category: r.category })) });
    l.serviceStatements[0].start = w.start;
    withheld(get(l), 'unresolved-years');
});

test('early sole proprietor refuses a competing occupation', () => {
    const w = wage(1995, {
        serial: 50,
        category: 'self-employed',
        regular: null,
        contributionBase: 100000,
        start: '1995-01-01',
        end: '1995-06-30',
    });
    const w2 = wage(1995, { serial: 51, start: '1995-07-01', end: '1995-12-31', regular: 100000 });
    const records = [...career().earnings, w, w2],
        l = career(records, { insurance: records.map((r) => insurance(r, { category: r.category })) });
    l.serviceStatements[0].start = w.start;
    withheld(get(l), 'unresolved-years');
});

test('MÁK published 2017 part-time example: 299 amount days, not 298', () => {
    assert.deepEqual(wholeMonthService('2017-01-01', '2017-12-31', 1250000), {
        gross: 1250000,
        minimumWageTotal: 1530000,
        months: 12,
        insuredDays: 365,
        amountDays: 299,
    });
});

test('whole-month service calculation uses actual calendar days and exact ceiling', () => {
    assert.equal(wholeMonthService('2024-02-01', '2024-02-29', 133400).amountDays, 15);
    assert.equal(wholeMonthService('2024-02-01', '2024-02-29', 266800).amountDays, 29);
    assert.equal(wholeMonthService('2024-02-01', '2024-02-29', 266801).amountDays, 29);
    assert.equal(wholeMonthService('2024-02-01', '2024-02-29', 1).amountDays, 1);
});

test('whole-month threshold follows January 2021 and December 2023 minimum-wage changes', () => {
    assert.equal(wholeMonthService('2021-01-01', '2021-02-28', 100000).minimumWageTotal, 328400);
    assert.equal(wholeMonthService('2023-01-01', '2023-12-31', 1000000).minimumWageTotal, 2818800);
});

for (const [a, b, gross] of [
    ['1996-01-01', '1996-12-31', 100],
    ['2024-02-02', '2024-02-29', 100],
    ['2024-02-01', '2024-02-28', 100],
    ['2024-02-01', '2024-02-30', 100],
    ['2024-12-01', '2025-01-31', 100],
    ['2024-02-01', '2024-02-29', 0],
])
    test(`whole-month service rejects unsupported ${a}/${b}/${gross}`, () =>
        assert.equal(wholeMonthService(a, b, gross), undefined));

test('automatic amount-service reduction does not change entitlement, coverage or divisor days', () => {
    const l = career();
    l.earnings.find((e) => e.start === '2017-01-01').regular = 1250000;
    const r = get(l),
        copy = structuredClone(r),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7239);
    assert.equal(p.input.pensionType, 'full');
    assert.equal(year(p, 2017).proportionalService.amountDays, 299);
    assert.equal(year(p, 2017).row.days, 365);
    assert.ok(p.assumptions.includes('assumed-proportional-service'));
    assert.ok(!p.assumptions.includes('amount-service-equals-entitlement'));
    const e = estimatePdfComparison(r);
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.simplified.days, 7305);
    assert.equal(e.result.simplified.serviceYears, 19);
    assert.equal(e.result.simplified.minimumEligible, false);
    assert.equal(e.result.detailed.status, 'not-prepared');
    const unreduced = calculateEstimates({ ...p.input, amountServiceDays: 7305 }).simplified;
    assert.equal(e.result.simplified.total, unreduced.total);
    assert.equal(e.result.simplified.requiredDays, unreduced.requiredDays);
    assert.ok(e.result.simplified.final < unreduced.final);
    assert.deepEqual(r, copy);
});

test('amount-service reductions from distinct years add independently', () => {
    const l = career();
    for (const e of l.earnings)
        if (e.start === '2017-01-01') e.regular = 1250000;
        else if (e.start === '2024-01-01') e.regular = 1600800;
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, 7305 - 66 - 183);
});

test('a reduced ordinary year and a mandate refinement share the reduced service duration', () => {
    const l = career();
    l.earnings.find((e) => e.start === '2017-01-01').regular = 1250000;
    const w = l.earnings.find((e) => e.start === '2019-01-01');
    Object.assign(w, { category: 'contractor', regular: null, contributionBase: 6000000 });
    l.insurance.find((i) => i.start === w.start).category = 'contractor';
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'calculated');
    assert.equal(e.result.detailed.calculation.serviceYears, 19);
    assert.equal(e.result.simplified.serviceYears, 19);
});

test('both benefit alternatives use reduced service without altering entitlement or divisor days', () => {
    const l = gyesCareer();
    l.earnings.find((e) => e.start === '2017-01-01').regular = 1250000;
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'favourable-calculated');
    const c = e.result.detailed.comparison;
    assert.equal(c.included.serviceYears, 19);
    assert.equal(c.excluded.serviceYears, 19);
    assert.equal(c.included.days, 7305);
    assert.equal(c.excluded.days, 6939);
});

test('reduction below 15 amount-years preserves entitlement and compares benefit alternatives', () => {
    const l = gyesCareer();
    for (const e of l.earnings) if (e.category === 'employee') e.regular = 10000;
    const r = get(l),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.pensionType, 'full');
    assert.ok(p.input.amountServiceDays < 15 * 365);
    const e = estimatePdfComparison(r);
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'favourable-calculated');
    const c = e.result.detailed.comparison;
    assert.equal(c.included.percent, c.excluded.percent);
    assert.equal(c.excluded.percent, 13 + 2 * Math.floor(p.input.amountServiceDays / 365));
    assert.equal(c.included.minimumEligible, false);
    assert.equal(c.excluded.minimumEligible, false);
    assert.equal(c.included.days, 7305);
    assert.equal(c.excluded.days, 6939);
});

for (const [name, mutate] of [
    ['bonus', (l) => (l.earnings.find((e) => e.start === '2017-01-01').bonus = 100)],
    [
        'split income',
        (l) => {
            const e = l.earnings.find((e) => e.start === '2017-01-01');
            e.end = '2017-06-30';
            l.earnings.push({ ...e, serial: 99, start: '2017-07-01', end: '2017-12-31', regular: 10000 });
        },
    ],
])
    test(`low earnings with ${name} retain the explicit no-reduction assumption`, () => {
        const l = career();
        l.earnings.find((e) => e.start === '2017-01-01').regular = 10000;
        mutate(l);
        const p = prepareSimplifiedPdf(get(l));
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.amountServiceDays, 7305);
        assert.ok(p.assumptions.includes('amount-service-equals-entitlement'));
        assert.equal(year(p, 2017).proportionalService, undefined);
    });

test('MÁK published 2014 sickness example: 240 paid amount days plus 57 sickness days', () => {
    const t = proportionalPeriodService('2014-01-01', '2014-12-31', 800000, [
        { start: '2014-08-05', end: '2014-09-30' },
    ]);
    assert.equal(t.minimumWageTotal, 30856000 / 30);
    assert.equal(Math.round(t.minimumWageTotal), 1028533);
    assert.equal(t.months, 10);
    assert.equal(t.insuredDays, 365);
    assert.equal(t.amountDays, 297);
    assert.deepEqual(t.paidPeriod, { days: 308, partialMonthDays: 4, sicknessDays: 57, amountDays: 240 });
});

test('partial months use thirtieths, but full February uses the monthly minimum', () => {
    const t = proportionalPeriodService('2014-01-17', '2014-02-28', 76125);
    assert.equal(t.minimumWageTotal, 152250);
    assert.equal(t.months, 1);
    assert.equal(t.insuredDays, 43);
    assert.deepEqual(t.paidPeriod, { days: 43, partialMonthDays: 15, sicknessDays: 0, amountDays: 22 });
    assert.equal(t.amountDays, 22);
    assert.equal(proportionalPeriodService('2024-02-01', '2024-02-28', 1).minimumWageTotal, (266800 * 28) / 30);
    assert.equal(proportionalPeriodService('2024-02-01', '2024-02-29', 1).minimumWageTotal, 266800);
});

test('partial-period threshold respects changing monthly minima', () => {
    const t = proportionalPeriodService('2023-11-16', '2023-12-15', 124700);
    assert.equal(t.minimumWageTotal, 249400);
    assert.equal(t.amountDays, 15);
    assert.equal(proportionalPeriodService('2023-11-16', '2023-12-15', 249400).amountDays, 30);
});

for (const [year, min] of [
    [2014, 101500],
    [2015, 105000],
    [2016, 111000],
])
    test(`verified ${year} minimum wage is used`, () => {
        assert.equal(wholeMonthService(`${year}-01-01`, `${year}-12-31`, min * 6).minimumWageTotal, min * 12);
        assert.equal(
            wholeMonthService(`${year}-01-01`, `${year}-12-31`, min * 6).amountDays,
            Math.ceil(days(`${year}-01-01`, `${year}-12-31`) / 2),
        );
    });

for (const [name, periods] of [
    ['outside insurance', [{ start: '2014-01-01', end: '2014-04-30' }]],
    [
        'duplicate overlap',
        [
            { start: '2014-08-01', end: '2014-08-10' },
            { start: '2014-08-10', end: '2014-08-20' },
        ],
    ],
    ['invalid date', [{ start: '2014-08-01', end: '2014-09-31' }]],
    ['all days excluded', [{ start: '2014-05-01', end: '2014-12-31' }]],
])
    test(`partial service rejects ${name}`, () =>
        assert.equal(proportionalPeriodService('2014-05-01', '2014-12-31', 800000, periods), undefined));
