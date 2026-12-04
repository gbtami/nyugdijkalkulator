import test from 'node:test';
import assert from 'node:assert/strict';
import { mixed2010UnexplainedCareer, get } from './pdf-estimate-fixtures.mjs';
import { coverageAudit, residualBlockerAudit } from '../scripts/pdf-coverage-audit.mjs';
import { otherWork2010ResidualChecks } from '../dist/pdf/other-work-probe.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';

// Independently invented inputs from the existing Phase 174 fixture.
function make(paid, change = () => {}) {
    const layout = mixed2010UnexplainedCareer();
    const row = layout.earnings.find((e) => e.category === 'other-work');
    row.paidPensionContribution = paid;
    change(layout, row);
    return get(layout);
}
const cases = [
    [18999, 'below', true, false, false, false],
    [19001, 'above', true, false, false, false],
    [3000, 'below', false, true, false, false],
    [16000, 'below', false, false, true, false],
    [1, 'below', false, false, false, false],
];
for (const [paid, direction, near, state, fee, split] of cases)
    test(`2010 residual reference screen: ${paid}`, () => {
        const review = make(paid),
            before = structuredClone(review),
            automatic = blockedYearProbe(review);
        const { residualYears, ...summary } = residualBlockerAudit(review);
        assert.deepEqual(summary, coverageAudit(review));
        assert.equal(summary.allExistingScenarios.status, 'unavailable');
        assert.equal(residualYears.length, 1);
        const year = residualYears[0];
        assert.equal(year.hypotheticalProposalKind, null);
        assert.equal(year.composedMandateCheck, 'mandate-contribution-unresolved');
        assert.deepEqual(year.otherWork2010Checks, {
            references: [
                {
                    interval: 'before-november',
                    status: 'compared',
                    standardMatch: false,
                    relativeToStandard: direction,
                    oneForintFromStandard: near,
                    historicalStateComponentMatch: state,
                    historicalFundFeeMatch: fee,
                    separatelyRoundedComponentsMatch: split,
                    followingYearStandardMatch: false,
                    relativeToFollowingYearStandard: 'below',
                },
            ],
            wageAbsenceGroup: 'available',
            unexplainedRecognitionDeficit: true,
            reducedWindowWithinLimit: [true],
            annualAggregateWithinLimit: true,
        });
        assert.equal(
            annualProposalInventory(
                review,
                review.years.find((y) => y.year === 2010),
            ).get('mandate'),
            undefined,
        );
        assert.deepEqual(blockedYearProbe(review), automatic);
        assert.deepEqual(review, before);
        const json = JSON.stringify(year.otherWork2010Checks);
        assert.doesNotMatch(json, /\d|"page"|"serial"|"sources"|"trace"|"row"/);
    });
test('standard contribution remains available and disappears from residual reports', () => {
    const review = make(19000),
        checks = otherWork2010ResidualChecks(review, 2010);
    assert.equal(checks.references[0].standardMatch, true);
    assert.equal(residualBlockerAudit(review).allExistingScenarios.status, 'calculated');
    assert.deepEqual(residualBlockerAudit(review).residualYears, []);
    assert.equal(otherWork2010ResidualChecks(review, 2011), undefined);
});
test('separately rounded components can differ from combined rounding without authorizing the regime', () => {
    const review = make(191, (l, r) => {
        r.contributionBase = 2006;
    });
    // 9.5% rounds to 191; 1.5% + 8% rounds separately to 30 + 160 = 190.
    const alt = make(190, (l, r) => {
        r.contributionBase = 2006;
    });
    assert.equal(otherWork2010ResidualChecks(review, 2010).references[0].standardMatch, true);
    const ref = otherWork2010ResidualChecks(alt, 2010).references[0];
    assert.equal(ref.standardMatch, false);
    assert.equal(ref.separatelyRoundedComponentsMatch, true);
    assert.equal(residualBlockerAudit(alt).allExistingScenarios.status, 'unavailable');
});
for (const [start, end, interval] of [
    ['2010-10-31', '2010-10-31', 'before-november'],
    ['2010-10-31', '2010-11-01', 'crosses-november'],
    ['2010-11-01', '2010-12-31', 'november-onward'],
])
    test(`reference source geometry: ${interval}`, () => {
        const review = make(3000, (l, r) => Object.assign(r, { start, end }));
        const ref = otherWork2010ResidualChecks(review, 2010).references[0];
        assert.equal(ref.interval, interval);
        assert.equal(ref.historicalStateComponentMatch, true);
        assert.equal(residualBlockerAudit(review).allExistingScenarios.status, 'unavailable');
    });
for (const paid of [null, 0, -1, 1.5, Number.MAX_SAFE_INTEGER])
    test(`invalid or absent positive contribution: ${paid}`, () => {
        const review = make(paid);
        assert.deepEqual(otherWork2010ResidualChecks(review, 2010).references, [
            { interval: 'before-november', status: 'missing-or-invalid-positive-fields' },
        ]);
    });
test('independent wage and absence screen can itself fail', () => {
    const review = make(1, (l) => {
        l.earnings.find((e) => e.category === 'unpaid').unpaidDays = 9;
    });
    const checks = otherWork2010ResidualChecks(review, 2010);
    assert.equal(checks.wageAbsenceGroup, 'unresolved');
    assert.equal(checks.reducedWindowWithinLimit, undefined);
    assert.equal(checks.annualAggregateWithinLimit, undefined);
});
test('independent reduced-window and annual ceiling checks can differ', () => {
    const review = make(1, (l, r) => {
        r.start = '2010-07-01';
        r.end = '2010-07-05';
        r.contributionBase = 20421;
    });
    const checks = otherWork2010ResidualChecks(review, 2010);
    assert.equal(checks.wageAbsenceGroup, 'available');
    assert.deepEqual(checks.reducedWindowWithinLimit, [false]);
    assert.equal(checks.annualAggregateWithinLimit, true);
    const high = make(1, (l, r) => {
        r.contributionBase = 10000000;
    });
    assert.equal(otherWork2010ResidualChecks(high, 2010).annualAggregateWithinLimit, false);
});
test('structural extraction issues suppress the additional reference screen', () => {
    const review = make(1, (l) => l.issues.push({ page: 1, code: 'unanchored-cell' }));
    assert.equal(otherWork2010ResidualChecks(review, 2010), undefined);
});

// The next-year reference does not change 2010 eligibility, even for an
// interval crossing the November liability transition or a December interval.
for (const [paid, direction] of [
    [19001, 'below'],
    [19999, 'below'],
    [20000, 'equal'],
    [20001, 'above'],
])
    for (const [start, end] of [
        ['2010-10-01', '2010-12-31'],
        ['2010-12-01', '2010-12-31'],
    ])
        test(`following-year arithmetic reference ${paid} ${start}`, () => {
            const review = make(paid, (l, r) => Object.assign(r, { start, end })),
                before = structuredClone(review);
            const { residualYears, ...summary } = residualBlockerAudit(review);
            assert.deepEqual(summary, coverageAudit(review));
            assert.equal(summary.allExistingScenarios.status, 'unavailable');
            assert.equal(residualYears.length, 1);
            const residual = residualYears[0];
            assert.equal(residual.hypotheticalProposalKind, null);
            assert.equal(residual.composedMandateCheck, 'mandate-contribution-unresolved');
            const ref = residual.otherWork2010Checks.references[0];
            assert.equal(ref.standardMatch, false);
            assert.equal(ref.followingYearStandardMatch, direction === 'equal');
            assert.equal(ref.relativeToFollowingYearStandard, direction);
            assert.deepEqual(review, before);
            assert.doesNotMatch(JSON.stringify(ref), /\d|"page"|"serial"|"sources"|"trace"|"row"/);
        });
