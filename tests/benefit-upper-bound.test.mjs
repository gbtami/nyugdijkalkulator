import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePension } from '../dist/pension.js';
import {
    benefitUpperBounds,
    inverseValorisedThreshold,
    inverseDailyGrossThreshold,
    inverseRemainingDailyGrossThreshold,
    taxable1991NetUpper,
    taxable1992NetUpper,
    taxable1997NetUpper,
    inverse1997TaxableGrossThreshold,
} from '../dist/benefit-upper-bound.js';
import { benefitUpperBoundReference } from '../dist/pdf/benefit-upper-bound-reference.js';
import { compareFavourable } from '../dist/favourable.js';
import { roundProduct } from '../dist/rounding.js';
import { factorThousandths } from '../dist/valorisation-2026.js';

const common = {
    start: '2026-12-01',
    historyConfirmed: true,
    serviceDays: 7300,
    amountServiceDays: 7300,
    pensionType: 'full',
    delayDays: 0,
    earnings: Array.from({ length: 11 }, (_, i) => ({
        year: 2013 + i,
        regular: 3600000,
        bonus: 0,
        exempt: 0,
        days: 365,
    })),
};
const base = calculatePension(common);
const low = { year: 2024, grossUpper: 342000, additionalDays: 366 };
const high = { year: 2025, grossUpper: 20000000, additionalDays: 365 };
test('isolated gross ceiling proves non-improvement even without any deduction', () => {
    const result = benefitUpperBounds(base, [low]);
    assert.equal(result.all.status, 'cannot-improve');
    assert.ok(result.all.monthlyUpper < base.monthly);
    const comparison = compareFavourable(common, {
        alternativesConfirmed: true,
        years: [{ year: 2024, included: { net: low.grossUpper, days: 366 }, excluded: null }],
    });
    assert.equal(result.all.monthlyUpper, comparison.included.monthly);
    assert.notEqual(comparison.preferred, 'included');
});
test('large gross remains inconclusive, missing gross prevents aggregate proof', () => {
    const result = benefitUpperBounds(base, [low, high]);
    assert.equal(result.annual[0].bound.status, 'cannot-improve');
    assert.equal(result.all.status, 'inconclusive');
    const missing = benefitUpperBounds(base, [low, { ...high, grossUpper: null }]);
    assert.equal(missing.annual[1].bound, null);
    assert.equal(missing.all, null);
});
test('mixed year bounds the entire annual gross and replaces excluded net', () => {
    const row = base.annual.find((a) => a.year === 2020);
    const mixed = benefitUpperBounds(base, [{ year: 2020, grossUpper: 3700000, additionalDays: 1 }]);
    assert.equal(mixed.annual[0].bound.increment, mixed.annual[0].bound.valorisedUpper - row.valorised);
    assert.equal(mixed.all.status, 'inconclusive');
});
test('exact rational comparison distinguishes rounded monthly ties', () => {
    // A controlled arithmetic fixture with unity factor and exact baseline ratio.
    const b = { ...base, total: 4000000, days: 4000, actualDays: 4000, monthly: 30417 };
    assert.equal(
        benefitUpperBounds(b, [{ year: 2025, grossUpper: 1000, additionalDays: 1 }]).all.status,
        'cannot-improve',
    );
    assert.equal(
        benefitUpperBounds(b, [{ year: 2025, grossUpper: 1001, additionalDays: 1 }]).all.status,
        'inconclusive',
    );
});
test('reject invalid, duplicate, incomplete coverage and impossible mixed inputs', () => {
    for (const rows of [
        [low, low],
        [{ ...low, grossUpper: 0 }],
        [{ ...low, additionalDays: 367 }],
        [{ year: 2023, grossUpper: 1, additionalDays: 1 }],
    ])
        assert.throws(() => benefitUpperBounds(base, rows), RangeError);
    assert.throws(() => benefitUpperBounds({ ...base, actualDays: base.days - 1 }, [low]), RangeError);
});

test('inverse gross threshold is exact even with non-unity factor and mixed earnings', () => {
    const rows = [
        { year: 1997, grossUpper: null, additionalDays: 122 },
        { year: 2020, grossUpper: null, additionalDays: 1 },
    ];
    const result = benefitUpperBounds(base, rows);
    for (const row of result.annual) {
        const testAt = (n) => benefitUpperBounds(base, [{ ...row, grossUpper: n }]).all.status;
        // A mixed gross threshold may be smaller than already reported gross:
        // in that case no valid whole-year gross can satisfy this sufficient test.
        if (
            row.grossThreshold >= (base.annual.find((a) => a.year === row.year)?.eligibleGross ?? 0) &&
            row.grossThreshold > 0
        ) {
            assert.equal(testAt(row.grossThreshold), 'cannot-improve');
            assert.equal(testAt(row.grossThreshold + 1), 'inconclusive');
        } else assert.equal(row.year, 2020);
    }
    assert.equal(result.all, null);
    assert.equal(result.knownOnly, null);
});
test('known years and unresolved aggregate budget retain all missing days', () => {
    const b = { ...base, total: 4000000, days: 4000, actualDays: 4000, monthly: 30417 };
    const result = benefitUpperBounds(b, [
        { year: 2024, grossUpper: null, additionalDays: 10 },
        { year: 2025, grossUpper: 5000, additionalDays: 10 },
    ]);
    assert.equal(result.all, null);
    assert.equal(result.knownOnly.status, 'cannot-improve');
    assert.deepEqual(result.unresolved, { years: [2024], additionalDays: 10, maxCombinedIncludedValorised: 15000 });
    const near = result.annual[0].grossThreshold;
    assert.equal(near, 9174);
    const at = benefitUpperBounds(b, [
        { year: 2024, grossUpper: 13761, additionalDays: 10 },
        { year: 2025, grossUpper: 5000, additionalDays: 10 },
    ]);
    assert.equal(at.annual[0].bound.valorisedUpper, 14999);
    assert.equal(at.all.status, 'cannot-improve');
    assert.equal(
        benefitUpperBounds(b, [
            { year: 2024, grossUpper: 13762, additionalDays: 10 },
            { year: 2025, grossUpper: 5000, additionalDays: 10 },
        ]).all.status,
        'inconclusive',
    );
    assert.equal(
        benefitUpperBounds(b, [
            { year: 2024, grossUpper: null, additionalDays: 10 },
            { year: 2025, grossUpper: 30000, additionalDays: 10 },
        ]).unresolved.maxCombinedIncludedValorised,
        null,
    );
});
test('unresolved mixed year budget includes the replaced annual net', () => {
    const row = base.annual.find((a) => a.year === 2020);
    const result = benefitUpperBounds(base, [{ year: 2020, grossUpper: null, additionalDays: 1 }]);
    assert.equal(result.unresolved.maxCombinedIncludedValorised, row.valorised + Math.floor(base.total / base.days));
    assert.equal(result.all, null);
});

test('contribution-only bound tightens known years without changing gross thresholds or missing days', () => {
    const rows = [low, { ...high, grossUpper: null }];
    const gross = benefitUpperBounds(base, rows);
    const tight = benefitUpperBounds(base, [{ ...low, afterContributionsUpper: 300000 }, rows[1]]);
    assert.equal(tight.annual[0].grossUpper, low.grossUpper);
    assert.equal(tight.annual[0].grossThreshold, gross.annual[0].grossThreshold);
    assert.ok(tight.knownOnly.monthlyUpper < gross.knownOnly.monthlyUpper);
    assert.equal(tight.all, null);
    assert.equal(tight.annual[1].bound, null);
    assert.equal(tight.unresolved.additionalDays, gross.unresolved.additionalDays);
    assert.equal(
        tight.unresolved.maxCombinedIncludedValorised - gross.unresolved.maxCombinedIncludedValorised,
        gross.knownOnly.increment - tight.knownOnly.increment,
    );
});
test('contribution-only bound rejects unsupported or invalid amounts', () => {
    for (const row of [
        { ...low, grossUpper: null, afterContributionsUpper: 1 },
        { ...low, afterContributionsUpper: -1 },
        { ...low, afterContributionsUpper: 1.5 },
        { ...low, afterContributionsUpper: low.grossUpper + 1 },
    ])
        assert.throws(() => benefitUpperBounds(base, [row]), RangeError);
});

// Phase 119: family partitions are diagnostic, not legal optimisation.
const benefitRow = (year, kind, gross, days, kinds) => ({
    year,
    status: 'benefit-baseline',
    trace: {
        year,
        kind,
        gross: gross ?? 0,
        days,
        ...(gross === null ? { reportedBaseIncomplete: true } : {}),
        ...(kinds ? { kinds } : {}),
    },
});
test('family scenario does not borrow childcare headroom for missing unemployment', () => {
    const b = { ...base, total: 4000000, days: 4000, actualDays: 4000, monthly: 30417 };
    const inputs = [
        benefitRow(2024, 'gyed', 5000, 10),
        benefitRow(2025, 'historicalUnemploymentBenefit', null, 10, [
            'historicalUnemploymentBenefit',
            'unemploymentAllowance',
        ]),
    ];
    const result = benefitUpperBoundReference(inputs, b);
    const [u, c] = result.familyScenarios;
    assert.equal(u.family, 'unemployment');
    assert.deepEqual(u.years, [2025]);
    assert.equal(c.family, 'childcare');
    assert.deepEqual(c.years, [2024]);
    assert.equal(u.grossSingleMissing.grossThreshold, 10000);
    assert.equal(u.gross.unresolved.maxCombinedIncludedValorised, 10000);
    assert.ok(result.unresolved.maxCombinedIncludedValorised > 10000);
    assert.equal(c.gross.all.status, 'cannot-improve');
    assert.equal(result.all, null);
    assert.equal(u.contribution, null);
    assert.equal(c.contribution, null);
});
test('single missing family threshold includes same-family margin and is exact', () => {
    const b = { ...base, total: 4000000, days: 4000, actualDays: 4000, monthly: 30417 };
    const rows = [
        benefitRow(1997, 'gyed', null, 100),
        benefitRow(2024, 'gyes', 5000, 10),
        benefitRow(2025, 'jobseekerAllowance', null, 10),
    ];
    const result = benefitUpperBoundReference(rows, b),
        c = result.familyScenarios[1],
        t = c.grossSingleMissing.grossThreshold;
    assert.ok(t > c.gross.annual[0].grossThreshold);
    assert.equal(t, inverseValorisedThreshold(1997, c.gross.unresolved.maxCombinedIncludedValorised));
    assert.equal(
        benefitUpperBounds(b, [
            { year: 1997, grossUpper: t, additionalDays: 100 },
            { year: 2024, grossUpper: 5000, additionalDays: 10 },
        ]).all.status,
        'cannot-improve',
    );
    assert.equal(
        benefitUpperBounds(b, [
            { year: 1997, grossUpper: t + 1, additionalDays: 100 },
            { year: 2024, grossUpper: 5000, additionalDays: 10 },
        ]).all.status,
        'inconclusive',
    );
});
test('no family partition for a single family or ambiguous cross-family annual row', () => {
    const rows = [benefitRow(2024, 'gyes', 5000, 10), benefitRow(2025, 'gyed', null, 10)];
    assert.deepEqual(benefitUpperBoundReference(rows, base).familyScenarios, []);
    rows[1] = benefitRow(2025, 'gyed', null, 10, ['gyed', 'jobseekerAllowance']);
    assert.deepEqual(benefitUpperBoundReference(rows, base).familyScenarios, []);
});

test('1997 hypothetical taxable bound uses zero contributions and maximum notional credit', () => {
    assert.equal(taxable1997NetUpper(0), 0);
    assert.equal(taxable1997NetUpper(100000), 100000);
    assert.equal(taxable1997NetUpper(700000), 550200);
    assert.equal(taxable1997NetUpper(684375), 540044);
    assert.equal(taxable1997NetUpper(903375), 674259);
    for (const gross of [-1, 1.5, NaN, 1e12 + 1]) assert.throws(() => taxable1997NetUpper(gross), RangeError);
});
test('inverse 1997 tax threshold is exact and monotone across tax bands', () => {
    for (const target of [0, 100000, 216000, 250000, 300000, 500000, 550200, 600000, 1000000, 5000000]) {
        const gross = inverse1997TaxableGrossThreshold(target);
        assert.ok(gross >= target);
        assert.ok(taxable1997NetUpper(gross) <= target);
        assert.ok(taxable1997NetUpper(gross + 1) > target);
    }
    for (const target of [-1, 1.5, NaN]) assert.throws(() => inverse1997TaxableGrossThreshold(target), RangeError);
    assert.equal(inverse1997TaxableGrossThreshold(1e12), null);
});
test('conditional tax threshold is offered only for isolated full-year missing 1997 GYED', () => {
    const rows = [
        benefitRow(1997, 'gyed', null, 365),
        benefitRow(2024, 'gyes', 5000, 10),
        benefitRow(2025, 'jobseekerAllowance', null, 10),
    ];
    const r = benefitUpperBoundReference(rows, base),
        g = r.familyScenarios[1],
        t = g.grossSingleMissing;
    assert.ok(t.taxable1997GrossThreshold > t.grossThreshold);
    assert.equal(r.all, null);
    assert.equal(g.gross.all, null);
    assert.equal(r.annual[0].grossUpper, null);
    const at = (n) => roundProduct(taxable1997NetUpper(n), factorThousandths(1997), 1000);
    assert.ok(at(t.taxable1997GrossThreshold) <= g.gross.unresolved.maxCombinedIncludedValorised);
    assert.ok(at(t.taxable1997GrossThreshold + 1) > g.gross.unresolved.maxCombinedIncludedValorised);
    const d = t.taxable1997DailyGrossThreshold,
        b = t.taxable1997DailyBaseThreshold;
    assert.ok(d * 365 <= t.taxable1997GrossThreshold);
    assert.ok((d + 1) * 365 > t.taxable1997GrossThreshold);
    assert.ok(Math.ceil((b * 3) / 4) <= d);
    assert.ok(Math.ceil(((b + 1) * 3) / 4) > d);
    for (const row of [
        benefitRow(1997, 'gyed', null, 364),
        benefitRow(1997, 'gyes', null, 365),
        benefitRow(1997, 'gyed', null, 365, ['gyed', 'gyes']),
    ]) {
        const single = benefitUpperBoundReference([row, ...rows.slice(1)], base).familyScenarios[1].grossSingleMissing;
        assert.equal(single.taxable1997GrossThreshold, undefined);
        assert.equal(single.taxable1997DailyGrossThreshold, undefined);
        assert.equal(single.taxable1997DailyBaseThreshold, undefined);
    }
});

test('hypothetical historical daily earnings ceilings straddle a synthetic net budget', () => {
    const annualNetBudget = 600000;
    const grossThreshold = inverse1997TaxableGrossThreshold(annualNetBudget);
    const dailyThreshold = Math.floor(grossThreshold / 365);
    assert.ok(Math.ceil(2500 * 0.75) <= dailyThreshold);
    assert.ok(Math.ceil(3300 * 0.75) > dailyThreshold);
    assert.ok(taxable1997NetUpper(2500 * 0.75 * 365) <= annualNetBudget);
    assert.ok(taxable1997NetUpper(3300 * 0.75 * 365) > annualNetBudget);
});

// Phase 123: one sufficient daily ceiling, not an inferred award or grouping.
test('common daily ceiling respects separate annual valorisation rounding', () => {
    const rows = [
        { year: 1990, additionalDays: 83 },
        { year: 1991, additionalDays: 201 },
        { year: 1992, additionalDays: 53 },
    ];
    const value = (d) =>
        rows.reduce((s, r) => s + roundProduct(d * r.additionalDays, factorThousandths(r.year), 1000), 0);
    for (const budget of [0, 1, 1000, value(251), value(251) - 1, 7000000]) {
        const d = inverseDailyGrossThreshold(rows, budget);
        assert.ok(value(d) <= budget);
        assert.ok(value(d + 1) > budget);
    }
    for (const invalid of [
        [],
        [rows[0], rows[0]],
        [{ year: 1991, additionalDays: 366 }],
        [{ year: 1990, additionalDays: 0 }],
        [{ year: 1990, additionalDays: 1.5 }],
    ])
        assert.throws(() => inverseDailyGrossThreshold(invalid, 1000), RangeError);
    for (const invalid of [-1, 1.5, NaN]) assert.throws(() => inverseDailyGrossThreshold(rows, invalid), RangeError);
});
test('early unemployment daily threshold uses only the isolated unemployment family budget', () => {
    const rows = [
        benefitRow(1990, 'historicalUnemploymentBenefit', null, 70),
        benefitRow(1991, 'unemploymentAllowance', null, 200),
        benefitRow(1992, 'historicalUnemploymentBenefit', null, 60),
    ];
    const withChild = benefitUpperBoundReference([...rows, benefitRow(2024, 'gyes', 5000, 10)], base);
    const alone = benefitUpperBoundReference(rows, base);
    const threshold = withChild.earlyUnemploymentDailyThreshold;
    assert.deepEqual(threshold, alone.earlyUnemploymentDailyThreshold);
    assert.deepEqual(threshold.years, [1990, 1991, 1992]);
    const d = threshold.dailyGrossThreshold;
    const at = (x) =>
        benefitUpperBounds(
            base,
            rows.map((r) => ({ year: r.year, additionalDays: r.trace.days, grossUpper: x * r.trace.days })),
        ).all.status;
    assert.equal(at(d), 'cannot-improve');
    assert.equal(at(d + 1), 'inconclusive');
    assert.equal(withChild.all, null);
    assert.ok(withChild.annual.slice(0, 3).every((r) => r.grossUpper === null));
});
test('early unemployment common threshold withheld for mixed, known, non-early or ambiguous rows', () => {
    const row = benefitRow(1990, 'historicalUnemploymentBenefit', null, 70);
    const other = benefitRow(1991, 'unemploymentAllowance', null, 100);
    for (const alternative of [
        benefitRow(1991, 'unemploymentAllowance', 20000, 100),
        benefitRow(1993, 'unemploymentAllowance', null, 100),
        benefitRow(1991, 'historicalUnemploymentBenefit', null, 100, ['historicalUnemploymentBenefit', 'gyed']),
        { ...other, status: 'mixed-benefit-baseline', trace: { ...other.trace, wage: { regular: 10000 } } },
        { ...other, trace: { ...other.trace, gross: 10000 } },
    ]) {
        assert.equal(benefitUpperBoundReference([row, alternative], base).earlyUnemploymentDailyThreshold, null);
    }
    const withAnnual = {
        ...base,
        annual: [...base.annual, { year: 1990, days: 10, eligibleGross: 10000, valorised: 100000 }],
    };
    assert.equal(benefitUpperBoundReference([row, other], withAnnual).earlyUnemploymentDailyThreshold, null);
});

test('partial historical bases retain the unknown annual upper bound and consume family headroom', () => {
    const rows = [
        benefitRow(1990, 'historicalUnemploymentBenefit', null, 70),
        benefitRow(1991, 'unemploymentAllowance', null, 200),
        benefitRow(1992, 'unemploymentAllowance', null, 60),
    ];
    for (const row of rows)
        row.trace.financialCoverage = { recordDays: 0, baseDays: 0, contributionDays: 0, recordedContribution: null };
    Object.assign(rows[1].trace, {
        gross: 31000,
        financialCoverage: { recordDays: 150, baseDays: 140, contributionDays: 140, recordedContribution: 3100 },
    });
    const r = benefitUpperBoundReference(rows, base),
        c = r.financialCoverage[1],
        u = r.earlyUnemploymentRemainingThreshold;
    assert.equal(r.all, null);
    assert.equal(r.annual[1].grossUpper, null);
    assert.equal(c.missingDays, 60);
    assert.equal(c.remainingGrossThreshold, r.annual[1].grossThreshold - 31000);
    assert.equal(c.remainingDailyGrossThreshold, Math.floor(c.remainingGrossThreshold / 60));
    assert.equal(c.recordedContribution, 3100);
    assert.equal(u.missingDays, 190);
    const d = u.dailyGrossThreshold;
    const at = (x) =>
        benefitUpperBounds(
            base,
            r.financialCoverage.map((c) => ({
                year: c.year,
                additionalDays: c.days,
                grossUpper: c.knownGross + x * c.missingDays,
            })),
        ).all.status;
    assert.equal(at(d), 'cannot-improve');
    assert.equal(at(d + 1), 'inconclusive');
    assert.deepEqual(
        benefitUpperBoundReference([...rows, benefitRow(2024, 'gyes', 5000, 10)], base)
            .earlyUnemploymentRemainingThreshold,
        u,
    );
});
test('remaining ceiling uses one rounding per year and returns null if known gross exhausts budget', () => {
    const rows = [
        { year: 1990, missingDays: 2, knownGross: 1 },
        { year: 1991, missingDays: 3, knownGross: 2 },
    ];
    const value = (d) =>
        rows.reduce((s, r) => s + roundProduct(r.knownGross + d * r.missingDays, factorThousandths(r.year), 1000), 0);
    for (const budget of [value(0), value(1), value(123) - 1, value(123)]) {
        const d = inverseRemainingDailyGrossThreshold(rows, budget);
        assert.ok(value(d) <= budget);
        assert.ok(value(d + 1) > budget);
    }
    assert.equal(inverseRemainingDailyGrossThreshold(rows, value(0) - 1), null);
    assert.throws(() => inverseRemainingDailyGrossThreshold([{ ...rows[0], missingDays: 0 }], 1000), RangeError);
});

test('partial single missing childcare year consumes only its own family budget', () => {
    const row = benefitRow(1997, 'gyed', null, 365);
    Object.assign(row.trace, {
        gross: 41000,
        financialCoverage: { recordDays: 210, baseDays: 200, contributionDays: 200, recordedContribution: 2460 },
    });
    const known = benefitRow(2024, 'gyes', 5000, 10),
        other = benefitRow(2025, 'jobseekerAllowance', null, 10);
    const r = benefitUpperBoundReference([row, known, other], base),
        g = r.familyScenarios[1],
        t = g.grossSingleMissing;
    assert.equal(r.all, null);
    assert.equal(g.gross.all, null);
    assert.deepEqual(t.remaining, {
        knownGross: 41000,
        missingDays: 165,
        grossThreshold: t.grossThreshold - 41000,
        dailyGrossThreshold: Math.floor((t.grossThreshold - 41000) / 165),
    });
    const at = (x) =>
        benefitUpperBounds(base, [
            { year: 1997, grossUpper: 41000 + x, additionalDays: 365 },
            { year: 2024, grossUpper: 5000, additionalDays: 10 },
        ]).all.status;
    assert.equal(at(t.remaining.grossThreshold), 'cannot-improve');
    assert.equal(at(t.remaining.grossThreshold + 1), 'inconclusive');
    assert.equal(at(t.remaining.dailyGrossThreshold * 165), 'cannot-improve');
    assert.equal(at((t.remaining.dailyGrossThreshold + 1) * 165), 'inconclusive');
    assert.equal(r.annual[0].grossUpper, null);
    // Recorded contributions are not deducted, and the other family is irrelevant.
    row.trace.financialCoverage.recordedContribution = 4100;
    assert.deepEqual(
        benefitUpperBoundReference([row, known, benefitRow(2025, 'jobseekerAllowance', 2000, 10)], base)
            .familyScenarios[1].grossSingleMissing.remaining,
        t.remaining,
    );
});
test('partial family threshold distinguishes exhausted budget and absent coverage', () => {
    const row = benefitRow(1997, 'gyed', null, 365),
        known = benefitRow(2024, 'gyes', 5000, 10),
        other = benefitRow(2025, 'jobseekerAllowance', null, 10);
    const read = () => benefitUpperBoundReference([row, known, other], base).familyScenarios[1].grossSingleMissing;
    assert.equal(read().remaining, null);
    Object.assign(row.trace, {
        gross: read().grossThreshold + 1,
        financialCoverage: { recordDays: 200, baseDays: 200, contributionDays: 0, recordedContribution: null },
    });
    assert.equal(read().remaining.grossThreshold, null);
    assert.equal(read().remaining.dailyGrossThreshold, null);
    row.trace.gross = read().grossThreshold;
    assert.equal(read().remaining.grossThreshold, 0);
    assert.equal(read().remaining.dailyGrossThreshold, 0);
    row.trace.financialCoverage.baseDays = 365;
    assert.equal(read().remaining, null);
});
test('partial family threshold also follows the reconciled contribution-only bound', () => {
    const row = benefitRow(1997, 'gyed', null, 365),
        known = benefitRow(1999, 'gyes', 180000, 365),
        other = benefitRow(2025, 'jobseekerAllowance', null, 10);
    Object.assign(row.trace, {
        gross: 51000,
        financialCoverage: { recordDays: 210, baseDays: 200, contributionDays: 200, recordedContribution: 3060 },
    });
    const ref = { year: 1999, included: { eligibleGross: 180000, days: 365, afterContributions: 165600 } };
    const g = benefitUpperBoundReference([row, known, other], base, [ref]).familyScenarios[1];
    const t = g.contributionSingleMissing;
    assert.ok(t.remaining.grossThreshold > g.grossSingleMissing.remaining.grossThreshold);
    assert.equal(t.remaining.grossThreshold, t.grossThreshold - 51000);
    const at = (x) =>
        benefitUpperBounds(base, [
            { year: 1997, grossUpper: 51000 + x, additionalDays: 365 },
            { year: 1999, grossUpper: 180000, afterContributionsUpper: 165600, additionalDays: 365 },
        ]).all.status;
    assert.equal(at(t.remaining.grossThreshold), 'cannot-improve');
    assert.equal(at(t.remaining.grossThreshold + 1), 'inconclusive');
});

test('partial taxable GYED threshold uses the whole annual gross and one credit', () => {
    const row = benefitRow(1997, 'gyed', null, 365),
        known = benefitRow(1999, 'gyes', 180000, 365),
        other = benefitRow(2025, 'jobseekerAllowance', null, 10);
    Object.assign(row.trace, {
        gross: 51000,
        financialCoverage: { recordDays: 210, baseDays: 200, contributionDays: 200, recordedContribution: 3060 },
    });
    const ref = { year: 1999, included: { eligibleGross: 180000, days: 365, afterContributions: 165600 } };
    const g = benefitUpperBoundReference([row, known, other], base, [ref]).familyScenarios[1];
    for (const [b, t] of [
        [g.gross, g.grossSingleMissing],
        [g.contribution, g.contributionSingleMissing],
    ]) {
        const r = t.taxable1997Remaining;
        assert.deepEqual(r, {
            knownGross: 51000,
            missingDays: 165,
            grossThreshold: t.taxable1997GrossThreshold - 51000,
            dailyGrossThreshold: Math.floor((t.taxable1997GrossThreshold - 51000) / 165),
        });
        assert.ok(r.grossThreshold >= t.remaining.grossThreshold);
        const at = (x) => roundProduct(taxable1997NetUpper(r.knownGross + x), factorThousandths(1997), 1000);
        assert.ok(at(r.grossThreshold) <= b.unresolved.maxCombinedIncludedValorised);
        assert.ok(at(r.grossThreshold + 1) > b.unresolved.maxCombinedIncludedValorised);
    }
    assert.equal(g.gross.all, null);
    assert.equal(g.contribution.all, null);
});
test('partial taxable GYED threshold retains missing evidence and exhausted budget', () => {
    const row = benefitRow(1997, 'gyed', null, 365),
        known = benefitRow(2024, 'gyes', 5000, 10),
        other = benefitRow(2025, 'jobseekerAllowance', null, 10);
    const read = () => benefitUpperBoundReference([row, known, other], base).familyScenarios[1].grossSingleMissing;
    assert.equal(read().taxable1997Remaining, null);
    Object.assign(row.trace, {
        gross: read().taxable1997GrossThreshold + 1,
        financialCoverage: { recordDays: 200, baseDays: 200, contributionDays: 0, recordedContribution: null },
    });
    assert.equal(read().taxable1997Remaining.grossThreshold, null);
    assert.equal(read().taxable1997Remaining.dailyGrossThreshold, null);
    row.trace.gross = read().taxable1997GrossThreshold;
    assert.equal(read().taxable1997Remaining.grossThreshold, 0);
    assert.equal(read().taxable1997Remaining.dailyGrossThreshold, 0);
    row.trace.financialCoverage.baseDays = 365;
    assert.equal(read().taxable1997Remaining, null);
    row.trace.financialCoverage.baseDays = 200;
    row.trace.kinds = ['gyed', 'gyes'];
    assert.equal(read().taxable1997Remaining, undefined);
});

test('1991 conservative tax bound uses one annual credit and prorates the tax', () => {
    assert.equal(taxable1991NetUpper(55000, 365), 55000);
    assert.equal(taxable1991NetUpper(80000, 365), 80000);
    assert.equal(taxable1991NetUpper(90000, 365), 88800);
    assert.equal(taxable1991NetUpper(120000, 365), 113400);
    assert.equal(taxable1991NetUpper(120000, 100), 120000 - roundProduct(6600, 100, 365));
    for (const days of [0, 366, 1.5, NaN]) assert.throws(() => taxable1991NetUpper(90000, days), RangeError);
    for (const gross of [-1, 1.5, NaN, 1e12 + 1]) assert.throws(() => taxable1991NetUpper(gross, 365), RangeError);
});
test('conditional common threshold uses tax only in 1991 and respects the rounded family budget', () => {
    const rows = [
        { year: 1990, missingDays: 80, knownGross: 0 },
        { year: 1991, missingDays: 60, knownGross: 75000 },
        { year: 1992, missingDays: 90, knownGross: 0 },
    ];
    const value = (d) =>
        rows.reduce(
            (s, r) =>
                s +
                roundProduct(
                    r.year === 1991
                        ? taxable1991NetUpper(r.knownGross + d * r.missingDays, 364)
                        : r.knownGross + d * r.missingDays,
                    factorThousandths(r.year),
                    1000,
                ),
            0,
        );
    for (const budget of [value(0), value(1), value(500) - 1, value(500), value(1000)]) {
        const d = inverseRemainingDailyGrossThreshold(rows, budget, 364);
        assert.ok(value(d) <= budget);
        assert.ok(value(d + 1) > budget);
        const gross = inverseRemainingDailyGrossThreshold(rows, budget);
        if (gross !== null) assert.ok(d >= gross);
    }
    assert.equal(inverseRemainingDailyGrossThreshold(rows, value(0) - 1, 364), null);
    assert.throws(() => inverseRemainingDailyGrossThreshold(rows, 1000, 59), RangeError);
    assert.throws(() => inverseRemainingDailyGrossThreshold([rows[0]], 1000, 365), RangeError);
});
test('1991 tax sensitivity stays conditional and within the early unemployment partition', () => {
    const rows = [
        benefitRow(1990, 'historicalUnemploymentBenefit', null, 70),
        benefitRow(1991, 'unemploymentAllowance', null, 364),
        benefitRow(1992, 'unemploymentAllowance', null, 60),
    ];
    for (const row of rows)
        row.trace.financialCoverage = { recordDays: 0, baseDays: 0, contributionDays: 0, recordedContribution: null };
    Object.assign(rows[1].trace, {
        gross: 75000,
        financialCoverage: { recordDays: 300, baseDays: 300, contributionDays: 300, recordedContribution: 7500 },
    });
    const result = benefitUpperBoundReference(rows, base),
        t = result.earlyUnemploymentTaxThreshold;
    assert.ok(t);
    assert.ok(t.dailyGrossThreshold >= result.earlyUnemploymentRemainingThreshold.dailyGrossThreshold);
    assert.equal(result.all, null);
    assert.equal(result.annual[1].grossUpper, null);
    assert.deepEqual(
        t,
        benefitUpperBoundReference([...rows, benefitRow(2024, 'gyes', 5000, 10)], base).earlyUnemploymentTaxThreshold,
    );
    rows[1].trace.recordedContribution = 0;
    assert.deepEqual(t, benefitUpperBoundReference(rows, base).earlyUnemploymentTaxThreshold);
    rows[1].trace.kinds = ['unemploymentAllowance', 'gyed'];
    assert.equal(benefitUpperBoundReference(rows, base).earlyUnemploymentTaxThreshold, null);
});

test('1992 tax bound uses verified bands and leap-year annualisation with no annual credit', () => {
    for (const [gross, net] of [
        [100000, 100000],
        [200000, 175000],
        [500000, 370000],
        [600000, 430000],
    ])
        assert.equal(taxable1992NetUpper(gross, 366), net);
    assert.equal(taxable1992NetUpper(100000, 183), 87500);
    assert.equal(taxable1992NetUpper(25000, 91), 25000 - 34);
    for (const days of [0, 367, 1.5, NaN]) assert.throws(() => taxable1992NetUpper(100000, days), RangeError);
    for (const gross of [-1, 1.5, NaN, 1e12 + 1]) assert.throws(() => taxable1992NetUpper(gross, 366), RangeError);
});
test('1992 rounded net bound is monotone around all tax band boundaries for every day count', () => {
    for (let days = 1; days <= 366; days++)
        for (const band of [100000, 200000, 500000]) {
            const middle = Math.floor((band * days) / 366);
            for (let gross = middle - 3; gross <= middle + 3; gross++) {
                const a = taxable1992NetUpper(gross, days),
                    b = taxable1992NetUpper(gross + 1, days);
                assert.ok(b >= a && b <= a + 1);
            }
        }
    assert.ok(taxable1992NetUpper(1e12, 1) >= 5e11);
});
test('combined conditional 1991–1992 threshold respects exact adjacent rounded values', () => {
    const rows = [
        { year: 1990, missingDays: 80, knownGross: 0 },
        { year: 1991, missingDays: 60, knownGross: 75000 },
        { year: 1992, missingDays: 90, knownGross: 0 },
    ];
    const value = (d) =>
        rows.reduce((s, r) => {
            const g = r.knownGross + d * r.missingDays;
            return (
                s +
                roundProduct(
                    r.year === 1991 ? taxable1991NetUpper(g, 364) : r.year === 1992 ? taxable1992NetUpper(g, 90) : g,
                    factorThousandths(r.year),
                    1000,
                )
            );
        }, 0);
    for (const budget of [value(0), value(1), value(500) - 1, value(500), value(1000)]) {
        const d = inverseRemainingDailyGrossThreshold(rows, budget, 364, 90);
        assert.ok(value(d) <= budget);
        assert.ok(value(d + 1) > budget);
        const old = inverseRemainingDailyGrossThreshold(rows, budget, 364);
        if (old !== null) assert.ok(d >= old);
    }
    assert.equal(inverseRemainingDailyGrossThreshold(rows, value(0) - 1, 364, 90), null);
    assert.throws(() => inverseRemainingDailyGrossThreshold(rows, 1000, 364, 89), RangeError);
    assert.throws(() => inverseRemainingDailyGrossThreshold(rows.slice(0, 2), 1000, 364, 90), RangeError);
});
test('1992 tax sensitivity requires an isolated explicit allowance trace and does not change existing diagnostics', () => {
    const rows = [
        benefitRow(1990, 'historicalUnemploymentBenefit', null, 70),
        benefitRow(1991, 'unemploymentAllowance', null, 364),
        benefitRow(1992, 'unemploymentAllowance', null, 91),
    ];
    for (const row of rows)
        row.trace.financialCoverage = { recordDays: 0, baseDays: 0, contributionDays: 0, recordedContribution: null };
    Object.assign(rows[1].trace, {
        gross: 75000,
        financialCoverage: { recordDays: 300, baseDays: 300, contributionDays: 300, recordedContribution: 7500 },
    });
    const result = benefitUpperBoundReference(rows, base),
        t = result.earlyUnemploymentTax1992Threshold;
    assert.ok(t);
    assert.ok(t.dailyGrossThreshold >= result.earlyUnemploymentTaxThreshold.dailyGrossThreshold);
    assert.equal(result.all, null);
    assert.equal(result.annual[2].grossUpper, null);
    assert.deepEqual(
        t,
        benefitUpperBoundReference([...rows, benefitRow(2024, 'gyes', 5000, 10)], base)
            .earlyUnemploymentTax1992Threshold,
    );
    rows[2].trace.kind = 'historicalUnemploymentBenefit';
    rows[2].trace.kinds = ['historicalUnemploymentBenefit'];
    const unsupported = benefitUpperBoundReference(rows, base);
    assert.equal(unsupported.earlyUnemploymentTax1992Threshold, null);
    assert.deepEqual(unsupported.earlyUnemploymentTaxThreshold, result.earlyUnemploymentTaxThreshold);
});

test('a passing aggregate is not proof for every whole-year subset', () => {
    const b = { ...base, total: 4000000, days: 4000, actualDays: 4000, monthly: 30417 };
    const rows = [benefitRow(2024, 'gyes', 1000, 10), benefitRow(2025, 'gyes', 15000, 10)];
    const r = benefitUpperBoundReference(rows, b);
    assert.equal(r.all.status, 'cannot-improve');
    assert.equal(r.wholeYearSubsetStatus, 'inconclusive');
    rows[1].trace.gross = 10000;
    assert.equal(benefitUpperBoundReference(rows, b).wholeYearSubsetStatus, 'cannot-improve');
    rows[1].trace.reportedBaseIncomplete = true;
    assert.equal(benefitUpperBoundReference(rows, b).wholeYearSubsetStatus, 'inconclusive');
});
test('independent early unemployment thresholds use no other year headroom', () => {
    const rows = [
        benefitRow(1990, 'historicalUnemploymentBenefit', null, 70),
        benefitRow(1991, 'unemploymentAllowance', null, 364),
        benefitRow(1992, 'unemploymentAllowance', null, 91),
    ];
    for (const row of rows)
        row.trace.financialCoverage = { recordDays: 0, baseDays: 0, contributionDays: 0, recordedContribution: null };
    Object.assign(rows[1].trace, {
        gross: 31000,
        financialCoverage: { recordDays: 140, baseDays: 140, contributionDays: 140, recordedContribution: 3100 },
    });
    const r = benefitUpperBoundReference(rows, base);
    assert.equal(r.wholeYearSubsetStatus, 'inconclusive');
    assert.deepEqual(
        r.independentUnemploymentThresholds.map((t) => t.year),
        [1990, 1991, 1992],
    );
    for (const t of r.independentUnemploymentThresholds) {
        const c = r.financialCoverage.find((c) => c.year === t.year);
        const budget = (BigInt(base.total) * BigInt(c.days)) / BigInt(base.days);
        const net = (g) =>
            t.year === 1991 ? taxable1991NetUpper(g, c.days) : t.year === 1992 ? taxable1992NetUpper(g, c.days) : g;
        const value = (d, taxed) =>
            BigInt(
                roundProduct(
                    taxed ? net(c.knownGross + d * c.missingDays) : c.knownGross + d * c.missingDays,
                    factorThousandths(c.year),
                    1000,
                ),
            );
        for (const [d, taxed] of [
            [t.grossDailyThreshold, false],
            [t.taxableDailyThreshold, true],
        ]) {
            if (d === undefined) continue;
            if (d === null) {
                assert.ok(value(0, taxed) > budget);
                continue;
            }
            assert.ok(value(d, taxed) <= budget);
            assert.ok(value(d + 1, taxed) > budget);
        }
        assert.deepEqual(
            benefitUpperBoundReference([rows.find((row) => row.year === t.year)], base)
                .independentUnemploymentThresholds,
            [t],
        );
    }
    assert.equal(r.independentUnemploymentThresholds[0].taxableDailyThreshold, undefined);
    rows[2].trace.kind = 'historicalUnemploymentBenefit';
    assert.equal(
        benefitUpperBoundReference(rows, base).independentUnemploymentThresholds[2].taxableDailyThreshold,
        undefined,
    );
});
