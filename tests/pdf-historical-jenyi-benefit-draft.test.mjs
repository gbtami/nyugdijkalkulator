import test from 'node:test';
import assert from 'node:assert/strict';
import {
    benefitOnlyHistory,
    benefitInsurance,
    oldBenefit,
    wage,
    insurance,
    get,
    year,
    days,
} from './pdf-estimate-fixtures.mjs';
import {
    historicalBenefitExclusionDraft,
    historicalJenyiBenefitExclusionDraft,
} from '../dist/pdf/historical-benefit-exclusion.js';
import { historicalBenefitResidualChecks } from '../dist/pdf/historical-benefit-probe.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import { estimateSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';

// Independently invented amounts and intervals. No private source data.
function layout(y = 1995) {
    const w1 = wage(y, {
        serial: 101,
        category: 'mixed-insured',
        end: `${y}-03-31`,
        regular: 70000,
        bonus: 6000,
        paidPensionContribution: 4000,
    });
    const b1 = oldBenefit(y, 'unemploymentAllowance', { serial: 102, start: `${y}-04-01`, end: `${y}-05-31` });
    const w2 = wage(y, {
        serial: 103,
        category: 'mixed-insured',
        start: `${y}-06-01`,
        end: `${y}-09-30`,
        regular: 120000,
        bonus: 3000,
    });
    const b2 = oldBenefit(y, 'unemploymentAllowanceOrEarningsReplacement', {
        serial: 104,
        start: `${y}-10-01`,
        contributionBase: 37000,
        paidPensionContribution: 2300,
    });
    return benefitOnlyHistory(
        [
            insurance(w1),
            benefitInsurance(b1),
            insurance(w2),
            benefitInsurance(b2, { benefitKind: 'historicalUnemploymentBenefit' }),
        ],
        [w1, w2, b2],
    );
}
const draft = (l, y = 1995) => {
    const r = get(l);
    return historicalJenyiBenefitExclusionDraft(r, year(r, y));
};
for (const y of [1994, 1995, 1996])
    test(`research JENYI wages plus absent explicit benefit ${y}`, () => {
        const r = get(layout(y)),
            entry = year(r, y),
            before = structuredClone(r),
            d = historicalJenyiBenefitExclusionDraft(r, entry);
        assert.ok(d, JSON.stringify(entry.issues));
        const wageDays = days(`${y}-01-01`, `${y}-03-31`) + 122;
        assert.deepEqual(d.row, {
            year: y,
            regular: 190000,
            bonus: 9000,
            exempt: 0,
            days: wageDays,
            capAlreadyApplied: true,
        });
        assert.equal(d.recognisedDays, y === 1996 ? 366 : 365);
        assert.equal(d.trace.days, 153);
        assert.equal(d.trace.gross, 37000);
        assert.equal(d.trace.reportedBaseIncomplete, true);
        assert.equal(d.jenyiResearch.missingBenefitDays, 61);
        assert.equal(d.jenyiResearch.benefitAmountEvidence, 'incomplete');
        assert.deepEqual(d.jenyiResearch.missingBenefitIntervals, [
            { start: `${y}-04-01`, end: `${y}-05-31`, days: 61, reason: 'no-financial-row' },
        ]);
        assert.equal(d.monetary.cells.length, 21);
        assert.equal(d.monetary.cells.filter((c) => c.role === 'excluded').length, 1);
        assert.equal(d.monetary.cells.filter((c) => c.role === 'corroborating').length, 2);
        assert.equal(d.scopes[0].sources.length, 7);
        assert.equal(d.favourableComparison, 'deferred');
        assert.equal(historicalBenefitExclusionDraft(r, entry), undefined);
        assert.equal(annualProposalInventory(r, entry).get('historicalUnemployment'), undefined);
        const acceptance = { confirmations: d.scopes.map((s) => confirmPreparationAssumption(r, s)) };
        assert.equal(estimateSimplifiedPdf(r, acceptance).status, 'unavailable');
        assert.equal(estimatePdfComparison(r, acceptance).status, 'unavailable');
        const c = historicalBenefitResidualChecks(r, y);
        assert.deepEqual(c.jenyiWageChecks, [
            { status: 'conditional-primary-wage', withinDailyAggregate: true },
            { status: 'conditional-primary-wage', withinDailyAggregate: true },
        ]);
        assert.doesNotMatch(JSON.stringify(c.jenyiWageChecks), /\d|"(?:sources|page|serial|ledger|amount|ceiling)"/);
        assert.deepEqual(r, before);
    });
test('all explicitly classified benefit records absent: incomplete, never an inferred zero payment', () => {
    const l = layout();
    l.earnings.splice(2, 1);
    l.insurance[3].benefitKind = 'unemploymentAllowance';
    const d = draft(l);
    assert.ok(d);
    assert.equal(d.trace.gross, 0);
    assert.equal(d.trace.reportedBaseIncomplete, true);
    assert.equal(d.jenyiResearch.missingBenefitDays, 153);
    assert.equal(d.monetary.cells.length, 14);
});
test('complete explicit financial coverage stays distinct from missing benefits', () => {
    const l = layout();
    l.earnings.push(oldBenefit(1995, 'unemploymentAllowance', { serial: 102, start: '1995-04-01', end: '1995-05-31' }));
    const d = draft(l);
    assert.ok(d);
    assert.equal(d.trace.gross, 57000);
    assert.equal(d.trace.reportedBaseIncomplete, undefined);
    assert.equal(d.jenyiResearch.benefitAmountEvidence, 'reported');
});
test('one ordinary and one JENYI wage may compose, without changing source categories', () => {
    const l = layout();
    l.earnings[1].category = 'employee';
    const d = draft(l);
    assert.ok(d);
    assert.equal(d.row.regular, 190000);
});
test('per-owner cap equality and one-forint excess', () => {
    const l = layout();
    l.earnings[0].regular = 90 * 2500;
    l.earnings[0].bonus = 0;
    assert.ok(draft(l));
    l.earnings[0].bonus = 1;
    assert.equal(draft(l), undefined);
    const c = historicalBenefitResidualChecks(get(l), 1995);
    assert.equal(c.jenyiWageChecks[0].withinDailyAggregate, false);
});
for (const [name, mutate] of [
    ['broad financial label', (l) => (l.earnings[2].benefitKind = 'historicalUnemploymentBenefit')],
    ['unidentified financial label', (l) => delete l.earnings[2].benefitKind],
    ['broad absent benefit', (l) => (l.insurance[1].benefitKind = 'historicalUnemploymentBenefit')],
    ['partial financial coverage', (l) => (l.earnings[2].start = '1995-10-02')],
    ['explicit zero benefit base', (l) => (l.earnings[2].contributionBase = 0)],
    ['blank benefit base', (l) => (l.earnings[2].contributionBase = null)],
    ['missing wage record', (l) => l.earnings.splice(1, 1)],
    ['partial wage period', (l) => (l.earnings[0].end = '1995-03-30')],
    ['JENYI additional contribution base', (l) => (l.earnings[0].contributionBase = 1000)],
    ['JENYI profit share', (l) => (l.earnings[0].profitShare = 1000)],
    ['JENYI exempt earnings', (l) => (l.earnings[0].exemptRegular = 1000)],
    ['JENYI unpaid days', (l) => (l.earnings[0].unpaidDays = 1)],
    ['negative paid contribution', (l) => (l.earnings[0].paidPensionContribution = -1)],
    ['wrong insurance owner', (l) => (l.insurance[0].category = 'mixed-insured')],
    ['overlap', (l) => (l.earnings[0].end = '1995-04-01')],
    ['malformed reference', (l) => (l.earnings[0].page = 0)],
    ['contradictory regime hint', (l) => (l.earnings[0].cooperativeSubtype = 'agricultural')],
    ['layout blocker', (l) => l.issues.push({ page: 1, code: 'unanchored-cell' })],
])
    test(`research draft rejects ${name}`, () => {
        const l = layout();
        mutate(l);
        assert.equal(draft(l), undefined);
    });
test('research window excludes post-1996 JENYI', () => {
    assert.equal(draft(layout(1997), 1997), undefined);
});
