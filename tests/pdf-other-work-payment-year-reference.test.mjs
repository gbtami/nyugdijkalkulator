import test from 'node:test';
import assert from 'node:assert/strict';
import {
    mixed2010UnexplainedCareer,
    mixedEkho2011Career,
    get,
    year,
    accepted,
    wage,
} from './pdf-estimate-fixtures.mjs';
import {
    followingYearOtherWorkNettingReferences,
    followingYearOtherWorkAllocationReferences,
} from '../dist/pdf/other-work-payment-year-reference.js';
import { followingYearOtherWorkCompositionDraft, composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { residualBlockerAudit, coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import { factorThousandths } from '../dist/valorisation-2026.js';

// Independently invented Phase 174 fixture. Do not copy authentic amounts,
// dates, row references or a whole authentic history into this test.
function make(mutate = () => {}) {
    const layout = mixed2010UnexplainedCareer();
    const payment = layout.earnings.find((e) => e.category === 'other-work');
    Object.assign(payment, { start: '2010-10-01', end: '2010-12-31', paidPensionContribution: 20000 });
    mutate(layout, payment);
    return get(layout);
}
const reference = (r) => followingYearOtherWorkNettingReferences(r, year(r, 2010));
const draft = (r) => followingYearOtherWorkCompositionDraft(r, year(r, 2010));

test('cross-year payment reference preserves original gross, days, ledger and separate deduction', () => {
    const r = make(),
        before = structuredClone(r),
        x = reference(r);
    assert.ok(x);
    assert.equal(x.status, 'research-only');
    assert.equal(x.paymentDate, 'not-established');
    assert.equal(x.incomeYear, 'not-established');
    assert.equal(x.ceilingAttribution, 'not-established');
    const { row, trace, scopes } = x.draft;
    assert.deepEqual(row, {
        year: 2010,
        regular: 2150000,
        bonus: 100000,
        exempt: 0,
        days: 351,
        capAlreadyApplied: true,
        capDays: 351,
    });
    assert.equal(trace.mandateBase, 200000);
    assert.equal(trace.unexplainedExcludedDays, 4);
    assert.equal(trace.monetaryCells.length, 28);
    assert.equal(
        trace.monetaryCells.filter((c) => c.source.field === 'paidPensionContribution' && c.role === 'regular').length,
        0,
    );
    const scope = scopes.find((s) => s.rule === 'other-work-following-year-payment-research');
    assert.ok(scope);
    assert.equal(scope.sources.filter((s) => s.table === 'insurance').length, 1);
    assert.equal(scope.sources.filter((s) => s.table === 'earnings').length, 1);
    assert.ok(scopes.some((s) => s.rule === 'composed-mandate-reported-year-netting-research'));
    assert.ok(
        !scopes.some(
            (s) => s.rule === 'other-work-standard-mandate-regime' || s.rule === 'composed-mandate-historical-standard',
        ),
    );
    const a = x.reportedYearReference,
        b = x.followingYearDeductionReference;
    assert.equal(a.assumedMandateContribution.rate, 15.5);
    assert.equal(b.mandateContribution.rate, 16);
    assert.equal(a.assumedMandateContribution.afterContributions, 169000);
    assert.equal(b.mandateContribution.afterContributions, 168000);
    assert.equal(a.eligibleGross, 2250000);
    assert.equal(b.eligibleGross, a.eligibleGross);
    assert.equal(a.days, b.days);
    assert.equal(a.net, 1640908);
    assert.equal(b.net, 1640125);
    assert.equal(a.valorised, 5986032);
    assert.equal(b.valorised, 5983176);
    assert.equal(a.factorThousandths, factorThousandths(2010));
    assert.deepEqual(r, before);
});

test('research scopes cannot authorize the active calculation', () => {
    const r = make(),
        x = reference(r);
    assert.ok(x);
    assert.equal(composedMandatePreparation(r, year(r, 2010)), undefined);
    assert.equal(annualProposalInventory(r, year(r, 2010)).get('mandate'), undefined);
    assert.equal(prepareSimplifiedPdf(r, accepted(r, ...x.draft.scopes)).status, 'unavailable');
    assert.equal(estimatePdfComparison(r, accepted(r, ...x.draft.scopes)).status, 'unavailable');
    const { residualYears, ...summary } = residualBlockerAudit(r);
    assert.deepEqual(summary, coverageAudit(r));
    assert.equal(summary.allExistingScenarios.status, 'unavailable');
    assert.equal(residualYears.length, 1);
    assert.equal(residualYears[0].hypotheticalProposalKind, null);
    const c = residualYears[0].otherWork2010Checks;
    assert.equal(c.followingYearPaymentResearchAvailable, true);
    assert.equal(c.paymentDate, 'not-established');
    assert.equal(c.incomeYear, 'not-established');
    assert.equal(c.ceilingAttribution, 'not-established');
    assert.doesNotMatch(JSON.stringify(c), /\d|"page"|"serial"|"sources"|"trace"|"row"/);
});

for (const [start, end] of [
    ['2010-01-11', '2010-08-31'],
    ['2010-11-01', '2010-12-31'],
    ['2010-12-01', '2010-12-31'],
])
    test(`research does not require the exact year-end geometry: ${start}`, () => {
        const r = make((l, p) => Object.assign(p, { start, end }));
        assert.ok(reference(r));
    });

for (const [name, mutate] of [
    ['standard current-year ratio', (l, p) => (p.paidPensionContribution = 19000)],
    ['one-forint mismatch', (l, p) => (p.paidPensionContribution = 20001)],
    [
        'near ratio shared by both references',
        (l, p) => Object.assign(p, { contributionBase: 10, paidPensionContribution: 1 }),
    ],
    ['missing contribution', (l, p) => (p.paidPensionContribution = null)],
    ['invalid money', (l, p) => (p.contributionBase = -200000)],
    ['gross and base both present', (l, p) => (p.regular = 123)],
    ['contradictory cooperative evidence', (l, p) => (p.cooperativeSubtype = 'agricultural')],
    ['ambiguous special category', (l, p) => (p.ekhoEvidence = true)],
    ['pre-existing January exception', (l, p) => (p.start = '2010-01-10')],
    ['invalid dates', (l, p) => (p.start = '2010-02-30')],
    ['outside work year', (l, p) => (p.end = '2011-01-01')],
    ['reduced payment window excess', (l, p) => Object.assign(p, { start: '2010-12-01', end: '2010-12-02' })],
    [
        'annual ceiling excess',
        (l, _p) => {
            const a = l.earnings.find((e) => e.start === '2010-01-01');
            a.regular = 10000000;
        },
    ],
    ['bad wage absence', (l, _p) => (l.earnings.find((e) => e.category === 'unpaid').unpaidDays = 9)],
    [
        'mixed payment timing',
        (l, p) =>
            l.earnings.push({
                ...p,
                serial: 901,
                start: '2010-07-01',
                end: '2010-08-31',
                paidPensionContribution: 19000,
            }),
    ],
    [
        'explicit mandate mixed into broad timing research',
        (l, p) =>
            l.earnings.push({ ...p, category: 'contractor', serial: 902, start: '2010-07-01', end: '2010-08-31' }),
    ],
    ['invalid source reference', (l, p) => (p.page = 0)],
    ['structural issue', (l, _p) => l.issues.push({ page: 1, code: 'unanchored-cell' })],
])
    test(`research rejects ${name}`, () => {
        const r = make(mutate);
        assert.equal(reference(r), undefined);
    });

test('multiple disjoint broad payments use a single rate reference without extra days', () => {
    const r = make((l, p) =>
        l.earnings.push({
            ...p,
            serial: 905,
            start: '2010-07-01',
            end: '2010-08-31',
            contributionBase: 100000,
            paidPensionContribution: 10000,
        }),
    );
    const x = reference(r);
    assert.ok(x);
    assert.equal(x.draft.trace.mandateBase, 300000);
    assert.equal(x.draft.row.days, 351);
    assert.equal(x.followingYearDeductionReference.mandateContribution.afterContributions, 252000);
    assert.equal(
        x.draft.scopes
            .find((s) => s.rule === 'other-work-following-year-payment-research')
            .sources.filter((s) => s.table === 'earnings').length,
        2,
    );
});

test('standard contribution route remains active, and research does not extrapolate to other years', () => {
    const r = make((l, p) => (p.paidPensionContribution = 19000));
    assert.ok(composedMandatePreparation(r, year(r, 2010)));
    assert.equal(draft(r), undefined);
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
    assert.equal(followingYearOtherWorkNettingReferences(r, year(r, 2011)), undefined);
    assert.equal(followingYearOtherWorkCompositionDraft(r, year(r, 2011)), undefined);
});

const following = (r) => prepareSimplifiedPdf(r).years.find((y) => y.year === 2011);
const allocation = (r, y = following(r)) => followingYearOtherWorkAllocationReferences(r, year(r, 2010), y);

test('income-year sensitivity recomputes both annual taxes and valorisation with the same gross and days', () => {
    const r = make(),
        before = structuredClone(r),
        x = allocation(r);
    assert.ok(x);
    assert.equal(x.status, 'research-only');
    assert.equal(x.incomeYear, 'not-established');
    assert.equal(x.ceilingHypothesis, 'source-year-held-fixed');
    assert.deepEqual(x.reportedYearTotal, { days: 716, gross: 5850000, net: 4151821, valorised: 14595782 });
    assert.deepEqual(x.paymentYearTotal, { days: 716, gross: 5850000, net: 4153954, valorised: 14574247 });
    assert.deepEqual(
        x.reportedYearAllocation.map((a) => [a.year, a.days, a.eligibleGross, a.net, a.valorised]),
        [
            [2010, 351, 2250000, 1640125, 5983176],
            [2011, 365, 3600000, 2511696, 8612606],
        ],
    );
    assert.deepEqual(
        x.paymentYearAllocation.map((a) => [a.year, a.days, a.eligibleGross, a.net, a.valorised]),
        [
            [2010, 351, 2050000, 1508396, 5502629],
            [2011, 365, 3800000, 2645558, 9071618],
        ],
    );
    assert.equal(
        x.reportedYearAllocation[0].regularAfterContributions - x.paymentYearAllocation[0].regularAfterContributions,
        168000,
    );
    assert.equal(
        x.paymentYearAllocation[1].regularAfterContributions - x.reportedYearAllocation[1].regularAfterContributions,
        168000,
    );
    assert.deepEqual(r, before);
    const { residualYears, ...summary } = residualBlockerAudit(r);
    assert.deepEqual(summary, coverageAudit(r));
    const c = residualYears[0].otherWork2010Checks;
    assert.equal(c.incomeYearAllocationResearchAvailable, true);
    assert.equal(c.receivingYearPreparation, 'reported');
    assert.equal(c.allocationCeilingHypothesis, 'source-year-held-fixed');
    assert.doesNotMatch(JSON.stringify(c), /\d|"page"|"serial"|"sources"|"trace"|"row"/);
});

test('allocation supports an already prepared conditional EKHO receiving year without re-netting its base', () => {
    const r = make((l) => {
        l.earnings.find((e) => e.start === '2011-01-01').paidPensionContribution = 360000;
        l.earnings.push(
            wage(2011, {
                serial: 941,
                category: 'ekho',
                ekhoEvidence: true,
                regular: null,
                contributionBase: 200000,
                paidPensionContribution: 7800,
            }),
        );
    });
    const p = annualProposalInventory(r, year(r, 2011)).get('ekho');
    assert.ok(p);
    const y = prepareSimplifiedPdf(r, accepted(r, ...p.scopes)).years.find((y) => y.year === 2011);
    assert.equal(y.status, 'ekho-scenario');
    const x = allocation(r, y);
    assert.ok(x);
    assert.equal(x.receivingYearStatus, 'ekho-scenario');
    assert.equal(x.reportedYearTotal.gross, x.paymentYearTotal.gross);
    assert.equal(x.reportedYearTotal.days, x.paymentYearTotal.days);
    assert.equal(
        x.paymentYearAllocation[1].regularAfterContributions - x.reportedYearAllocation[1].regularAfterContributions,
        168000,
    );
    const c = residualBlockerAudit(r).residualYears.find((y) => y.year === 2010).otherWork2010Checks;
    assert.equal(c.incomeYearAllocationResearchAvailable, true);
    assert.equal(c.receivingYearPreparation, 'ekho-scenario');
});

for (const [name, mutate] of [
    ['unavailable', (_y) => ({ year: 2011, status: 'unavailable', issues: [] })],
    ['outside document', (_y) => ({ year: 2011, status: 'outside-document' })],
    ['wrong year', (y) => ({ ...y, year: 2012 })],
    ['wrong row year', (y) => ({ ...y, row: { ...y.row, year: 2012 } })],
    ['unsupported benefit', (y) => ({ ...y, status: 'mixed-benefit-baseline' })],
    ['implicit clipping', (y) => ({ ...y, row: { ...y.row, regular: 20000000 } })],
    ['zero days', (y) => ({ ...y, row: { ...y.row, days: 0 } })],
    ['unresolved gap', (y) => ({ ...y, row: { ...y.row, gaps: [{ days: 1 }] } })],
])
    test(`allocation rejects ${name}`, () => {
        const r = make();
        assert.equal(allocation(r, mutate(following(r))), undefined);
    });

test('allocation not available without prepared receiving-year evidence, and no new consent or eligibility', () => {
    const r = make((l) => {
        l.earnings = l.earnings.filter((e) => e.start !== '2011-01-01');
    });
    const x = reference(r);
    assert.ok(x);
    assert.equal(allocation(r), undefined);
    assert.equal(followingYearOtherWorkAllocationReferences(r, year(r, 2010), undefined), undefined);
    assert.equal(prepareSimplifiedPdf(r, accepted(r, ...x.draft.scopes)).status, 'unavailable');
    assert.equal(
        residualBlockerAudit(r).residualYears.find((y) => y.year === 2010).otherWork2010Checks
            .incomeYearAllocationResearchAvailable,
        false,
    );
});

test('allocation reuses a mixed wage, mandate and EKHO receiving-year preparation', () => {
    const r = make((l) => {
        const m = mixedEkho2011Career();
        for (const key of ['insurance', 'earnings'])
            l[key] = l[key]
                .filter((e) => !e.start.startsWith('2011-'))
                .concat(m[key].filter((e) => e.start.startsWith('2011-')));
    });
    const p = annualProposalInventory(r, year(r, 2011)).get('mixed');
    assert.ok(p);
    const y = prepareSimplifiedPdf(r, accepted(r, ...p.scopes)).years.find((y) => y.year === 2011);
    assert.equal(y.status, 'mixed-regime-scenario');
    const x = allocation(r, y);
    assert.ok(x);
    assert.equal(x.receivingYearStatus, 'mixed-regime-scenario');
    assert.equal(x.reportedYearTotal.gross, x.paymentYearTotal.gross);
    assert.equal(x.reportedYearTotal.days, x.paymentYearTotal.days);
    assert.equal(
        x.paymentYearAllocation[1].regularAfterContributions - x.reportedYearAllocation[1].regularAfterContributions,
        168000,
    );
    const c = residualBlockerAudit(r).residualYears.find((y) => y.year === 2010).otherWork2010Checks;
    assert.equal(c.incomeYearAllocationResearchAvailable, true);
    assert.equal(c.receivingYearPreparation, 'mixed-regime-scenario');
});
