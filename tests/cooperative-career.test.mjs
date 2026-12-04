import { cooperativeConditionalProjection as project } from '../dist/pdf/cooperative-conditional-projection.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    get,
    career,
    wage,
    insurance,
    renderPreview,
    previewText,
    previewFind,
    PreviewElement,
} from './pdf-estimate-fixtures.mjs';
import {
    combinedCooperativeCareerScopes as scopes,
    combinedCooperativeCareerReferences as evaluate,
    estimatePdfComparison,
    prepareSimplifiedPdf,
} from '../dist/pdf/simplified-estimate.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import {
    privateCooperativeSensitivity,
    privateCooperativeProjection,
    coverageAudit,
    residualBlockerAudit,
    cooperativeCompatibilityAudit,
} from '../scripts/pdf-coverage-audit.mjs';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import { netEarnings } from '../dist/net-earnings.js';
import { pensionAmount } from '../dist/pension.js';
import {
    historicalCooperativeTaxReference,
    mixedEarlyCooperativeTaxReferences,
    cooperative1992TaxReferences,
    cooperative1993TaxReferences,
} from '../dist/historical-cooperative-netting.js';

// Independently invented four-year sequence plus ordinary control years.
function layout() {
    const l = career();
    const add = (y, serial, start, end, category, extra, iExtra = {}) => {
        const w = wage(y, { serial, start: `${y}-${start}`, end: `${y}-${end}`, category, ...extra });
        l.earnings.push(w);
        l.insurance.push(insurance(w, { category, ...iExtra }));
    };
    add(
        1990,
        90,
        '01-01',
        '06-30',
        'agricultural-cooperative',
        { regular: 120000, contributionBase: 120000, paidPensionContribution: 12000 },
        { tenHourWorkdays: 90 },
    );
    add(1990, 91, '07-01', '12-31', 'employee', { regular: 180000, bonus: 10000, exemptRegular: 5000 });
    add(
        1991,
        92,
        '01-01',
        '12-31',
        'agricultural-cooperative',
        { regular: 200000, paidPensionContribution: 20000 },
        { tenHourWorkdays: 150 },
    );
    add(
        1992,
        93,
        '01-01',
        '02-29',
        'agricultural-cooperative',
        { regular: 40000, paidPensionContribution: 4000 },
        { tenHourWorkdays: 26 },
    );
    add(1992, 94, '03-01', '12-31', 'agricultural-cooperative', {
        regular: 240000,
        contributionBase: 240000,
        paidPensionContribution: 14400,
    });
    add(
        1993,
        95,
        '01-01',
        '02-28',
        'mixed-insured',
        { regular: 100000, bonus: 10000, contributionBase: 110000, paidPensionContribution: 6600 },
        { category: 'agricultural-cooperative' },
    );
    add(
        1993,
        96,
        '03-01',
        '12-31',
        'mixed-insured',
        { regular: 200000, bonus: 20000, paidPensionContribution: 13200 },
        { category: 'employee' },
    );
    reconcile(l);
    return l;
}
function reconcile(l) {
    const n = l.insurance.reduce((a, r) => a + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { start: '1990-01-01', years: Math.floor(n / 365), days: n % 365 });
}
const empty = { confirmations: [] };
function accepted(r) {
    const s = scopes(r, empty);
    assert.ok(s, JSON.stringify(prepareSimplifiedPdf(r).blockers));
    return { confirmations: s.map((a) => confirmPreparationAssumption(r, a)) };
}

test('all four years, independent 1024 combinations and fixed recognised service', () => {
    const r = get(layout()),
        before = structuredClone(r),
        a = accepted(r),
        x = evaluate(r, a);
    assert.ok(x);
    assert.equal(x.combinationCount, 1024);
    assert.equal(x.evaluatedCount, 1024);
    assert.equal(x.coverageRejectedCount, 0);
    assert.deepEqual(x.annualOptions, [
        { year: 1990, excludedDays: [0, 30], count: 4 },
        { year: 1991, excludedDays: [0, 30], count: 8 },
        { year: 1992, excludedDays: [0, 30], count: 8 },
        { year: 1993, excludedDays: [0, 30], count: 4 },
    ]);
    assert.equal(x.recognisedServiceDays, 8766);
    assert.equal(x.amountServiceDays, 8766);
    assert.equal(x.minimumDivisorDays, 8646);
    assert.equal(x.maximumDivisorDays, 8766);
    // Independent Cartesian calculation with frozen isolated 1991 annual
    // references and direct numerical functions for the other three years.
    const ordinary = Array.from({ length: 20 }, (_, i) => 2006 + i).map((y) =>
        netEarnings({ year: y, regular: 3600000, bonus: 0, exempt: 0, days: y % 4 === 0 ? 366 : 365 }),
    );
    const total = ordinary.reduce((n, r) => n + r.valorised, 0),
        days = ordinary.reduce((n, r) => n + r.days, 0);
    const choices = [[], [], [], []];
    for (const e of [0, 30]) {
        const m = mixedEarlyCooperativeTaxReferences({
            year: 1990,
            cooperativeGross: 120000,
            cooperativeRecognisedDays: 181,
            cooperativeDivisorDays: 181 - e,
            ordinaryRegular: 180000,
            ordinaryBonus: 10000,
            ordinaryExempt: 5000,
            ordinaryDays: 184,
        });
        choices[0].push(...[m.mixedTaxPeriodReference, m.ordinaryCalendarReference].map((a) => [a.valorised, m.days]));
        choices[1].push(
            ...(e ? [5986751, 5866707, 5976262, 5856218] : [5986751, 5969398, 5976262, 5958909]).map((v) => [
                v,
                365 - e,
            ]),
        );
        const t = cooperative1992TaxReferences({
            preGross: 40000,
            postGross: 240000,
            membershipDays: 366,
            preDays: 60,
            postDays: 306,
            assumedExcludedDays: e,
        });
        choices[2].push(
            ...[t.pensionHealth, t.pensionHealthAndWorker]
                .flatMap((a) => [a.thirtyDayReference, a.ordinaryCalendarReference])
                .map((a) => [a.valorised, t.days]),
        );
        const j = cooperative1993TaxReferences({
            cooperativeRegular: 100000,
            cooperativeBonus: 10000,
            ordinaryRegular: 200000,
            ordinaryBonus: 20000,
            cooperativeDays: 59,
            ordinaryDays: 306,
            assumedExcludedDays: e,
        });
        choices[3].push(...[j.pensionHealth, j.pensionHealthAndWorker].map((a) => [a.valorised, j.days]));
    }
    const amounts = [];
    for (const a of choices[0])
        for (const b of choices[1])
            for (const c of choices[2])
                for (const d of choices[3]) {
                    const all = [a, b, c, d];
                    amounts.push(
                        pensionAmount(
                            total + all.reduce((n, r) => n + r[0], 0),
                            days + all.reduce((n, r) => n + r[1], 0),
                            8766,
                            'full',
                            0,
                            8766,
                        ).final,
                    );
                }
    assert.equal(x.simplified.minimum.monthlyPension, Math.min(...amounts));
    assert.equal(x.simplified.maximum.monthlyPension, Math.max(...amounts));
    assert.deepEqual(x.detailed, x.simplified);
    for (const w of [x.simplified.minimum, x.simplified.maximum]) {
        assert.equal(w.choices.length, 4);
        assert.equal(w.divisorDays, days + w.choices.reduce((n, c) => n + c.days, 0));
        assert.equal(
            w.monthlyPension,
            pensionAmount(total + w.choices.reduce((n, c) => n + c.valorised, 0), w.divisorDays, 8766, 'full', 0, 8766)
                .final,
        );
    }
    assert.equal(x.rangeKind, 'tested-hypotheses-not-legal-bounds');
    assert.deepEqual(r, before);
    assert.equal(Object.hasOwn(x, 'selected'), false);
});
test('all exact scopes required and active estimates remain blocked', () => {
    const r = get(layout()),
        a = accepted(r);
    assert.equal(a.confirmations.length, 8);
    for (const bad of [empty, structuredClone(a), { confirmations: a.confirmations.slice(1) }, accepted(get(layout()))])
        assert.equal(evaluate(r, bad), undefined);
    assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
    assert.equal(prepareSimplifiedPdf(r, a).status, 'unavailable');
    assert.throws(() => privateMakFill(r, a));
    assert.throws(() => privateModeComparison(r, a));
});
test('private output has combined range only, regular audit stays unchanged and amount-free', () => {
    const r = get(layout()),
        before = structuredClone(r),
        audit = coverageAudit(r),
        res = residualBlockerAudit(r),
        p = privateCooperativeSensitivity(r);
    assert.deepEqual(p.combinedWholeCareer, evaluate(r, accepted(r)));
    assert.ok(p.scenarios.every((s) => s.wholeCareer === null));
    assert.doesNotMatch(JSON.stringify(p), /"sources"|"serial"|"page"|"gross"|"row"|"ledger"/);
    assert.doesNotMatch(JSON.stringify(res), /combinedWholeCareer|monthlyPension|assumedExcludedDays/);
    assert.deepEqual(coverageAudit(r), audit);
    assert.deepEqual(r, before);
});
test('one unsupported cooperative year or another unrelated blocker prevents the combined result', () => {
    for (const serial of [93, 8]) {
        const l = layout();
        l.earnings.find((e) => e.serial === serial).regular = null;
        const r = get(l);
        assert.equal(scopes(r, empty), undefined);
        assert.equal(evaluate(r, empty), undefined);
        assert.equal(privateCooperativeSensitivity(r).combinedWholeCareer, null);
    }
});
test('short cooperative period may only admit zero exclusions', () => {
    const l = layout(),
        w = l.earnings.find((e) => e.serial === 95),
        i = l.insurance.find((e) => e.serial === 95);
    // March-only short cooperative period: move ordinary employment to April.
    Object.assign(w, {
        start: '1993-03-01',
        end: '1993-03-20',
        regular: 40000,
        bonus: null,
        contributionBase: 40000,
        paidPensionContribution: 2400,
    });
    Object.assign(i, { start: w.start, end: w.end, recognisedDays: 20 });
    const w2 = l.earnings.find((e) => e.serial === 96),
        i2 = l.insurance.find((e) => e.serial === 96);
    w2.start = '1993-04-01';
    i2.start = w2.start;
    i2.recognisedDays = 275;
    reconcile(l);
    const r = get(l),
        x = evaluate(r, accepted(r));
    assert.ok(x);
    assert.deepEqual(x.annualOptions.at(-1), { year: 1993, excludedDays: [0], count: 2 });
    assert.equal(x.combinationCount, 512);
});
test('authority service mismatch blocks combined calculation', () => {
    const l = layout();
    l.serviceStatements[0].days++;
    const r = get(l);
    assert.equal(scopes(r, empty), undefined);
    assert.equal(evaluate(r, empty), undefined);
});
test('unaffected detailed preparation still changes the whole-career reference', () => {
    const l = layout(),
        w = wage(1996, { serial: 97, category: 'primary-company-member', regular: null, contributionBase: 915000 });
    l.earnings.push(w);
    l.insurance.push(insurance(w, { category: w.category }));
    reconcile(l);
    const r = get(l),
        x = evaluate(r, accepted(r));
    assert.ok(x);
    assert.equal(x.combinationCount, 1024);
    assert.ok(x.detailed.minimum.monthlyPension > x.simplified.minimum.monthlyPension);
    assert.ok(x.detailed.maximum.monthlyPension > x.simplified.maximum.monthlyPension);
    assert.equal(x.detailed.minimum.divisorDays, x.simplified.minimum.divisorDays);
    assert.equal(x.recognisedServiceDays, 9132);
});
test('half-coverage boundary excludes insufficient divisor alternatives instead of supplementing', () => {
    const l = layout(),
        kept = new Set([1990, 1991, 1992, 1993, 2006, 2007, 2008, 2009]);
    l.earnings = l.earnings.filter((w) => kept.has(Number(w.start.slice(0, 4))));
    l.insurance = l.insurance.filter((w) => kept.has(Number(w.start.slice(0, 4))));
    for (const [index, y] of [1997, 1998, 1999, 2000, 2021, 2022, 2023, 2024].entries()) {
        const w = wage(y, {
            serial: 110 + index,
            category: 'conditional-benefit',
            benefitKind: 'gyes',
            regular: null,
            contributionBase: 120000,
        });
        l.earnings.push(w);
        l.insurance.push(insurance(w, { category: w.category, benefitKind: w.benefitKind }));
    }
    reconcile(l);
    const r = get(l),
        x = evaluate(r, accepted(r));
    assert.ok(x);
    assert.equal(x.combinationCount, 1024);
    assert.equal(x.evaluatedCount, 64);
    assert.equal(x.coverageRejectedCount, 960);
    assert.equal(x.minimumDivisorDays, x.maximumDivisorDays);
    assert.equal(x.deferredBenefitYears.length, 8);
    assert.equal(x.minimumDivisorDays, 2922);
    assert.deepEqual(
        x.researchSubsets.map((s) => [s.combinationCount, s.evaluatedCount, s.coverageRejectedCount]),
        [
            [64, 64, 0],
            [8, 8, 0],
            [64, 8, 56],
        ],
    );
});

test('compatibility audit reports all four annual models without private result data', () => {
    const r = get(layout()),
        before = structuredClone(r),
        coverage = coverageAudit(r),
        audit = cooperativeCompatibilityAudit(r);
    assert.deepEqual(Object.keys(audit), ['status', 'ordinaryCoverage', 'annual', 'combinedStatus']);
    assert.equal(audit.status, 'research-only');
    assert.equal(audit.combinedStatus, 'available');
    assert.deepEqual(audit.ordinaryCoverage, coverage);
    assert.deepEqual(
        audit.annual.map(({ year, zeroExclusionReferenceAvailable, thirtyExclusionReferenceAvailable }) => [
            year,
            zeroExclusionReferenceAvailable,
            thirtyExclusionReferenceAvailable,
        ]),
        [1990, 1991, 1992, 1993].map((year) => [year, true, true]),
    );
    for (const a of audit.annual)
        assert.deepEqual(Object.keys(a), [
            'year',
            'issues',
            'zeroExclusionReferenceAvailable',
            'thirtyExclusionReferenceAvailable',
            'cooperativeDivisorEvidence',
        ]);
    assert.doesNotMatch(
        JSON.stringify(audit),
        /monthlyPension|valorised|divisorDays|recognisedServiceDays|sources|serial|gross|assumptions|choices/,
    );
    assert.deepEqual(r, before);
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
});
test('compatibility identifies an unsupported annual model or unrelated blocker', () => {
    for (const serial of [93, 8]) {
        const l = layout();
        const w = l.earnings.find((e) => e.serial === serial);
        const year = Number(w.start.slice(0, 4));
        w.regular = null;
        const r = get(l),
            a = cooperativeCompatibilityAudit(r);
        assert.equal(a.combinedStatus, 'annual-reference-unavailable');
        assert.equal(a.annual.find((y) => y.year === year).zeroExclusionReferenceAvailable, false);
        assert.equal(a.annual.find((y) => y.year === 1991).zeroExclusionReferenceAvailable, true);
        assert.equal(privateCooperativeSensitivity(r).combinedWholeCareer, null);
    }
});
test('compatibility does not treat service mismatch as successful research', () => {
    const l = layout();
    l.serviceStatements[0].days++;
    const r = get(l),
        a = cooperativeCompatibilityAudit(r);
    assert.notEqual(a.combinedStatus, 'available');
    assert.ok(a.ordinaryCoverage.allExistingScenarios.blockers.length > 0);
    assert.equal(privateCooperativeSensitivity(r).combinedWholeCareer ?? null, null);
});
test('ordinary career without remaining blockers does not claim combined research availability', () => {
    const r = get(career()),
        a = cooperativeCompatibilityAudit(r);
    assert.deepEqual(a.annual, []);
    assert.equal(a.combinedStatus, 'fewer-than-two-blocked-years');
    assert.equal(a.ordinaryCoverage.allExistingScenarios.status, 'calculated');
});

test('aggregate JENYI adds three allocation hypotheses per divisor, without active preparation', () => {
    const l = layout(),
        w = l.earnings.find((e) => e.serial === 95);
    Object.assign(w, {
        end: '1993-12-31',
        regular: 330000,
        bonus: 0,
        contributionBase: 0,
        paidPensionContribution: 19800,
    });
    l.earnings = l.earnings.filter((e) => e.serial !== 96);
    l.insurance.find((i) => i.serial === 95).tenHourWorkdays = 40;
    const r = get(l),
        a = accepted(r),
        x = evaluate(r, a);
    assert.ok(x);
    assert.equal(x.combinationCount, 1536);
    assert.equal(x.evaluatedCount, 1536);
    assert.equal(x.coverageRejectedCount, 0);
    assert.deepEqual(x.annualOptions.at(-1), { year: 1993, excludedDays: [0, 30], count: 6 });
    assert.equal(x.recognisedServiceDays, 8766);
    assert.equal(x.minimumDivisorDays, 8646);
    assert.equal(x.maximumDivisorDays, 8766);
    assert.deepEqual(
        x.researchSubsets.map((s) => s.combinationCount),
        [96, 12, 96],
    );
    assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
    assert.equal(cooperativeCompatibilityAudit(r).combinedStatus, 'available');
    assert.deepEqual(privateCooperativeSensitivity(r).combinedWholeCareer, x);
});

test('research subsets separate deductions, tax period and pre-1993 stress without selecting a pension', () => {
    const r = get(layout()),
        x = evaluate(r, accepted(r));
    assert.ok(x);
    const subsets = x.researchSubsets;
    assert.deepEqual(
        subsets.map((s) => [s.kind, s.combinationCount, s.evaluatedCount, s.coverageRejectedCount]),
        [
            ['zeroExclusions', 64, 64, 0],
            ['specialPeriodZeroExclusions', 8, 8, 0],
            ['specialPeriodPre1993Stress', 64, 64, 0],
        ],
    );
    for (const [index, s] of subsets.entries())
        for (const mode of ['simplified', 'detailed']) {
            const a = s[mode],
                all = x[mode];
            assert.ok(a);
            assert.ok(a.minimum.monthlyPension >= all.minimum.monthlyPension);
            assert.ok(a.maximum.monthlyPension <= all.maximum.monthlyPension);
            for (const w of [a.minimum, a.maximum])
                for (const c of w.choices) {
                    if (index < 2 || c.year === 1993) assert.equal(c.assumedExcludedDays, 0);
                    if (index > 0 && c.year < 1993)
                        assert.ok(c.model === 'mixedTaxPeriod' || c.model.endsWith('/thirtyDay'));
                }
        }
    assert.equal(subsets[0].simplified.minimum.divisorDays, 8766);
    assert.equal(subsets[0].simplified.maximum.divisorDays, 8766);
    assert.ok(subsets[1].simplified.spread <= subsets[0].simplified.spread);
    assert.ok(subsets[1].simplified.spread <= subsets[2].simplified.spread);
    assert.equal(estimatePdfComparison(r, accepted(r)).status, 'unavailable');
});

test('monthly averaging comparison uses only pre-1993 cooperative service and zero exclusions', () => {
    const r = get(layout()),
        x = evaluate(r, accepted(r)),
        m = x.monthlyAveragingComparison;
    assert.equal(m.status, 'research-only');
    assert.equal(m.model, 'weighted-months-zero-cooperative-exclusions');
    assert.equal(m.specialDays, 181 + 365 + 366);
    assert.equal(m.evaluatedCount, 8);
    assert.deepEqual(m.simplified, m.detailed);
    // Recompute each paired difference from the independent ordinary and special
    // month lengths; rounding occurs only after the career monthly average.
    const ordinary = Array.from({ length: 20 }, (_, i) => 2006 + i).map((y) =>
        netEarnings({ year: y, regular: 3600000, bonus: 0, exempt: 0, days: y % 4 === 0 ? 366 : 365 }),
    );
    const ordinaryTotal = ordinary.reduce((n, r) => n + r.valorised, 0);
    const a = mixedEarlyCooperativeTaxReferences({
        year: 1990,
        cooperativeGross: 120000,
        cooperativeRecognisedDays: 181,
        cooperativeDivisorDays: 181,
        ordinaryRegular: 180000,
        ordinaryBonus: 10000,
        ordinaryExempt: 5000,
        ordinaryDays: 184,
    });
    const b = cooperative1992TaxReferences({
        preGross: 40000,
        postGross: 240000,
        membershipDays: 366,
        preDays: 60,
        postDays: 306,
        assumedExcludedDays: 0,
    });
    const c = cooperative1993TaxReferences({
        cooperativeRegular: 100000,
        cooperativeBonus: 10000,
        ordinaryRegular: 200000,
        ordinaryBonus: 20000,
        cooperativeDays: 59,
        ordinaryDays: 306,
        assumedExcludedDays: 0,
    });
    const pairs = [];
    for (const v of [
        historicalCooperativeTaxReference({
            year: 1991,
            membershipDays: 365,
            recognisedDays: 365,
            divisorDays: 365,
            taxableAfterContributions: 180000,
            taxPeriodModel: 'thirty-day-proportional',
        }).valorised,
        historicalCooperativeTaxReference({
            year: 1991,
            membershipDays: 365,
            recognisedDays: 365,
            divisorDays: 365,
            taxableAfterContributions: 179600,
            taxPeriodModel: 'thirty-day-proportional',
        }).valorised,
    ])
        for (const w of [
            b.pensionHealth.thirtyDayReference.valorised,
            b.pensionHealthAndWorker.thirtyDayReference.valorised,
        ])
            for (const z of [c.pensionHealth.valorised, c.pensionHealthAndWorker.valorised]) {
                const total = ordinaryTotal + a.mixedTaxPeriodReference.valorised + v + w + z;
                const calendarMonthly = Math.round(total / ((8766 * 12) / 365));
                const weightedMonthly = Math.round(total / (((8766 - 912) * 12) / 365 + 912 / 30));
                pairs.push({ calendarMonthly, weightedMonthly, difference: weightedMonthly - calendarMonthly });
            }
    assert.equal(m.simplified.minimumDifference.difference, Math.min(...pairs.map((p) => p.difference)));
    assert.equal(m.simplified.maximumDifference.difference, Math.max(...pairs.map((p) => p.difference)));
    assert.ok(pairs.some((p) => JSON.stringify(p) === JSON.stringify(m.simplified.minimumDifference)));
    assert.ok(pairs.some((p) => JSON.stringify(p) === JSON.stringify(m.simplified.maximumDifference)));
    assert.equal(estimatePdfComparison(r, accepted(r)).status, 'unavailable');
});

test('conditional projection exposes only special-period zero-exclusion endpoints and qualifications', () => {
    const r = get(layout()),
        a = accepted(r),
        before = structuredClone(r),
        x = evaluate(r, a),
        p = project(r, a);
    assert.ok(p);
    assert.equal(p.status, 'conditional-research-projection');
    assert.equal(p.ordinaryEstimateStatus, 'withheld');
    assert.equal(p.rangeKind, 'tested-hypotheses-not-legal-bounds');
    assert.deepEqual(p.cooperativeYears, [1990, 1991, 1992, 1993]);
    assert.equal(p.assumptions.excludedCooperativeDays, 0);
    assert.equal(p.assumptions.divisorEvidence, 'not-established');
    assert.equal(p.assumptions.finalMonthlyConversion, '365/12');
    assert.equal(p.combinationCount, 8);
    assert.equal(p.evaluatedCount, 8);
    const subset = x.researchSubsets.find((s) => s.kind === 'specialPeriodZeroExclusions');
    for (const mode of ['simplified', 'detailed']) {
        assert.equal(p[mode].spread, subset[mode].spread);
        for (const [key, original] of [
            ['lowestTested', 'minimum'],
            ['highestTested', 'maximum'],
        ]) {
            assert.deepEqual(p[mode][key], {
                monthlyPension: subset[mode][original].monthlyPension,
                hypotheses: subset[mode][original].choices.map(({ year, model }) => ({ year, model })),
            });
        }
    }
    assert.deepEqual(p.assumptions.otherPreparationAssumptions, x.assumptions);
    for (const key of [
        'history',
        'earlierHistory',
        'uncoveredAfterStatementDays',
        'missingEarningsYears',
        'deferredBenefitYears',
        'benefitContinuityYears',
        'incompleteBenefitYears',
        'benefitEfo',
    ])
        assert.deepEqual(p.qualifications[key], x[key]);
    assert.deepEqual(privateCooperativeProjection(r), { ...p, acceptance: 'local-hypothetical-research-only' });
    assert.doesNotMatch(
        JSON.stringify(p),
        /"sources"|"serial"|"page"|"valorised"|"gross"|"divisorDays"|"selected"|"weightedMonthly"/,
    );
    assert.deepEqual(r, before);
    assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
    assert.throws(() => privateMakFill(r, a));
    assert.throws(() => privateModeComparison(r, a));
});
test('projection requires issued exact research scopes and refuses unsupported careers', () => {
    const r = get(layout()),
        a = accepted(r);
    for (const bad of [empty, structuredClone(a), { confirmations: a.confirmations.slice(1) }, accepted(get(layout()))])
        assert.equal(project(r, bad), undefined);
    for (const serial of [93, 8]) {
        const l = layout();
        l.earnings.find((e) => e.serial === serial).regular = null;
        assert.deepEqual(privateCooperativeProjection(get(l)), { status: 'unavailable' });
    }
    assert.deepEqual(privateCooperativeProjection(get(career())), { status: 'unavailable' });
    const l = layout();
    l.serviceStatements[0].days++;
    assert.deepEqual(privateCooperativeProjection(get(l)), { status: 'unavailable' });
});
test('conditional projection preserves separate modes and does not change ordinary diagnostics', () => {
    const l = layout(),
        w = wage(1996, { serial: 97, category: 'primary-company-member', regular: null, contributionBase: 915000 });
    l.earnings.push(w);
    l.insurance.push(insurance(w, { category: w.category }));
    reconcile(l);
    const r = get(l),
        coverage = coverageAudit(r),
        compatibility = cooperativeCompatibilityAudit(r),
        sensitivity = privateCooperativeSensitivity(r),
        p = privateCooperativeProjection(r);
    assert.equal(p.status, 'conditional-research-projection');
    assert.ok(p.detailed.lowestTested.monthlyPension > p.simplified.lowestTested.monthlyPension);
    assert.deepEqual(coverageAudit(r), coverage);
    assert.deepEqual(cooperativeCompatibilityAudit(r), compatibility);
    assert.deepEqual(privateCooperativeSensitivity(r), sensitivity);
});

test('phase 379 offer hides research amounts until explicit acceptance, shows endpoints and resets', async () => {
    const r = get(layout()),
        before = structuredClone(r),
        p = project(r, accepted(r)),
        view = await renderPreview(r);
    const offer = previewFind(view, (n) => n.className === 'pdf-cooperative-research-offer');
    assert.ok(offer);
    assert.match(previewText(offer), /nulla kizárt osztónapot/);
    assert.match(previewText(offer), /nem jogi alsó és felső határ/);
    assert.match(previewText(offer), /30 kizárt napot/);
    assert.match(previewText(offer), /10,2%/);
    assert.doesNotMatch(previewText(offer), /Ft\/hó/);
    assert.equal(
        previewFind(view, (n) => n.className === 'pdf-cooperative-research-result'),
        undefined,
    );
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        previewFind(offer, (n) => n.tag === 'button').click();
        const next = view.replacement;
        const result = previewFind(next, (n) => n.className === 'pdf-cooperative-research-result');
        assert.ok(result);
        assert.match(previewText(result), /nem teljes nyugdíjbecslés/);
        assert.match(previewText(result), /8 tesztelt változat/);
        for (const mode of ['simplified', 'detailed'])
            for (const amount of [
                p[mode].lowestTested.monthlyPension,
                p[mode].highestTested.monthlyPension,
                p[mode].spread,
            ])
                assert.ok(previewText(result).replace(/\s/g, '').includes(`${amount}Ft/hó`));
        assert.equal(
            previewFind(next, (n) => n.className === 'pdf-estimate-comparison'),
            undefined,
        );
        assert.equal(
            previewFind(next, (n) => n.className === 'pdf-recent-employment'),
            undefined,
        );
        assert.equal(
            previewFind(next, (n) => n.className === 'pdf-cooperative-research-offer'),
            undefined,
        );
        previewFind(next, (n) => n.tag === 'button' && n.textContent.includes('Vissza az automatikus')).click();
        assert.equal(previewText(next.replacement), previewText(view));
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
    assert.deepEqual(r, before);
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
});
test('phase 379 no result with missing or foreign scope, no offer for unsupported careers', async () => {
    const r = get(layout()),
        a = accepted(r);
    for (const c of [
        [],
        a.confirmations.slice(1),
        structuredClone(a.confirmations),
        accepted(get(layout())).confirmations,
    ])
        assert.equal(
            previewFind(await renderPreview(r, c), (n) => n.className === 'pdf-cooperative-research-result'),
            undefined,
        );
    for (const mutate of [
        (l) => l.serviceStatements[0].days++,
        (l) => (l.earnings.find((e) => e.serial === 93).regular = null),
        (l) => l.issues.push({ page: 1, code: 'unanchored-cell' }),
    ]) {
        const l = layout();
        mutate(l);
        const view = await renderPreview(get(l));
        assert.equal(
            previewFind(view, (n) => n.className === 'pdf-cooperative-research-offer'),
            undefined,
        );
        assert.equal(
            previewFind(view, (n) => n.className === 'pdf-cooperative-research-result'),
            undefined,
        );
    }
});
test('phase 379 offer and result preserve other-year missing earnings and explicit consent', async () => {
    const l = layout();
    l.insurance.push(insurance(wage(1996, { serial: 999, start: '1996-01-01', end: '1996-01-31' })));
    reconcile(l);
    const r = get(l),
        view = await renderPreview(r),
        offer = previewFind(view, (n) => n.className === 'pdf-cooperative-research-offer');
    assert.ok(offer);
    assert.match(previewText(offer), /Hiányos kereseti adatok \(1996\)/);
    assert.match(previewText(offer), /A hiányzó kereset nem nulla/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        previewFind(offer, (n) => n.tag === 'button').click();
        const result = previewFind(view.replacement, (n) => n.className === 'pdf-cooperative-research-result');
        assert.ok(result);
        assert.match(previewText(result), /Hiányos kereseti adatok \(1996\)/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('phase 388 result-first cooperative comparison displays both tested endpoints in both modes', async () => {
    const { renderResultFirst, visiblePreviewNodes } = await import('./pdf-estimate-fixtures.mjs');
    const r = get(layout()),
        before = structuredClone(r),
        expected = project(r, accepted(r)),
        view = await renderResultFirst(r),
        visible = visiblePreviewNodes(view);
    const amounts = visible
        .filter((n) => n.className === 'amount')
        .map((n) => Number(n.textContent.replace(/\s|Ft\/hó/g, '')));
    assert.deepEqual(amounts, [
        expected.simplified.lowestTested.monthlyPension,
        expected.simplified.highestTested.monthlyPension,
        expected.detailed.lowestTested.monthlyPension,
        expected.detailed.highestTested.monthlyPension,
    ]);
    assert.ok(!visible.some((n) => n.tag === 'button' || n.className === 'pdf-blocked-heading'));
    assert.match(visible.map((n) => n.textContent).join(' '), /nulla kizárt osztónapot feltételezünk/);
    assert.match(visible.map((n) => n.textContent).join(' '), /nem jogi alsó és felső határok/);
    assert.ok(!previewFind(view, (n) => n.className === 'pdf-recent-employment'));
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
    assert.deepEqual(r, before);
    const bad = layout();
    bad.issues.push({ page: 1, code: 'unanchored-cell' });
    assert.ok(!previewFind(await renderResultFirst(get(bad)), (n) => n.className === 'amount'));
});
