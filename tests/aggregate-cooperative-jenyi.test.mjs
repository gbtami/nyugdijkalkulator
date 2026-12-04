import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregate1993JenyiTaxReferences as ref } from '../dist/historical-cooperative-netting.js';
import { aggregate1993JenyiDraft as draft, cooperative1993JenyiDraft } from '../dist/pdf/cooperative-jenyi-draft.js';
import { cooperativeAnnualReferences } from '../dist/pdf/cooperative-career-references.js';
import { get, cooperativeCareer, insurance } from './pdf-estimate-fixtures.mjs';
import { annualNotionalTax } from '../dist/net-earnings.js';
import { coverageAudit, privateCooperativeSensitivity, residualBlockerAudit } from '../scripts/pdf-coverage-audit.mjs';
import { estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
const input = {
    gross: 300000,
    cooperativeDays: 59,
    ordinaryDays: 306,
    cooperativeCeiling: 150000,
    ordinaryCeiling: 765000,
    assumedExcludedDays: 0,
};
function reconcile(l) {
    const n = l.insurance.reduce((a, r) => a + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(n / 365), days: n % 365 });
}
function layout() {
    const l = cooperativeCareer(1993, {
        category: 'mixed-insured',
        regular: 300000,
        contributionBase: 0,
        paidPensionContribution: 18000,
    });
    Object.assign(l.insurance[0], { end: '1993-02-28', recognisedDays: 59, tenHourWorkdays: 40 });
    l.insurance.push(insurance({ serial: 91, start: '1993-03-01', end: '1994-12-31' }));
    // The next year is independently reported, not an allocated monetary row.
    l.earnings.push({
        ...l.earnings[0],
        serial: 92,
        start: '1994-01-01',
        end: '1994-12-31',
        category: 'employee',
        regular: 360000,
        paidPensionContribution: 21600,
    });
    reconcile(l);
    return l;
}
test('aggregate allocation endpoints and uniform levy with one annual tax', () => {
    const a = ref(input);
    assert.equal(a.minimumCooperativeGross, 0);
    assert.equal(a.maximumCooperativeGross, 150000);
    assert.equal(a.uniformWorkerLevy.regularAfterContributions, 267000);
    assert.equal(a.cooperativeLevyExemptMinimumAllocation.regularAfterContributions, 267000);
    assert.equal(a.cooperativeLevyExemptMaximumAllocation.regularAfterContributions, 268500);
    for (const excluded of [0, 30]) {
        const r = ref({ ...input, assumedExcludedDays: excluded });
        assert.equal(r.days, 365 - excluded);
        assert.equal(
            r.cooperativeLevyExemptMaximumAllocation.tax,
            annualNotionalTax(1993, 365 - excluded, 268500, 0).tax,
        );
    }
    const high = ref({ ...input, gross: 800000 });
    assert.equal(high.minimumCooperativeGross, 35000);
    assert.equal(high.maximumCooperativeGross, 150000);
    assert.equal(high.cooperativeLevyExemptMinimumAllocation.regularAfterContributions, 712350);
    assert.throws(() => ref({ ...input, gross: 915001 }), RangeError);
});
test('one aggregate source with full recognition and cross-year employee geometry', () => {
    const r = get(layout()),
        before = structuredClone(r),
        a = draft(r, 0);
    assert.ok(a);
    assert.deepEqual(a.references, ref(input));
    assert.equal(cooperative1993JenyiDraft(r, 0), undefined);
    assert.equal(a.ledger.totals.regular, 300000);
    assert.equal(a.ledger.cells.length, 7);
    assert.equal(a.scope.sources.length, 3);
    assert.equal(a.allocationEvidence, 'not-established');
    assert.equal(cooperativeAnnualReferences(r, 1993, 30).choices.length, 3);
    assert.equal(
        estimatePdfComparison(r, { confirmations: [confirmPreparationAssumption(r, a.scope)] }).status,
        'unavailable',
    );
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    const p = privateCooperativeSensitivity(r);
    assert.equal(p.jenyiAnnualScenarios.length, 2);
    assert.equal(p.jenyiAnnualScenarios[0].allocationEvidence, 'not-established');
    assert.equal(p.jenyiAnnualScenarios[0].annualValorised.uniformWorkerLevy, a.references.uniformWorkerLevy.valorised);
    assert.equal(
        residualBlockerAudit(r).residualYears.find((y) => y.year === 1993).historicalCooperativeChecks
            .jenyiNettingReferencesAvailable,
        true,
    );
    assert.deepEqual(r, before);
});
for (const [name, mutate] of [
    ['wrong ratio', (l) => l.earnings[0].paidPensionContribution++],
    ['conflicting base', (l) => (l.earnings[0].contributionBase = 200000)],
    ['bonus', (l) => (l.earnings[0].bonus = 1)],
    ['unpaid', (l) => (l.earnings[0].unpaidDays = 1)],
    ['non-JENYI', (l) => (l.earnings[0].category = 'employee')],
    ['ordinary workday units', (l) => (l.insurance.at(-1).tenHourWorkdays = 1)],
    [
        'partial recognition',
        (l) => {
            l.insurance.at(-1).recognisedDays--;
            reconcile(l);
        },
    ],
    [
        'gap',
        (l) => {
            l.insurance[0].end = '1993-02-27';
            l.insurance[0].recognisedDays--;
            reconcile(l);
        },
    ],
    [
        'overlap',
        (l) => {
            l.insurance[0].end = '1993-03-01';
            l.insurance[0].recognisedDays++;
            reconcile(l);
        },
    ],
    ['over cap', (l) => Object.assign(l.earnings[0], { regular: 915100, paidPensionContribution: 54906 })],
])
    test(`aggregate withholds ${name}`, () => {
        const l = layout();
        mutate(l);
        assert.equal(draft(get(l), 0), undefined);
    });
