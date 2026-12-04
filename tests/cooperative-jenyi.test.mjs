import test from 'node:test';
import assert from 'node:assert/strict';
import { cooperative1993TaxReferences as ref } from '../dist/historical-cooperative-netting.js';
import { cooperative1993JenyiDraft as draft } from '../dist/pdf/cooperative-jenyi-draft.js';
import { annualNotionalTax } from '../dist/net-earnings.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import { coverageAudit, residualBlockerAudit, privateCooperativeSensitivity } from '../scripts/pdf-coverage-audit.mjs';
import { get, cooperativeCareer, wage, insurance, year } from './pdf-estimate-fixtures.mjs';
const input = {
    cooperativeRegular: 100000,
    cooperativeBonus: 10000,
    ordinaryRegular: 200000,
    ordinaryBonus: 20000,
    cooperativeDays: 59,
    ordinaryDays: 306,
    assumedExcludedDays: 0,
};
function reconcile(l) {
    const n = l.insurance.reduce((a, r) => a + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(n / 365), days: n % 365 });
}
function layout() {
    const l = cooperativeCareer(1993, {
        end: '1993-02-28',
        category: 'mixed-insured',
        regular: 100000,
        bonus: 10000,
        contributionBase: 110000,
        paidPensionContribution: 6600,
    });
    const w = wage(1993, {
        serial: 91,
        start: '1993-03-01',
        category: 'mixed-insured',
        regular: 200000,
        bonus: 20000,
        paidPensionContribution: 13200,
    });
    l.earnings.push(w);
    l.insurance.push(insurance(w));
    reconcile(l);
    return l;
}
test('1993 uses a single ordinary tax period and distinct levy hypotheses', () => {
    const a = ref(input);
    assert.equal(a.days, 365);
    assert.equal(a.pensionHealth.regularAfterContributions, 268000);
    assert.equal(a.pensionHealth.bonusAfterContributions, 26800);
    assert.equal(a.pensionHealthAndWorker.regularAfterContributions, 267000);
    assert.equal(a.pensionHealthAndWorker.bonusAfterContributions, 26700);
    assert.equal(a.pensionHealth.tax, annualNotionalTax(1993, 365, 268000, 26800).tax);
    const b = ref({ ...input, assumedExcludedDays: 30 });
    assert.equal(b.days, 335);
    assert.equal(b.pensionHealth.tax, annualNotionalTax(1993, 335, 268000, 26800).tax);
    assert.notEqual(b.pensionHealth.tax, a.pensionHealth.tax);
});
test('JENYI mapped by distinct insurance periods; no duplicated base or active row', () => {
    const r = get(layout()),
        a = draft(r, 0);
    assert.ok(a, JSON.stringify(year(r, 1993)));
    assert.deepEqual(a.references, ref(input));
    assert.equal(a.aggregateCeiling, 915000);
    assert.equal(a.jenyiPairs, 2);
    assert.deepEqual(a.ledger.totals, { regular: 300000, bonus: 30000, exempt: 0, deduction: 0 });
    assert.equal(a.ledger.cells.length, 14);
    assert.equal(
        a.ledger.cells.find((c) => c.source.serial === 90 && c.source.field === 'contributionBase').role,
        'corroborating',
    );
    assert.equal(annualProposalInventory(r, year(r, 1993)).all().length, 0);
    assert.equal(
        estimatePdfComparison(r, { confirmations: [confirmPreparationAssumption(r, a.scope)] }).status,
        'unavailable',
    );
});
test('isolated full-year cooperative JENYI and explicit base-only variant', () => {
    const l = cooperativeCareer(1993, { category: 'mixed-insured' }),
        a = draft(get(l), 0);
    assert.ok(a);
    assert.equal(a.aggregateCeiling, 915000);
    assert.equal(a.references.days, 365);
    l.earnings[0].category = 'agricultural-cooperative';
    l.earnings[0].regular = null;
    const b = draft(get(l), 0);
    assert.ok(b);
    assert.deepEqual(b.references, a.references);
    assert.equal(b.ledger.cells.find((c) => c.source.field === 'contributionBase').role, 'regular');
    l.earnings[0].category = 'mixed-insured';
    assert.equal(draft(get(l), 0), undefined);
});
test('pair-level ceiling prevents borrowing from later ordinary employment', () => {
    const l = layout(),
        w = l.earnings[0];
    Object.assign(w, { regular: 140000, bonus: 10000, contributionBase: 150000, paidPensionContribution: 9000 });
    assert.ok(draft(get(l), 0));
    Object.assign(w, { regular: 140001, contributionBase: 150001, paidPensionContribution: 9000 });
    assert.equal(draft(get(l), 0), undefined);
});
test('January-only full month, March partial day period, no 30-day workday conversion', () => {
    const l = layout();
    const w = l.earnings[0],
        i = l.insurance[0];
    Object.assign(w, {
        end: '1993-01-31',
        regular: 75000,
        bonus: null,
        contributionBase: 75000,
        paidPensionContribution: 4500,
    });
    Object.assign(i, { end: w.end, recognisedDays: 31 });
    reconcile(l);
    assert.equal(draft(get(l), 0)?.aggregateCeiling, 840000);
    const x = l.earnings.at(-1),
        j = l.insurance.at(-1);
    x.start = j.start = '1993-03-02';
    j.recognisedDays--;
    reconcile(l);
    assert.equal(draft(get(l), 0)?.aggregateCeiling, 837500);
});
for (const [name, mutate] of [
    ['conflicting base', (l) => l.earnings[0].contributionBase++],
    ['wrong pension ratio', (l) => l.earnings[0].paidPensionContribution++],
    ['missing pension ratio', (l) => (l.earnings.at(-1).paidPensionContribution = null)],
    [
        'partial January',
        (l) => {
            l.earnings[0].start = l.insurance[0].start = '1993-01-02';
            l.insurance[0].recognisedDays--;
            reconcile(l);
        },
    ],
    ['workday units', (l) => (l.insurance[0].tenHourWorkdays = 150)],
    [
        'service deficit',
        (l) => {
            l.insurance[0].recognisedDays--;
            reconcile(l);
        },
    ],
    ['unpaid days', (l) => (l.earnings[0].unpaidDays = 1)],
    ['exempt', (l) => (l.earnings[0].exemptRegular = 1)],
    ['profit share', (l) => (l.earnings[0].profitShare = 1)],
    ['negative bonus', (l) => (l.earnings[0].bonus = -1)],
    ['category mismatch', (l) => (l.earnings[0].category = 'employee')],
    ['no cooperative insurance', (l) => (l.insurance[0].category = 'employee')],
    ['mismatched dates', (l) => (l.earnings[0].end = '1993-02-27')],
    [
        'overlap',
        (l) => {
            l.earnings.push({ ...l.earnings[0], serial: 99 });
            l.insurance.push({ ...l.insurance[0], serial: 99 });
            reconcile(l);
        },
    ],
    ['conflicting service statement', (l) => l.serviceStatements[0].days++],
    ['duplicate source identity', (l) => (l.earnings.at(-1).serial = l.earnings[0].serial)],
])
    test(`withholds ${name}`, () => {
        const l = layout();
        mutate(l);
        assert.equal(draft(get(l), 0), undefined);
    });
for (const extra of [
    { cooperativeDays: 60 },
    { cooperativeDays: 0 },
    { ordinaryDays: 0 },
    { cooperativeRegular: 0 },
    { ordinaryBonus: -1 },
    { assumedExcludedDays: 59 },
    { assumedExcludedDays: -1 },
])
    test(`invalid reference ${JSON.stringify(extra)}`, () =>
        assert.throws(() => ref({ ...input, ...extra }), RangeError));
test('private diagnostics are annual-only, amount-free residual and no release change', () => {
    const r = get(layout()),
        before = structuredClone(r),
        p = privateCooperativeSensitivity(r);
    assert.equal(p.status, 'research-only');
    assert.equal(p.jenyiAnnualScenarios.length, 2);
    assert.ok(p.jenyiAnnualScenarios.every((s) => s.wholeCareer === null));
    assert.equal(p.jenyiAnnualScenarios[0].annualValorised.pensionHealth, ref(input).pensionHealth.valorised);
    assert.doesNotMatch(JSON.stringify(p), /"sources"|"serial"|"page"|"gross"|"row"|"ledger"/);
    assert.deepEqual(residualBlockerAudit(r).residualYears.find((y) => y.year === 1993).historicalCooperativeChecks, {
        status: '1993-jenyi-or-cooperative',
        jenyiNettingReferencesAvailable: true,
    });
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    assert.deepEqual(r, before);
});
