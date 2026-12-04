import { missingEarningsConfirmation } from './pdf-estimate-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { prepareSimplifiedPdf, estimateSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import {
    benefitInsurance,
    benefitOnlyHistory,
    cappedBaseReview,
    career,
    days,
    get,
    historicalGyesCareer,
    insurance,
    missingWageHistory,
    mixed1998History,
    mixed1998Confirmation,
    sequentialMixedConfirmation,
    normal,
    oldBenefit,
    sequentialHistory,
    sequentialConfirmation,
    unemploymentHistory,
    wage,
    withheld,
    year,
} from './pdf-estimate-fixtures.mjs';

for (const y of [1998, 1999, 2000])
    test(`historical GYES ${y}: baseline only, wages and recognised service retained`, () => {
        const r = get(historicalGyesCareer(y)),
            before = structuredClone(r),
            p = prepareSimplifiedPdf(r),
            e = estimatePdfComparison(r),
            a = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(a.status, 'mixed-benefit-baseline');
        assert.equal(a.trace.exclusionOnly, true);
        assert.deepEqual(a.row, { year: y, regular: 500000, bonus: 0, exempt: 0, days: 275, capAlreadyApplied: true });
        assert.equal(p.input.serviceDays, 7305 + (y === 2000 ? 366 : 365));
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        assert.ok(p.assumptions.includes('historical-gyes-exclusion'));
        assert.ok(!p.assumptions.includes('mixed-benefit'));
        assert.equal(e.status, 'calculated');
        assert.equal(e.result.simplified.days, 7580);
        assert.equal(e.result.detailed.status, 'favourable-unavailable');
        assert.deepEqual(r, before);
    });

for (const y of [1997, 2001])
    test(`historical GYES boundary ${y} stays unresolved`, () =>
        withheld(get(historicalGyesCareer(y)), 'unresolved-years'));

for (const [name, mutate] of [
    ['unknown benefit', (l) => delete l.earnings[0].benefitKind],
    [
        'other benefit',
        (l) => {
            l.earnings[0].benefitKind = l.insurance[0].benefitKind = 'gyed';
        },
    ],
    ['missing benefit base', (l) => (l.earnings[0].contributionBase = null)],
    ['unmatched wage', (l) => (l.earnings[1].start = '2000-04-02')],
    ['overlapping wage', (l) => (l.earnings[1].start = '2000-03-30')],
    ['above ceiling', (l) => (l.earnings[1].regular = 2000000)],
    ['unreported wage', (l) => l.earnings.splice(1, 1)],
    ['additional bonus', (l) => (l.earnings[1].bonus = 1000)],
])
    test(`historical GYES refuses ${name}`, () => {
        const l = historicalGyesCareer();
        mutate(l);
        withheld(get(l), 'unresolved-years');
    });

test('historical unemployment: cross-year recognition, split amounts and absent benefit earnings', () => {
    const r = get(unemploymentHistory()),
        before = structuredClone(r),
        p = prepareSimplifiedPdf(r),
        e = estimatePdfComparison(r);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.earnings.length, 20);
    assert.equal(p.input.serviceDays, 7305 + 122 + 365 + 91);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays);
    for (const [y, n, g, missing] of [
        [1990, 122, 0, true],
        [1991, 365, 40000, undefined],
        [1992, 91, 0, true],
    ]) {
        const a = year(p, y);
        assert.equal(a.status, 'benefit-baseline');
        assert.equal(a.trace.days, n);
        assert.equal(a.trace.gross, g);
        assert.equal(a.trace.reportedBaseIncomplete, missing);
        assert.equal(a.trace.exclusionOnly, true);
    }
    assert.ok(p.assumptions.includes('historical-benefit-only-exclusion'));
    assert.ok(!p.assumptions.includes('isolated-benefit'));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.simplified.days, 7305);
    assert.equal(e.result.detailed.status, 'favourable-unavailable');
    assert.deepEqual(r, before);
});

test('1997 disjoint GYED service and GYES service with contained benefit earnings', () => {
    const a = oldBenefit(1997, 'gyed', { end: '1997-02-28' }),
        b = oldBenefit(1997, 'gyes', { serial: 102, start: '1997-03-01' });
    const p = prepareSimplifiedPdf(
        get(
            benefitOnlyHistory(
                [a, b].map((w) => benefitInsurance(w)),
                [{ ...b, end: '1997-10-31' }],
            ),
        ),
    );
    assert.equal(p.status, 'prepared');
    const t = year(p, 1997).trace;
    assert.deepEqual(t.kinds, ['gyed', 'gyes']);
    assert.equal(t.days, 365);
    assert.equal(t.reportedBaseIncomplete, true);
});

for (const y of [1998, 1999, 2000])
    test(`GYES earnings exactly explain full employment without wages in ${y}`, () => {
        const b = oldBenefit(y, 'gyes');
        const p = prepareSimplifiedPdf(get(benefitOnlyHistory([insurance(b)], [b])));
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, y).trace.days, days(b.start, b.end));
        assert.equal(p.input.earnings.length, 20);
    });

for (const [label, mutate] of [
    ['unknown subtype', (l) => delete l.insurance[0].benefitKind],
    ['contradictory subtype', (l) => (l.earnings[0].benefitKind = 'gyes')],
    ['other wages', (l) => l.earnings.push(wage(1991, { serial: 999, regular: 10000 }))],
    [
        'partial service',
        (l) => {
            l.insurance[0].recognisedDays--;
            l.serviceStatements[0].days--;
        },
    ],
    ['duplicate payment', (l) => l.earnings.push({ ...l.earnings[0], serial: 999 })],
    ['non-benefit earnings field', (l) => (l.earnings[0].regular = 100)],
    ['conflicting regime', (l) => (l.earnings[0].ekhoEvidence = true)],
    ['cross-year payment', (l) => (l.earnings[0].start = '1990-12-31')],
])
    test(`historical unemployment guard refuses ${label}`, () => {
        const l = unemploymentHistory();
        mutate(l);
        withheld(get(l), 'unresolved-years');
    });

test('employment with incomplete benefit coverage remains blocked', () => {
    const b = oldBenefit(1999, 'gyes');
    withheld(get(benefitOnlyHistory([insurance(b)], [{ ...b, end: '1999-12-30' }])), 'unresolved-years');
});

test('employment without any earnings is still not presumed benefit-only', () => {
    const b = oldBenefit(1999, 'gyes');
    withheld(get(benefitOnlyHistory([insurance(b)], [])), 'unresolved-years');
});

for (const y of [1989, 1993, 2024])
    test(`historical unemployment label outside scope ${y} stays blocked`, () => {
        const b = oldBenefit(y, 'unemploymentAllowance');
        withheld(get(benefitOnlyHistory([benefitInsurance(b)], [b])), 'unresolved-years');
    });

for (const y of [1994, 1995, 1996])
    test(`partial sole proprietor period ${y}: daily and monthly guard`, () => {
        const opts = { category: 'self-employed', start: `${y}-02-02`, end: `${y}-02-20`, contributionBase: 47500 };
        const p = prepareSimplifiedPdf(cappedBaseReview(y, opts));
        assert.equal(p.status, 'prepared');
        const a = year(p, y);
        assert.equal(a.row.days, 19);
        assert.equal(a.row.regular, 47500);
        assert.equal(a.trace.earlyCeiling.amount, 47500);
        withheld(cappedBaseReview(y, { ...opts, contributionBase: 47501 }), 'unresolved-years');
    });

test('partial sole proprietor with a full 31-day month retains tighter monthly ceiling', () => {
    const opts = { category: 'self-employed', start: '1995-01-01', end: '1995-02-10', contributionBase: 100000 };
    assert.equal(prepareSimplifiedPdf(cappedBaseReview(1995, opts)).status, 'prepared');
    withheld(cappedBaseReview(1995, { ...opts, contributionBase: 100001 }), 'unresolved-years');
});

test('missing historical wages stay blocked by default and require per-year confirmation', () => {
    const r = get(missingWageHistory()),
        before = structuredClone(r);
    withheld(r, 'unresolved-years');
    const one = prepareSimplifiedPdf(r, missingEarningsConfirmation(r, [1994]));
    assert.equal(one.status, 'unavailable');
    assert.equal(year(one, 1994).status, 'missing-earnings-scenario');
    assert.equal(year(one, 1995).status, 'unavailable');
    const p = prepareSimplifiedPdf(r, missingEarningsConfirmation(r, [1994, 1995]));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1994).recognisedDays, 261);
    assert.equal(year(p, 1995).recognisedDays, 41);
    assert.equal(p.input.serviceDays, 7607);
    assert.equal(p.input.amountServiceDays, 7607);
    assert.deepEqual(p.input.earnings, prepareSimplifiedPdf(normal()).input.earnings);
    assert.ok(p.assumptions.includes('confirmed-missing-earnings-scenario'));
    const e = estimateSimplifiedPdf(r, missingEarningsConfirmation(r, [1994, 1995]));
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.simplified.days, 7305);
    assert.equal(e.result.detailed.status, 'not-prepared');
    assert.deepEqual(r, before);
    withheld(r, 'unresolved-years');
});

for (const [label, modify] of [
    ['unknown benefit', (l) => (l.insurance[0].category = 'conditional-benefit')],
    [
        'partial recognition',
        (l) => {
            l.insurance[0].recognisedDays--;
            l.serviceStatements[0].days--;
        },
    ],
    [
        'reported earnings',
        (l) => l.earnings.push(wage(1994, { serial: 101, start: '1994-05-01', end: '1994-05-31', regular: 10000 })),
    ],
    ['special regime', (l) => (l.insurance[0].ekhoEvidence = true)],
    ['other unresolved year', (l) => (l.earnings.at(-1).regular = null)],
    ['structural issue', (l) => l.issues.push({ page: 1, code: 'invalid-row' })],
])
    test(`confirmed missing wages cannot bypass ${label}`, () => {
        const l = missingWageHistory();
        modify(l);
        const r = get(l),
            e = estimateSimplifiedPdf(r, missingEarningsConfirmation(r, [1994, 1995, 2025]));
        assert.equal(e.status, 'unavailable');
        assert.ok(!('result' in e));
    });

test('missing wages scenario cannot bypass half coverage', () => {
    const missing = Array.from({ length: 9 }, (_, i) => insurance(wage(1988 + i, { serial: 101 + i })));
    const actual = Array.from({ length: 6 }, (_, i) => wage(2010 + i));
    const l = career(actual, { insurance: [...missing, ...actual.map((w) => insurance(w))] });
    l.serviceStatements[0].start = '1988-01-01';
    l.serviceStatements[0].end = '2015-12-31';
    const r = get(l),
        p = prepareSimplifiedPdf(
            r,
            missingEarningsConfirmation(
                r,
                missing.map((i) => Number(i.start.slice(0, 4))),
            ),
        );
    assert.equal(p.status, 'unavailable');
    assert.ok(p.blockers.includes('insufficient-coverage'));
});

test('broad unemployment service label supports exclusion without asserting the allowance subtype', () => {
    const l = unemploymentHistory();
    l.insurance[0].benefitKind = 'historicalUnemploymentBenefit';
    const r = get(l),
        before = structuredClone(r),
        p = prepareSimplifiedPdf(r),
        e = estimatePdfComparison(r);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305 + 122 + 365 + 91);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays);
    const a = year(p, 1990).trace,
        b = year(p, 1991).trace;
    assert.equal(a.kind, 'historicalUnemploymentBenefit');
    assert.equal(a.days, 122);
    assert.equal(a.reportedBaseIncomplete, true);
    assert.equal(a.exclusionOnly, true);
    assert.deepEqual(b.kinds, ['historicalUnemploymentBenefit', 'unemploymentAllowance']);
    assert.equal(b.gross, 40000);
    assert.equal(b.days, 365);
    assert.equal(b.exclusionOnly, true);
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.simplified.days, 7305);
    assert.equal(e.result.detailed.status, 'favourable-unavailable');
    assert.deepEqual(r, before);
});

for (const [label, mutate] of [
    ['unknown payment subtype', (l) => (l.earnings[0].benefitKind = 'historicalUnemploymentBenefit')],
    ['conflicting payment subtype', (l) => (l.earnings[0].benefitKind = 'gyes')],
    ['ordinary earnings', (l) => (l.earnings[0].regular = 100)],
    [
        'unexplained service deficit',
        (l) => {
            l.insurance[0].recognisedDays--;
            l.serviceStatements[0].days--;
        },
    ],
    ['overlapping payment', (l) => l.earnings.push({ ...l.earnings[0], serial: 999 })],
])
    test(`broad unemployment exclusion rejects ${label}`, () => {
        const l = unemploymentHistory();
        l.insurance[0].benefitKind = 'historicalUnemploymentBenefit';
        mutate(l);
        withheld(get(l), 'unresolved-years');
    });

for (const y of [1989, 1993, 2024])
    test(`broad unemployment service label stays unresolved outside window ${y}`, () => {
        const b = oldBenefit(y, 'historicalUnemploymentBenefit');
        withheld(get(benefitOnlyHistory([benefitInsurance(b)], [])), 'unresolved-years');
    });

test('1996 sequential scenario requires explicit selection and preserves all reported amounts and recognised service', () => {
    const r = get(sequentialHistory()),
        copy = structuredClone(r);
    withheld(r, 'unresolved-years');
    const p = prepareSimplifiedPdf(r, sequentialConfirmation(r)),
        entry = year(p, 1996);
    assert.equal(p.status, 'prepared');
    assert.equal(entry.status, 'sequential-1996-scenario');
    assert.deepEqual(entry.row, {
        year: 1996,
        regular: 270000,
        bonus: 10000,
        exempt: 0,
        days: 152,
        capAlreadyApplied: true,
    });
    const { monetaryCells, salaryCeiling, baseCeiling, ...legacyTrace } = entry.trace;
    assert.equal(monetaryCells.length, 14);
    assert.deepEqual([salaryCeiling, baseCeiling], [150000, 230000]);
    assert.deepEqual(legacyTrace, {
        salary: 90000,
        bonus: 10000,
        reportedBase: 180000,
        salaryDays: 60,
        baseDays: 92,
        recognisedDays: 213,
        uncoveredDays: 61,
        dailyLimit: 2500,
    });
    assert.equal(p.input.serviceDays, 7518);
    assert.equal(p.input.amountServiceDays, 7518);
    assert.ok(p.assumptions.includes('confirmed-sequential-1996-scenario'));
    assert.equal(estimateSimplifiedPdf(r, sequentialConfirmation(r)).status, 'calculated');
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
    assert.deepEqual(r, copy);
});

test('1996 scenario works alongside separately confirmed missing wages', () => {
    const l = sequentialHistory();
    const missing = insurance(wage(1994, { serial: 73 }));
    l.insurance.push(missing);
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { start: '1994-01-01', years: Math.floor(total / 365), days: total % 365 });
    const r = get(l);
    assert.equal(prepareSimplifiedPdf(r, sequentialConfirmation(r)).status, 'unavailable');
    const p = prepareSimplifiedPdf(r, sequentialConfirmation(r, [1994]));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7883);
    assert.equal(
        p.input.earnings.reduce((n, w) => n + w.days, 0),
        7457,
    );
});

test('1996 scenario accepts exact JEL interval without adding gap days', () => {
    const l = sequentialHistory(),
        w = l.earnings.at(-1),
        i = l.insurance.at(-1);
    Object.assign(i, { start: w.start, end: w.end, recognisedDays: 92 });
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    const r = get(l),
        p = prepareSimplifiedPdf(r, sequentialConfirmation(r));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1996).trace.uncoveredDays, 0);
});

for (const [label, modify] of [
    ['salary above own ceiling', (l) => (l.earnings.at(-2).regular = 150001)],
    ['base above own ceiling', (l) => (l.earnings.at(-1).contributionBase = 230001)],
    ['additional earnings', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 999 })],
    ['unmatched JENYI dates', (l) => (l.earnings.at(-2).start = '1996-02-02')],
    ['JEL outside recognised interval', (l) => (l.earnings.at(-1).end = '1996-12-01')],
    ['mixed money fields', (l) => (l.earnings.at(-1).regular = 100)],
    ['unpaid days', (l) => (l.earnings.at(-1).unpaidDays = 1)],
    ['special regime', (l) => (l.earnings.at(-1).ekhoEvidence = true)],
    ['overlapping insurance', (l) => (l.insurance.at(-1).start = '1996-03-01')],
    ['unresolved other year', (l) => (l.earnings[0].regular = null)],
    ['structural issue', (l) => l.issues.push({ page: 1, code: 'invalid-row' })],
])
    test(`1996 sequential scenario refuses ${label}`, () => {
        const l = sequentialHistory();
        modify(l);
        const r = get(l),
            e = estimateSimplifiedPdf(r, sequentialConfirmation(r));
        assert.equal(e.status, 'unavailable');
        assert.ok(!('result' in e));
    });

test('1998 scenario uses contained mandate and one combined ceiling, with no added divisor', () => {
    const r = get(mixed1998History()),
        before = structuredClone(r);
    withheld(r, 'unresolved-years');
    const p = prepareSimplifiedPdf(r, mixed1998Confirmation(r)),
        e = year(p, 1998);
    assert.equal(p.status, 'prepared');
    assert.equal(e.status, 'mixed-1998-scenario');
    assert.deepEqual(e.row, { year: 1998, regular: 380000, bonus: 0, exempt: 0, days: 153, capAlreadyApplied: true });
    const { monetaryCells, ...trace } = e.trace;
    assert.equal(monetaryCells.length, 28);
    assert.deepEqual(trace, {
        salary: 300000,
        mandateBase: 80000,
        benefitBase: 105000,
        benefitDays: 212,
        mandateDays: 5,
        recognisedDays: 365,
        dailyLimit: 4290,
        combinedLimit: 656370,
        excludedByCeiling: 0,
    });
    assert.equal(p.input.serviceDays, 7670);
    assert.equal(p.input.amountServiceDays, 7670);
    assert.ok(p.assumptions.includes('confirmed-mixed-1998-scenario'));
    assert.equal(estimateSimplifiedPdf(r, mixed1998Confirmation(r)).status, 'calculated');
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
    assert.deepEqual(r, before);
});

for (const [base, excluded] of [
    [356370, 0],
    [356371, 1],
    [500000, 143630],
])
    test(`1998 conditional aggregate cap for base ${base}`, () => {
        const l = mixed1998History();
        l.earnings.at(-2).contributionBase = base;
        const r = get(l),
            p = prepareSimplifiedPdf(r, mixed1998Confirmation(r));
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, 1998).row.regular, 656370);
        assert.equal(year(p, 1998).trace.excludedByCeiling, excluded);
    });

test('1998 scenario combines with the two earlier independent confirmations', () => {
    const l = sequentialHistory(),
        mix = mixed1998History();
    l.earnings.push(...mix.earnings.slice(-4));
    l.insurance.push(mix.insurance.at(-1), insurance(wage(1994, { serial: 99 })));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { start: '1994-01-01', years: Math.floor(total / 365), days: total % 365 });
    const r = get(l);
    for (const selected of [sequentialConfirmation(r, [1994]), [1994, 1998], sequentialMixedConfirmation(r)])
        assert.equal(estimateSimplifiedPdf(r, selected).status, 'unavailable');
    const p = prepareSimplifiedPdf(r, sequentialMixedConfirmation(r, [1994]));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 8248);
    assert.equal(
        p.input.earnings.reduce((n, w) => n + w.days, 0),
        7610,
    );
    assert.equal(estimateSimplifiedPdf(r, sequentialMixedConfirmation(r, [1994])).status, 'calculated');
});

for (const [label, modify] of [
    ['gap', (l) => (l.earnings.at(-1).start = '1998-10-02')],
    ['benefit overlap', (l) => (l.earnings.at(-1).start = '1998-09-30')],
    ['mandate outside wages', (l) => (l.earnings.at(-2).start = '1998-04-30')],
    ['unknown benefit', (l) => delete l.earnings.at(-1).benefitKind],
    ['missing mandate contribution evidence', (l) => (l.earnings.at(-2).paidPensionContribution = null)],
    ['mixed money fields', (l) => (l.earnings.at(-2).regular = 100)],
    ['bonus', (l) => (l.earnings.at(-3).bonus = 100)],
    ['special regime', (l) => (l.earnings.at(-2).ekhoEvidence = true)],
    ['additional earnings', (l) => l.earnings.push({ ...l.earnings.at(-2), serial: 999 })],
    [
        'partial recognition',
        (l) => {
            l.insurance.at(-1).recognisedDays--;
            l.serviceStatements[0].years--;
            l.serviceStatements[0].days = 364;
        },
    ],
    ['another unresolved year', (l) => (l.earnings[0].regular = null)],
    ['structural issue', (l) => l.issues.push({ page: 1, code: 'invalid-row' })],
])
    test(`1998 scenario refuses ${label}`, () => {
        const l = mixed1998History();
        modify(l);
        const r = get(l),
            e = estimateSimplifiedPdf(r, mixed1998Confirmation(r));
        assert.equal(e.status, 'unavailable');
        assert.ok(!('result' in e));
    });

test('1998 probe discloses only availability and combined cap comparison', () => {
    const l = mixed1998History();
    const probe = () => year(blockedYearProbe(get(l)), 1998);
    assert.equal(probe().mixed1998ScenarioAvailable, true);
    assert.equal(probe().mixed1998CombinedWithinLimit, true);
    l.earnings.at(-2).contributionBase = 500000;
    assert.equal(probe().mixed1998CombinedWithinLimit, false);
    l.earnings.at(-1).start = '1998-10-02';
    assert.equal(probe().mixed1998ScenarioAvailable, false);
    assert.equal(probe().mixed1998CombinedWithinLimit, undefined);
});
