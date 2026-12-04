import test from 'node:test';
import assert from 'node:assert/strict';
import { mixedEarlyCooperativeTaxReferences as ref } from '../dist/historical-cooperative-netting.js';
import { mixedEarlyCooperativeDraft as draft } from '../dist/pdf/mixed-early-cooperative-draft.js';
import { annualNotionalTax } from '../dist/net-earnings.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import {
    coverageAudit,
    residualBlockerAudit,
    privateCooperativeSensitivity,
    cooperativeCompatibilityAudit,
} from '../scripts/pdf-coverage-audit.mjs';
import { get, cooperativeCareer, wage, insurance, year } from './pdf-estimate-fixtures.mjs';

// Invented sequential membership/wage periods, never authentic records.
const input = {
    year: 1990,
    cooperativeGross: 120000,
    cooperativeRecognisedDays: 181,
    cooperativeDivisorDays: 181,
    ordinaryRegular: 180000,
    ordinaryBonus: 10000,
    ordinaryExempt: 5000,
    ordinaryDays: 184,
};
const opts = { assumedExcludedCooperativeDays: 0, assumeReportedRegularIsEntireTaxableEligibleGross: true };
function layout(y = 1990) {
    const l = cooperativeCareer(
        y,
        { end: `${y}-06-30`, regular: 120000, contributionBase: 120000, paidPensionContribution: 12000 },
        { tenHourWorkdays: 90 },
    );
    const w = wage(y, { serial: 91, start: `${y}-07-01`, regular: 180000, bonus: 10000, exemptRegular: 5000 });
    l.earnings.push(w);
    l.insurance.push(insurance(w));
    reconcile(l);
    return l;
}
function reconcile(l) {
    const n = l.insurance.reduce((a, r) => a + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(n / 365), days: n % 365 });
}

test('1990 mixed reference aggregates regular, bonus and exempt money, annual tax once', () => {
    const a = ref(input);
    assert.equal(a.days, 365);
    assert.equal(a.regularAfterContributions, 270000);
    assert.equal(a.bonusAfterContributions, 9000);
    assert.equal(a.exemptAfterContributions, 4500);
    const s = a.mixedTaxPeriodReference,
        c = a.ordinaryCalendarReference;
    assert.equal(s.numerator, 181 * 365 + 184 * 360);
    assert.equal(s.denominator, 360 * 365);
    assert.equal(s.annualised, Math.round((270000 * s.denominator) / s.numerator) + 9000);
    assert.equal(s.taxBase, s.annualised - 12000);
    assert.deepEqual(c, { ...annualNotionalTax(1990, 365, 270000, 9000), net: c.net, valorised: c.valorised });
    assert.equal(c.net, 283500 - c.tax);
    assert.equal(s.net, 283500 - s.tax);
    assert.deepEqual([s.tax, c.tax, s.valorised, c.valorised], [58194, 58350, 10903909, 10896359]);
    const incorrectlySeparate =
        annualNotionalTax(1990, 181, 108000, 0).tax + annualNotionalTax(1990, 184, 162000, 9000).tax;
    assert.notEqual(c.tax, incorrectlySeparate);
});
test('hypothetical excluded cooperative days change divisor and calendar tax but not the special tax fraction', () => {
    const a = ref(input),
        b = ref({ ...input, cooperativeDivisorDays: 151 });
    assert.equal(b.days, 335);
    assert.deepEqual(a.mixedTaxPeriodReference, b.mixedTaxPeriodReference);
    assert.notEqual(a.ordinaryCalendarReference.tax, b.ordinaryCalendarReference.tax);
});
test('matching base and paid contribution are corroboration only, with every cell consumed once', () => {
    const r = get(layout()),
        a = draft(r, 1990, opts);
    assert.ok(a);
    assert.deepEqual(a.references, ref(input));
    assert.equal(a.ledger.cells.length, 14);
    assert.deepEqual(a.ledger.totals, { regular: 300000, bonus: 10000, exempt: 5000, deduction: 0 });
    assert.equal(
        a.ledger.cells.find((c) => c.source.serial === 90 && c.source.field === 'contributionBase').role,
        'corroborating',
    );
    assert.equal(
        a.ledger.cells.find((c) => c.source.serial === 90 && c.source.field === 'paidPensionContribution').role,
        'corroborating',
    );
    assert.equal(annualProposalInventory(r, year(r, 1990)).all().length, 0);
    assert.equal(
        estimatePdfComparison(r, { confirmations: [confirmPreparationAssumption(r, a.scope)] }).status,
        'unavailable',
    );
});
for (const y of [1988, 1989, 1990])
    test(`mixed reference generalises to ${y} including leap geometry`, () => {
        const a = draft(get(layout(y)), y, opts);
        assert.ok(a);
        assert.equal(a.references.days, y === 1988 ? 366 : 365);
    });
for (const [name, mutate] of [
    [
        'overlap',
        (l) => {
            l.earnings.at(-1).start = l.insurance.at(-1).start = '1990-06-30';
            l.insurance.at(-1).recognisedDays++;
            reconcile(l);
        },
    ],
    [
        'mismatched ownership',
        (l) => {
            l.earnings.at(-1).start = '1990-07-02';
        },
    ],
    [
        'different base',
        (l) => {
            l.earnings[0].contributionBase++;
        },
    ],
    [
        'different contribution',
        (l) => {
            l.earnings[0].paidPensionContribution++;
        },
    ],
    [
        'cooperative bonus',
        (l) => {
            l.earnings[0].bonus = 1;
        },
    ],
    [
        'ordinary service deficit',
        (l) => {
            l.insurance.at(-1).recognisedDays--;
            reconcile(l);
        },
    ],
    [
        'ordinary cooperative hint',
        (l) => {
            l.earnings.at(-1).agriculturalCooperativeEvidence = true;
        },
    ],
    [
        'missing workdays',
        (l) => {
            delete l.insurance[0].tenHourWorkdays;
        },
    ],
    [
        'unexpected category',
        (l) => {
            l.earnings.at(-1).category = 'contractor';
        },
    ],
    [
        'service statement mismatch',
        (l) => {
            l.serviceStatements[0].days++;
        },
    ],
    [
        'unpaid day',
        (l) => {
            l.earnings.at(-1).unpaidDays = 1;
        },
    ],
])
    test(`mixed draft withholds ${name}`, () => {
        const l = layout();
        mutate(l);
        assert.equal(draft(get(l), 1990, opts), undefined);
    });
for (const extra of [
    { year: 1991 },
    { cooperativeDivisorDays: 0 },
    { cooperativeDivisorDays: 182 },
    { ordinaryDays: 185 },
    { ordinaryRegular: 0 },
    { cooperativeGross: 0 },
    { ordinaryBonus: -1 },
])
    test(`invalid pure reference ${JSON.stringify(extra)}`, () =>
        assert.throws(() => ref({ ...input, ...extra }), RangeError));
test('mixed private output reports annual alternatives, never a partial career or row; residual remains amount-free', () => {
    const r = get(layout()),
        before = structuredClone(r),
        p = privateCooperativeSensitivity(r);
    assert.equal(p.status, 'research-only');
    assert.deepEqual(p.scenarios, []);
    assert.equal(p.mixedAnnualScenarios.length, 2);
    assert.ok(p.mixedAnnualScenarios.every((s) => s.wholeCareer === null));
    assert.equal(p.mixedAnnualScenarios[0].annualValorised.calendar, ref(input).ordinaryCalendarReference.valorised);
    assert.doesNotMatch(JSON.stringify(p), /"sources"|"serial"|"page"|"gross"|"row"|"ledger"/);
    const c = residualBlockerAudit(r).residualYears.find((y) => y.year === 1990).historicalCooperativeChecks;
    assert.deepEqual(c, { status: 'not-isolated', mixedNettingReferencesAvailable: true });
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    assert.deepEqual(r, before);
});

// A cross-year fully recognised ordinary relationship, with separately
// reported annual earnings. Dates and amounts are independently synthetic.
function crossYearLayout() {
    const l = layout(),
        w = l.earnings.at(-1),
        i = l.insurance.at(-1);
    i.end = '1991-06-30';
    i.recognisedDays = 365;
    w.bonus = 0;
    w.profitShare = 10000;
    reconcile(l);
    return l;
}
test('fully recognised cross-year ordinary insurance is clipped without splitting annual money or source refs', () => {
    const r = get(crossYearLayout()),
        before = structuredClone(r),
        a = draft(r, 1990, opts);
    assert.ok(a);
    assert.deepEqual(a.references, ref(input));
    assert.equal(a.ledger.cells.find((c) => c.source.serial === 91 && c.source.field === 'profitShare').role, 'bonus');
    assert.equal(a.scope.sources.filter((s) => s.table === 'insurance' && s.serial === 91).length, 1);
    assert.equal(a.ledger.totals.bonus, 10000);
    assert.equal(
        residualBlockerAudit(r).residualYears.find((y) => y.year === 1990).historicalCooperativeChecks
            .mixedNettingReferencesAvailable,
        true,
    );
    assert.equal(privateCooperativeSensitivity(r).mixedAnnualScenarios.length, 2);
    const c = cooperativeCompatibilityAudit(r).annual.find((a) => a.year === 1990);
    assert.equal(c.zeroExclusionReferenceAvailable, true);
    assert.equal(c.thirtyExclusionReferenceAvailable, true);
    assert.deepEqual(r, before);
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
});
for (const [name, mutate] of [
    [
        'partial cross-year recognition',
        (l) => {
            l.insurance.at(-1).recognisedDays--;
            reconcile(l);
        },
    ],
    [
        'cross-year earnings',
        (l) => {
            l.earnings.at(-1).end = '1991-06-30';
        },
    ],
    [
        'unmatched clipped interval',
        (l) => {
            l.earnings.at(-1).end = '1990-12-30';
        },
    ],
    [
        'cross-year cooperative insurance',
        (l) => {
            l.insurance[0].start = '1989-12-01';
            l.insurance[0].recognisedDays += 31;
            l.serviceStatements[0].start = '1989-12-01';
            reconcile(l);
        },
    ],
    [
        'ordinary workday units',
        (l) => {
            l.insurance.at(-1).tenHourWorkdays = 1;
        },
    ],
])
    test(`mixed draft rejects ${name}`, () => {
        const l = crossYearLayout();
        mutate(l);
        assert.equal(draft(get(l), 1990, opts), undefined);
    });

test('fully recognised ordinary insurance beginning before the review year clips at January 1', () => {
    const l = layout(),
        w = l.earnings.at(-1),
        i = l.insurance.at(-1),
        c = l.earnings[0],
        ci = l.insurance[0];
    Object.assign(w, { start: '1990-01-01', end: '1990-06-30', bonus: 0, profitShare: 10000 });
    Object.assign(i, { start: '1989-12-01', end: w.end, recognisedDays: 212 });
    Object.assign(c, { start: '1990-07-01', end: '1990-12-31' });
    Object.assign(ci, { start: c.start, end: c.end, recognisedDays: 184 });
    l.serviceStatements[0].start = '1989-12-01';
    reconcile(l);
    const a = draft(get(l), 1990, opts);
    assert.ok(a);
    assert.deepEqual(
        a.references,
        ref({ ...input, cooperativeRecognisedDays: 184, cooperativeDivisorDays: 184, ordinaryDays: 181 }),
    );
});
