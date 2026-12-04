import test from 'node:test';
import assert from 'node:assert/strict';
import { benefitOnlyHistory, benefitInsurance, oldBenefit, wage, insurance, get } from './pdf-estimate-fixtures.mjs';
import { historicalBenefitResidualChecks } from '../dist/pdf/historical-benefit-probe.js';
import { coverageAudit, residualBlockerAudit } from '../scripts/pdf-coverage-audit.mjs';

// Invented dates, money and source references; not a reconstruction of a PDF.
function layout(y = 1997, label = 'unemploymentAllowance') {
    const b = oldBenefit(y, label, {
        start: `${y}-01-01`,
        end: `${y}-04-30`,
        contributionBase: 35000,
        paidPensionContribution: 2100,
    });
    const w1 = wage(y, { serial: 102, start: `${y}-05-01`, end: `${y}-07-31`, regular: 90000, bonus: 10000 });
    const w2 = wage(y, { serial: 103, start: `${y}-08-01`, end: `${y}-12-31`, regular: 140000 });
    return benefitOnlyHistory([benefitInsurance(b), insurance(w1), insurance(w2)], [b, w1, w2]);
}
function examine(l, y = 1997) {
    return historicalBenefitResidualChecks(get(l), y);
}
const ordinary = { status: 'compared', withinDailyAggregate: true };
for (const y of [1994, 1995, 1996, 1997])
    test(`disjoint historical benefit wage diagnostic ${y}`, () => {
        const r = get(layout(y)),
            before = structuredClone(r),
            check = historicalBenefitResidualChecks(r, y);
        assert.deepEqual(check, {
            status: 'compared',
            allRowsOwned: true,
            wageChecks: [ordinary, ordinary],
            benefitChecks: [
                {
                    insuranceLabel: 'explicit-allowance',
                    earningsLabel: 'explicit-allowance',
                    financialCoverage: 'complete',
                    baseOnlyFields: true,
                    positiveBase: true,
                },
            ],
        });
        const { residualYears, ...summary } = residualBlockerAudit(r);
        assert.deepEqual(summary, coverageAudit(r));
        assert.equal(summary.automatic.status, 'unavailable');
        assert.equal(summary.allExistingScenarios.status, 'calculated');
        assert.equal(summary.newlyPreparedYearCount, 1);
        assert.deepEqual(residualYears, []);
        assert.deepEqual(r, before);
        assert.doesNotMatch(JSON.stringify(check), /\d|"page"|"serial"|"sources"|"trace"|"row"/);
    });
test('broad insurance label and unidentified earnings subtype stay distinct', () => {
    const l = layout(1997, 'historicalUnemploymentBenefit');
    delete l.earnings[0].benefitKind;
    const c = examine(l);
    assert.deepEqual(c.benefitChecks, [
        {
            insuranceLabel: 'broad',
            earningsLabel: 'unidentified',
            financialCoverage: 'complete',
            baseOnlyFields: true,
            positiveBase: true,
        },
    ]);
    assert.deepEqual(c.wageChecks, [ordinary, ordinary]);
});
test('cross-year benefit insurance clipped, not prorated financially', () => {
    const l = layout();
    const i = l.insurance[0];
    i.start = '1996-12-01';
    i.recognisedDays += 31;
    const s = l.serviceStatements[0];
    s.start = i.start;
    const total = s.years * 365 + s.days + 31;
    s.years = Math.floor(total / 365);
    s.days = total % 365;
    assert.equal(examine(l).benefitChecks[0].financialCoverage, 'complete');
});
test('JENYI remuneration is not ordinary wages by interval matching', () => {
    const l = layout(1996);
    l.earnings[1].category = 'mixed-insured';
    assert.deepEqual(examine(l, 1996).wageChecks, [{ status: 'legacy-mapping-required' }, ordinary]);
});
for (const [name, mutate, expected] of [
    ['partial financial interval', (l) => (l.earnings[0].end = '1997-04-29'), { financialCoverage: 'partial' }],
    [
        'missing financial record',
        (l) => l.earnings.splice(0, 1),
        { financialCoverage: 'absent', earningsLabel: 'absent', positiveBase: false },
    ],
    ['explicit zero base', (l) => (l.earnings[0].contributionBase = 0), { positiveBase: false }],
    ['blank base', (l) => (l.earnings[0].contributionBase = null), { positiveBase: false }],
    ['other benefit subtype', (l) => (l.earnings[0].benefitKind = 'gyes'), { earningsLabel: 'conflicting' }],
    ['regular amount on benefit', (l) => (l.earnings[0].regular = 12345), { baseOnlyFields: false }],
])
    test(`benefit evidence: ${name}`, () => {
        const l = layout();
        mutate(l);
        const c = examine(l);
        assert.equal(c.status, 'compared');
        for (const [k, v] of Object.entries(expected)) assert.equal(c.benefitChecks[0][k], v);
    });
test('wage ceiling includes bonus, tested per disjoint owner', () => {
    const l = layout();
    const w = l.earnings[1];
    w.regular = 3300 * 92;
    w.bonus = 0;
    assert.deepEqual(examine(l).wageChecks[0], ordinary);
    w.bonus = 1;
    assert.deepEqual(examine(l).wageChecks[0], { status: 'compared', withinDailyAggregate: false });
});
test('wage field and coverage failures are independent', () => {
    const l = layout();
    l.earnings[1].contributionBase = 10;
    assert.equal(examine(l).wageChecks[0].status, 'fields-unresolved');
    l.earnings[1].start = '1997-05-02';
    assert.equal(examine(l).wageChecks[0].status, 'coverage-unresolved');
});
test('overlap, invalid dates and negative amounts cannot qualify', () => {
    const l = layout();
    l.earnings[0].end = '1997-05-01';
    assert.equal(examine(l).status, 'interval-unresolved');
    const invalid = layout();
    invalid.earnings[0].paidPensionContribution = -1;
    assert.equal(examine(invalid).status, 'source-unresolved');
    const date = layout();
    date.earnings[0].start = '1997-02-30';
    assert.equal(examine(date).status, 'source-unresolved');
});
test('structural extraction failure suppresses the diagnostic', () => {
    const l = layout();
    l.issues.push({ page: 1, code: 'unanchored-cell' });
    assert.equal(examine(l), undefined);
});
test('a benefit payment inside ordinary insurance is not an owned benefit record', () => {
    const l = layout();
    const b = l.earnings[0];
    b.start = '1997-08-01';
    b.end = '1997-08-31';
    l.earnings.splice(2, 1);
    const c = examine(l);
    assert.equal(c.status, 'compared');
    assert.equal(c.allRowsOwned, false);
    assert.equal(c.benefitChecks[0].financialCoverage, 'absent');
    assert.equal(c.wageChecks[1].status, 'coverage-unresolved');
});
test('two disjoint benefit rows may cover one insurance interval', () => {
    const l = layout();
    const b = l.earnings[0];
    b.end = '1997-02-28';
    l.earnings.push({ ...b, serial: 104, start: '1997-03-01', end: '1997-04-30' });
    assert.equal(examine(l).benefitChecks[0].financialCoverage, 'complete');
});
test('invalid source reference is not accepted by diagnostic ownership screen', () => {
    const l = layout();
    l.earnings[0].page = 0;
    assert.equal(examine(l).status, 'review-unresolved');
});
test('the diagnostic is not offered for unrelated years', () => {
    const r = get(layout());
    assert.equal(historicalBenefitResidualChecks(r, 1993), undefined);
    assert.equal(historicalBenefitResidualChecks(r, 1998), undefined);
});

test('combined payment label is explicit but not a specific allowance', () => {
    const l = layout(1997, 'historicalUnemploymentBenefit');
    l.earnings[0].benefitKind = 'unemploymentAllowanceOrEarningsReplacement';
    assert.deepEqual(examine(l).benefitChecks, [
        {
            insuranceLabel: 'broad',
            earningsLabel: 'explicit-allowance-or-replacement',
            financialCoverage: 'complete',
            baseOnlyFields: true,
            positiveBase: true,
        },
    ]);
});
