import { missingEarningsConfirmation } from './pdf-estimate-fixtures.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import vm from 'node:vm';
import {
    baselineAuditRows,
    prepareSimplifiedPdf,
    estimateSimplifiedPdf,
    estimatePdfComparison,
    prepareDetailedPlan,
    calculatePreparedOrdinaryPdf,
} from '../dist/pdf/simplified-estimate.js';
import { calculateEstimates } from '../dist/estimates.js';
import { netEarnings } from '../dist/net-earnings.js';
import {
    baseCareer,
    benefitInsurance,
    benefitOnlyHistory,
    cappedBaseReview,
    days,
    earlyJenyi1992,
    get,
    gyesCareer,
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
    year,
} from './pdf-estimate-fixtures.mjs';

// Phase 109: read-only audit of the exact simplified inputs, never a new scenario.
test('local audit withholds inputs for an unavailable result', () => {
    assert.equal(baselineAuditRows(estimatePdfComparison(get(mixed1998History()))), undefined);
});

test('local audit follows confirmed rows and sums to the calculated divisor and valorised earnings', () => {
    const l = sequentialHistory(),
        mix = mixed1998History();
    l.earnings.push(...mix.earnings.slice(-4));
    l.insurance.push(mix.insurance.at(-1), insurance(wage(1994, { serial: 99 })));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { start: '1994-01-01', years: Math.floor(total / 365), days: total % 365 });
    const r = get(l),
        selected = sequentialMixedConfirmation(r, [1994]),
        p = prepareSimplifiedPdf(r, selected),
        e = estimateSimplifiedPdf(r, selected),
        before = structuredClone(e),
        rows = baselineAuditRows(e);
    assert.deepEqual(
        rows.map(({ year, regular, bonus, exempt, days }) => ({ year, regular, bonus, exempt, days })),
        p.input.earnings.map(({ year, regular, bonus, exempt, days }) => ({ year, regular, bonus, exempt, days })),
    );
    assert.ok(!rows.some((row) => row.year === 1994));
    assert.equal(rows.find((row) => row.year === 1998).regular, 380000);
    assert.equal(rows.find((row) => row.year === 1996).bonus, 10000);
    assert.equal(
        rows.reduce((n, row) => n + row.days, 0),
        e.result.simplified.days,
    );
    assert.equal(
        rows.reduce((n, row) => n + row.valorised, 0),
        e.result.simplified.total,
    );
    assert.deepEqual(e, before);
});

// Phase 110: local private console expression must mirror the prepared baseline.
function privateFillRows(fill) {
    // Capture literal arguments without running the DOM helper.
    const args = fill.snippet.slice(fill.snippet.lastIndexOf('})([') + 2);
    return vm.runInNewContext(`((...args)=>JSON.stringify(args))${args}`);
}

test('private MÁK expression exports exact prepared inputs, not net or valorised earnings', () => {
    const l = sequentialHistory(),
        mix = mixed1998History();
    l.earnings.push(...mix.earnings.slice(-4));
    l.insurance.push(mix.insurance.at(-1), insurance(wage(1994, { serial: 99 })));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { start: '1994-01-01', years: Math.floor(total / 365), days: total % 365 });
    const r = get(l),
        selected = sequentialMixedConfirmation(r, [1994]),
        before = structuredClone(r),
        p = prepareSimplifiedPdf(r, selected),
        e = estimateSimplifiedPdf(r, selected),
        fill = privateMakFill(r, selected);
    const [rows, end, years, privateInput] = JSON.parse(privateFillRows(fill));
    assert.deepEqual(
        rows,
        p.input.earnings.map(({ year, regular, bonus, exempt, days }) => ({
            period: `${year}-01-01`,
            regular,
            bonus,
            exempt,
            days,
        })),
    );
    assert.equal(end, '2026-11-30');
    assert.equal(years, e.result.simplified.serviceYears);
    assert.equal(privateInput, true);
    assert.equal(fill.final, e.result.simplified.final);
    assert.equal(fill.days, e.result.simplified.days);
    assert.ok(!rows.some((row) => row.period === '1994-01-01'));
    assert.deepEqual(r, before);
    const comparison = privateModeComparison(r, selected);
    assert.equal(comparison.simplified.final, fill.final);
    assert.equal(comparison.makForm.status, 'existing-private-helper-available');
    for (const c of [
        [],
        [1994, 1996, 1998],
        sequentialConfirmation(r, [1994]),
        sequentialMixedConfirmation(r, [1994, 1994]),
        { ...selected, legacyYears: [2001] },
        { ...selected, legacyYears: [1996] },
    ]) {
        assert.throws(() => privateMakFill(r, c));
        assert.throws(() => privateModeComparison(r, c));
    }
});

test('private MÁK expression supports normal prepared careers and rejects unrelated confirmations', () => {
    const r = normal(),
        fill = privateMakFill(r);
    assert.equal(fill.final, 274490);
    assert.equal(fill.years, 20);
    assert.equal(fill.days, 7305);
    assert.throws(() => privateMakFill(r, [1996]), /Unmatched confirmation/);
});

test('private MÁK expression refuses to invent the two 1992 form periods', () => {
    const r = get(earlyJenyi1992());
    assert.equal(prepareSimplifiedPdf(r).status, 'prepared');
    assert.throws(() => privateMakFill(r), /Annual input not representable/);
});

// Phase 112: independently invented conditional histories. No private inputs.
function conditionalComparisonHistory(refine = false) {
    const l = sequentialHistory(),
        mix = mixed1998History();
    l.earnings.push(...mix.earnings.slice(-4));
    l.insurance.push(mix.insurance.at(-1), insurance(wage(1994, { serial: 99 })));
    if (refine) {
        const w = l.earnings.find((w) => w.start === '2019-01-01');
        Object.assign(w, { category: 'contractor', regular: null, contributionBase: 894000 });
        l.insurance.find((i) => i.start === w.start).category = 'contractor';
    }
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { start: '1994-01-01', years: Math.floor(total / 365), days: total % 365 });
    return l;
}

const conditionalSelection = (r) => sequentialMixedConfirmation(r, [1994]);

test('conditional comparison with a JEL refinement retains the whole simplified result', () => {
    const r = get(conditionalComparisonHistory()),
        before = structuredClone(r),
        p = prepareSimplifiedPdf(r, conditionalSelection(r)),
        e = estimatePdfComparison(r, conditionalSelection(r)),
        b = estimateSimplifiedPdf(r, conditionalSelection(r));
    assert.equal(e.status, 'calculated');
    assert.deepEqual(e.result.simplified, b.result.simplified);
    assert.deepEqual(e.years, b.years);
    assert.deepEqual(e.assumptions, b.assumptions);
    const d = e.result.detailed;
    assert.equal(d.status, 'conditional-calculated');
    assert.ok(d.difference > 0);
    assert.deepEqual(d.deferredBenefitYears, [1998]);
    assert.equal(d.years.length, p.input.earnings.length);
    assert.deepEqual(
        d.years.filter((y) => y.status === 'estimated').map((y) => y.year),
        [1996, 1998],
    );
    assert.ok(!d.years.some((y) => y.year === 1994));
    assert.match(year(d, 1996).reason, /JEL/);
    assert.match(year(d, 1998).reason, /GYES/);
    assert.deepEqual(r, before);
});

test('conditional comparison applies supported mandate netting and keeps common service and earnings days', () => {
    const r = get(conditionalComparisonHistory(true)),
        before = structuredClone(r),
        p = prepareSimplifiedPdf(r, conditionalSelection(r)),
        e = estimatePdfComparison(r, conditionalSelection(r)),
        b = estimateSimplifiedPdf(r, conditionalSelection(r)),
        d = e.result.detailed;
    assert.equal(d.status, 'conditional-calculated');
    assert.deepEqual(e.result.simplified, b.result.simplified);
    assert.deepEqual(baselineAuditRows(e), baselineAuditRows(b));
    assert.deepEqual(e.years, b.years);
    assert.deepEqual(e.assumptions, b.assumptions);
    assert.equal(p.input.serviceDays - p.input.amountServiceDays, 182);
    assert.equal(d.calculation.days, b.result.simplified.days);
    assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
    assert.equal(d.calculation.percent, b.result.simplified.percent);
    assert.equal(year(d, 2019).row.assumedMandateBase, 894000);
    assert.equal(d.years.filter((y) => y.status === 'estimated').length, 3);
    assert.equal(d.calculation.annual.find((a) => a.year === 2019).assumedMandateContribution.rate, 17);
    assert.equal(d.difference, d.calculation.final - b.result.simplified.final);
    assert.ok(d.difference > 0);
    const fill = privateMakFill(r, conditionalSelection(r));
    assert.equal(fill.final, e.result.simplified.final);
    assert.equal(fill.days, e.result.simplified.days);
    assert.deepEqual(r, before);
});

test('conditional comparison defers all favourable years including missing historical bases and the mixed 1998 row', () => {
    const l = conditionalComparisonHistory(true),
        u = unemploymentHistory(),
        h = historicalGyesCareer(2000),
        modern = gyesCareer();
    l.earnings.push(...u.earnings.filter((w) => w.start < '2006'), ...h.earnings.slice(0, 2));
    l.insurance.push(...u.insurance.filter((w) => w.start < '2006'), ...h.insurance.slice(0, 2));
    Object.assign(
        l.earnings.find((w) => w.start === '2024-01-01'),
        modern.earnings.find((w) => w.start === '2024-01-01'),
    );
    Object.assign(
        l.insurance.find((w) => w.start === '2024-01-01'),
        modern.insurance.find((w) => w.start === '2024-01-01'),
    );
    for (const records of [l.insurance, l.earnings]) records.forEach((row, i) => (row.serial = i + 1));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { start: '1990-09-01', years: Math.floor(total / 365), days: total % 365 });
    const r = get(l),
        p = prepareSimplifiedPdf(r, conditionalSelection(r)),
        e = estimatePdfComparison(r, conditionalSelection(r)),
        b = estimateSimplifiedPdf(r, conditionalSelection(r));
    assert.equal(
        p.status,
        'prepared',
        JSON.stringify({
            blockers: p.blockers,
            issues: r.serviceIssues,
            years: p.years.filter((y) => y.status === 'unavailable'),
        }),
    );
    const d = e.result.detailed;
    assert.equal(d.status, 'conditional-calculated');
    assert.deepEqual(d.deferredBenefitYears, [1990, 1991, 1992, 1998, 2000, 2024]);
    assert.equal(year(p, 1990).trace.reportedBaseIncomplete, true);
    assert.deepEqual(e.result.simplified, b.result.simplified);
    assert.equal(d.calculation.days, b.result.simplified.days);
    assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
    assert.equal(d.years.length, p.input.earnings.length);
    assert.ok(!d.years.some((y) => [1990, 1991, 1992, 2024].includes(y.year)));
    assert.equal(year(d, 2019).status, 'estimated');
    assert.equal(year(d, 2000).status, 'simplified');
    const bound = d.benefitUpperBound;
    assert.deepEqual(
        bound.annual.map((a) => a.year),
        d.deferredBenefitYears,
    );
    assert.equal(bound.annual[0].bound, null);
    assert.equal(bound.annual[2].bound, null);
    assert.equal(bound.all, null);
    assert.equal(bound.annual[1].grossUpper, 40000);
    assert.ok(bound.annual[1].bound);
    assert.deepEqual(
        bound.unresolved.years,
        bound.annual.filter((a) => a.bound === null).map((a) => a.year),
    );
    assert.ok(bound.annual[0].grossThreshold > 0);
    assert.ok(bound.knownOnly);
    assert.equal(
        bound.unresolved.additionalDays,
        bound.annual.filter((a) => a.bound === null).reduce((n, a) => n + a.additionalDays, 0),
    );
    const [unemployment, childcare] = bound.familyScenarios;
    assert.equal(unemployment.family, 'unemployment');
    assert.deepEqual(unemployment.years, [1990, 1991, 1992]);
    assert.equal(childcare.family, 'childcare');
    assert.deepEqual(childcare.years, [1998, 2000, 2024]);
    assert.equal(unemployment.grossSingleMissing, null);
    assert.equal(unemployment.contribution, null);
    assert.ok(childcare.contribution);
    assert.ok(childcare.contribution.all.monthlyUpper < childcare.gross.all.monthlyUpper);
});

test('conditional comparison does not bypass unconfirmed or unrelated unresolved years', () => {
    const r = get(conditionalComparisonHistory(true));
    for (const selected of [
        [],
        sequentialConfirmation(r, [1994]),
        [1994, 1998],
        sequentialMixedConfirmation(r),
        [1989],
    ])
        assert.deepEqual(estimatePdfComparison(r, selected), estimateSimplifiedPdf(r, selected));
    const l = conditionalComparisonHistory(true);
    l.earnings[0].regular = null;
    const invalid = get(l);
    assert.equal(estimatePdfComparison(invalid, conditionalSelection(invalid)).status, 'unavailable');
});

test('unused confirmation alone never changes a normal detailed result or marks it conditional', () => {
    const r = get(baseCareer(2019, 'contractor'));
    assert.deepEqual(estimatePdfComparison(r, [1996]), estimatePdfComparison(r));
    const g = get(gyesCareer());
    assert.deepEqual(estimatePdfComparison(g, [1996]), estimatePdfComparison(g));
});

test('conditional baseline engine failure withholds both results', () => {
    const r = get(conditionalComparisonHistory(true));
    year(r, 2016).candidate.regular = -1;
    const e = estimatePdfComparison(r, conditionalSelection(r));
    assert.equal(e.status, 'unavailable');
    assert.deepEqual(e.blockers, ['engine-rejected']);
    assert.ok(!('result' in e));
});

test('failed conditional detailed refinement retains the exact baseline and reports no detailed amount', () => {
    const r = get(conditionalComparisonHistory(true)),
        p = prepareSimplifiedPdf(r, conditionalSelection(r)),
        before = structuredClone(p),
        b = estimateSimplifiedPdf(r, conditionalSelection(r));
    const plan = prepareDetailedPlan(p.years, true, true).map((y) =>
        y.year === 2019 ? { ...y, row: { ...y.row, assumedMandateBase: y.row.regular + 1 } } : y,
    );
    const e = calculatePreparedOrdinaryPdf(p, plan);
    assert.equal(e.status, 'calculated');
    assert.deepEqual(e.result.simplified, b.result.simplified);
    assert.equal(e.result.detailed.status, 'unavailable');
    assert.equal(year(e.result.detailed, 2019).status, 'unavailable');
    assert.ok(!('calculation' in e.result.detailed));
    assert.deepEqual(p, before);
});

// Phase 113: historical standard entrepreneur rate, not reviewed payments.
for (const [start, end, enabled] of [
    ['1995-03-01', '1995-03-31', false],
    ['1995-03-31', '1995-04-30', false],
    ['1995-04-01', '1995-04-30', true],
    ['1995-04-12', '1995-06-18', true],
    ['1995-12-01', '1995-12-31', true],
])
    test(`1995 sole proprietor detailed window ${start}–${end}`, () => {
        const r = cappedBaseReview(1995, { category: 'self-employed', start, end, contributionBase: 30000 }),
            p = prepareSimplifiedPdf(r),
            b = estimateSimplifiedPdf(r),
            e = estimatePdfComparison(r);
        assert.equal(p.status, 'prepared');
        assert.deepEqual(e.result.simplified, b.result.simplified);
        assert.equal(e.result.detailed.status, enabled ? 'calculated' : 'not-prepared');
        if (enabled) {
            const a = e.result.detailed.calculation.annual.find((a) => a.year === 1995);
            assert.deepEqual(a.assumedEarlyEntrepreneurContribution, {
                gross: 30000,
                rate: 10,
                afterContributions: 27000,
                contributions: 3000,
            });
            assert.equal(a.eligibleGross, 30000);
            assert.equal(a.days, days(start, end));
            assert.equal(year(e.result.detailed, 1995).row.ordinaryInsuredIncome, undefined);
        }
    });

test('1996 sequential JEL refinement leaves employee earnings and bonus at baseline rate', () => {
    const r = get(sequentialHistory()),
        p = prepareSimplifiedPdf(r, sequentialConfirmation(r)),
        b = estimateSimplifiedPdf(r, sequentialConfirmation(r)),
        e = estimatePdfComparison(r, sequentialConfirmation(r));
    const d = e.result.detailed,
        a = d.calculation.annual.find((a) => a.year === 1996),
        old = b.result.simplified.annual.find((a) => a.year === 1996);
    assert.deepEqual(e.result.simplified, b.result.simplified);
    assert.equal(d.status, 'conditional-calculated');
    assert.deepEqual(a.assumedEarlyEntrepreneurContribution, {
        gross: 180000,
        rate: 10,
        afterContributions: 162000,
        contributions: 18000,
    });
    assert.equal(a.regularAfterContributions, 79650 + 162000);
    assert.equal(a.regularAfterContributions - old.regularAfterContributions, 2700);
    assert.equal(a.bonusAfterContributions, 8850);
    assert.equal(a.eligibleGross, 280000);
    assert.equal(a.days, 152);
    assert.equal(a.net, 171835);
    assert.equal(d.calculation.days, b.result.simplified.days);
    assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
    assert.equal(year(p, 1996).trace.uncoveredDays, 61);
});

test('early entrepreneur assumed engine agrees with independently reviewed arithmetic for a synthetic 1996 split', () => {
    const base = { year: 1996, regular: 270000, bonus: 10000, exempt: 0, days: 152, capAlreadyApplied: true };
    const a = netEarnings({ ...base, assumedEarlyEntrepreneurBase: 180000 });
    const b = netEarnings({
        ...base,
        regular: 90000,
        ordinaryInsuredIncome: {
            kind: 'primary-company-member',
            paymentFrom: '1996-08-01',
            paymentTo: '1996-10-31',
            gross: 180000,
            regimeConfirmed: true,
        },
    });
    for (const field of [
        'eligibleGross',
        'regularAfterContributions',
        'bonusAfterContributions',
        'annualised',
        'tax',
        'net',
        'valorised',
        'days',
    ])
        assert.equal(a[field], b[field]);
});

for (const [label, extra] of [
    ['unsupported year', { year: 1994 }],
    ['zero', { assumedEarlyEntrepreneurBase: 0 }],
    ['larger than regular', { assumedEarlyEntrepreneurBase: 270001 }],
    ['fraction', { assumedEarlyEntrepreneurBase: 10.1 }],
    ['unresolved cap', { capAlreadyApplied: undefined }],
    ['separate cap days', { capDays: 153 }],
    ['clipped base', { regular: 500000 }],
    ['1995 mixed', { year: 1995 }],
    ['other assumption', { assumedMandateBase: 100 }],
    [
        'reviewed component',
        {
            ordinaryInsuredIncome: {
                kind: 'primary-company-member',
                paymentFrom: '1996-01-01',
                paymentTo: '1996-02-01',
                gross: 100,
                regimeConfirmed: true,
            },
        },
    ],
])
    test(`early entrepreneur assumed engine rejects ${label}`, () => {
        assert.throws(
            () =>
                netEarnings({
                    year: 1996,
                    regular: 270000,
                    bonus: 10000,
                    exempt: 0,
                    days: 152,
                    capAlreadyApplied: true,
                    assumedEarlyEntrepreneurBase: 180000,
                    ...extra,
                }),
            RangeError,
        );
    });

test('assumed entrepreneur cannot enter simplified calculation', () => {
    const r = get(sequentialHistory()),
        p = prepareSimplifiedPdf(r, sequentialConfirmation(r));
    assert.throws(
        () =>
            calculateEstimates({
                ...p.input,
                earnings: p.input.earnings.map((row) =>
                    row.year === 1996 ? { ...row, assumedEarlyEntrepreneurBase: 180000 } : row,
                ),
            }),
        /Simplified baseline/,
    );
});

test('conditional missing earnings alone still has identical results when no refinement applies', () => {
    const r = get(missingWageHistory()),
        p = prepareSimplifiedPdf(r, missingEarningsConfirmation(r, [1994, 1995])),
        e = estimatePdfComparison(r, missingEarningsConfirmation(r, [1994, 1995]));
    assert.equal(p.status, 'prepared');
    assert.equal(e.result.detailed.status, 'conditional-calculated');
    assert.deepEqual(e.result.detailed.calculation, e.result.simplified);
    assert.equal(e.result.detailed.difference, 0);
});

test('1995 sole proprietor and sequential 1996 JEL coexist with the three conditional confirmations', () => {
    const l = conditionalComparisonHistory(),
        w = wage(1995, {
            serial: 123,
            category: 'self-employed',
            start: '1995-05-10',
            end: '1995-07-14',
            regular: null,
            contributionBase: 100000,
        });
    l.earnings.push(w);
    l.insurance.push(insurance(w, { category: 'self-employed' }));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    const r = get(l),
        copy = structuredClone(r),
        p = prepareSimplifiedPdf(r, conditionalSelection(r)),
        e = estimatePdfComparison(r, conditionalSelection(r)),
        b = estimateSimplifiedPdf(r, conditionalSelection(r)),
        d = e.result.detailed;
    assert.equal(p.status, 'prepared');
    assert.equal(d.status, 'conditional-calculated');
    assert.deepEqual(e.result.simplified, b.result.simplified);
    assert.deepEqual(
        d.years.filter((y) => y.status === 'estimated').map((y) => y.year),
        [1995, 1996, 1998],
    );
    assert.deepEqual(d.deferredBenefitYears, [1998]);
    assert.equal(d.calculation.days, b.result.simplified.days);
    assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
    assert.ok(d.difference > 0);
    const fill = privateMakFill(r, conditionalSelection(r));
    assert.equal(fill.final, b.result.simplified.final);
    assert.equal(fill.days, b.result.simplified.days);
    assert.deepEqual(r, copy);
});

// Phase 114: standard 1998 mandate deduction; no inference of working hours.
test('1998 detailed mandate refinement leaves wages and the simplified export unchanged', () => {
    const r = get(mixed1998History()),
        before = structuredClone(r),
        p = prepareSimplifiedPdf(r, mixed1998Confirmation(r)),
        b = estimateSimplifiedPdf(r, mixed1998Confirmation(r)),
        e = estimatePdfComparison(r, mixed1998Confirmation(r)),
        d = e.result.detailed;
    assert.equal(d.status, 'conditional-calculated');
    assert.deepEqual(e.result.simplified, b.result.simplified);
    assert.deepEqual(e.years, b.years);
    assert.deepEqual(e.assumptions, b.assumptions);
    const a = d.calculation.annual.find((a) => a.year === 1998),
        old = b.result.simplified.annual.find((a) => a.year === 1998);
    assert.deepEqual(a.assumedMandateContribution, {
        gross: 80000,
        rate: 10,
        afterContributions: 72000,
        contributions: 8000,
    });
    assert.equal(old.regularAfterContributions, 336300);
    assert.equal(a.regularAfterContributions, 337500);
    assert.equal(old.net, 265689);
    assert.equal(a.net, 266442);
    assert.equal(a.eligibleGross, 380000);
    assert.equal(a.days, 153);
    assert.equal(a.ceiling, old.ceiling);
    assert.equal(d.calculation.days, b.result.simplified.days);
    assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
    assert.deepEqual(d.deferredBenefitYears, [1998]);
    assert.match(year(d, 1998).reason, /36 órás/);
    assert.match(year(d, 1998).reason, /munkaidő nem ismert/);
    assert.match(year(d, 1998).reason, /7% lehetne/);
    assert.equal(year(d, 1998).row.assumedMandatePeriod, '1998-standard');
    assert.equal(year(d, 1998).row.ordinaryInsuredIncome, undefined);
    const fill = privateMakFill(r, mixed1998Confirmation(r));
    assert.equal(fill.final, b.result.simplified.final);
    assert.deepEqual(
        JSON.parse(privateFillRows(fill))[0],
        p.input.earnings.map(({ year, regular, bonus, exempt, days }) => ({
            period: `${year}-01-01`,
            regular,
            bonus,
            exempt,
            days,
        })),
    );
    assert.deepEqual(r, before);
});

for (const [base, enabled] of [
    [356370, true],
    [356371, false],
    [500000, false],
])
    test(`1998 detailed cap allocation boundary ${base}`, () => {
        const l = mixed1998History();
        l.earnings.at(-2).contributionBase = base;
        const r = get(l),
            b = estimateSimplifiedPdf(r, mixed1998Confirmation(r)),
            e = estimatePdfComparison(r, mixed1998Confirmation(r)),
            d = e.result.detailed;
        assert.equal(d.status, 'conditional-calculated');
        assert.deepEqual(e.result.simplified, b.result.simplified);
        assert.equal(year(d, 1998).status, enabled ? 'estimated' : 'simplified');
        const a = d.calculation.annual.find((a) => a.year === 1998);
        assert.equal(a.eligibleGross, 656370);
        assert.equal(a.assumedMandateContribution?.gross, enabled ? base : undefined);
        assert.equal(a.days, 153);
        assert.deepEqual(d.deferredBenefitYears, [1998]);
        if (!enabled) {
            assert.deepEqual(d.calculation, b.result.simplified);
            assert.match(year(d, 1998).reason, /megosztása/);
        }
    });

test('1998 assumed standard engine matches existing reviewed rate arithmetic, not reviewed eligibility', () => {
    const row = { year: 1998, regular: 380000, bonus: 0, exempt: 0, days: 153, capAlreadyApplied: true };
    const a = netEarnings({ ...row, assumedMandateBase: 80000, assumedMandatePeriod: '1998-standard' });
    const b = netEarnings({
        ...row,
        regular: 300000,
        ordinaryInsuredIncome: {
            kind: 'standard-insured-mandate',
            paymentFrom: '1998-07-01',
            paymentTo: '1998-07-05',
            gross: 80000,
            regimeConfirmed: true,
        },
    });
    for (const field of [
        'eligibleGross',
        'regularAfterContributions',
        'annualised',
        'credit',
        'tax',
        'net',
        'valorised',
        'days',
    ])
        assert.equal(a[field], b[field]);
});

for (const [label, extra] of [
    ['wrong year', { year: 1997 }],
    ['next year', { year: 1999 }],
    ['no marker', { assumedMandatePeriod: undefined }],
    ['wrong marker', { assumedMandatePeriod: '2020-H1' }],
    ['no base', { assumedMandateBase: undefined }],
    ['zero base', { assumedMandateBase: 0 }],
    ['fraction', { assumedMandateBase: 1.5 }],
    ['no wages', { assumedMandateBase: 380000 }],
    ['too much', { assumedMandateBase: 380001 }],
    ['unresolved cap', { capAlreadyApplied: undefined }],
    ['false cap', { capAlreadyApplied: false }],
    ['separate cap days', { capDays: 153 }],
    ['above ceiling', { regular: 656371 }],
    ['bonus', { bonus: 1 }],
    ['exempt', { exempt: 1 }],
    ['other assumption', { assumedEarlyEntrepreneurBase: 100 }],
    [
        'reviewed component',
        {
            ordinaryInsuredIncome: {
                kind: 'standard-insured-mandate',
                paymentFrom: '1998-07-01',
                paymentTo: '1998-07-05',
                gross: 100,
                regimeConfirmed: true,
            },
        },
    ],
])
    test(`1998 standard assumed engine rejects ${label}`, () => {
        assert.throws(
            () =>
                netEarnings({
                    year: 1998,
                    regular: 380000,
                    bonus: 0,
                    exempt: 0,
                    days: 153,
                    capAlreadyApplied: true,
                    assumedMandateBase: 80000,
                    assumedMandatePeriod: '1998-standard',
                    ...extra,
                }),
            RangeError,
        );
    });

test('1998 assumed mandate cannot enter the simplified calculation', () => {
    const r = get(mixed1998History()),
        p = prepareSimplifiedPdf(r, mixed1998Confirmation(r));
    assert.throws(
        () =>
            calculateEstimates({
                ...p.input,
                earnings: p.input.earnings.map((row) =>
                    row.year === 1998
                        ? { ...row, assumedMandateBase: 80000, assumedMandatePeriod: '1998-standard' }
                        : row,
                ),
            }),
        /Simplified baseline/,
    );
});

// Phase 115: annual GYES research alternatives are never used to choose a pension.
test('conditional 1998 GYES research uses detailed mandate netting without altering either result', () => {
    const r = get(mixed1998History()),
        e = estimatePdfComparison(r, mixed1998Confirmation(r)),
        b = estimateSimplifiedPdf(r, mixed1998Confirmation(r)),
        d = e.result.detailed;
    assert.equal(d.status, 'conditional-calculated');
    assert.deepEqual(e.result.simplified, b.result.simplified);
    assert.equal(d.historicalGyesReferences.length, 1);
    const ref = d.historicalGyesReferences[0];
    assert.equal(ref.excluded.net, d.calculation.annual.find((a) => a.year === 1998).net);
    assert.equal(ref.included.net, 390268);
    assert.equal(ref.included.days, 365);
    assert.equal(d.calculation.days, b.result.simplified.days);
    assert.deepEqual(d.deferredBenefitYears, [1998]);
    assert.equal(privateMakFill(r, mixed1998Confirmation(r)).final, b.result.simplified.final);
});

test('clipped 1998 wage ceiling withholds GYES research alternative', () => {
    const l = mixed1998History();
    l.earnings.at(-2).contributionBase = 500000;
    const r = get(l),
        d = estimatePdfComparison(r, mixed1998Confirmation(r)).result.detailed;
    assert.equal(d.status, 'conditional-calculated');
    assert.deepEqual(d.historicalGyesReferences, []);
});

test('complete isolated GYES and mixed GYES generate references, missing or different benefits do not', () => {
    const l = conditionalComparisonHistory(),
        h = historicalGyesCareer(2000),
        g = oldBenefit(1999, 'gyes', { contributionBase: 240000 });
    l.earnings.push(g, ...h.earnings.slice(0, 2));
    l.insurance.push(insurance(g), ...h.insurance.slice(0, 2));
    for (const records of [l.insurance, l.earnings]) records.forEach((row, i) => (row.serial = i + 1));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    const r = get(l),
        before = structuredClone(r),
        d = estimatePdfComparison(r, conditionalSelection(r)).result.detailed;
    assert.equal(d.status, 'conditional-calculated');
    assert.deepEqual(
        d.historicalGyesReferences.map((a) => a.year),
        [1998, 1999, 2000],
    );
    assert.equal(d.historicalGyesReferences[1].excluded, null);
    assert.equal(d.historicalGyesReferences[1].included.net, 203136);
    assert.equal(d.historicalGyesReferences[2].excluded.days, 275);
    assert.equal(d.historicalGyesReferences[2].included.days, 366);
    assert.deepEqual(d.deferredBenefitYears, [1998, 1999, 2000]);
    assert.deepEqual(r, before);
    const bound = d.benefitUpperBound,
        tight = bound.contributionOnly;
    assert.deepEqual(
        tight.annual.map((a) => a.year),
        [1998, 1999, 2000],
    );
    assert.equal(tight.annual[1].afterContributionsUpper, 220800);
    assert.ok(tight.all.monthlyUpper < bound.all.monthlyUpper);
    const payment = l.earnings.find((w) => w.start === '1999-01-01');
    payment.contributionBase = null;
    const missingReview = get(l),
        missing = estimatePdfComparison(missingReview, conditionalSelection(missingReview)).result.detailed;
    assert.deepEqual(
        missing.historicalGyesReferences.map((a) => a.year),
        [1998, 2000],
    );
    assert.equal(missing.benefitUpperBound.contributionOnly.annual[1].bound, null);
    assert.equal(missing.benefitUpperBound.contributionOnly.all, null);
    assert.ok(
        missing.benefitUpperBound.contributionOnly.unresolved.maxCombinedIncludedValorised >
            missing.benefitUpperBound.unresolved.maxCombinedIncludedValorised,
    );
});

// Phase 116: an upper bound is a diagnostic only, never a new pension result.
test('conditional mixed 1998 upper bound uses whole annual gross and unchanged baseline', () => {
    const r = get(mixed1998History()),
        e = estimatePdfComparison(r, mixed1998Confirmation(r)),
        d = e.result.detailed;
    assert.equal(d.status, 'conditional-calculated');
    const b = d.benefitUpperBound;
    assert.equal(b.annual.length, 1);
    assert.equal(b.annual[0].grossUpper, 485000);
    assert.equal(b.annual[0].additionalDays, 212);
    assert.equal(b.baselineMonthly, d.calculation.monthly);
    const tight = b.contributionOnly;
    assert.ok(tight);
    assert.equal(tight.annual[0].grossUpper, 485000);
    assert.equal(tight.annual[0].afterContributionsUpper, 435150);
    assert.equal(tight.annual[0].afterContributionsUpper, d.historicalGyesReferences[0].included.afterContributions);
    assert.ok(tight.all.monthlyUpper < b.all.monthlyUpper);
    assert.equal(tight.annual[0].grossThreshold, b.annual[0].grossThreshold);
    assert.deepEqual(d.deferredBenefitYears, [1998]);
    assert.deepEqual(e.result.simplified, estimateSimplifiedPdf(r, mixed1998Confirmation(r)).result.simplified);
});

test('clipped mixed 1998 has no assumed complete bound', () => {
    const l = mixed1998History();
    l.earnings.at(-2).contributionBase = 500000;
    const r = get(l),
        b = estimatePdfComparison(r, mixed1998Confirmation(r)).result.detailed.benefitUpperBound;
    assert.equal(b.annual[0].grossUpper, null);
    assert.equal(b.all, null);
    assert.equal(b.contributionOnly, null);
});

test('historical benefit financial coverage distinguishes absent rows, missing bases and reported contributions', () => {
    const l = unemploymentHistory();
    l.earnings[0].start = '1991-02-01';
    l.earnings[0].paidPensionContribution = 1800;
    l.earnings[1].contributionBase = null;
    l.earnings[1].paidPensionContribution = null;
    const r = get(l),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    const t = year(p, 1991).trace;
    assert.equal(t.reportedBaseIncomplete, true);
    assert.equal(t.gross, 20000);
    assert.deepEqual(t.financialCoverage, {
        recordDays: 334,
        baseDays: 89,
        contributionDays: 89,
        recordedContribution: 1800,
        contributionObservations: [
            {
                start: '1991-02-01',
                end: '1991-04-30',
                kind: 'unemploymentAllowance',
                base: 20000,
                contribution: 1800,
                ratio: 0.09,
            },
        ],
        missingIntervals: [
            { start: '1991-01-01', end: '1991-01-31', days: 31, reason: 'no-financial-row' },
            { start: '1991-05-01', end: '1991-12-31', days: 245, reason: 'empty-base' },
        ],
    });
    assert.deepEqual(year(p, 1990).trace.financialCoverage, {
        recordDays: 0,
        baseDays: 0,
        contributionDays: 0,
        recordedContribution: null,
        contributionObservations: [],
        missingIntervals: [{ start: '1990-09-01', end: '1990-12-31', days: 122, reason: 'no-financial-row' }],
    });
    const zero = structuredClone(l);
    zero.earnings[1].contributionBase = 0;
    zero.earnings[1].paidPensionContribution = 0;
    const z = year(prepareSimplifiedPdf(get(zero)), 1991).trace;
    assert.equal(z.reportedBaseIncomplete, true);
    assert.equal(z.financialCoverage.baseDays, 89);
    assert.equal(z.financialCoverage.contributionDays, 334);
    assert.equal(z.financialCoverage.recordedContribution, 1800);
    assert.equal(z.financialCoverage.missingIntervals[1].reason, 'zero-base');
    assert.equal(
        z.financialCoverage.missingIntervals.reduce((sum, g) => sum + g.days, 0),
        z.days - z.financialCoverage.baseDays,
    );
    assert.deepEqual(
        year(prepareSimplifiedPdf(get(unemploymentHistory())), 1991).trace.financialCoverage.missingIntervals,
        [],
    );
});

// Non-recognised dates are not missing financial coverage; sorting is independent of row order.
test('historical missing intervals do not bridge a non-recognised gap', () => {
    const a = oldBenefit(1997, 'gyed', { start: '1997-01-01', end: '1997-01-31' }),
        b = oldBenefit(1997, 'gyed', { serial: 102, start: '1997-03-01', end: '1997-03-31' });
    const l = benefitOnlyHistory(
        [b, a].map((w) => benefitInsurance(w)),
        [],
    );
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    const c = year(p, 1997).trace.financialCoverage;
    assert.deepEqual(c.missingIntervals, [
        { start: '1997-01-01', end: '1997-01-31', days: 31, reason: 'no-financial-row' },
        { start: '1997-03-01', end: '1997-03-31', days: 31, reason: 'no-financial-row' },
    ]);
    assert.equal(c.baseDays, 0);
});

// Phase 127: compare amounts only within a single source row, not annual totals
// when the base and the contribution may cover different dates.
test('historical contribution observations preserve row pairs without inferring a rate', () => {
    const l = unemploymentHistory();
    l.earnings[0].contributionBase = 12500;
    l.earnings[0].paidPensionContribution = 1250;
    l.earnings[1].contributionBase = 35000;
    l.earnings[1].paidPensionContribution = 1750;
    const c = year(prepareSimplifiedPdf(get(l)), 1991).trace.financialCoverage;
    assert.deepEqual(c.contributionObservations, [
        {
            start: '1991-01-01',
            end: '1991-04-30',
            kind: 'unemploymentAllowance',
            base: 12500,
            contribution: 1250,
            ratio: 0.1,
        },
        {
            start: '1991-05-01',
            end: '1991-12-31',
            kind: 'unemploymentAllowance',
            base: 35000,
            contribution: 1750,
            ratio: 0.05,
        },
    ]);
    const before = estimatePdfComparison(get(l)).result.simplified;
    l.earnings[0].paidPensionContribution = 0;
    l.earnings[1].paidPensionContribution = null;
    assert.equal(year(prepareSimplifiedPdf(get(l)), 1991).trace.financialCoverage.contributionObservations.length, 1);
    assert.equal(year(prepareSimplifiedPdf(get(l)), 1991).trace.financialCoverage.contributionObservations[0].ratio, 0);
    assert.deepEqual(estimatePdfComparison(get(l)).result.simplified, before);
    l.earnings[0].contributionBase = 0;
    l.earnings[0].paidPensionContribution = 500;
    assert.deepEqual(year(prepareSimplifiedPdf(get(l)), 1991).trace.financialCoverage.contributionObservations, []);
    l.earnings[0].contributionBase = null;
    assert.deepEqual(year(prepareSimplifiedPdf(get(l)), 1991).trace.financialCoverage.contributionObservations, []);
});

// Phase 128: reuse documented full-year standard nonemployee rates in isolated
// reported-base years. Independent arithmetic, not an authority award example.
for (const [y, category, kind, rate, ordinary] of [
    [1997, 'contractor', 'standard-insured-mandate', 10, 11.5],
    [1999, 'company-member', 'standard-entrepreneur', 11, 12.5],
    [2004, 'contractor', 'standard-insured-mandate', 12.5, 13.5],
    [2005, 'self-employed', 'standard-entrepreneur', 16.5, 13.5],
    [2006, 'self-employed', 'standard-entrepreneur', 17.1, 14.2],
    [2006, 'company-member', 'standard-entrepreneur', 17.1, 14.2],
    [2007, 'company-member', 'standard-entrepreneur', 19.5, 17],
    [2008, 'self-employed', 'standard-entrepreneur', 19.5, 17],
    [2005, 'contractor', 'standard-insured-mandate', 12.5, 13.5],
    [2006, 'contractor', 'standard-insured-mandate', 13.1, 14.2],
    [2007, 'contractor', 'standard-insured-mandate', 15.5, 17],
    [2008, 'contractor', 'standard-insured-mandate', 15.5, 17],
    [2009, 'contractor', 'standard-insured-mandate', 15.5, 17],
    [2011, 'contractor', 'standard-insured-mandate', 16, 17.5],
    [2012, 'contractor', 'standard-insured-mandate', 17, 18.5],
])
    test(`isolated historical ${category} ${y}: assumed ${rate}% instead of ${ordinary}%`, () => {
        const gross = 600000,
            r = cappedBaseReview(y, { category, contributionBase: gross, paidPensionContribution: 123 }),
            copy = structuredClone(r);
        const b = estimateSimplifiedPdf(r),
            e = estimatePdfComparison(r),
            d = e.result.detailed;
        assert.equal(d.status, 'calculated');
        assert.deepEqual(e.result.simplified, b.result.simplified);
        const old = b.result.simplified.annual.find((a) => a.year === y),
            a = d.calculation.annual.find((a) => a.year === y);
        assert.equal(old.contributionRate, ordinary);
        assert.equal(old.regularAfterContributions, Math.round((gross * (100 - ordinary)) / 100));
        assert.deepEqual(a.assumedHistoricalContribution, {
            kind,
            gross,
            rate,
            afterContributions: Math.round((gross * (100 - rate)) / 100),
            contributions: Math.round((gross * rate) / 100),
        });
        assert.equal(a.eligibleGross, old.eligibleGross);
        assert.equal(a.days, old.days);
        assert.equal(a.ceiling, old.ceiling);
        assert.equal(d.calculation.days, b.result.simplified.days);
        assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
        assert.equal(d.calculation.percent, b.result.simplified.percent);
        assert.equal(year(d, y).row.assumedHistoricalRegime, kind);
        assert.equal(year(d, y).row.ordinaryInsuredIncome, undefined);
        const reviewed = netEarnings({
            year: y,
            regular: 0,
            bonus: 0,
            exempt: 0,
            days: a.days,
            capAlreadyApplied: true,
            ordinaryInsuredIncome: {
                kind,
                paymentFrom: `${y}-01-01`,
                paymentTo: `${y}-12-31`,
                gross,
                regimeConfirmed: true,
            },
        });
        for (const field of ['regularAfterContributions', 'tax', 'net', 'valorised'])
            assert.equal(a[field], reviewed[field]);
        assert.equal(Math.sign(d.difference), Math.sign(ordinary - rate));
        assert.deepEqual(r, copy);
        if (y === 2006) {
            const fill = privateMakFill(r);
            assert.equal(fill.final, b.result.simplified.final);
            assert.equal(fill.days, b.result.simplified.days);
            assert.match(year(d, y).reason, /4,6%/);
        }
        const p = prepareSimplifiedPdf(r);
        assert.throws(
            () =>
                calculateEstimates({
                    ...p.input,
                    earnings: p.input.earnings.map((row) =>
                        row.year === y ? { ...row, assumedHistoricalRegime: kind } : row,
                    ),
                }),
            /Simplified baseline/,
        );
    });

test('isolated historical partial year and split matched source rows can refine without payment-date inference', () => {
    const r = cappedBaseReview(1999, { category: 'company-member', start: '1999-07-01', contributionBase: 600000 }),
        p = prepareSimplifiedPdf(r),
        entry = year(p, 1999);
    const e = estimatePdfComparison(r);
    assert.equal(e.result.detailed.status, 'calculated');
    assert.equal(e.result.detailed.calculation.annual.find((a) => a.year === 1999).days, 184);
    const s = entry.trace.sources[0];
    const split = {
        ...entry,
        trace: {
            ...entry.trace,
            sources: [
                { ...s, end: '1999-09-30', base: 300000 },
                { ...s, start: '1999-10-01', base: 300000 },
            ],
        },
    };
    assert.equal(
        year({ years: prepareDetailedPlan([split]) }, 1999).row.assumedHistoricalRegime,
        'standard-entrepreneur',
    );
    const mixed = {
        ...split,
        trace: {
            ...split.trace,
            sources: [split.trace.sources[0], { ...split.trace.sources[1], category: 'contractor' }],
        },
    };
    assert.equal(prepareDetailedPlan([mixed], true)[0].row.assumedHistoricalRegime, 'standard-sequential-nonemployee');
});

for (const [label, extra] of [
    ['early year', { year: 1996 }],
    ['modern year', { year: 2013 }],
    ['unknown kind', { assumedHistoricalRegime: 'bogus' }],
    ['transition 2009', { year: 2009 }],
    ['transition 2010', { year: 2010 }],
    ['equal-rate entrepreneur', { year: 2012 }],
    ['unverified cap', { capAlreadyApplied: undefined }],
    ['separate cap days', { capDays: 365 }],
    ['above ceiling', { regular: 999999999 }],
    ['bonus', { bonus: 1 }],
    ['exempt', { exempt: 1 }],
    ['zero', { regular: 0 }],
    ['other assumption', { assumedMandateBase: 100 }],
    [
        'reviewed component',
        {
            ordinaryInsuredIncome: {
                kind: 'standard-entrepreneur',
                paymentFrom: '1999-01-01',
                paymentTo: '1999-01-01',
                gross: 100,
                regimeConfirmed: true,
            },
        },
    ],
])
    test(`isolated historical assumption rejects ${label}`, () => {
        assert.throws(
            () =>
                netEarnings({
                    year: 1999,
                    regular: 600000,
                    bonus: 0,
                    exempt: 0,
                    days: 365,
                    capAlreadyApplied: true,
                    assumedHistoricalRegime: 'standard-entrepreneur',
                    ...extra,
                }),
            RangeError,
        );
    });

test('new historical refinement participates in conditional comparison without changing MÁK export or benefit deferral', () => {
    const l = conditionalComparisonHistory(),
        w = l.earnings.find((w) => w.start === '2011-01-01');
    Object.assign(w, { category: 'contractor', regular: null, contributionBase: 600000 });
    l.insurance.find((i) => i.start === w.start).category = 'contractor';
    const r = get(l),
        b = estimateSimplifiedPdf(r, conditionalSelection(r)),
        e = estimatePdfComparison(r, conditionalSelection(r)),
        d = e.result.detailed;
    assert.equal(d.status, 'conditional-calculated');
    assert.deepEqual(e.result.simplified, b.result.simplified);
    assert.deepEqual(d.deferredBenefitYears, [1998]);
    assert.deepEqual(
        d.years.filter((y) => y.status === 'estimated').map((y) => y.year),
        [1996, 1998, 2011],
    );
    assert.equal(d.calculation.annual.find((a) => a.year === 2011).assumedHistoricalContribution.rate, 16);
    assert.equal(d.calculation.days, b.result.simplified.days);
    assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
    const fill = privateMakFill(r, conditionalSelection(r));
    assert.equal(fill.final, b.result.simplified.final);
    assert.equal(fill.days, b.result.simplified.days);
});

// Phase 129: explicitly assumed payment window, not a reconstruction of payroll.
for (const [y, category, kind, from, to, window, rate] of [
    [2009, 'self-employed', 'standard-entrepreneur', '2009-01-01', '2009-06-30', '2009-H1', 19.5],
    [2009, 'company-member', 'standard-entrepreneur', '2009-01-01', '2009-06-30', '2009-H1', 19.5],
    [2010, 'contractor', 'standard-insured-mandate', '2010-01-11', '2010-12-31', '2010-after-jan10', 15.5],
])
    test(`partial historical ${category} ${window} uses ${rate}% on complete matched source`, () => {
        const gross = 600000,
            r = cappedBaseReview(y, {
                category,
                start: from,
                end: to,
                contributionBase: gross,
                paidPensionContribution: 123,
            }),
            copy = structuredClone(r);
        const b = estimateSimplifiedPdf(r),
            e = estimatePdfComparison(r),
            d = e.result.detailed;
        assert.equal(d.status, 'calculated');
        assert.deepEqual(e.result.simplified, b.result.simplified);
        const old = b.result.simplified.annual.find((a) => a.year === y),
            a = d.calculation.annual.find((a) => a.year === y);
        assert.equal(old.contributionRate, 17);
        assert.equal(a.assumedHistoricalContribution.rate, rate);
        assert.equal(a.regularAfterContributions, Math.round((gross * (100 - rate)) / 100));
        assert.equal(a.eligibleGross, old.eligibleGross);
        assert.equal(a.days, old.days);
        assert.equal(a.ceiling, old.ceiling);
        const row = year(d, y).row;
        assert.equal(row.assumedHistoricalRegime, kind);
        assert.equal(row.assumedHistoricalPartialWindow, window);
        assert.equal(row.ordinaryInsuredIncome, undefined);
        const reviewed = netEarnings({
            year: y,
            regular: 0,
            bonus: 0,
            exempt: 0,
            days: a.days,
            capAlreadyApplied: true,
            ordinaryInsuredIncome: { kind, paymentFrom: from, paymentTo: to, gross, regimeConfirmed: true },
        });
        for (const field of ['regularAfterContributions', 'tax', 'net', 'valorised'])
            assert.equal(a[field], reviewed[field]);
        assert.equal(Math.sign(d.difference), Math.sign(17 - rate));
        assert.equal(d.calculation.days, b.result.simplified.days);
        assert.equal(d.calculation.serviceYears, b.result.simplified.serviceYears);
        assert.deepEqual(r, copy);
        const p = prepareSimplifiedPdf(r);
        assert.throws(
            () => calculateEstimates({ ...p.input, earnings: p.input.earnings.map((x) => (x.year === y ? row : x)) }),
            /Simplified baseline/,
        );
    });

for (const [y, category, from, to] of [
    [2009, 'company-member', '2009-01-01', '2009-07-01'],
    [2009, 'company-member', '2009-07-01', '2009-12-31'],
    [2010, 'contractor', '2010-01-10', '2010-12-31'],
    [2010, 'contractor', '2010-01-01', '2010-01-10'],
    [2010, 'self-employed', '2010-01-11', '2010-12-31'],
])
    test(`partial historical fallback ${category} ${from}–${to}`, () => {
        const r = cappedBaseReview(y, { category, start: from, end: to, contributionBase: 100000 }),
            p = prepareSimplifiedPdf(r);
        assert.equal(year(p, y).status, 'reported-base-baseline');
        assert.equal(year({ years: prepareDetailedPlan(p.years, true) }, y).status, 'simplified');
    });

test('partial historical window supports separated rows only when every source lies within the same supported window', () => {
    const r = cappedBaseReview(2009, { category: 'company-member', end: '2009-06-30', contributionBase: 600000 }),
        entry = year(prepareSimplifiedPdf(r), 2009),
        s = entry.trace.sources[0];
    const split = {
        ...entry,
        trace: {
            ...entry.trace,
            sources: [
                { ...s, end: '2009-03-31', base: 300000 },
                { ...s, start: '2009-04-01', base: 300000 },
            ],
        },
    };
    assert.equal(prepareDetailedPlan([split], true)[0].row.assumedHistoricalPartialWindow, '2009-H1');
    for (const change of [{ end: '2009-07-01' }, { category: 'contractor' }, { base: 299999 }]) {
        const mixed = {
            ...split,
            trace: { ...split.trace, sources: [split.trace.sources[0], { ...split.trace.sources[1], ...change }] },
        };
        assert.equal(prepareDetailedPlan([mixed], true)[0].status, 'simplified');
    }
});

test('partial historical engine requires explicit compatible window and feasible divisor days', () => {
    const row = {
        year: 2009,
        regular: 600000,
        bonus: 0,
        exempt: 0,
        days: 181,
        capAlreadyApplied: true,
        assumedHistoricalRegime: 'standard-entrepreneur',
        assumedHistoricalPartialWindow: '2009-H1',
    };
    assert.equal(netEarnings(row).regularAfterContributions, 483000);
    for (const extra of [
        { days: 182 },
        { assumedHistoricalPartialWindow: undefined },
        { assumedHistoricalPartialWindow: '2010-after-jan10' },
        { assumedHistoricalPartialWindow: 'bogus' },
        { assumedHistoricalRegime: undefined },
        { year: 2008 },
        { bonus: 1 },
        { capAlreadyApplied: undefined },
    ])
        assert.throws(() => netEarnings({ ...row, ...extra }), RangeError);
    const mandate = {
        ...row,
        year: 2010,
        days: 355,
        assumedHistoricalRegime: 'standard-insured-mandate',
        assumedHistoricalPartialWindow: '2010-after-jan10',
    };
    assert.equal(netEarnings(mandate).regularAfterContributions, 507000);
    assert.throws(() => netEarnings({ ...mandate, days: 356 }), RangeError);
});

test('phase 383 private outputs preserve missing earnings, earlier history and deferred benefits', () => {
    const l = conditionalComparisonHistory(),
        r = get(l),
        a = sequentialMixedConfirmation(r, [1994]),
        e = estimatePdfComparison(r, a);
    assert.equal(e.status, 'calculated');
    const fill = privateMakFill(r, a),
        comparison = privateModeComparison(r, a);
    assert.deepEqual(fill.qualifications, estimateSimplifiedPdf(r, a).qualifications);
    assert.deepEqual(comparison.qualifications, e.qualifications);
    assert.deepEqual(comparison.qualifications.missingEarningsYears, [1994, 1996]);
    assert.ok(comparison.qualifications.benefitYears.includes(1998));
    assert.equal(comparison.qualifications.earlierHistory, 'not-established');
    assert.equal(comparison.qualifications.uncoveredAfterStatementDays, 334);
    assert.ok(
        fill.snippet.startsWith(
            `/* Local diagnostic; not a complete or official estimate. Qualifications: ${JSON.stringify(fill.qualifications)} */`,
        ),
    );
});
