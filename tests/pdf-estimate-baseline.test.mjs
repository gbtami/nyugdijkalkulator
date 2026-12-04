import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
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
    capReview,
    cappedBaseReview,
    cappedConcurrentCareer,
    career,
    concurrentCareer,
    days,
    get,
    insurance,
    normal,
    wage,
    withheld,
    year,
} from './pdf-estimate-fixtures.mjs';

test('automatically prepares the known synthetic career without a manual form or confirmations', () => {
    const r = normal(),
        copy = structuredClone(r),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7305);
    assert.equal(p.input.pensionType, 'full');
    assert.equal(p.input.delayDays, 0);
    assert.equal(p.input.earnings.length, 20);
    assert.deepEqual(
        p.years.filter((y) => y.status === 'outside-document').map((y) => y.year),
        [...Array.from({ length: 18 }, (_, i) => 1988 + i), 2026],
    );
    assert.ok(p.assumptions.includes('reported-history-only'));
    assert.ok(p.assumptions.includes('amount-service-equals-entitlement'));
    const e = estimateSimplifiedPdf(r);
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.simplified.final, 274490);
    assert.equal(e.result.detailed.status, 'not-prepared');
    assert.deepEqual(e.result, calculateEstimates(p.input));
    assert.deepEqual(r, copy);
});

test('a wholly undocumented year inside the statement is recorded as an assumption, not a verified zero row', () => {
    const layout = career();
    layout.earnings = layout.earnings.filter((w) => !w.start.startsWith('2018'));
    layout.insurance = layout.insurance.filter((w) => !w.start.startsWith('2018'));
    layout.serviceStatements[0].years--;
    const p = prepareSimplifiedPdf(get(layout));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2018).status, 'no-records');
    assert.ok(p.assumptions.includes('blank-years-no-reported-earnings'));
    assert.ok(!p.input.earnings.some((r) => r.year === 2018));
});

test('a partial first and last document year can use its complete reported aggregate, without enabling partial wage subsets', () => {
    const wages = career().earnings;
    wages[0] = { ...wages[0], start: '2006-03-01' };
    wages.at(-1).end = '2025-10-31';
    const layout = career(wages);
    layout.serviceStatements[0].start = wages[0].start;
    layout.serviceStatements[0].end = wages.at(-1).end;
    const r = get(layout);
    assert.equal(year(r, 2006).candidate, null);
    assert.ok(year(r, 2006).documentCandidate);
    const p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2006).status, 'reported-partial-year');
    assert.equal(year(p, 2025).status, 'reported-partial-year');
    assert.equal(year(p, 2006).row.days, 306);
    assert.equal(year(p, 2025).row.days, 304);
    assert.equal(estimateSimplifiedPdf(r).status, 'calculated');
});

test('boundary year with an unresolved additional record is not a complete document candidate', () => {
    const wages = career().earnings;
    wages[0].start = '2006-03-01';
    wages[0].profitShare = 1000;
    const layout = career(wages);
    layout.serviceStatements[0].start = wages[0].start;
    const r = get(layout);
    assert.equal(year(r, 2006).documentCandidate, undefined);
    const e = withheld(r, 'unresolved-years');
    assert.equal(year(e, 2006).status, 'unavailable');
});

for (const [name, overrides, code] of [
    ['unknown role', { category: 'other' }, 'unrecognised-category'],
    ['benefit', { category: 'conditional-benefit' }, 'conditional-benefit'],
    ['self-employed base', { category: 'self-employed', regular: null, contributionBase: 3600000 }, 'self-employed'],
    ['insured mandate', { category: 'contractor' }, 'insured-income-regime'],
    ['missing regular', { regular: null }, 'missing-regular'],
    ['profit share', { profitShare: 1000 }, 'profit-share'],
    ['base', { contributionBase: 3600000 }, 'contribution-base'],
    ['exempt bonus', { exemptBonus: 100 }, 'exempt-bonus'],
    ['post-1990 exempt', { exemptRegular: 100 }, 'exempt-after-1990'],
    ['unpaid count without interval', { unpaidDays: 4 }, 'unpaid-ambiguous'],
])
    test(`does not silently substitute or omit ${name}`, () => {
        const layout = career();
        Object.assign(layout.earnings[10], overrides);
        const e = withheld(get(layout), 'unresolved-years');
        assert.ok(year(e, 2016).issues.includes(code));
    });

test('actual paid contribution does not change a clean ordinary calculation', () => {
    const layout = career();
    layout.earnings[10].paidPensionContribution = 12345;
    assert.equal(estimateSimplifiedPdf(get(layout)).result.simplified.final, 274490);
});

test('explicitly matched sickness days reduce the divisor without treating absence rows as earnings', () => {
    const layout = career();
    layout.earnings.push({
        ...wage(2016),
        serial: 30,
        category: 'unpaid',
        sicknessBenefit: true,
        start: '2016-02-01',
        end: '2016-02-05',
        regular: null,
        unpaidDays: 5,
    });
    const p = prepareSimplifiedPdf(get(layout));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2016).row.days, 361);
});

test('insurance without an earnings record is not a blank year', () => {
    const layout = career();
    layout.earnings.splice(10, 1);
    const e = withheld(get(layout), 'unresolved-years');
    assert.equal(year(e, 2016).status, 'unavailable');
});

test('overlapping earnings are blocked even when an independently usable subset exists', () => {
    const layout = career();
    layout.earnings.push({ ...wage(2016), serial: 30, start: '2016-07-01' });
    const e = withheld(get(layout), 'unresolved-years');
    assert.ok(year(e, 2016).issues.includes('overlapping-earnings'));
});

test('conditional insurance-only evidence is never omitted', () => {
    const layout = career();
    layout.insurance[10].category = 'conditional-benefit';
    const e = withheld(get(layout), 'unresolved-years');
    assert.ok(year(e, 2016).issues.includes('conditional-benefit'));
});

test('structural extraction issues, missing/conflicting statement and service mismatch block preparation', () => {
    for (const modify of [
        (l) => l.issues.push({ page: 2, code: 'invalid-row' }),
        (l) => (l.serviceStatements = []),
        (l) => l.serviceStatements.push({ ...l.serviceStatements[0], days: 6 }),
        (l) => l.serviceStatements[0].days++,
        (l) => l.insurance.push({ ...l.insurance[0], serial: 31 }),
    ]) {
        const layout = career();
        modify(layout);
        withheld(get(layout), 'service-unavailable');
    }
});

test('coverage ending on or after commencement is not truncated', () => {
    const layout = career();
    layout.serviceStatements[0].end = '2026-12-01';
    withheld(get(layout), 'service-unavailable');
});

test('a 2026 partial award-year record ends before the award and uses only reported days', () => {
    const layout = career();
    const w = wage(2026, { start: '2026-01-01', end: '2026-03-31' });
    layout.earnings.push(w);
    layout.insurance.push(insurance(w));
    layout.serviceStatements[0].end = w.end;
    layout.serviceStatements[0].days += 90;
    const p = prepareSimplifiedPdf(get(layout, '2026-04-01'));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2026).row.days, 90);
});

test('a service total below fifteen years is withheld rather than assuming entitlement', () => {
    const wages = career().earnings.slice(0, 14);
    const layout = career(wages);
    withheld(get(layout), 'service-unavailable');
});

test('a historical half-coverage shortfall is not filled with invented minimum-wage dates', () => {
    const wages = career().earnings.slice(0, 5);
    const layout = career(wages);
    const old = {
        page: 1,
        serial: 40,
        start: '1965-01-01',
        end: '1987-12-31',
        category: 'employee',
        recognisedDays: days('1965-01-01', '1987-12-31'),
    };
    layout.insurance.push(old);
    const total = layout.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    layout.serviceStatements = [
        { start: old.start, end: '2025-12-31', years: Math.floor(total / 365), days: total % 365 },
    ];
    withheld(get(layout), 'insufficient-coverage');
});

test('1993 below-cap annual earnings are prepared but later mixed capped earnings are still withheld', () => {
    const layout = career();
    const w = wage(1993, { regular: 100000 });
    layout.earnings.push(w);
    layout.insurance.push(insurance(w));
    layout.serviceStatements[0].start = w.start;
    layout.serviceStatements[0].years++;
    const e = prepareSimplifiedPdf(get(layout));
    assert.equal(e.status, 'prepared');
    assert.equal(year(e, 1993).status, 'early-ceiling-baseline');
    assert.equal(year(e, 1993).row.regular, 100000);
    assert.ok(e.assumptions.includes('early-aggregate-ceilings'));
    const capped = career();
    capped.earnings[0].regular = 10000000;
    capped.earnings[0].bonus = 1;
    assert.ok(year(withheld(get(capped), 'unresolved-years'), 2006).issues.includes('mixed-ceiling'));
});

test('malformed year sequence and invalid engine input never yield an amount', () => {
    const r = normal();
    r.years.pop();
    withheld(r, 'invalid-review');
    const other = normal();
    year(other, 2016).candidate.regular = -1;
    withheld(other, 'engine-rejected');
});

function withEarly(...records) {
    const layout = career();
    // One insurance interval per nonoverlapping record; independent fictional data.
    for (const [i, w] of records.entries()) {
        w.serial = 100 + i;
        layout.earnings.push(w);
        layout.insurance.push(insurance(w));
    }
    const total = layout.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    layout.serviceStatements = [
        {
            start: records.map((r) => r.start).sort()[0],
            end: '2025-12-31',
            years: Math.floor(total / 365),
            days: total % 365,
        },
    ];
    return get(layout);
}

const earlyWage = (year, regular, extra = {}) => wage(year, { regular, ...extra });

function earlyPrepared(review, y) {
    const p = prepareSimplifiedPdf(review);
    assert.equal(p.status, 'prepared');
    const entry = year(p, y);
    assert.equal(entry.status, 'early-ceiling-baseline');
    assert.equal(entry.row.capAlreadyApplied, true);
    // Manual review remains conservative; the scenario is not verified payroll.
    assert.equal(year(review, y).candidate, null);
    assert.ok(year(review, y).issues.includes('early-ceiling'));
    return entry;
}

test('1992 split at March 1: uncapped 60 days and full ten-month aggregate ceiling', () => {
    const r = withEarly(
        earlyWage(1992, 100000, { end: '1992-02-29', bonus: 5000 }),
        earlyWage(1992, 800000, { start: '1992-03-01' }),
    );
    const e = earlyPrepared(r, 1992);
    assert.deepEqual(e.row, {
        year: 1992,
        regular: 850000,
        bonus: 5000,
        exempt: 0,
        days: 366,
        capAlreadyApplied: true,
    });
    assert.deepEqual(e.trace, {
        reportedRegular: 900000,
        reportedBonus: 5000,
        ceiling: 750000,
        cappedPeriodMonths: 10,
        dailyPeriodDays: 0,
        unsplit1992: false,
    });
    assert.equal(estimateSimplifiedPdf(r).status, 'calculated');
});

test('1992 January–February only is uncapped, including partial months', () => {
    const e = earlyPrepared(withEarly(earlyWage(1992, 900000, { start: '1992-02-15', end: '1992-02-29' })), 1992);
    assert.equal(e.row.regular, 900000);
    assert.equal(e.row.days, 15);
    assert.equal(e.trace.ceiling, null);
});

test('1992 crossing record needs no artificial split if maximum possible capped income fits', () => {
    const e = earlyPrepared(withEarly(earlyWage(1992, 700000, { bonus: 50000 })), 1992);
    assert.equal(e.row.regular, 700000);
    assert.equal(e.row.bonus, 50000);
    assert.equal(e.trace.unsplit1992, true);
    withheld(withEarly(earlyWage(1992, 700001, { bonus: 50000 })), 'unresolved-years');
});

test('1992 crossing record bound includes other records in the capped period', () => {
    const r = withEarly(
        earlyWage(1992, 75000, { end: '1992-03-31' }),
        earlyWage(1992, 675001, { start: '1992-04-01' }),
    );
    withheld(r, 'unresolved-years');
});

test('1992 full capped months use monthly rather than daily reference', () => {
    const e = earlyPrepared(withEarly(earlyWage(1992, 180000, { start: '1992-03-01', end: '1992-04-30' })), 1992);
    assert.equal(e.trace.ceiling, 150000);
    assert.equal(e.row.regular, 150000);
    assert.equal(e.row.days, 61);
});

test('1993 full year combines two monthly limits and 306 daily limits', () => {
    const e = earlyPrepared(withEarly(earlyWage(1993, 950000)), 1993);
    assert.equal(e.trace.ceiling, 915000);
    assert.equal(e.trace.cappedPeriodMonths, 2);
    assert.equal(e.trace.dailyPeriodDays, 306);
    assert.equal(e.row.regular, 915000);
    assert.equal(e.row.days, 365);
});

test('1993 January–February full months use 150000, not 59 times 2500', () => {
    const e = earlyPrepared(withEarly(earlyWage(1993, 200000, { end: '1993-02-28' })), 1993);
    assert.equal(e.trace.ceiling, 150000);
    assert.equal(e.row.regular, 150000);
    assert.equal(e.row.days, 59);
});

test('1993 March onward accepts partial daily-ceiling periods', () => {
    const e = earlyPrepared(withEarly(earlyWage(1993, 100000, { start: '1993-03-15', end: '1993-03-31' })), 1993);
    assert.equal(e.trace.ceiling, 42500);
    assert.equal(e.row.regular, 42500);
    assert.equal(e.row.days, 17);
});

test('partial capped months and mixed above-cap totals remain unresolved', () => {
    for (const w of [
        earlyWage(1992, 10000, { start: '1992-03-02', end: '1992-03-31' }),
        earlyWage(1993, 10000, { end: '1993-02-27' }),
        earlyWage(1993, 900000, { bonus: 15001 }),
        earlyWage(1992, 750000, { start: '1992-03-01', bonus: 1 }),
    ])
        withheld(withEarly(w), 'unresolved-years');
});

test('early baseline does not bypass other unresolved classification or absence flags', () => {
    for (const extra of [
        { category: 'contractor' },
        { contributionBase: 10000 },
        { unpaidDays: 1 },
        { profitShare: 1 },
        { exemptRegular: 1 },
        { regular: null },
    ])
        withheld(withEarly(earlyWage(1993, 100000, extra)), 'unresolved-years');
    const r = withEarly(earlyWage(1993, 100000), earlyWage(1993, 100000));
    withheld(r, 'unresolved-years');
});

test('actual pension contributions are not used to invent eligible income or netting', () => {
    const a = withEarly(earlyWage(1993, 950000, { paidPensionContribution: 1234 }));
    const b = withEarly(earlyWage(1993, 950000, { paidPensionContribution: 9876 }));
    assert.deepEqual(estimateSimplifiedPdf(a), estimateSimplifiedPdf(b));
});

for (const [i, cap] of annualCaps.entries())
    test(`automatic ordinary aggregate ceiling ${1994 + i}`, () => {
        const y = 1994 + i,
            r = capReview(y),
            p = prepareSimplifiedPdf(r);
        assert.equal(p.status, 'prepared');
        const e = year(p, y);
        assert.equal(e.status, 'daily-ceiling-baseline');
        assert.equal(e.row.regular, cap);
        assert.equal(e.trace.reportedRegular, cap + 1);
        assert.equal(e.trace.ceilingDays, days(`${y}-01-01`, `${y}-12-31`));
        assert.equal(e.trace.dailyLimit * e.trace.ceilingDays, cap);
        assert.ok(p.assumptions.includes('daily-aggregate-ceilings'));
        assert.equal(year(r, y).candidate, null);
        assert.ok(year(r, y).issues.includes('mixed-ceiling'));
        const at = prepareSimplifiedPdf(capReview(y, { regular: cap }));
        assert.equal(year(at, y).row.regular, cap);
        assert.notEqual(year(at, y).status, 'daily-ceiling-baseline');
        const above = estimateSimplifiedPdf(r),
            exact = estimateSimplifiedPdf(capReview(y, { regular: cap }));
        assert.equal(above.status, 'calculated');
        assert.equal(exact.status, 'calculated');
        assert.deepEqual(above.result, exact.result);
    });

test('partial first year uses paid calendar days, not full annual ceiling', () => {
    const p = prepareSimplifiedPdf(capReview(1999, { start: '1999-07-01', end: '1999-12-31', regular: 2000000 }));
    assert.equal(p.status, 'prepared');
    const e = year(p, 1999);
    assert.equal(e.row.regular, 934720);
    assert.equal(e.row.days, 184);
});

test('2013 is uncapped and has no daily ceiling provenance', () => {
    const p = prepareSimplifiedPdf(capReview(2013, { regular: 10000000, bonus: 10000 }));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2013).row.regular, 10000000);
    assert.equal(year(p, 2013).status, 'reported');
    assert.ok(!p.assumptions.includes('daily-aggregate-ceilings'));
});

test('above-ceiling regular plus bonus and unresolved other fields stay blocked', () => {
    for (const extra of [
        { bonus: 1 },
        { contributionBase: 1000 },
        { unpaidDays: 1 },
        { category: 'contractor' },
        { profitShare: 1 },
        { exemptRegular: 1 },
    ])
        withheld(capReview(1999, extra), 'unresolved-years');
});

test('matched unpaid row still blocks automatic above-cap preparation', () => {
    const layout = career();
    layout.earnings[0].regular = 10000000;
    layout.earnings.push(
        wage(2006, {
            serial: 100,
            category: 'unpaid',
            start: '2006-02-01',
            end: '2006-02-05',
            regular: null,
            unpaidDays: 5,
        }),
    );
    withheld(get(layout), 'unresolved-years');
});

test('sequential employee records use a single annual aggregate ceiling', () => {
    const r = withEarly(
        wage(1999, { start: '1999-01-01', end: '1999-06-30', regular: 1000000 }),
        wage(1999, { start: '1999-07-01', end: '1999-12-31', regular: 1000000 }),
    );
    const p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1999).row.regular, 1854200);
});

test('overlapping employee records cannot enter the automatic ceiling scenario', () => {
    withheld(withEarly(wage(1999, { regular: 2000000 }), wage(1999, { regular: 1000000 })), 'unresolved-years');
});

for (const category of ['contractor', 'company-member', 'primary-company-member']) {
    for (const y of [2021, 2024, 2025])
        test(`reported ${category} base ${y} uses standard unified rate and complete days`, () => {
            const r = get(baseCareer(y, category)),
                before = structuredClone(r),
                p = prepareSimplifiedPdf(r);
            assert.equal(p.status, 'prepared');
            const entry = year(p, y);
            assert.equal(entry.status, 'reported-base-baseline');
            assert.equal(entry.row.regular, 4800000);
            assert.equal(entry.row.days, y === 2024 ? 366 : 365);
            assert.equal(entry.trace.rate, 18.5);
            assert.equal(entry.trace.sources[0].category, category);
            assert.equal(entry.trace.reportedBase, 4800000);
            assert.ok(p.assumptions.includes('standard-reported-base'));
            assert.equal(year(r, y).candidate, null);
            assert.equal(estimateSimplifiedPdf(r).status, 'calculated');
            assert.deepEqual(r, before);
            const equivalent = career();
            equivalent.earnings[y - 2006].regular = 4800000;
            assert.deepEqual(estimateSimplifiedPdf(r).result, estimateSimplifiedPdf(get(equivalent)).result);
        });
}

test('compatible generic company-member insurance and more specific earnings hint', () => {
    const l = baseCareer(2022, 'primary-company-member');
    l.insurance[16].category = 'company-member';
    assert.equal(year(prepareSimplifiedPdf(get(l)), 2022).status, 'reported-base-baseline');
});

test('sequential base records are summed, but actual paid contribution is not a base or a deduction', () => {
    const l = baseCareer();
    const r = l.earnings[16];
    r.end = '2022-06-30';
    r.contributionBase = 2100000;
    r.paidPensionContribution = 100;
    l.earnings.push({
        ...r,
        serial: 50,
        start: '2022-07-01',
        end: '2022-12-31',
        contributionBase: 2700000,
        paidPensionContribution: 900000,
    });
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2022).row.regular, 4800000);
    assert.equal(year(p, 2022).trace.sources.length, 2);
});

test('partial 2026 base year uses only reported period before award', () => {
    const l = career();
    const w = wage(2026, { category: 'contractor', regular: null, contributionBase: 1800000, end: '2026-03-31' });
    l.earnings.push(w);
    l.insurance.push(insurance(w, { category: w.category }));
    l.serviceStatements[0].end = w.end;
    l.serviceStatements[0].days += 90;
    const p = prepareSimplifiedPdf(get(l, '2026-04-01'));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2026).row.days, 90);
});

for (const [name, modify] of [
    ['mixed salary and base', (l) => (l.earnings[16].regular = 100)],
    ['bonus', (l) => (l.earnings[16].bonus = 100)],
    ['zero base', (l) => (l.earnings[16].contributionBase = 0)],
    [
        'missing base with paid contribution',
        (l) => {
            l.earnings[16].contributionBase = null;
            l.earnings[16].paidPensionContribution = 100;
        },
    ],
    ['missing coverage', (l) => (l.insurance[16].category = 'employee')],
    ['partial coverage', (l) => (l.earnings[16].end = '2022-06-30')],
    ['absence', (l) => (l.earnings[16].unpaidDays = 1)],
    ['overlapping base rows', (l) => l.earnings.push({ ...l.earnings[16], serial: 50 })],
    ['special or ambiguous relationship', (l) => (l.earnings[16].category = 'other')],
    [
        'generic sole proprietor possibly KATA',
        (l) => {
            l.earnings[16].category = 'self-employed';
            l.insurance[16].category = 'self-employed';
        },
    ],
    ['conditional benefit', (l) => l.earnings.push({ ...l.earnings[16], serial: 50, category: 'conditional-benefit' })],
    ['separate employee income', (l) => l.earnings.push(wage(2022, { serial: 50 }))],
])
    test(`reported-base baseline rejects ${name}`, () => {
        const l = baseCareer();
        modify(l);
        withheld(get(l), 'unresolved-years');
    });

for (let y = 1997; y <= 2012; y++)
    test(`capped reported base ${y} accepts exact ceiling, rejects one forint above`, () => {
        const cap = annualCaps[y - 1994],
            r = cappedBaseReview(y),
            p = prepareSimplifiedPdf(r);
        assert.equal(p.status, 'prepared');
        const e = year(p, y);
        assert.equal(e.status, 'reported-base-baseline');
        assert.equal(e.row.regular, cap);
        assert.equal(e.row.capAlreadyApplied, true);
        assert.equal(e.trace.ceiling.amount, cap);
        assert.equal(e.trace.ceiling.days, days(`${y}-01-01`, `${y}-12-31`));
        assert.ok(p.assumptions.includes('capped-reported-base'));
        assert.ok(!p.assumptions.includes('historical-reported-base'));
        assert.equal(year(r, y).candidate, null);
        assert.equal(estimatePdfComparison(r).result.detailed.status, y !== 2010 ? 'calculated' : 'not-prepared');
        const equivalent = estimateSimplifiedPdf(capReview(y, { regular: cap }));
        assert.deepEqual(estimateSimplifiedPdf(r).result, equivalent.result);
        withheld(cappedBaseReview(y, { contributionBase: cap + 1 }), 'unresolved-years');
    });

test('partial capped year preserves reported base and checks only matched days', () => {
    const options = { category: 'company-member', start: '1999-07-01', contributionBase: 900000 };
    const p = prepareSimplifiedPdf(cappedBaseReview(1999, options)),
        e = year(p, 1999);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.regular, 900000);
    assert.equal(e.row.days, 184);
    assert.deepEqual(e.trace.ceiling, { dailyLimit: 5080, days: 184, amount: 934720 });
    withheld(cappedBaseReview(1999, { ...options, contributionBase: 934721 }), 'unresolved-years');
});

test('old category rate hints do not invent full-year regimes for partial or unaudited windows', () => {
    for (const [y, category, rate] of [
        [1997, 'contractor', 10],
        [2004, 'company-member', 12.5],
        [2006, 'contractor', 13.1],
        [2006, 'company-member', 17.1],
        [2009, 'company-member', null],
        [2010, 'contractor', null],
        [2011, 'contractor', 16],
        [2012, 'company-member', 18.5],
    ]) {
        const e = year(prepareSimplifiedPdf(cappedBaseReview(y, { category })), y);
        assert.equal(e.trace.sources[0].standardRate, rate);
    }
});

test('capped sequential bases use one aggregate ceiling and ignore actual paid contributions', () => {
    const l = baseCareer(2012, 'company-member'),
        w = l.earnings[6];
    w.end = '2012-06-30';
    w.contributionBase = 5000000;
    w.paidPensionContribution = 100;
    l.earnings.push({ ...w, serial: 50, start: '2012-07-01', end: '2012-12-31', contributionBase: 2942200 });
    const p = prepareSimplifiedPdf(get(l)),
        e = year(p, 2012);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.regular, 7942200);
    l.earnings.at(-1).contributionBase++;
    withheld(get(l), 'unresolved-years');
});

test('pre-1997 selection and overlapping capped relationships remain blocked', () => {
    withheld(cappedBaseReview(1996, { contributionBase: 500000 }), 'unresolved-years');
    const l = baseCareer(2012);
    l.earnings.push({ ...l.earnings[6], serial: 50 });
    withheld(get(l), 'unresolved-years');
});

for (const category of ['contractor', 'company-member', 'primary-company-member']) {
    for (const y of [2013, 2014, 2015, 2016, 2017, 2018, 2019])
        test(`historical ${category} ${y} uses explicit simplified rate`, () => {
            const r = get(baseCareer(y, category)),
                before = structuredClone(r),
                p = prepareSimplifiedPdf(r);
            assert.equal(p.status, 'prepared');
            const entry = year(p, y);
            assert.equal(entry.status, 'reported-base-baseline');
            assert.equal(entry.row.regular, 4800000);
            assert.equal(entry.row.days, y === 2016 ? 366 : 365);
            assert.equal(entry.trace.rate, 18.5);
            assert.equal(entry.trace.sources[0].standardRate, category === 'contractor' ? 17 : 18.5);
            assert.ok(p.assumptions.includes('historical-reported-base'));
            assert.ok(!p.assumptions.includes('standard-reported-base'));
            const equivalent = career();
            equivalent.earnings[y - 2006].regular = 4800000;
            assert.deepEqual(estimateSimplifiedPdf(r).result, estimateSimplifiedPdf(get(equivalent)).result);
            assert.equal(estimateSimplifiedPdf(r).result.detailed.status, 'not-prepared');
            assert.deepEqual(r, before);
        });
}

test('historical sequential distinct regimes retain separate rate provenance', () => {
    const l = baseCareer(2016, 'contractor');
    const r = l.earnings[10];
    r.end = '2016-06-30';
    r.contributionBase = 2100000;
    l.insurance[10].end = r.end;
    l.insurance[10].recognisedDays = 182;
    const next = {
        ...r,
        serial: 50,
        start: '2016-07-01',
        end: '2016-12-31',
        category: 'company-member',
        contributionBase: 2700000,
    };
    l.earnings.push(next);
    l.insurance.push(insurance(next, { category: next.category }));
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    const entry = year(p, 2016);
    assert.equal(entry.row.regular, 4800000);
    assert.equal(entry.row.days, 366);
    assert.deepEqual(
        entry.trace.sources.map((s) => s.standardRate).sort((a, b) => a - b),
        [17, 18.5],
    );
});

test('historical generic sole proprietor remains ambiguous', () =>
    withheld(get(baseCareer(2016, 'self-employed')), 'unresolved-years'));

test('historical mixed base and salary remains blocked', () =>
    withheld(get(baseCareer(2016, 'contractor', { regular: 100 })), 'unresolved-years'));

for (const y of [2013, 2014, 2015, 2016, 2017, 2018, 2019])
    test(`PDF comparison uses assumed mandate rate in ${y}`, () => {
        const r = get(baseCareer(y, 'contractor')),
            before = structuredClone(r);
        const e = estimatePdfComparison(r),
            baseline = estimateSimplifiedPdf(r);
        assert.equal(e.status, 'calculated');
        assert.deepEqual(e.result.simplified, baseline.result.simplified);
        const d = e.result.detailed;
        assert.equal(d.status, 'calculated');
        assert.equal(d.years.length, 20);
        const plan = year(d, y);
        assert.equal(plan.status, 'estimated');
        assert.equal(plan.row.assumedMandateBase, 4800000);
        assert.equal(plan.row.ordinaryInsuredIncome, undefined);
        assert.equal(d.years.filter((p) => p.status === 'simplified').length, 19);
        const a = d.calculation.annual.find((a) => a.year === y),
            b = e.result.simplified.annual.find((a) => a.year === y);
        assert.deepEqual(a.assumedMandateContribution, {
            gross: 4800000,
            rate: 17,
            afterContributions: 3984000,
            contributions: 816000,
        });
        assert.equal(a.eligibleGross, b.eligibleGross);
        assert.equal(a.days, b.days);
        assert.equal(a.regularAfterContributions - b.regularAfterContributions, 72000);
        assert.equal(a.net - b.net, y <= 2015 ? 60480 : 61200);
        assert.equal(d.calculation.days, e.result.simplified.days);
        assert.ok(d.difference > 0);
        assert.deepEqual(r, before);
    });

test('detailed comparison retains baseline when there is no distinct supported rate', () => {
    for (const r of [normal(), get(baseCareer(2019, 'company-member')), get(baseCareer(2021, 'contractor'))]) {
        assert.deepEqual(estimatePdfComparison(r), estimateSimplifiedPdf(r));
    }
});

test('detailed comparison never bypasses baseline blockers', () => {
    const over = get(baseCareer(2012, 'contractor', { contributionBase: 7942201 }));
    assert.equal(estimatePdfComparison(over).status, 'unavailable');
    assert.deepEqual(estimatePdfComparison(over), estimateSimplifiedPdf(over));
    const l = baseCareer(2019);
    l.earnings.push({ ...l.earnings[13], serial: 50 });
    assert.equal(estimatePdfComparison(get(l)).status, 'unavailable');
});

test('sequential mixed standard reported-base regimes apply the reduced rate only to the mandate portion', () => {
    const l = baseCareer(2016, 'contractor');
    const r = l.earnings[10];
    r.end = '2016-06-30';
    r.contributionBase = 2100000;
    l.insurance[10].end = r.end;
    l.insurance[10].recognisedDays = 182;
    const next = {
        ...r,
        serial: 50,
        start: '2016-07-01',
        end: '2016-12-31',
        category: 'company-member',
        contributionBase: 2700000,
    };
    l.earnings.push(next);
    l.insurance.push(insurance(next, { category: next.category }));
    const d = estimatePdfComparison(get(l)).result.detailed;
    assert.equal(d.status, 'calculated');
    const a = d.calculation.annual.find((a) => a.year === 2016);
    assert.equal(a.assumedMandateContribution.gross, 2100000);
    assert.equal(a.eligibleGross, 4800000);
    assert.equal(a.regularAfterContributions, 2100000 * 0.83 + 2700000 * 0.815);
});

function concurrentAbsence(y = 2019, startDate = '02-01', endDate = '02-05') {
    return wage(y, {
        serial: 32,
        start: `${y}-${startDate}`,
        end: `${y}-${endDate}`,
        category: 'unpaid',
        sicknessBenefit: true,
        regular: null,
        unpaidDays: days(`${y}-${startDate}`, `${y}-${endDate}`),
    });
}

test('concurrent mandate and salary: aggregate all earnings, reconcile service once and refine mandate only', () => {
    const layout = concurrentCareer();
    layout.earnings.push(concurrentAbsence());
    const r = get(layout),
        copy = structuredClone(r),
        p = prepareSimplifiedPdf(r);
    assert.deepEqual(r.concurrentService, { uniqueDays: 7305, overlapYears: [2019] });
    assert.equal(r.insuranceDaySum, 7488);
    assert.ok(r.serviceIssues.includes('service-mismatch'));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.deepEqual(year(p, 2019), {
        year: 2019,
        status: 'concurrent-baseline',
        row: { year: 2019, regular: 6000000, bonus: 0, exempt: 0, days: 360 },
        trace: {
            reportedRegular: 3600000,
            reportedBase: 2400000,
            mandateBase: 2400000,
            rate: 18.5,
            insuredDays: 365,
            concurrentDays: 183,
            excludedDays: 5,
        },
    });
    const e = estimatePdfComparison(r);
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.simplified.days, 7300);
    assert.equal(e.result.detailed.status, 'calculated');
    assert.equal(e.result.detailed.calculation.days, 7300);
    assert.equal(
        e.result.detailed.calculation.annual.find((a) => a.year === 2019).assumedMandateContribution.gross,
        2400000,
    );
    assert.deepEqual(r, copy);
    assert.ok(e.assumptions.includes('concurrent-ordinary'));
});

for (const [name, rows] of [
    ['unclassified absence', [{ ...concurrentAbsence(), sicknessBenefit: undefined }]],
    ['explicit unpaid leave', [{ ...concurrentAbsence(), sicknessBenefit: undefined, unpaidLeave: true }]],
    ['conflicting hints', [{ ...concurrentAbsence(), unpaidLeave: true }]],
    ['duplicate sickness', [concurrentAbsence(), { ...concurrentAbsence(), serial: 33 }]],
    ['overlapping sickness', [concurrentAbsence(), { ...concurrentAbsence(2019, '02-03', '02-07'), serial: 33 }]],
    ['sickness intersecting another insurance relationship', [concurrentAbsence(2019, '03-30', '04-03')]],
])
    test(`phase 281 concurrent baseline withholds ${name}`, () => {
        const l = concurrentCareer();
        l.earnings.push(...rows);
        const r = get(l),
            before = structuredClone(r);
        const p = prepareSimplifiedPdf(r);
        assert.equal(p.status, 'unavailable');
        assert.equal(year(p, 2019).status, 'unavailable');
        assert.equal(r.recognisedDays, 7305);
        const e = withheld(r, 'service-unavailable');
        assert.deepEqual(estimatePdfComparison(r), e);
        const audit = coverageAudit(r);
        assert.equal(audit.automatic.status, 'unavailable');
        assert.equal(audit.allExistingScenarios.status, 'unavailable');
        assert.deepEqual(r, before);
    });

for (const [y, hint, ok] of [
    [2013, 'accidentSicknessBenefit', true],
    [2019, 'accidentSicknessBenefit', true],
    [2021, 'accidentSicknessBenefit', false],
    [2024, 'sicknessBenefit', true],
])
    test(`phase 281 concurrent sickness classification ${y} ${hint}`, () => {
        const l = concurrentCareer(y);
        l.earnings.push({ ...concurrentAbsence(y), sicknessBenefit: undefined, [hint]: true });
        const r = get(l),
            p = prepareSimplifiedPdf(r);
        assert.equal(p.status, ok ? 'prepared' : 'unavailable');
        if (ok) {
            assert.equal(year(p, y).status, 'concurrent-baseline');
            assert.equal(year(p, y).row.days, days(`${y}-01-01`, `${y}-12-31`) - 5);
            assert.equal(p.input.serviceDays, 7305);
            assert.equal(p.input.amountServiceDays, 7305);
        } else {
            assert.equal(year(p, y).status, 'unavailable');
            assert.equal(estimatePdfComparison(r).status, 'unavailable');
        }
    });

test('phase 281 concurrent baseline rejects a duplicate table-local source reference', () => {
    const l = concurrentCareer();
    const w = l.earnings.find((w) => w.start === '2019-01-01');
    l.earnings.push({ ...concurrentAbsence(), serial: w.serial });
    const r = get(l);
    withheld(r, 'service-unavailable');
    assert.equal(year(prepareSimplifiedPdf(r), 2019).status, 'unavailable');
});

for (const y of [2013, 2019, 2021, 2025])
    test(`concurrent full paid days and standard regime in ${y}`, () => {
        const e = estimatePdfComparison(get(concurrentCareer(y)));
        assert.equal(e.status, 'calculated');
        assert.equal(year(e, y).row.days, 365);
        assert.equal(e.result.simplified.days, 7305);
        assert.equal(e.result.detailed.status, y <= 2019 ? 'calculated' : 'not-prepared');
    });

for (const y of [2020])
    test(`concurrent unsupported transition ${y} remains blocked`, () =>
        withheld(get(concurrentCareer(y)), 'service-unavailable'));

for (let y = 1997; y <= 2012; y++)
    test(`shared historical ceiling ${y}: exact limit accepted, one forint above rejected`, () => {
        const l = cappedConcurrentCareer(y),
            r = get(l),
            copy = structuredClone(r),
            p = prepareSimplifiedPdf(r);
        assert.equal(p.status, 'prepared');
        const e = year(p, y),
            cap = annualCaps[y - 1994],
            d = days(`${y}-01-01`, `${y}-12-31`);
        assert.equal(e.status, 'concurrent-baseline');
        assert.equal(e.row.regular, cap);
        assert.equal(e.row.days, d);
        assert.equal(e.row.capAlreadyApplied, true);
        assert.deepEqual(e.trace.ceiling, { dailyLimit: cap / d, days: d, amount: cap });
        assert.equal(e.trace.concurrentDays, 183);
        assert.ok(p.assumptions.includes('concurrent-capped'));
        assert.deepEqual(r, copy);
        const result = estimatePdfComparison(r);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, y <= 2009 || y >= 2011 ? 'calculated' : 'not-prepared');
        assert.equal(result.result.simplified.annual.find((a) => a.year === y).eligibleGross, cap);
        if (y <= 2009 || y >= 2011)
            assert.equal(result.result.detailed.calculation.annual.find((a) => a.year === y).eligibleGross, cap);
        withheld(get(cappedConcurrentCareer(y, 1)), 'unresolved-years');
    });

test('partial-year concurrent ceiling uses unique days, not the annual maximum or sum of rows', () => {
    const l = cappedConcurrentCareer(2012);
    const w = l.earnings.find((w) => w.start === '2012-01-01');
    const i = l.insurance.find((w) => w.start === '2012-01-01');
    w.start = i.start = '2012-04-01';
    i.recognisedDays = 275;
    const service = 7305 - 91;
    l.serviceStatements[0].years = Math.floor(service / 365);
    l.serviceStatements[0].days = service % 365;
    w.regular = 3000000;
    l.earnings.at(-1).contributionBase = 2967500;
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.deepEqual(year(p, 2012).trace.ceiling, { dailyLimit: 21700, days: 275, amount: 5967500 });
    const refined = year({ years: prepareDetailedPlan(p.years, true) }, 2012);
    assert.equal(refined.status, 'estimated');
    assert.equal(refined.row.days, 275);
    assert.equal(netEarnings(refined.row).eligibleGross, 5967500);
    l.earnings.at(-1).contributionBase++;
    withheld(get(l), 'unresolved-years');
});

test('capped concurrent years with unpaid time or same-family overlap remain blocked', () => {
    const l = cappedConcurrentCareer(2012);
    l.earnings.push(concurrentAbsence(2012));
    withheld(get(l), 'unresolved-years');
    const same = cappedConcurrentCareer(2012);
    same.earnings.at(-1).category = 'employee';
    same.earnings.at(-1).regular = 100000;
    same.earnings.at(-1).contributionBase = null;
    same.insurance.at(-1).category = 'employee';
    withheld(get(same), 'unresolved-years');
});

test('capped concurrent company member and mandate can coexist with a later detailed refinement', () => {
    const l = cappedConcurrentCareer(2008);
    const wageRow = l.earnings.find((w) => w.start === '2008-01-01');
    wageRow.category = 'company-member';
    wageRow.contributionBase = wageRow.regular;
    wageRow.regular = null;
    l.insurance.find((w) => w.start === '2008-01-01').category = 'company-member';
    const later = concurrentCareer(2019);
    l.earnings.push(later.earnings.at(-1));
    l.insurance.push(later.insurance.at(-1));
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'calculated');
    assert.equal(year(e, 2008).trace.reportedRegular, 0);
    assert.equal(e.result.detailed.years.find((y) => y.year === 2008).status, 'simplified');
});

for (const [name, mutate] of [
    ['incorrect statement', (l) => l.serviceStatements[0].days++],
    ['partially recognised insurance', (l) => l.insurance.at(-1).recognisedDays--],
    ['double-counted statement', (l) => (l.serviceStatements[0].days += 183)],
    [
        'ambiguous same category',
        (l) => {
            l.insurance.at(-1).category = 'employee';
            l.earnings.at(-1).category = 'employee';
            l.earnings.at(-1).regular = 2400000;
            l.earnings.at(-1).contributionBase = null;
        },
    ],
    ['missing earnings', (l) => l.earnings.pop()],
    ['unmatched income date', (l) => (l.earnings.at(-1).start = '2019-04-02')],
    ['ambiguous absence during overlap', (l) => l.earnings.push(concurrentAbsence(2019, '05-01', '05-05'))],
    [
        'generic self-employment',
        (l) => {
            l.insurance.at(-1).category = 'self-employed';
            l.earnings.at(-1).category = 'self-employed';
        },
    ],
    ['bonus allocation', (l) => (l.earnings.find((w) => w.start === '2019-01-01').bonus = 100)],
    ['conditional benefit', (l) => (l.earnings.at(-1).category = 'conditional-benefit')],
    ['duplicate earnings', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 33 })],
    [
        'unresolved older overlap',
        (l) => {
            l.insurance.push({ ...l.insurance[0], serial: 34 });
        },
    ],
])
    test(`concurrent scenario rejects ${name}`, () => {
        const l = concurrentCareer();
        mutate(l);
        withheld(get(l), 'service-unavailable');
    });

test('concurrent company member uses common deduction without manufacturing a detailed difference', () => {
    const l = concurrentCareer();
    l.earnings.at(-1).category = 'company-member';
    l.insurance.at(-1).category = 'company-member';
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(year(e, 2019).trace.mandateBase, 0);
    assert.equal(e.result.detailed.status, 'not-prepared');
});

test('a nonconcurrent reported-base year is not blocked by independently reconciled overlap elsewhere', () => {
    const l = concurrentCareer();
    const w = l.earnings.find((w) => w.start === '2021-01-01');
    w.category = 'company-member';
    w.regular = null;
    w.contributionBase = 4800000;
    l.insurance.find((r) => r.start === w.start).category = 'company-member';
    const e = estimatePdfComparison(get(l));
    assert.equal(e.status, 'calculated');
    assert.equal(year(e, 2021).status, 'reported-base-baseline');
    assert.equal(year(e, 2019).status, 'concurrent-baseline');
});
