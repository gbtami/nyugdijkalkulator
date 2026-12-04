import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import {
    prepareSimplifiedPdf,
    estimateSimplifiedPdf,
    estimatePdfComparison,
    prepareDetailedPlan,
} from '../dist/pdf/simplified-estimate.js';
import { calculateEstimates } from '../dist/estimates.js';
import { netEarnings } from '../dist/net-earnings.js';
import {
    annualCaps,
    baseCareer,
    cappedBaseReview,
    cappedConcurrentCareer,
    career,
    concurrentCareer,
    days,
    get,
    insurance,
    transitionCareer,
    wage,
    withheld,
    year,
} from './pdf-estimate-fixtures.mjs';

// Phase 130: same-rate, sequential company member and insured mandate.
function sequentialHistoricalLayout(y, first = {}, second = {}) {
    const records = career().earnings.filter((r) => !r.start.startsWith(String(y)));
    records.push(
        wage(y, {
            serial: 80,
            category: 'company-member',
            end: `${y}-06-30`,
            regular: null,
            contributionBase: 240000,
            ...first,
        }),
        wage(y, {
            serial: 81,
            category: 'contractor',
            start: `${y}-07-01`,
            regular: null,
            contributionBase: 360000,
            ...second,
        }),
    );
    const l = career(records, { insurance: records.map((r) => insurance(r, { category: r.category })) });
    l.serviceStatements[0].start = records.map((r) => r.start).sort()[0];
    return l;
}

for (const [y, rate] of [
    [1997, 10],
    [1998, 10],
    [1999, 11],
    [2000, 11],
    [2001, 11],
    [2002, 11],
    [2003, 11.5],
    [2004, 12.5],
])
    test(`sequential company and mandate ${y} share ${rate}%`, () => {
        const r = get(sequentialHistoricalLayout(y)),
            copy = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            b = estimateSimplifiedPdf(r),
            e = estimatePdfComparison(r),
            d = e.result.detailed;
        const entry = year(p, y);
        assert.equal(entry.status, 'reported-base-baseline');
        assert.equal(entry.row.regular, 600000);
        assert.deepEqual(
            entry.trace.sources.map((s) => s.standardRate),
            [rate, rate],
        );
        assert.equal(d.status, 'calculated');
        const row = year(d, y).row;
        assert.equal(row.assumedHistoricalRegime, 'standard-sequential-nonemployee');
        assert.equal(row.ordinaryInsuredIncomes, undefined);
        const a = d.calculation.annual.find((a) => a.year === y),
            old = b.result.simplified.annual.find((a) => a.year === y);
        assert.deepEqual(a.assumedHistoricalContribution, {
            kind: 'standard-sequential-nonemployee',
            gross: 600000,
            rate,
            afterContributions: (600000 * (100 - rate)) / 100,
            contributions: (600000 * rate) / 100,
        });
        const reference = netEarnings({ ...entry.row, assumedHistoricalRegime: 'standard-entrepreneur' });
        for (const field of ['regularAfterContributions', 'tax', 'net', 'valorised'])
            assert.equal(a[field], reference[field]);
        for (const field of ['eligibleGross', 'days', 'ceiling']) assert.equal(a[field], old[field]);
        assert.deepEqual(e.result.simplified, b.result.simplified);
        assert.equal(d.calculation.days, b.result.simplified.days);
        assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
        assert.deepEqual(r, copy);
        const fill = privateMakFill(r);
        assert.equal(fill.final, b.result.simplified.final);
        assert.equal(fill.days, b.result.simplified.days);
        assert.throws(
            () => calculateEstimates({ ...p.input, earnings: p.input.earnings.map((x) => (x.year === y ? row : x)) }),
            /Simplified baseline/,
        );
    });

test('sequential partial year with a real gap and reverse source order uses the combined base once', () => {
    const l = sequentialHistoricalLayout(
        2002,
        { category: 'contractor', start: '2002-02-01', end: '2002-04-30', contributionBase: 200004 },
        { category: 'primary-company-member', start: '2002-08-01', end: '2002-11-30', contributionBase: 300004 },
    );
    l.earnings.reverse();
    const p = prepareSimplifiedPdf(get(l)),
        entry = year(p, 2002),
        plan = prepareDetailedPlan(p.years, true),
        row = year({ years: plan }, 2002).row;
    assert.equal(entry.status, 'reported-base-baseline');
    assert.equal(row.days, 211);
    assert.equal(row.assumedHistoricalRegime, 'standard-sequential-nonemployee');
    const a = netEarnings(row);
    assert.equal(a.regularAfterContributions, 445007); // one annual half-up, not per source
});

for (const y of [2009, 2010])
    test(`sequential ${y} retains fallback for unsupported full-year windows`, () => {
        const p = prepareSimplifiedPdf(get(sequentialHistoricalLayout(y)));
        assert.equal(year(p, y).status, 'reported-base-baseline');
        assert.equal(year({ years: prepareDetailedPlan(p.years, true) }, y).status, 'simplified');
    });

test('sequential detailed source guard rejects overlapping, unreconciled and invalid evidence', () => {
    const entry = year(prepareSimplifiedPdf(get(sequentialHistoricalLayout(2002))), 2002),
        [first, second] = entry.trace.sources;
    for (const change of [
        { start: '2002-06-30' },
        { start: '2002-07-02' },
        { base: 359999 },
        { standardRate: null },
        { standardRate: 10 },
        { category: 'self-employed' },
        { start: '2002-02-30' },
        { end: '2003-01-01' },
    ]) {
        const modified = { ...entry, trace: { ...entry.trace, sources: [first, { ...second, ...change }] } };
        assert.equal(prepareDetailedPlan([modified], true)[0].status, 'simplified');
    }
    for (const row of [
        { ...entry.row, capAlreadyApplied: undefined },
        { ...entry.row, bonus: 1 },
        { ...entry.row, exempt: 1 },
        { ...entry.row, regular: 599999 },
    ])
        assert.equal(prepareDetailedPlan([{ ...entry, row }], true)[0].status, 'simplified');
});

test('sequential PDF refinement does not enable concurrent or mixed sole-proprietor baseline', () => {
    for (const l of [
        sequentialHistoricalLayout(2002, {}, { start: '2002-06-30' }),
        sequentialHistoricalLayout(2002, { category: 'self-employed' }),
    ]) {
        const p = prepareSimplifiedPdf(get(l)),
            entry = year(p, 2002);
        assert.notEqual(entry.status, 'reported-base-baseline');
        assert.ok(
            !prepareDetailedPlan(p.years, true).some(
                (x) => x.row?.assumedHistoricalRegime === 'standard-sequential-nonemployee',
            ),
        );
    }
});

test('engine rejects sequential marker for unsupported year, partial window or incompatible input', () => {
    const row = {
        year: 2002,
        regular: 600000,
        bonus: 0,
        exempt: 0,
        days: 365,
        capAlreadyApplied: true,
        assumedHistoricalRegime: 'standard-sequential-nonemployee',
    };
    assert.equal(netEarnings(row).regularAfterContributions, 534000);
    for (const y of [1996, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013])
        assert.throws(() => netEarnings({ ...row, year: y }), RangeError);
    for (const extra of [
        { assumedHistoricalPartialWindow: '2009-H1' },
        { bonus: 1 },
        { exempt: 1 },
        { capAlreadyApplied: undefined },
        { capDays: 365 },
        { regular: 0 },
        { regular: 999999999 },
        { assumedMandateBase: 100 },
    ])
        assert.throws(() => netEarnings({ ...row, ...extra }), RangeError);
});

// Phases 131 and 137: different-rate sequential company-member and mandate assumptions.
for (const [y, companyRate, mandateRate, companyNet, mandateNet, delta] of [
    [2005, 16.5, 12.5, 200400, 315000, -3600],
    [2006, 17.1, 13.1, 198960, 312840, -3000],
    [2007, 19.5, 15.5, 193200, 304200, -600],
    [2008, 19.5, 15.5, 193200, 304200, -600],
    [2011, 17.5, 16, 198000, 302400, 5400],
    [2012, 18.5, 17, 195600, 298800, 5400],
])
    test(`sequential ${y} uses separate standard deductions and one annual tax`, () => {
        const r = get(sequentialHistoricalLayout(y)),
            copy = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            b = estimateSimplifiedPdf(r),
            e = estimatePdfComparison(r),
            d = e.result.detailed;
        const entry = year(p, y);
        assert.equal(entry.status, 'reported-base-baseline');
        assert.deepEqual(
            entry.trace.sources.map((s) => s.standardRate),
            [companyRate, mandateRate],
        );
        assert.equal(d.status, 'calculated');
        const row = year(d, y).row;
        assert.equal(row.assumedSequentialHistoricalMandateBase, 360000);
        assert.equal(row.regular, 600000);
        assert.equal(row.ordinaryInsuredIncomes, undefined);
        const a = d.calculation.annual.find((a) => a.year === y),
            old = b.result.simplified.annual.find((a) => a.year === y);
        assert.deepEqual(a.assumedSequentialHistoricalContributions, [
            {
                kind: 'standard-entrepreneur',
                gross: 240000,
                rate: companyRate,
                afterContributions: companyNet,
                contributions: 240000 - companyNet,
            },
            {
                kind: 'standard-insured-mandate',
                gross: 360000,
                rate: mandateRate,
                afterContributions: mandateNet,
                contributions: 360000 - mandateNet,
            },
        ]);
        assert.equal(a.regularAfterContributions, companyNet + mandateNet);
        assert.equal(a.regularAfterContributions - old.regularAfterContributions, delta);
        const reference = netEarnings({
            ...entry.row,
            regular: 0,
            capDays: entry.row.days,
            ordinaryAggregationConfirmed: true,
            ordinaryInsuredIncomes: [
                {
                    kind: 'standard-entrepreneur',
                    gross: 240000,
                    paymentFrom: `${y}-01-01`,
                    paymentTo: `${y}-06-30`,
                    regimeConfirmed: true,
                },
                {
                    kind: 'standard-insured-mandate',
                    gross: 360000,
                    paymentFrom: `${y}-07-01`,
                    paymentTo: `${y}-12-31`,
                    regimeConfirmed: true,
                },
            ],
        });
        for (const field of [
            'regularAfterContributions',
            'annualised',
            'supplement',
            'taxBase',
            'tax',
            'net',
            'valorised',
        ])
            assert.equal(a[field], reference[field]);
        for (const field of ['eligibleGross', 'days', 'ceiling']) assert.equal(a[field], old[field]);
        assert.deepEqual(e.result.simplified, b.result.simplified);
        assert.equal(d.calculation.days, b.result.simplified.days);
        assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
        assert.deepEqual(r, copy);
        const fill = privateMakFill(r);
        assert.equal(fill.final, b.result.simplified.final);
        assert.equal(fill.days, b.result.simplified.days);
        assert.throws(
            () => calculateEstimates({ ...p.input, earnings: p.input.earnings.map((x) => (x.year === y ? row : x)) }),
            /Simplified baseline/,
        );
    });

test('different-rate partial periods aggregate repeated company rows once, even in reverse order', () => {
    const l = sequentialHistoricalLayout(
        2011,
        { category: 'contractor', start: '2011-02-01', end: '2011-04-30', contributionBase: 360003 },
        { category: 'primary-company-member', start: '2011-08-01', end: '2011-09-30', contributionBase: 120001 },
    );
    const extra = wage(2011, {
        serial: 82,
        category: 'company-member',
        start: '2011-11-01',
        end: '2011-12-31',
        regular: null,
        contributionBase: 120002,
    });
    l.earnings.push(extra);
    l.insurance.push(insurance(extra, { category: extra.category }));
    const service = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(service / 365), days: service % 365 });
    l.earnings.reverse();
    const p = prepareSimplifiedPdf(get(l)),
        entry = year(p, 2011),
        row = year({ years: prepareDetailedPlan(p.years, true) }, 2011).row;
    assert.equal(entry.status, 'reported-base-baseline');
    assert.equal(row.days, 211);
    assert.equal(row.assumedSequentialHistoricalMandateBase, 360003);
    const a = netEarnings(row);
    assert.equal(a.assumedSequentialHistoricalContributions[0].afterContributions, 198002);
    assert.equal(a.assumedSequentialHistoricalContributions[1].afterContributions, 302403);
    assert.equal(a.regularAfterContributions, 500405);
});

test('2012 different-rate case re-evaluates the annual tax-base supplement above its threshold', () => {
    const p = prepareSimplifiedPdf(
            get(sequentialHistoricalLayout(2012, { contributionBase: 2000000 }, { contributionBase: 2000000 })),
        ),
        entry = year(p, 2012),
        row = year({ years: prepareDetailedPlan(p.years, true) }, 2012).row;
    assert.equal(entry.status, 'reported-base-baseline');
    const a = netEarnings(row);
    assert.equal(a.regularAfterContributions, 3290000);
    assert.equal(a.supplement, 233820);
    assert.equal(a.taxBase, 3523820);
    assert.equal(a.tax, 563811);
});

for (const y of [2005, 2006, 2007, 2008, 2011, 2012])
    test(`different-rate ${y} guard refuses invalid allocation evidence`, () => {
        const entry = year(prepareSimplifiedPdf(get(sequentialHistoricalLayout(y))), y),
            [first, second] = entry.trace.sources;
        for (const change of [
            { start: `${y}-06-30` },
            { start: `${y}-07-02` },
            { base: 359999 },
            { standardRate: null },
            { standardRate: first.standardRate },
            { category: 'self-employed' },
            { start: `${y}-02-30` },
            { end: `${y + 1}-01-01` },
            { base: 0 },
        ]) {
            const modified = { ...entry, trace: { ...entry.trace, sources: [first, { ...second, ...change }] } };
            assert.equal(prepareDetailedPlan([modified], true)[0].status, 'simplified');
        }
        for (const change of [
            { capAlreadyApplied: undefined },
            { bonus: 1 },
            { exempt: 1 },
            { regular: 599999 },
            { capDays: entry.row.days },
        ])
            assert.equal(
                prepareDetailedPlan([{ ...entry, row: { ...entry.row, ...change } }], true)[0].status,
                'simplified',
            );
        for (const layout of [
            sequentialHistoricalLayout(y, {}, { start: `${y}-06-30` }),
            sequentialHistoricalLayout(y, { category: 'self-employed' }),
        ]) {
            const p = prepareSimplifiedPdf(get(layout));
            assert.notEqual(year(p, y).status, 'reported-base-baseline');
            assert.ok(
                !prepareDetailedPlan(p.years, true).some(
                    (x) => x.row?.assumedSequentialHistoricalMandateBase !== undefined,
                ),
            );
        }
    });

test('different-rate engine rejects invalid subset, year, cap and incompatible assumptions', () => {
    const row = {
        year: 2011,
        regular: 600000,
        bonus: 0,
        exempt: 0,
        days: 365,
        capAlreadyApplied: true,
        assumedSequentialHistoricalMandateBase: 360000,
    };
    for (const year of [1996, 1997, 2004, 2009, 2010, 2013, 2020])
        assert.throws(() => netEarnings({ ...row, year }), RangeError);
    for (const extra of [
        { assumedSequentialHistoricalMandateBase: 0 },
        { assumedSequentialHistoricalMandateBase: 600000 },
        { assumedSequentialHistoricalMandateBase: 600001 },
        { assumedSequentialHistoricalMandateBase: 1.5 },
        { assumedSequentialHistoricalMandateBase: null },
        { days: 1 },
        { capAlreadyApplied: undefined },
        { capDays: 365 },
        { regular: 999999999 },
        { bonus: 1 },
        { exempt: 1 },
        { assumedHistoricalRegime: 'standard-entrepreneur' },
        { assumedHistoricalPartialWindow: '2009-H1' },
        { assumedMandateBase: 100 },
        { assumedEarlyEntrepreneurBase: 100 },
        {
            ordinaryInsuredIncome: {
                kind: 'standard-insured-mandate',
                gross: 100,
                paymentFrom: '2011-01-01',
                paymentTo: '2011-01-01',
                regimeConfirmed: true,
            },
        },
    ])
        assert.throws(() => netEarnings({ ...row, ...extra }), RangeError);
});

for (const [y, wageRate, mandateRate, wageNet, mandateNet] of [
    [2011, 17.5, 16, 2970000, 2016000],
    [2012, 18.5, 17, 2934000, 1992000],
])
    test(`historical concurrent wage and mandate ${y}: one divisor and one annual tax`, () => {
        const l = concurrentCareer(y),
            r = get(l),
            copy = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            entry = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(entry.status, 'concurrent-baseline');
        assert.equal(entry.row.days, days(`${y}-01-01`, `${y}-12-31`));
        assert.equal(entry.trace.concurrentDays, 183);
        const decision = year({ years: prepareDetailedPlan(p.years, true) }, y),
            row = decision.row;
        assert.equal(decision.status, 'estimated');
        assert.equal(row.assumedMandatePeriod, '2011-2012-concurrent-standard');
        assert.equal(row.assumedMandateBase, 2400000);
        assert.equal(row.regular, 6000000);
        assert.equal(row.capAlreadyApplied, true);
        assert.equal(entry.trace.rate, wageRate);
        assert.match(decision.reason, y === 2011 ? /36 órás.*14%/ : /január 10/);
        const b = estimateSimplifiedPdf(r),
            e = estimatePdfComparison(r),
            d = e.result.detailed;
        assert.equal(e.status, 'calculated');
        assert.equal(d.status, 'calculated');
        const a = d.calculation.annual.find((a) => a.year === y),
            old = b.result.simplified.annual.find((a) => a.year === y);
        assert.deepEqual(a.assumedMandateContribution, {
            gross: 2400000,
            rate: mandateRate,
            afterContributions: mandateNet,
            contributions: 2400000 - mandateNet,
        });
        assert.equal(a.regularAfterContributions, wageNet + mandateNet);
        assert.equal(a.regularAfterContributions - old.regularAfterContributions, 36000);
        const reference = netEarnings({
            ...entry.row,
            regular: 3600000,
            ordinaryInsuredIncome: {
                kind: 'standard-insured-mandate',
                gross: 2400000,
                paymentFrom: `${y}-04-01`,
                paymentTo: `${y}-09-30`,
                regimeConfirmed: true,
            },
        });
        for (const field of [
            'regularAfterContributions',
            'annualised',
            'supplement',
            'taxBase',
            'tax',
            'net',
            'valorised',
            'eligibleGross',
            'days',
            'ceiling',
        ])
            assert.equal(a[field], reference[field]);
        assert.deepEqual(e.result.simplified, b.result.simplified);
        assert.equal(d.calculation.days, b.result.simplified.days);
        assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
        assert.deepEqual(r, copy);
        const fill = privateMakFill(r);
        assert.equal(fill.final, b.result.simplified.final);
        assert.equal(fill.days, b.result.simplified.days);
        assert.throws(
            () => calculateEstimates({ ...p.input, earnings: p.input.earnings.map((x) => (x.year === y ? row : x)) }),
            /Simplified baseline/,
        );
    });

test('historical concurrent company member and mandate remains on baseline', () => {
    const l = concurrentCareer(2012),
        w = l.earnings.find((w) => w.start === '2012-01-01');
    w.category = 'company-member';
    w.contributionBase = w.regular;
    w.regular = null;
    l.insurance.find((w) => w.start === '2012-01-01').category = 'company-member';
    const p = prepareSimplifiedPdf(get(l)),
        entry = year(p, 2012);
    assert.equal(entry.status, 'concurrent-baseline');
    assert.equal(prepareDetailedPlan([entry], true)[0].status, 'simplified');
});

test('historical concurrent refinement refuses inconsistent or clipped trace', () => {
    const entry = year(prepareSimplifiedPdf(get(concurrentCareer(2012))), 2012);
    for (const change of [
        { reportedBase: 2400001 },
        { reportedRegular: 0 },
        { mandateBase: 0 },
        { concurrentDays: 0 },
        { excludedDays: 1 },
        { insuredDays: 365 },
        { ceiling: undefined },
        { ceiling: { ...entry.trace.ceiling, amount: 5999999 } },
    ])
        assert.equal(
            prepareDetailedPlan([{ ...entry, trace: { ...entry.trace, ...change } }], true)[0].status,
            'simplified',
        );
    for (const change of [
        { regular: 5999999 },
        { days: 365 },
        { capAlreadyApplied: false },
        { capDays: 366 },
        { bonus: 1 },
    ])
        assert.equal(
            prepareDetailedPlan([{ ...entry, row: { ...entry.row, ...change } }], true)[0].status,
            'simplified',
        );
});

test('historical concurrent mandate aggregates disjoint financial rows before deduction', () => {
    const l = concurrentCareer(2012),
        m = l.earnings.at(-1),
        second = { ...m, serial: 82, start: '2012-07-01', contributionBase: 1200003 };
    m.end = '2012-06-30';
    m.contributionBase = 1200003;
    l.earnings.push(second);
    l.earnings.reverse();
    const p = prepareSimplifiedPdf(get(l)),
        entry = year(p, 2012);
    assert.equal(entry.status, 'concurrent-baseline');
    const row = prepareDetailedPlan([entry], true)[0].row,
        a = netEarnings(row);
    assert.equal(row.assumedMandateBase, 2400006);
    assert.equal(a.assumedMandateContribution.afterContributions, 1992005);
});

for (const [y, wageRate, mandateRate, wageNet, mandateNet, exemptRate] of [
    [1997, 11.5, 10, 354000, 360000, 6],
    [1998, 11.5, 10, 354000, 360000, 7],
    [1999, 12.5, 11, 350000, 356000, 8],
    [2000, 12.5, 11, 350000, 356000, 8],
    [2001, 12.5, 11, 350000, 356000, 8],
    [2002, 12.5, 11, 350000, 356000, 8],
    [2003, 12.5, 11.5, 350000, 354000, 8.5],
    [2004, 13.5, 12.5, 346000, 350000, 8.5],
])
    test(`early historical concurrent wage and mandate ${y}: standard assumptions only`, () => {
        const l = cappedConcurrentCareer(y),
            w = l.earnings.find((w) => w.start === `${y}-01-01`);
        w.regular = 400000;
        l.earnings.at(-1).contributionBase = 400000;
        const r = get(l),
            copy = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            entry = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(entry.status, 'concurrent-baseline');
        assert.equal(entry.row.days, days(`${y}-01-01`, `${y}-12-31`));
        assert.equal(entry.trace.concurrentDays, 183);
        const decision = year({ years: prepareDetailedPlan(p.years, true) }, y),
            row = decision.row;
        assert.equal(decision.status, 'estimated');
        assert.equal(row.assumedMandatePeriod, '1997-2004-concurrent-standard');
        assert.equal(row.assumedMandateBase, 400000);
        assert.equal(entry.trace.rate, wageRate);
        assert.ok(decision.reason.includes('36 órás'));
        assert.ok(decision.reason.includes(`${String(exemptRate).replace('.', ',')}% lehetne`));
        const b = estimateSimplifiedPdf(r),
            e = estimatePdfComparison(r),
            d = e.result.detailed;
        assert.equal(e.status, 'calculated');
        assert.equal(d.status, 'calculated');
        const a = d.calculation.annual.find((a) => a.year === y),
            old = b.result.simplified.annual.find((a) => a.year === y);
        assert.deepEqual(a.assumedMandateContribution, {
            gross: 400000,
            rate: mandateRate,
            afterContributions: mandateNet,
            contributions: 400000 - mandateNet,
        });
        assert.equal(a.regularAfterContributions, wageNet + mandateNet);
        assert.equal(
            a.regularAfterContributions - old.regularAfterContributions,
            (400000 * (wageRate - mandateRate)) / 100,
        );
        const reference = netEarnings({
            ...entry.row,
            regular: 400000,
            ordinaryInsuredIncome: {
                kind: 'standard-insured-mandate',
                gross: 400000,
                paymentFrom: `${y}-04-01`,
                paymentTo: `${y}-09-30`,
                regimeConfirmed: true,
            },
        });
        for (const field of [
            'regularAfterContributions',
            'annualised',
            'supplement',
            'taxBase',
            'tax',
            'net',
            'valorised',
            'eligibleGross',
            'days',
            'ceiling',
        ])
            assert.equal(a[field], reference[field]);
        assert.deepEqual(e.result.simplified, b.result.simplified);
        assert.equal(d.calculation.days, b.result.simplified.days);
        assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
        assert.deepEqual(r, copy);
        const fill = privateMakFill(r);
        assert.equal(fill.final, b.result.simplified.final);
        assert.equal(fill.days, b.result.simplified.days);
        assert.throws(
            () => calculateEstimates({ ...p.input, earnings: p.input.earnings.map((x) => (x.year === y ? row : x)) }),
            /Simplified baseline/,
        );
    });

test('early historical concurrent refinement refuses other bases, incomplete coverage and clipped trace', () => {
    const entry = year(prepareSimplifiedPdf(get(cappedConcurrentCareer(2004))), 2004);
    for (const change of [
        { reportedBase: entry.trace.reportedBase + 1 },
        { reportedRegular: 0 },
        { mandateBase: 0 },
        { concurrentDays: 0 },
        { excludedDays: 1 },
        { insuredDays: 364 },
        { ceiling: undefined },
        { ceiling: { ...entry.trace.ceiling, amount: entry.row.regular - 1 } },
    ])
        assert.equal(
            prepareDetailedPlan([{ ...entry, trace: { ...entry.trace, ...change } }], true)[0].status,
            'simplified',
        );
    const l = cappedConcurrentCareer(2004),
        w = l.earnings.find((w) => w.start === '2004-01-01');
    w.category = 'company-member';
    w.contributionBase = w.regular;
    w.regular = null;
    l.insurance.find((w) => w.start === '2004-01-01').category = 'company-member';
    const member = year(prepareSimplifiedPdf(get(l)), 2004);
    assert.equal(member.status, 'concurrent-baseline');
    assert.equal(prepareDetailedPlan([member], true)[0].status, 'simplified');
    const missing = cappedConcurrentCareer(2004);
    missing.earnings.pop();
    withheld(get(missing), 'unresolved-years');
});

// Phase 134: isolated mandate source periods spanning or on either side of
// the payroll health / entrepreneur levy changes, with unchanged baseline.
for (const [y, from, to, rate] of [
    [2006, '01-01', '08-31', 13.1],
    [2006, '09-01', '12-31', 13.1],
    [2006, '08-31', '09-01', 13.1],
    [2009, '01-01', '06-30', 15.5],
    [2009, '07-01', '12-31', 15.5],
    [2009, '06-30', '07-01', 15.5],
])
    test(`isolated mandate ${y}-${from}–${to} retains pension rate ${rate}%`, () => {
        const gross = 10000,
            r = cappedBaseReview(y, {
                category: 'contractor',
                start: `${y}-${from}`,
                end: `${y}-${to}`,
                contributionBase: gross,
            });
        const p = prepareSimplifiedPdf(r),
            entry = year(p, y),
            d = prepareDetailedPlan([entry], true)[0];
        assert.equal(entry.status, 'reported-base-baseline');
        assert.equal(d.status, 'estimated');
        assert.equal(d.row.assumedHistoricalRegime, 'standard-insured-mandate');
        assert.equal(d.row.assumedHistoricalPartialWindow, undefined);
        const a = netEarnings(d.row);
        assert.equal(a.assumedHistoricalContribution.rate, rate);
        assert.equal(a.regularAfterContributions, Math.round((gross * (100 - rate)) / 100));
        assert.equal(d.row.days, entry.row.days);
        assert.equal(d.row.regular, entry.row.regular);
        if (y === 2006) assert.match(d.reason, /4,6%/);
    });

// Phase 135: independently specified contribution arithmetic, annual tax
// equivalence with the reviewed-component path, and baseline isolation.
for (const [y, wageRate, mandateRate, wageNet, mandateNet] of [
    [2005, 13.5, 12.5, 346000, 350000],
    [2006, 14.2, 13.1, 343200, 347600],
    [2007, 17, 15.5, 332000, 338000],
    [2008, 17, 15.5, 332000, 338000],
    [2009, 17, 15.5, 332000, 338000],
])
    test(`middle historical concurrent wage and mandate ${y}: standard assumptions only`, () => {
        const l = cappedConcurrentCareer(y),
            w = l.earnings.find((w) => w.start === `${y}-01-01`);
        w.regular = 400000;
        l.earnings.at(-1).contributionBase = 400000;
        const r = get(l),
            copy = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            entry = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(entry.status, 'concurrent-baseline');
        assert.equal(entry.row.days, days(`${y}-01-01`, `${y}-12-31`));
        assert.equal(entry.trace.concurrentDays, 183);
        const decision = year({ years: prepareDetailedPlan(p.years, true) }, y),
            row = decision.row;
        assert.equal(decision.status, 'estimated');
        assert.equal(row.assumedMandatePeriod, '2005-2009-concurrent-standard');
        assert.equal(row.assumedMandateBase, 400000);
        assert.equal(entry.trace.rate, wageRate);
        assert.match(decision.reason, /36 órás/);
        if (y === 2006) assert.match(decision.reason, /4,6%.*január–augusztusában.*szeptembertől/);
        const b = estimateSimplifiedPdf(r),
            e = estimatePdfComparison(r),
            d = e.result.detailed;
        assert.equal(e.status, 'calculated');
        assert.equal(d.status, 'calculated');
        const a = d.calculation.annual.find((a) => a.year === y),
            old = b.result.simplified.annual.find((a) => a.year === y);
        assert.deepEqual(a.assumedMandateContribution, {
            gross: 400000,
            rate: mandateRate,
            afterContributions: mandateNet,
            contributions: 400000 - mandateNet,
        });
        assert.equal(a.regularAfterContributions, wageNet + mandateNet);
        assert.equal(
            a.regularAfterContributions - old.regularAfterContributions,
            Math.round((400000 * (wageRate - mandateRate)) / 100),
        );
        const reference = netEarnings({
            ...entry.row,
            regular: 400000,
            ordinaryInsuredIncome: {
                kind: 'standard-insured-mandate',
                gross: 400000,
                paymentFrom: `${y}-04-01`,
                paymentTo: `${y}-09-30`,
                regimeConfirmed: true,
            },
        });
        for (const field of [
            'regularAfterContributions',
            'annualised',
            'supplement',
            'taxBase',
            'tax',
            'net',
            'valorised',
            'eligibleGross',
            'days',
            'ceiling',
        ])
            assert.equal(a[field], reference[field]);
        assert.deepEqual(e.result.simplified, b.result.simplified);
        assert.equal(d.calculation.days, b.result.simplified.days);
        assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
        assert.deepEqual(r, copy);
        const fill = privateMakFill(r);
        assert.equal(fill.final, b.result.simplified.final);
        assert.equal(fill.days, b.result.simplified.days);
        assert.throws(
            () => calculateEstimates({ ...p.input, earnings: p.input.earnings.map((x) => (x.year === y ? row : x)) }),
            /Simplified baseline/,
        );
    });

test('middle historical concurrent refinement refuses other bases, incomplete coverage and clipped trace', () => {
    const entry = year(prepareSimplifiedPdf(get(cappedConcurrentCareer(2006))), 2006);
    for (const change of [
        { reportedBase: entry.trace.reportedBase + 1 },
        { reportedRegular: 0 },
        { mandateBase: 0 },
        { concurrentDays: 0 },
        { excludedDays: 1 },
        { insuredDays: 364 },
        { ceiling: undefined },
        { ceiling: { ...entry.trace.ceiling, amount: entry.row.regular - 1 } },
    ])
        assert.equal(
            prepareDetailedPlan([{ ...entry, trace: { ...entry.trace, ...change } }], true)[0].status,
            'simplified',
        );
    const l = cappedConcurrentCareer(2009),
        w = l.earnings.find((w) => w.start === '2009-01-01');
    w.category = 'company-member';
    w.contributionBase = w.regular;
    w.regular = null;
    l.insurance.find((w) => w.start === '2009-01-01').category = 'company-member';
    const member = year(prepareSimplifiedPdf(get(l)), 2009);
    assert.equal(member.status, 'concurrent-baseline');
    assert.equal(prepareDetailedPlan([member], true)[0].status, 'simplified');
    const missing = cappedConcurrentCareer(2006);
    missing.earnings.pop();
    withheld(get(missing), 'unresolved-years');
    const transition = year(prepareSimplifiedPdf(get(cappedConcurrentCareer(2010))), 2010);
    assert.equal(prepareDetailedPlan([transition], true)[0].status, 'simplified');
});

test('concurrent 2006 and 2009 source periods on both sides of payroll transitions retain annual mandate rate', () => {
    for (const [y, from, to, rate] of [
        [2006, '01-01', '08-31', 13.1],
        [2006, '09-01', '12-31', 13.1],
        [2006, '08-31', '09-01', 13.1],
        [2009, '01-01', '06-30', 15.5],
        [2009, '07-01', '12-31', 15.5],
        [2009, '06-30', '07-01', 15.5],
    ]) {
        const l = cappedConcurrentCareer(y),
            w = l.earnings.find((w) => w.start === `${y}-01-01`),
            m = l.earnings.at(-1),
            i = l.insurance.at(-1);
        w.regular = 400000;
        m.contributionBase = 10000;
        m.start = i.start = `${y}-${from}`;
        m.end = i.end = `${y}-${to}`;
        i.recognisedDays = days(m.start, m.end);
        const p = prepareSimplifiedPdf(get(l)),
            entry = year(p, y),
            d = prepareDetailedPlan([entry], true)[0];
        assert.equal(entry.status, 'concurrent-baseline');
        assert.equal(d.status, 'estimated');
        assert.equal(entry.trace.concurrentDays, i.recognisedDays);
        assert.equal(netEarnings(d.row).assumedMandateContribution.rate, rate);
        assert.equal(d.row.days, entry.row.days);
    }
});

// Phase 136: the annual pension override covers either side of the historical payroll change.
for (const [from, to] of [
    ['01-01', '08-31'],
    ['09-01', '12-31'],
    ['08-31', '09-01'],
])
    test(`isolated entrepreneur 2006-${from}–${to} uses 17.1%`, () => {
        const r = cappedBaseReview(2006, {
            category: 'self-employed',
            start: `2006-${from}`,
            end: `2006-${to}`,
            contributionBase: 10000,
        });
        const p = prepareSimplifiedPdf(r),
            entry = year(p, 2006),
            d = prepareDetailedPlan([entry], true)[0];
        assert.equal(entry.status, 'reported-base-baseline');
        assert.equal(d.status, 'estimated');
        assert.equal(d.row.assumedHistoricalRegime, 'standard-entrepreneur');
        assert.equal(d.row.assumedHistoricalPartialWindow, undefined);
        assert.match(d.reason, /4,6%/);
        const a = netEarnings(d.row);
        assert.equal(a.assumedHistoricalContribution.rate, 17.1);
        assert.equal(a.regularAfterContributions, 8290);
        assert.equal(d.row.days, entry.row.days);
        assert.equal(d.row.regular, entry.row.regular);
        const b = estimateSimplifiedPdf(r),
            e = estimatePdfComparison(r);
        assert.deepEqual(e.result.simplified, b.result.simplified);
    });

// Phase 137: do not split the 2006 pension-specific rate at September 1.
test('2006 sequential mandate and company records crossing payroll transition retain pension-specific rates', () => {
    const l = sequentialHistoricalLayout(
        2006,
        { category: 'contractor', end: '2006-08-31', contributionBase: 360003 },
        { category: 'primary-company-member', start: '2006-09-01', contributionBase: 120001 },
    );
    const extra = wage(2006, {
        serial: 82,
        category: 'company-member',
        start: '2006-11-01',
        end: '2006-12-31',
        regular: null,
        contributionBase: 120002,
    });
    l.earnings.find((r) => r.serial === 81).end = '2006-10-31';
    l.insurance.find((r) => r.serial === 81).end = '2006-10-31';
    l.insurance.find((r) => r.serial === 81).recognisedDays = 61;
    l.earnings.push(extra);
    l.insurance.push(insurance(extra, { category: extra.category }));
    l.earnings.reverse();
    const p = prepareSimplifiedPdf(get(l)),
        entry = year(p, 2006),
        decision = prepareDetailedPlan([entry], true)[0];
    assert.equal(entry.status, 'reported-base-baseline');
    assert.equal(decision.status, 'estimated');
    assert.match(decision.reason, /4,6%/);
    const a = netEarnings(decision.row);
    assert.equal(a.days, 365);
    assert.equal(a.assumedSequentialHistoricalContributions[0].gross, 240003);
    assert.equal(a.assumedSequentialHistoricalContributions[0].afterContributions, 198962);
    assert.equal(a.assumedSequentialHistoricalContributions[1].afterContributions, 312843);
});

// Phase 138: complete disjoint wage and mandate periods were previously
// blocked in automatic preparation. Neither an earnings subset nor an
// independently reviewed mandate confirmation may enter the baseline.
for (const [y, wageRate, mandateRate] of [
    [1997, 11.5, 10],
    [1998, 11.5, 10],
    [1999, 12.5, 11],
    [2000, 12.5, 11],
    [2001, 12.5, 11],
    [2002, 12.5, 11],
    [2003, 12.5, 11.5],
    [2004, 13.5, 12.5],
    [2005, 13.5, 12.5],
    [2006, 14.2, 13.1],
    [2007, 17, 15.5],
    [2008, 17, 15.5],
    [2009, 17, 15.5],
    [2011, 17.5, 16],
    [2012, 18.5, 17],
])
    test(`sequential wage and mandate ${y}: separate standard deductions`, () => {
        const l = sequentialHistoricalLayout(y, { category: 'employee', regular: 240000, contributionBase: null });
        const r = get(l),
            copy = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            entry = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(entry.status, 'sequential-wage-mandate-baseline');
        assert.equal(entry.row.regular, 600000);
        assert.equal(entry.row.days, days(`${y}-01-01`, `${y}-12-31`));
        assert.equal(entry.trace.concurrentDays, 0);
        assert.equal(entry.trace.mandateBase, 360000);
        assert.ok(p.assumptions.includes('sequential-wage-mandate'));
        assert.ok(!p.assumptions.includes('concurrent-ordinary'));
        const monthly = {
            1999: 22500,
            2000: 25500,
            2001: 40000,
            2002: 50000,
            2003: 50000,
            2004: 53000,
            2005: 57000,
            2006: 62500,
            2007: 65500,
            2008: 69000,
            2009: 71500,
            2011: 78000,
            2012: 93000,
        }[y];
        const wageDays = days(`${y}-01-01`, `${y}-06-30`),
            mandateDays = 184;
        const amount = monthly
            ? Math.min(wageDays, Math.ceil((wageDays * 240000) / (6 * monthly))) +
              Math.min(mandateDays, Math.ceil((mandateDays * 360000) / (6 * monthly)))
            : entry.row.days;
        assert.equal(p.input.amountServiceDays, p.input.serviceDays - entry.row.days + amount);
        assert.equal(entry.sequentialService?.amountDays, monthly ? amount : undefined);
        assert.equal(p.assumptions.includes('assumed-sequential-service'), !!monthly);
        assert.equal(p.assumptions.includes('unresolved-sequential-service'), !monthly);
        const b = estimateSimplifiedPdf(r),
            e = estimatePdfComparison(r),
            d = e.result.detailed;
        assert.equal(e.status, 'calculated');
        assert.equal(d.status, 'calculated');
        assert.deepEqual(e.result.simplified, b.result.simplified);
        const decision = year(d, y),
            row = decision.row;
        assert.equal(decision.status, 'estimated');
        assert.equal(row.assumedMandatePeriod, '1997-2012-sequential-standard');
        assert.equal(row.assumedMandateBase, 360000);
        assert.equal(row.ordinaryInsuredIncome, undefined);
        const a = netEarnings(row),
            old = netEarnings(entry.row);
        assert.equal(old.regularAfterContributions, (600000 * (100 - wageRate)) / 100);
        assert.equal(
            a.regularAfterContributions,
            Math.round((240000 * (100 - wageRate)) / 100) + Math.round((360000 * (100 - mandateRate)) / 100),
        );
        const reference = netEarnings({
            ...entry.row,
            regular: 240000,
            ordinaryInsuredIncome: {
                kind: 'standard-insured-mandate',
                gross: 360000,
                paymentFrom: `${y}-07-01`,
                paymentTo: `${y}-12-31`,
                regimeConfirmed: true,
            },
        });
        for (const field of [
            'regularAfterContributions',
            'annualised',
            'supplement',
            'taxBase',
            'tax',
            'net',
            'valorised',
            'eligibleGross',
            'days',
            'ceiling',
        ])
            assert.equal(a[field], reference[field]);
        assert.equal(d.calculation.days, b.result.simplified.days);
        assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
        const fill = privateMakFill(r);
        assert.equal(fill.final, b.result.simplified.final);
        assert.equal(fill.days, b.result.simplified.days);
        assert.deepEqual(r, copy);
        assert.throws(
            () => calculateEstimates({ ...p.input, earnings: p.input.earnings.map((x) => (x.year === y ? row : x)) }),
            /Simplified baseline/,
        );
    });

test('sequential wage and mandate allow uncovered gaps outside insurance and preserve annual regime rounding', () => {
    const y = 2006,
        l = sequentialHistoricalLayout(
            y,
            { category: 'contractor', end: '2006-08-31', contributionBase: 360003 },
            { category: 'employee', start: '2006-10-01', regular: 120001, contributionBase: null },
        );
    const extra = wage(y, { serial: 82, start: '2006-12-01', end: '2006-12-31', regular: 120002 });
    l.earnings.find((r) => r.serial === 81).end = '2006-11-30';
    const i = l.insurance.find((r) => r.serial === 81);
    i.end = '2006-11-30';
    i.recognisedDays = 61;
    l.earnings.push(extra);
    l.insurance.push(insurance(extra));
    l.earnings.reverse();
    const p = prepareSimplifiedPdf(get(l)),
        entry = year(p, y),
        d = prepareDetailedPlan([entry], true)[0];
    assert.equal(entry.status, 'sequential-wage-mandate-baseline');
    assert.equal(entry.row.days, 335);
    assert.equal(d.status, 'estimated');
    assert.equal(entry.sequentialService, undefined);
    assert.ok(p.assumptions.includes('unresolved-sequential-service'));
    assert.equal(p.input.amountServiceDays, p.input.serviceDays);
    assert.match(d.reason, /4,6%/);
    assert.equal(netEarnings(d.row).regularAfterContributions, Math.round(240003 * 0.858) + Math.round(360003 * 0.869));
});

test('sequential wage and mandate exact aggregate ceiling, excess and incomplete records', () => {
    const y = 2006,
        cap = annualCaps[y - 1994],
        w = Math.floor(cap / 365) * 181;
    const layout = (excess = 0) =>
        sequentialHistoricalLayout(
            y,
            { category: 'employee', regular: w, contributionBase: null },
            { contributionBase: cap - w + excess },
        );
    const p = prepareSimplifiedPdf(get(layout()));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, y).row.regular, cap);
    withheld(get(layout(1)), 'unresolved-years');
    for (const mutate of [
        (l) => l.earnings.pop(),
        (l) => (l.earnings.at(-1).contributionBase = null),
        (l) => (l.earnings.at(-1).bonus = 1),
        (l) => (l.earnings.at(-1).unpaidDays = 1),
        (l) => (l.earnings.at(-1).start = '2006-07-02'),
        (l) => (l.earnings.at(-1).ekhoEvidence = true),
    ]) {
        const l = layout();
        mutate(l);
        withheld(get(l), 'unresolved-years');
    }
    const transition = sequentialHistoricalLayout(2010, {
        category: 'employee',
        regular: 240000,
        contributionBase: null,
    });
    withheld(get(transition), 'unresolved-years');
    const entry = year(p, y);
    for (const change of [
        { concurrentDays: 1 },
        { excludedDays: 1 },
        { insuredDays: 364 },
        { reportedBase: entry.trace.reportedBase + 1 },
        { ceiling: { ...entry.trace.ceiling, amount: cap - 1 } },
    ])
        assert.equal(
            prepareDetailedPlan([{ ...entry, trace: { ...entry.trace, ...change } }], true)[0].status,
            'simplified',
        );
    assert.throws(
        () =>
            netEarnings({
                ...entry.row,
                year: 2010,
                assumedMandateBase: 100,
                assumedMandatePeriod: '1997-2012-sequential-standard',
            }),
        /Unexpected assumed mandate period/,
    );
});

// Phase 139: the amount-service multiplier changes, never the earnings divisor.
test('separate wage and mandate service: above-minimum wage cannot offset below-minimum mandate', () => {
    const y = 2006,
        l = sequentialHistoricalLayout(
            y,
            { category: 'employee', regular: 450000, contributionBase: null },
            { contributionBase: 120000 },
        );
    const r = get(l),
        p = prepareSimplifiedPdf(r),
        entry = year(p, y),
        t = entry.sequentialService;
    assert.equal(entry.status, 'sequential-wage-mandate-baseline');
    assert.deepEqual(
        t.periods.map((p) => [
            p.category,
            p.service.gross,
            p.service.minimumWageTotal,
            p.service.insuredDays,
            p.service.amountDays,
        ]),
        [
            ['employee', 450000, 375000, 181, 181],
            ['contractor', 120000, 375000, 184, 59],
        ],
    );
    assert.equal(t.amountDays, 240);
    assert.equal(t.insuredDays, 365);
    assert.equal(entry.row.days, 365);
    assert.equal(entry.row.regular, 570000);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays - 125);
    assert.ok(p.assumptions.includes('assumed-proportional-service'));
    const e = estimatePdfComparison(r),
        b = e.result.simplified,
        d = e.result.detailed.calculation;
    assert.equal(b.serviceYears, 19);
    assert.equal(d.serviceYears, 19);
    assert.equal(
        b.days,
        p.input.earnings.reduce((n, r) => n + r.days, 0),
    );
    assert.equal(d.days, b.days);
    const full = calculateEstimates({ ...p.input, amountServiceDays: p.input.serviceDays });
    assert.equal(full.simplified.serviceYears, 20);
    assert.equal(full.simplified.monthly, b.monthly);
    assert.ok(full.simplified.final > b.final);
    const fill = privateMakFill(r);
    assert.equal(fill.years, 19);
    assert.equal(fill.final, b.final);
    assert.equal(fill.days, b.days);
    l.insurance.reverse();
    l.earnings.reverse();
    assert.deepEqual(year(prepareSimplifiedPdf(get(l)), y).sequentialService, t);
});

test('separate sequential service with leap February, partial month and a gap', () => {
    const y = 2012,
        l = sequentialHistoricalLayout(
            y,
            { category: 'employee', start: '2012-01-16', end: '2012-02-29', regular: 71300, contributionBase: null },
            { start: '2012-04-01', end: '2012-06-30', contributionBase: 139500 },
        );
    const p = prepareSimplifiedPdf(get(l)),
        entry = year(p, y),
        t = entry.sequentialService;
    assert.equal(entry.status, 'sequential-wage-mandate-baseline');
    assert.equal(entry.row.days, 136);
    assert.deepEqual(
        t.periods.map((p) => [p.service.minimumWageTotal, p.service.insuredDays, p.service.amountDays]),
        [
            [142600, 45, 23],
            [279000, 91, 46],
        ],
    );
    assert.equal(t.amountDays, 69);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays - 67);
});

test('implausibly low reported mandate base retains explicit service fallback, not invented eligibility', () => {
    const p = prepareSimplifiedPdf(
            get(
                sequentialHistoricalLayout(
                    2006,
                    { category: 'employee', regular: 240000, contributionBase: null },
                    { contributionBase: 112499 },
                ),
            ),
        ),
        entry = year(p, 2006);
    assert.equal(entry.status, 'sequential-wage-mandate-baseline');
    assert.equal(entry.sequentialService, undefined);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays);
    assert.ok(p.assumptions.includes('unresolved-sequential-service'));
    assert.ok(!p.assumptions.includes('assumed-sequential-service'));
    const q = prepareSimplifiedPdf(
        get(
            sequentialHistoricalLayout(
                2006,
                { category: 'employee', regular: 240000, contributionBase: null },
                { contributionBase: 112500 },
            ),
        ),
    );
    assert.equal(year(q, 2006).sequentialService.periods[1].service.amountDays, 56);
});

// Phase 140: isolated historical mandate service, independent of netting windows.
for (const [y, minimum] of [
    [1998, 19500],
    [1999, 22500],
    [2000, 25500],
    [2001, 40000],
    [2002, 50000],
    [2003, 50000],
    [2004, 53000],
    [2005, 57000],
    [2006, 62500],
    [2007, 65500],
    [2008, 69000],
    [2009, 71500],
    [2010, 73500],
    [2011, 78000],
    [2012, 93000],
])
    test(`isolated historical mandate ${y}: half minimum`, () => {
        const base = minimum * 6,
            r = cappedBaseReview(y, { contributionBase: base }),
            copy = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            e = year(p, y);
        const recognised = days(`${y}-01-01`, `${y}-12-31`);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'reported-base-baseline');
        assert.equal(e.row.regular, base);
        assert.equal(e.row.days, recognised);
        assert.deepEqual(e.proportionalService, {
            gross: base,
            minimumWageTotal: minimum * 12,
            months: 12,
            insuredDays: recognised,
            amountDays: 183,
        });
        assert.equal(p.input.amountServiceDays, p.input.serviceDays - recognised + 183);
        assert.ok(p.assumptions.includes('assumed-mandate-service'));
        assert.ok(!p.assumptions.includes('unresolved-mandate-service'));
        const c = estimatePdfComparison(r);
        assert.equal(c.status, 'calculated');
        const full = calculateEstimates({ ...p.input, amountServiceDays: p.input.serviceDays }).simplified;
        assert.deepEqual(c.result.simplified.annual, full.annual);
        assert.equal(c.result.simplified.days, full.days);
        assert.equal(c.result.simplified.serviceYears, Math.floor(p.input.amountServiceDays / 365));
        assert.equal(c.result.simplified.serviceYears, full.serviceYears - 1);
        if (y === 2010) assert.equal(c.result.detailed.status, 'not-prepared');
        else {
            assert.equal(c.result.detailed.status, 'calculated');
            assert.equal(c.result.detailed.calculation.serviceYears, c.result.simplified.serviceYears);
            assert.equal(c.result.detailed.calculation.days, full.days);
        }
        assert.equal(privateMakFill(r).years, c.result.simplified.serviceYears);
        assert.deepEqual(r, copy);
    });

// Phase 143: 1998 general minimum is now directly verified (sector assumption remains).
for (const [base, amount] of [
    [70199, null],
    [70200, 110],
    [120000, 188],
    [234000, 365],
    [235000, 365],
])
    test(`1998 mandate general-reference boundary ${base}`, () => {
        const p = prepareSimplifiedPdf(cappedBaseReview(1998, { contributionBase: base })),
            e = year(p, 1998);
        assert.equal(p.status, 'prepared');
        assert.equal(e.proportionalService?.amountDays ?? null, amount);
        assert.equal(!!e.mandateServiceUnresolved, amount === null);
        assert.equal(p.input.amountServiceDays, p.input.serviceDays - 365 + (amount ?? 365));
    });

test('1998 ordinary mandate spanning February sector boundary uses disclosed general reference', () => {
    const p = prepareSimplifiedPdf(
            cappedBaseReview(1998, { start: '1998-02-20', end: '1998-03-10', contributionBase: 6500 }),
        ),
        e = year(p, 1998);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.days, 19);
    assert.equal(e.proportionalService.minimumWageTotal, 12350);
    assert.equal(e.proportionalService.amountDays, 10);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays - 9);
    assert.ok(p.assumptions.includes('assumed-mandate-service'));
});

for (const [base, amount] of [
    [225000, 110],
    [224999, null],
    [750000, 365],
    [800000, 365],
])
    test(`historical mandate 2006 annual boundary ${base}`, () => {
        const p = prepareSimplifiedPdf(cappedBaseReview(2006, { contributionBase: base })),
            e = year(p, 2006);
        assert.equal(p.status, 'prepared');
        assert.equal(e.proportionalService?.amountDays ?? null, amount);
        assert.equal(!!e.mandateServiceUnresolved, amount === null);
        assert.equal(p.input.amountServiceDays, p.input.serviceDays - 365 + (amount ?? 365));
    });

test('isolated 2012 mandate partial leap February: exact daily reference', () => {
    const p = prepareSimplifiedPdf(
            cappedBaseReview(2012, { start: '2012-02-20', end: '2012-02-29', contributionBase: 15500 }),
        ),
        e = year(p, 2012);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.days, 10);
    assert.equal(e.proportionalService.minimumWageTotal, 31000);
    assert.equal(e.proportionalService.amountDays, 5);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays - 5);
});

test('isolated 2010 mandate after January transition retains independent service and detailed deductions', () => {
    const r = cappedBaseReview(2010, { start: '2010-02-01', end: '2010-12-31', contributionBase: 404250 }),
        p = prepareSimplifiedPdf(r),
        e = year(p, 2010),
        c = estimatePdfComparison(r);
    assert.equal(p.status, 'prepared');
    assert.equal(e.proportionalService.minimumWageTotal, 808500);
    assert.equal(e.proportionalService.amountDays, 167);
    assert.equal(c.result.detailed.status, 'calculated');
    assert.equal(year(c.result.detailed, 2010).row.assumedHistoricalPartialWindow, '2010-after-jan10');
    assert.equal(c.result.detailed.calculation.serviceYears, c.result.simplified.serviceYears);
});

// Phase 141: ordinary mandates do not use the employment contribution floor.
for (const [y, reference] of [
    [2020, 1932000],
    [2021, 2002400],
    [2022, 2400000],
    [2023, 2818800],
    [2024, 3201600],
    [2025, 3489600],
])
    test(`ordinary mandate ${y}: half of period minimum`, () => {
        const base = reference / 2,
            r = get(baseCareer(y, 'contractor', { contributionBase: base })),
            before = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            e = year(p, y);
        const recognised = days(`${y}-01-01`, `${y}-12-31`);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'reported-base-baseline');
        assert.equal(e.row.regular, base);
        assert.equal(e.row.days, recognised);
        assert.deepEqual(e.proportionalService, {
            gross: base,
            minimumWageTotal: reference,
            months: 12,
            insuredDays: recognised,
            amountDays: 183,
        });
        assert.equal(p.input.amountServiceDays, p.input.serviceDays - recognised + 183);
        assert.ok(p.assumptions.includes('assumed-mandate-service'));
        assert.ok(!p.assumptions.includes('unresolved-mandate-service'));
        assert.equal(e.contributionFloor, undefined);
        assert.equal(e.contributionFloorUnresolved, undefined);
        const c = estimatePdfComparison(r);
        assert.equal(c.status, 'calculated');
        const full = calculateEstimates({ ...p.input, amountServiceDays: p.input.serviceDays }).simplified;
        assert.deepEqual(c.result.simplified.annual, full.annual);
        assert.equal(c.result.simplified.days, full.days);
        assert.equal(c.result.simplified.serviceYears, full.serviceYears - 1);
        assert.equal(privateMakFill(r).years, c.result.simplified.serviceYears);
        assert.deepEqual(r, before);
    });

for (const [from, to, base, reference, amount] of [
    ['2020-01-01', '2020-06-30', 483000, 966000, 91],
    ['2020-07-01', '2020-08-31', 161000, 322000, 31],
    ['2020-09-01', '2020-12-31', 322000, 644000, 61],
    ['2020-06-15', '2020-07-15', 83183, (161000 * 31) / 30, 16],
    ['2021-01-01', '2021-02-28', 164200, 328400, 30],
    ['2023-11-01', '2023-12-31', 249400, 498800, 31],
])
    test(`ordinary mandate service across ${from}/${to}`, () => {
        const y = Number(from.slice(0, 4)),
            r = get(baseCareer(y, 'contractor', { start: from, end: to, contributionBase: base })),
            p = prepareSimplifiedPdf(r),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.row.regular, base);
        assert.equal(e.row.days, days(from, to));
        assert.equal(e.proportionalService.minimumWageTotal, reference);
        assert.equal(e.proportionalService.amountDays, amount);
        assert.equal(e.contributionFloor, undefined);
        assert.equal(p.input.amountServiceDays, p.input.serviceDays - e.row.days + amount);
    });

for (const [base, amount] of [
    [1046879, null],
    [1046880, 110],
    [3489600, 365],
    [4000000, 365],
])
    test(`2025 mandate service plausibility and full recognition ${base}`, () => {
        const p = prepareSimplifiedPdf(get(baseCareer(2025, 'contractor', { contributionBase: base }))),
            e = year(p, 2025);
        assert.equal(p.status, 'prepared');
        assert.equal(e.proportionalService?.amountDays ?? null, amount);
        assert.equal(!!e.mandateServiceUnresolved, amount === null);
        assert.equal(p.input.amountServiceDays, p.input.serviceDays - 365 + (amount ?? 365));
    });

test('2020 split mandate retains explicit unresolved service fallback', () => {
    const p = prepareSimplifiedPdf(get(transitionCareer())),
        e = year(p, 2020);
    assert.equal(p.status, 'prepared');
    assert.equal(e.proportionalService, undefined);
    assert.equal(e.mandateServiceUnresolved, true);
});

// Phase 144: ordinary 2026 mandate, not the separately registered long-term regime.
function mandate2026(base, overrides = {}, category = 'contractor', historicalRefinement = false) {
    const l = historicalRefinement ? baseCareer(2011, 'contractor', { contributionBase: 3600000 }) : career(),
        w = wage(2026, { category, regular: null, contributionBase: base, end: '2026-03-31', ...overrides });
    l.earnings.push(w);
    l.insurance.push(insurance(w, { category }));
    l.serviceStatements[0].end = w.end;
    l.serviceStatements[0].days += days(w.start, w.end);
    return get(l, '2026-04-01');
}

test('2026 ordinary mandate: both modes reduce amount service without changing earnings', () => {
    const r = mandate2026(484200, {}, 'contractor', true),
        copy = structuredClone(r),
        p = prepareSimplifiedPdf(r),
        e = year(p, 2026);
    assert.equal(p.status, 'prepared');
    assert.equal(e.status, 'reported-base-baseline');
    assert.equal(e.row.regular, 484200);
    assert.equal(e.row.days, 90);
    assert.deepEqual(e.proportionalService, {
        gross: 484200,
        minimumWageTotal: 968400,
        months: 3,
        insuredDays: 90,
        amountDays: 45,
    });
    assert.equal(p.input.amountServiceDays, p.input.serviceDays - 45);
    assert.equal(e.contributionFloor, undefined);
    assert.equal(e.contributionFloorUnresolved, undefined);
    assert.ok(p.assumptions.includes('assumed-mandate-service'));
    assert.ok(!p.assumptions.includes('unresolved-mandate-service'));
    const c = estimatePdfComparison(r),
        full = calculateEstimates({ ...p.input, amountServiceDays: p.input.serviceDays }).simplified;
    assert.equal(c.status, 'calculated');
    assert.deepEqual(c.result.simplified.annual, full.annual);
    assert.equal(c.result.simplified.days, full.days);
    assert.equal(c.result.detailed.status, 'calculated');
    assert.equal(c.result.detailed.calculation.serviceYears, c.result.simplified.serviceYears);
    assert.equal(privateMakFill(r).years, c.result.simplified.serviceYears);
    assert.deepEqual(r, copy);
});

for (const [base, amount] of [
    [290519, null],
    [290520, 27],
    [968400, 90],
    [1000000, 90],
])
    test(`2026 ordinary mandate: plausibility/full reference ${base}`, () => {
        const p = prepareSimplifiedPdf(mandate2026(base)),
            e = year(p, 2026);
        assert.equal(p.status, 'prepared');
        assert.equal(e.row.regular, base);
        assert.equal(e.proportionalService?.amountDays ?? null, amount);
        assert.equal(!!e.mandateServiceUnresolved, amount === null);
        assert.equal(p.input.amountServiceDays, p.input.serviceDays - 90 + (amount ?? 90));
        assert.equal(e.contributionFloor, undefined);
    });

test('2026 ordinary mandate: partial February uses 1/30 of general minimum', () => {
    const p = prepareSimplifiedPdf(mandate2026(80700, { start: '2026-02-11', end: '2026-02-25' })),
        e = year(p, 2026);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.days, 15);
    assert.equal(e.proportionalService.minimumWageTotal, 161400);
    assert.equal(e.proportionalService.amountDays, 8);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays - 7);
});

test('2026 unknown/explicit long-term category cannot enter ordinary preparation', () => {
    const r = mandate2026(484200, {}, 'other');
    const e = withheld(r, 'unresolved-years');
    assert.equal(year(e, 2026).status, 'unavailable');
});

// Phase 142: already recognised ordinary mandates under the pre-Tbj 1997 regime.
test('1997 ordinary mandate: both modes reduce amount service without changing earnings', () => {
    const r = cappedBaseReview(1997, { contributionBase: 120000 }),
        copy = structuredClone(r),
        p = prepareSimplifiedPdf(r),
        e = year(p, 1997);
    assert.equal(p.status, 'prepared');
    assert.equal(e.status, 'reported-base-baseline');
    assert.equal(e.row.regular, 120000);
    assert.equal(e.row.days, 365);
    assert.deepEqual(e.proportionalService, {
        gross: 120000,
        minimumWageTotal: 204000,
        months: 12,
        insuredDays: 365,
        amountDays: 215,
    });
    assert.equal(p.input.amountServiceDays, p.input.serviceDays - 150);
    assert.ok(p.assumptions.includes('assumed-mandate-service'));
    assert.ok(!p.assumptions.includes('unresolved-mandate-service'));
    const c = estimatePdfComparison(r),
        full = calculateEstimates({ ...p.input, amountServiceDays: p.input.serviceDays }).simplified;
    assert.equal(c.status, 'calculated');
    assert.deepEqual(c.result.simplified.annual, full.annual);
    assert.equal(c.result.simplified.days, full.days);
    assert.equal(c.result.detailed.status, 'calculated');
    assert.equal(c.result.detailed.calculation.serviceYears, c.result.simplified.serviceYears);
    assert.equal(privateMakFill(r).years, c.result.simplified.serviceYears);
    assert.deepEqual(r, copy);
});

test('1997 ordinary mandate: partial June uses general daily minimum', () => {
    const p = prepareSimplifiedPdf(
            cappedBaseReview(1997, { start: '1997-06-11', end: '1997-06-25', contributionBase: 6000 }),
        ),
        e = year(p, 1997);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.days, 15);
    assert.equal(e.proportionalService.minimumWageTotal, 8500);
    assert.equal(e.proportionalService.amountDays, 11);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays - 4);
});

for (const [base, amount] of [
    [61199, null],
    [61200, 110],
    [204000, 365],
    [205000, 365],
])
    test(`1997 mandate general-reference plausibility and recognition ${base}`, () => {
        const p = prepareSimplifiedPdf(cappedBaseReview(1997, { contributionBase: base })),
            e = year(p, 1997);
        assert.equal(p.status, 'prepared');
        assert.equal(e.proportionalService?.amountDays ?? null, amount);
        assert.equal(!!e.mandateServiceUnresolved, amount === null);
        assert.equal(p.input.amountServiceDays, p.input.serviceDays - 365 + (amount ?? 365));
    });
