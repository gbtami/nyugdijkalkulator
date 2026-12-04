import test from 'node:test';
import assert from 'node:assert/strict';
import { cooperative1992TaxReferences as ref } from '../dist/historical-cooperative-netting.js';
import { cooperative1992TransitionDraft as draft } from '../dist/pdf/cooperative-transition-draft.js';
import { annualNotionalTax } from '../dist/net-earnings.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import { coverageAudit, residualBlockerAudit, privateCooperativeSensitivity } from '../scripts/pdf-coverage-audit.mjs';
import { get, cooperativeCareer, wage, insurance, year } from './pdf-estimate-fixtures.mjs';
const input = {
    preGross: 40000,
    postGross: 240000,
    membershipDays: 366,
    preDays: 60,
    postDays: 306,
    assumedExcludedDays: 0,
};
function reconcile(l) {
    const n = l.insurance.reduce((a, r) => a + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(n / 365), days: n % 365 });
}
function layout() {
    const l = cooperativeCareer(
        1992,
        { end: '1992-02-29', regular: 40000, contributionBase: null, paidPensionContribution: 4000 },
        { tenHourWorkdays: 26 },
    );
    const w = wage(1992, {
        serial: 91,
        start: '1992-03-01',
        category: 'agricultural-cooperative',
        regular: 240000,
        contributionBase: 240000,
        paidPensionContribution: 14400,
    });
    l.earnings.push(w);
    l.insurance.push(insurance(w, { category: w.category }));
    reconcile(l);
    return l;
}
test('1992 contributions and one annual tax, leap day included', () => {
    const a = ref(input);
    assert.equal(a.days, 366);
    assert.equal(a.pensionHealth.deduction, 28000);
    assert.equal(a.pensionHealthAndWorker.deduction, 30800);
    const s = a.pensionHealth.thirtyDayReference,
        c = a.pensionHealth.ordinaryCalendarReference;
    assert.equal(s.annualised, Math.round((252000 * 360) / 366));
    assert.equal(s.taxPeriodDays, 366);
    assert.equal(c.tax, annualNotionalTax(1992, 366, 252000, 0).tax);
    assert.equal(c.net, 252000 - c.tax);
    const skew = ref({ ...input, preGross: 10000, postGross: 270000 });
    assert.notEqual(
        skew.pensionHealth.ordinaryCalendarReference.tax,
        annualNotionalTax(1992, 60, 9000, 0).tax + annualNotionalTax(1992, 306, 243000, 0).tax,
    );
    const b = ref({ ...input, assumedExcludedDays: 30 });
    assert.equal(b.days, 336);
    assert.equal(b.pensionHealth.thirtyDayReference.net, s.net);
    assert.notEqual(b.pensionHealth.ordinaryCalendarReference.tax, c.tax);
});
test('separately reported transition records account for money once and remain outside inventory', () => {
    const r = get(layout()),
        a = draft(r, 0);
    assert.ok(a, JSON.stringify(year(r, 1992)));
    assert.deepEqual(a.references, ref(input));
    assert.equal(a.postCeiling, 750000);
    assert.equal(a.ledger.cells.length, 14);
    assert.deepEqual(a.ledger.totals, { regular: 280000, bonus: 0, exempt: 0, deduction: 0 });
    assert.equal(
        a.ledger.cells.find((c) => c.source.serial === 91 && c.source.field === 'regular').role,
        'corroborating',
    );
    assert.equal(
        a.ledger.cells.find((c) => c.source.serial === 91 && c.source.field === 'contributionBase').role,
        'regular',
    );
    assert.equal(annualProposalInventory(r, year(r, 1992)).all().length, 0);
    assert.equal(
        estimatePdfComparison(r, { confirmations: [confirmPreparationAssumption(r, a.scope)] }).status,
        'unavailable',
    );
});
test('base-only March-onward record and no pre-March workday rule applied to post-March days', () => {
    const l = layout();
    l.earnings.at(-1).regular = null;
    assert.deepEqual(draft(get(l), 0)?.references, ref(input));
    l.earnings.shift();
    l.insurance.shift();
    reconcile(l);
    const a = draft(get(l), 0);
    assert.ok(a);
    assert.deepEqual(a.references, ref({ ...input, preGross: 0, preDays: 0, membershipDays: 306 }));
});
test('separate post-March monthly records can hit the ceiling exactly', () => {
    const l = layout(),
        w = l.earnings.at(-1),
        i = l.insurance.at(-1);
    Object.assign(w, { end: '1992-03-31', regular: 75000, contributionBase: 75000, paidPensionContribution: 4500 });
    Object.assign(i, { end: w.end, recognisedDays: 31 });
    const q = {
        ...w,
        serial: 92,
        start: '1992-04-01',
        end: '1992-12-31',
        regular: 165000,
        contributionBase: 165000,
        paidPensionContribution: 9900,
    };
    l.earnings.push(q);
    l.insurance.push(insurance(q, { category: q.category }));
    reconcile(l);
    assert.deepEqual(draft(get(l), 0)?.references, ref(input));
    w.regular = w.contributionBase = 75001;
    assert.equal(draft(get(l), 0), undefined);
});
for (const [name, mutate] of [
    [
        'cross-boundary',
        (l) => {
            l.earnings[0].end = l.insurance[0].end = '1992-12-31';
            l.insurance[0].recognisedDays = 366;
            l.earnings.pop();
            l.insurance.pop();
            reconcile(l);
        },
    ],
    [
        'wrong pre ratio',
        (l) => {
            l.earnings[0].paidPensionContribution = 2400;
        },
    ],
    [
        'wrong post ratio',
        (l) => {
            l.earnings.at(-1).paidPensionContribution = 24000;
        },
    ],
    [
        'missing post base',
        (l) => {
            l.earnings.at(-1).contributionBase = null;
        },
    ],
    [
        'different gross/base',
        (l) => {
            l.earnings.at(-1).regular++;
        },
    ],
    [
        'over aggregate ceiling',
        (l) => {
            Object.assign(l.earnings.at(-1), {
                regular: 750001,
                contributionBase: 750001,
                paidPensionContribution: 45000,
            });
        },
    ],
    [
        'partial month',
        (l) => {
            l.earnings.at(-1).start = l.insurance.at(-1).start = '1992-03-02';
            l.insurance.at(-1).recognisedDays--;
            reconcile(l);
        },
    ],
    [
        'mismatched dates',
        (l) => {
            l.earnings.at(-1).start = '1992-04-01';
        },
    ],
    [
        'post service deficit',
        (l) => {
            l.insurance.at(-1).recognisedDays--;
            reconcile(l);
        },
    ],
    [
        'pre workdays missing',
        (l) => {
            delete l.insurance[0].tenHourWorkdays;
        },
    ],
    [
        'bonus',
        (l) => {
            l.earnings.at(-1).bonus = 1;
        },
    ],
    [
        'unpaid days',
        (l) => {
            l.earnings.at(-1).unpaidDays = 1;
        },
    ],
    [
        'different category',
        (l) => {
            l.earnings.at(-1).category = 'employee';
        },
    ],
    [
        'overlapping records',
        (l) => {
            l.earnings.push({ ...l.earnings.at(-1), serial: 99 });
            l.insurance.push({ ...l.insurance.at(-1), serial: 99 });
            reconcile(l);
        },
    ],
    [
        'service statement mismatch',
        (l) => {
            l.serviceStatements[0].days++;
        },
    ],
])
    test(`withholds ${name}`, () => {
        const l = layout();
        mutate(l);
        assert.equal(draft(get(l), 0), undefined);
    });
for (const extra of [
    { preDays: 61 },
    { postDays: 307 },
    { postGross: 0 },
    { preGross: -1 },
    { membershipDays: 365 },
    { assumedExcludedDays: 366 },
    { assumedExcludedDays: -1 },
    { preGross: 0 },
])
    test(`invalid reference ${JSON.stringify(extra)}`, () =>
        assert.throws(() => ref({ ...input, ...extra }), RangeError));
test('private diagnostics keep the transition annual-only and residual amount-free', () => {
    const r = get(layout()),
        before = structuredClone(r),
        p = privateCooperativeSensitivity(r);
    assert.equal(p.status, 'research-only');
    assert.equal(p.transitionAnnualScenarios.length, 2);
    assert.ok(p.transitionAnnualScenarios.every((s) => s.wholeCareer === null));
    assert.equal(
        p.transitionAnnualScenarios[0].annualValorised.pensionHealth.calendar,
        ref(input).pensionHealth.ordinaryCalendarReference.valorised,
    );
    assert.doesNotMatch(JSON.stringify(p), /"sources"|"serial"|"page"|"gross"|"row"|"ledger"/);
    assert.deepEqual(residualBlockerAudit(r).residualYears.find((y) => y.year === 1992).historicalCooperativeChecks, {
        status: 'march-1992-transition-or-later',
        transitionNettingReferencesAvailable: true,
    });
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    assert.deepEqual(r, before);
});

// Independently invented amounts; one insurance record, two earnings records.
function annualJenyiLayout() {
    const l = layout(),
        i = l.insurance[0];
    Object.assign(i, { end: '1992-12-31', recognisedDays: 366, tenHourWorkdays: 220 });
    l.insurance.pop();
    Object.assign(l.earnings.at(-1), { category: 'mixed-insured', contributionBase: 0 });
    reconcile(l);
    return l;
}
test('fully recognised annual insurance owns disjoint pre-March and JENYI earnings', () => {
    const r = get(annualJenyiLayout()),
        before = structuredClone(r),
        a = draft(r, 0);
    assert.ok(a, JSON.stringify(year(r, 1992)));
    assert.deepEqual(a.references, ref(input));
    assert.deepEqual(draft(r, 30)?.references, ref({ ...input, assumedExcludedDays: 30 }));
    assert.equal(a.ceilingEvidence, 'jenyi-remuneration-and-aggregate-screen-only');
    assert.equal(a.ledger.totals.regular, 280000);
    assert.equal(a.ledger.cells.find((c) => c.source.serial === 91 && c.source.field === 'regular').role, 'regular');
    assert.equal(annualProposalInventory(r, year(r, 1992)).all().length, 0);
    assert.equal(
        estimatePdfComparison(r, { confirmations: [confirmPreparationAssumption(r, a.scope)] }).status,
        'unavailable',
    );
    assert.equal(
        residualBlockerAudit(r).residualYears.find((y) => y.year === 1992).historicalCooperativeChecks
            .transitionNettingReferencesAvailable,
        true,
    );
    assert.deepEqual(r, before);
});
for (const [name, mutate] of [
    [
        'partial annual recognition',
        (l) => {
            l.insurance[0].recognisedDays--;
            reconcile(l);
        },
    ],
    [
        'unsplit earnings crossing March',
        (l) => {
            l.earnings[0].end = '1992-03-01';
            l.earnings.at(-1).start = '1992-03-02';
        },
    ],
    [
        'uncovered insurance day',
        (l) => {
            l.earnings[0].end = '1992-02-28';
        },
    ],
    [
        'JENYI before March',
        (l) => {
            l.earnings[0].category = 'mixed-insured';
        },
    ],
    [
        'post-March JENYI rate mismatch',
        (l) => {
            l.earnings.at(-1).paidPensionContribution++;
        },
    ],
    [
        'post-March JENYI base conflict',
        (l) => {
            l.earnings.at(-1).contributionBase = 200000;
        },
    ],
    [
        'post-March JENYI base only',
        (l) => {
            l.earnings.at(-1).contributionBase = 240000;
            l.earnings.at(-1).regular = null;
        },
    ],
    [
        'post-March JENYI bonus',
        (l) => {
            l.earnings.at(-1).bonus = 1;
        },
    ],
    [
        'post-March JENYI excess aggregate',
        (l) => {
            l.earnings.at(-1).regular = 800000;
            l.earnings.at(-1).paidPensionContribution = 48000;
        },
    ],
])
    test(`annual insurance withholds ${name}`, () => {
        const l = annualJenyiLayout();
        mutate(l);
        assert.equal(draft(get(l), 0), undefined);
    });
