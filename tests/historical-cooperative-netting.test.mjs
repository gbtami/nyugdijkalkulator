import test from 'node:test';
import assert from 'node:assert/strict';
import {
    historicalCooperativeTaxReference as ref,
    historicalCooperativeTaxPeriodComparison as compare,
} from '../dist/historical-cooperative-netting.js';
import { annualNotionalTax, netEarnings } from '../dist/net-earnings.js';
import {
    isolated1991CooperativeNettingDraft as draft,
    isolated1991CooperativeReferences as references,
} from '../dist/pdf/historical-cooperative-draft.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import {
    estimatePdfComparison,
    isolated1991CooperativeCareerReferences as careerReferences,
    prepareSimplifiedPdf,
} from '../dist/pdf/simplified-estimate.js';
import { coverageAudit, residualBlockerAudit, privateCooperativeSensitivity } from '../scripts/pdf-coverage-audit.mjs';
import { get, cooperativeCareer, year } from './pdf-estimate-fixtures.mjs';

import { pensionAmount } from '../dist/pension.js';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';

const base = {
    year: 1991,
    membershipDays: 365,
    recognisedDays: 365,
    divisorDays: 365,
    taxableAfterContributions: 180000,
    taxPeriodModel: 'thirty-day-proportional',
};
// Hand-derived synthetic checkpoints for the candidate 360-day reference.
// 1991: 177534 annualised; tax = 4200+5400+9000+8810.88;
// less 3000 credit, rescale 24411*365/360 = 24750 rounded.
test('1991 full-calendar-year reference keeps fractional tax months', () => {
    const result = ref(base);
    assert.deepEqual(result, {
        year: 1991,
        membershipDays: 365,
        recognisedDays: 365,
        divisorDays: 365,
        taxPeriodDays: 365,
        taxReferenceDays: 360,
        annualised: 177534,
        taxBase: 177534,
        taxBeforeCredit: 27411,
        credit: 3000,
        annualTax: 24411,
        tax: 24750,
        net: 155250,
        valorised: 5986751,
    });
    assert.equal(annualNotionalTax(1991, 365, 180000, 0).tax, 25200);
});
test('excluding divisor days does not change the service-based candidate tax period', () => {
    const a = ref(base),
        b = ref({ ...base, divisorDays: 335 });
    assert.deepEqual(b, { ...a, divisorDays: 335 });
});
test('180 recognised days are six candidate tax months, not the 160-day divisor', () => {
    const r = ref({ ...base, recognisedDays: 180, divisorDays: 160, taxableAfterContributions: 90000 });
    assert.equal(r.annualised, 180000);
    assert.equal(r.taxBeforeCredit, 28200);
    assert.equal(r.tax, 12600);
    assert.equal(r.net, 77400);
});
test('1992 leap year does not change the 360-day tax reference', () => {
    const r = ref({ ...base, year: 1992, membershipDays: 366, recognisedDays: 366, divisorDays: 366 });
    assert.equal(r.annualised, 177049);
    assert.equal(r.taxBeforeCredit, 19262);
    assert.equal(r.tax, 19583);
    assert.equal(r.net, 160417);
});
for (const y of [1988, 1989, 1990])
    test(`pre-1991 annual tax-base reduction ${y}`, () => {
        const r = ref({ ...base, year: y });
        assert.equal(r.annualised, 177534);
        assert.equal(r.taxBase, 165534);
        assert.equal(r.credit, 0);
    });
test('zero tax floor and zero income', () => {
    assert.equal(ref({ ...base, taxableAfterContributions: 1 }).tax, 0);
    assert.equal(ref({ ...base, taxableAfterContributions: 0 }).net, 0);
});
for (const [name, extra] of Object.entries({
    'earlier year': { year: 1987 },
    'later year': { year: 1993 },
    'fractional year': { year: 1991.5 },
    'unconfirmed model': { taxPeriodModel: undefined },
    'excess membership': { membershipDays: 366 },
    'zero membership': { membershipDays: 0 },
    'fractional membership': { membershipDays: 364.5 },
    'excess service': { recognisedDays: 366 },
    'zero service': { recognisedDays: 0 },
    'fractional service': { recognisedDays: 364.5 },
    'excess divisor': { divisorDays: 366 },
    'zero divisor': { divisorDays: 0 },
    'fractional divisor': { divisorDays: 364.5 },
    'negative money': { taxableAfterContributions: -1 },
    'fractional money': { taxableAfterContributions: 0.1 },
    'excess money': { taxableAfterContributions: 1e12 + 1 },
    'absent money': { taxableAfterContributions: null },
    'unsafe money': { taxableAfterContributions: NaN },
}))
    test(`reference rejects ${name}`, () => assert.throws(() => ref({ ...base, ...extra }), RangeError));

function layout(overrides = {}, iOverrides = {}) {
    const l = cooperativeCareer(
        1991,
        {
            regular: 200000,
            contributionBase: 0,
            paidPensionContribution: 20000,
            agriculturalCooperativeEvidence: true,
            ...overrides,
        },
        { tenHourWorkdays: 170, agriculturalCooperativeEvidence: true, ...iOverrides },
    );
    l.serviceStatements[0].start = l.insurance[0].start;
    const n = l.insurance.reduce((a, r) => a + r.recognisedDays, 0);
    l.serviceStatements[0].years = Math.floor(n / 365);
    l.serviceStatements[0].days = n % 365;
    return l;
}
const options = {
    assumedExcludedDays: 0,
    deductionModel: 'pension-and-worker-reference',
    assumeReportedRegularIsEntireTaxableEligibleGross: true,
};
test('isolated 1991 draft accounts for all monetary cells and distinguishes the two deduction models', () => {
    const r = get(layout()),
        a = draft(r, options),
        b = draft(r, { ...options, deductionModel: 'pension-only-reference' });
    assert.equal(a.status, 'research-only');
    assert.equal(a.divisorEvidence, 'assumed-not-established');
    assert.equal(a.incomeEvidence, 'assumed-taxable-eligible');
    assert.equal(a.gross, 200000);
    assert.equal(a.ledger.cells.length, 7);
    assert.equal(a.ledger.totals.regular, 200000);
    assert.equal(a.ledger.cells.find((c) => c.source.field === 'paidPensionContribution').role, 'corroborating');
    assert.equal(a.ledger.cells.find((c) => c.source.field === 'contributionBase').role, 'zero');
    assert.equal(a.deduction, 20400);
    assert.equal(a.netting.net, 154978);
    assert.equal(b.deduction, 20000);
    assert.equal(b.netting.net, 155250);
    assert.equal(a.scope.sources.length, 2);
});
test('draft requires explicit divisor hypothesis and preserves service independently', () => {
    const r = get(layout()),
        a = draft(r, options),
        b = draft(r, { ...options, assumedExcludedDays: 30 });
    assert.deepEqual(b.netting, { ...a.netting, divisorDays: 335 });
    assert.equal(b.assumedExcludedDays, 30);
    for (const days of [undefined, null, -1, 365, 1.5, NaN])
        assert.equal(draft(r, { ...options, assumedExcludedDays: days }), undefined);
    for (const d of [undefined, 'ordinary', null]) assert.equal(draft(r, { ...options, deductionModel: d }), undefined);
    assert.equal(draft(r, { ...options, assumeReportedRegularIsEntireTaxableEligibleGross: false }), undefined);
});
for (const [name, extra, iExtra] of [
    ['bonus', { bonus: 1 }, {}],
    ['profit share', { profitShare: 1 }, {}],
    ['exempt income', { exemptRegular: 1 }, {}],
    ['second base', { contributionBase: 200000 }, {}],
    ['missing paid contribution', { paidPensionContribution: null }, {}],
    ['wrong ratio', { paidPensionContribution: 19999 }, {}],
    ['invalid page', { page: 0 }, {}],
    ['conflicting subtype', { cooperativeSubtype: 'employment' }, {}],
    ['partial recognition', {}, { recognisedDays: 364 }],
    ['workday threshold', {}, { tenHourWorkdays: 149 }],
    ['unpaid days', { unpaidDays: 1 }, {}],
    ['mismatched span', { end: '1991-12-30' }, {}],
])
    test(`draft rejects ${name}`, () => assert.equal(draft(get(layout(extra, iExtra)), options), undefined));
test('research scope cannot enable preparation, modify evidence or expose monetary outputs through diagnostics', () => {
    const r = get(layout()),
        before = structuredClone(r),
        a = draft(r, options),
        audit = coverageAudit(r),
        res = residualBlockerAudit(r);
    const acceptance = { confirmations: [confirmPreparationAssumption(r, a.scope)] };
    assert.equal(annualProposalInventory(r, year(r, 1991)).all().length, 0);
    assert.equal(estimatePdfComparison(r, acceptance).status, 'unavailable');
    assert.equal(res.residualYears.find((y) => y.year === 1991).hypotheticalProposalKind, null);
    assert.doesNotMatch(JSON.stringify(res), /200000|154978|deductionRateTenths|assumedExcludedDays|taxPeriodDays/);
    assert.deepEqual(coverageAudit(r), audit);
    assert.deepEqual(r, before);
});

// Phase 356: historical R. 99(2) points to the ordinary partial-period
// calculation when R. 99(1) determines the divisor. The modern provision
// differs; comparing arithmetic does not establish which rule applies.
test('tax-period comparison retains both candidates without selecting a legal result', () => {
    const full = compare(base);
    assert.equal(full.status, 'research-only');
    assert.equal(full.divisorDiffersFromService, false);
    assert.equal(full.thirtyDayReference.net, 155250);
    assert.equal(full.ordinaryCalendarReference.net, 154800);
    assert.equal(Object.hasOwn(full, 'selected'), false);
    const partial = compare({ ...base, divisorDays: 335 });
    assert.equal(partial.divisorDiffersFromService, true);
    assert.equal(partial.thirtyDayReference.net, 155250);
    assert.equal(partial.ordinaryCalendarReference.annualised, 196119);
    assert.equal(partial.ordinaryCalendarReference.tax, 27863);
    assert.equal(partial.ordinaryCalendarReference.net, 152137);
});
test('1991 draft exposes a comparison without replacing its existing netting or authorizing a pension', () => {
    const r = get(layout()),
        a = draft(r, { ...options, assumedExcludedDays: 30 });
    assert.deepEqual(a.netting, a.taxPeriodComparison.thirtyDayReference);
    assert.equal(a.taxPeriodComparison.status, 'research-only');
    assert.equal(a.taxPeriodComparison.divisorDiffersFromService, true);
    assert.equal(
        estimatePdfComparison(r, { confirmations: [confirmPreparationAssumption(r, a.scope)] }).status,
        'unavailable',
    );
});
test('tax-period comparison preserves the existing strict research input boundary', () => {
    for (const input of [
        { ...base, year: 1993 },
        { ...base, divisorDays: 366 },
        { ...base, taxableAfterContributions: -1 },
    ])
        assert.throws(() => compare(input), RangeError);
});

// Phase 365: independent whole-career aggregation using frozen, synthetic
// annual references from the Phase 355–356 arithmetic.
const accept = (r, days) => ({ confirmations: [confirmPreparationAssumption(r, references(r, days).scope)] });
for (const [excluded, annual, expected] of [
    [
        0,
        {
            pensionOnly: { thirtyDay: 5986751, calendar: 5969398 },
            pensionAndWorker: { thirtyDay: 5976262, calendar: 5958909 },
        },
        {
            pensionOnly: { thirtyDay: 283815, calendar: 283785 },
            pensionAndWorker: { thirtyDay: 283795, calendar: 283765 },
            divisorDays: 7670,
        },
    ],
    [
        30,
        {
            pensionOnly: { thirtyDay: 5986751, calendar: 5866707 },
            pensionAndWorker: { thirtyDay: 5976262, calendar: 5856218 },
        },
        {
            pensionOnly: { thirtyDay: 284755, calendar: 284545 },
            pensionAndWorker: { thirtyDay: 284740, calendar: 284530 },
            divisorDays: 7640,
        },
    ],
])
    test(`four cooperative career references with ${excluded} hypothetical excluded days`, () => {
        const r = get(layout()),
            before = structuredClone(r),
            a = references(r, excluded),
            x = careerReferences(r, accept(r, excluded), excluded);
        assert.deepEqual(a.valorised, annual);
        assert.equal(x.status, 'research-only');
        const ordinary = Array.from({ length: 20 }, (_, i) => 2006 + i).map((year) =>
            netEarnings({ year, days: year % 4 === 0 ? 366 : 365, regular: 3600000, bonus: 0, exempt: 0 }),
        );
        const total = ordinary.reduce((n, a) => n + a.valorised, 0),
            days = ordinary.reduce((n, a) => n + a.days, 365 - excluded);
        const pension = (v) => pensionAmount(total + v, days, 7670, 'full', 0, 7670).final;
        const pair = (v) => ({ thirtyDay: pension(v.thirtyDay), calendar: pension(v.calendar) });
        assert.deepEqual(x.simplified, {
            pensionOnly: pair(annual.pensionOnly),
            pensionAndWorker: pair(annual.pensionAndWorker),
            divisorDays: days,
        });
        assert.deepEqual(x.simplified, expected);
        assert.deepEqual(x.detailed, x.simplified);
        assert.equal(x.recognisedServiceDays, 7670);
        assert.equal(x.amountServiceDays, 7670);
        assert.equal(x.divisorEvidence, 'assumed-not-established');
        assert.deepEqual(r, before);
        assert.equal(Object.hasOwn(x, 'selected'), false);
    });
test('scope is exact to the entire four-reference matrix, assumed days and review identity', () => {
    const r = get(layout()),
        a = accept(r, 0);
    for (const acceptance of [
        { confirmations: [] },
        structuredClone(a),
        accept(get(layout()), 0),
        { confirmations: [references(r, 0).scope] },
        { confirmations: [confirmPreparationAssumption(r, draft(r, options).scope)] },
    ])
        assert.equal(careerReferences(r, acceptance, 0), undefined);
    assert.equal(careerReferences(r, a, 30), undefined);
    assert.equal(careerReferences(r, a, -1), undefined);
    assert.equal(prepareSimplifiedPdf(r, a).status, 'unavailable');
    assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
    assert.throws(() => privateMakFill(r, a));
    assert.throws(() => privateModeComparison(r, a));
});
test('another unresolved year withholds the career but retains the isolated annual references', () => {
    const l = layout();
    l.earnings.find((e) => e.start === '2013-01-01').regular = null;
    const r = get(l);
    assert.ok(references(r, 0));
    assert.equal(careerReferences(r, accept(r, 0), 0), undefined);
    const p = privateCooperativeSensitivity(r);
    assert.equal(p.status, 'research-only');
    assert.equal(p.scenarios.length, 2);
    assert.ok(p.scenarios.every((s) => s.wholeCareer === null));
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
});
test('research diagnostics remain amount-free and private output never contains source identifiers or a prepared row', () => {
    const r = get(layout()),
        before = structuredClone(r),
        p = privateCooperativeSensitivity(r);
    const c = residualBlockerAudit(r).residualYears.find((y) => y.year === 1991).historicalCooperativeChecks;
    assert.equal(c.isolatedNettingReferencesAvailable, true);
    assert.doesNotMatch(JSON.stringify(c), /\d{4,}|"sources"|"row"|"trace"/);
    assert.equal(p.status, 'research-only');
    assert.equal(p.scenarios[0].wholeCareer.simplified.pensionOnly.thirtyDay, 283815);
    assert.doesNotMatch(JSON.stringify(p), /"sources"|"serial"|"page"|"gross"|"row"|"ledger"/);
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    assert.deepEqual(r, before);
});
test('unsupported source shape has no private annual or career output', () => {
    const r = get(layout({ bonus: 1 }));
    assert.deepEqual(privateCooperativeSensitivity(r), { status: 'unavailable' });
    assert.equal(
        residualBlockerAudit(r).residualYears.find((y) => y.year === 1991).historicalCooperativeChecks
            .isolatedNettingReferencesAvailable,
        false,
    );
});
test('authority service mismatch prevents a cooperative research result', () => {
    const l = layout();
    l.serviceStatements[0].days++;
    const r = get(l);
    const a = references(r, 0);
    if (a) assert.equal(careerReferences(r, accept(r, 0), 0), undefined);
    else assert.deepEqual(privateCooperativeSensitivity(r), { status: 'unavailable' });
});
