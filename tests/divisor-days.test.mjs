import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewedDivisorDays } from '../dist/divisor-days.js';
import { divisorDraft, planDivisorDraft } from '../dist/pdf/divisor-draft.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { PrefillSession } from '../dist/pdf/prefill.js';
import { demoFields, emptyRows } from '../dist/form-data.js';

const interval = (start, end) => ({ start, end });
const full = interval('2019-01-01', '2019-12-31');
const middle = interval('2019-04-01', '2019-09-30');
const rel = (insurance, earnings = [insurance]) => ({ insurance, earnings });
const compute = (...r) => reviewedDivisorDays(2019, full, r);

test('concurrent full earning periods are counted once, not summed', () => {
    assert.deepEqual(compute(rel(full), rel(middle)), {
        days: 365,
        insuredDays: 365,
        concurrentDays: 183,
        excludedDays: 0,
    });
});
test('one concurrent relationship without earnings excludes its unpaid days even when the other pays', () => {
    const r = rel(middle, [interval('2019-04-01', '2019-05-31'), interval('2019-06-21', '2019-09-30')]);
    assert.deepEqual(compute(rel(full), r), { days: 345, insuredDays: 365, concurrentDays: 183, excludedDays: 20 });
});
test('two overlapping unpaid periods exclude their union, not twice the same days', () => {
    const a = rel(full, [interval(full.start, '2019-05-31'), interval('2019-06-11', full.end)]);
    const b = rel(middle, [interval(middle.start, '2019-06-05'), interval('2019-06-16', middle.end)]);
    assert.equal(compute(a, b).days, 350);
});
test('sequential relationships, uninsured gaps and a completely unpaid relationship', () => {
    assert.deepEqual(compute(rel(interval('2019-01-01', '2019-01-31')), rel(interval('2019-03-01', '2019-03-31'))), {
        days: 62,
        insuredDays: 62,
        concurrentDays: 0,
        excludedDays: 0,
    });
    assert.equal(compute(rel(full), rel(middle, [])).days, 182);
});
test('overlapping earning intervals within a reviewed relationship do not duplicate days', () => {
    assert.equal(compute(rel(full, [full, middle])).days, 365);
});
test('1997 boundary, leap day, partial award year and invalid intervals', () => {
    const old = interval('1996-01-01', '1996-12-31'),
        first = interval('1997-01-01', '1997-12-31'),
        leap = interval('2024-02-28', '2024-03-01'),
        award = interval('2026-01-01', '2026-03-15');
    assert.throws(() => reviewedDivisorDays(1996, old, [rel(old)]));
    assert.equal(reviewedDivisorDays(1997, first, [rel(first)]).days, 365);
    assert.equal(reviewedDivisorDays(2024, leap, [rel(leap)]).days, 3);
    assert.equal(reviewedDivisorDays(2026, award, [rel(award)]).days, 74);
    for (const r of [
        rel(interval('2019-02-30', '2019-03-05')),
        rel(middle, [full]),
        rel(interval(full.end, full.start)),
        rel(interval('2018-12-31', full.end)),
    ])
        assert.throws(() => compute(r));
    assert.throws(() => reviewedDivisorDays(2027, interval('2027-01-01', '2027-12-31'), []));
});

// Synthetic source records only. No real claimant information.
const wage = (extra = {}) => ({
    page: 2,
    serial: 1,
    ...full,
    category: 'employee',
    regular: 1500000,
    bonus: 0,
    profitShare: 0,
    exemptRegular: 0,
    exemptBonus: 0,
    contributionBase: 0,
    paidPensionContribution: null,
    unpaidDays: null,
    ...extra,
});
const business = wage({ serial: 2, ...middle, category: 'self-employed', regular: null, contributionBase: 300000 });
const insured = (extra = {}) => ({ page: 1, serial: 1, ...full, category: 'employee', recognisedDays: 365, ...extra });
const bi = insured({ serial: 2, ...middle, category: 'self-employed', recognisedDays: 183 });
const absence = wage({
    serial: 3,
    start: '2019-02-01',
    end: '2019-02-05',
    category: 'unpaid',
    sicknessBenefit: true,
    regular: null,
    unpaidDays: 5,
});
const layout = (earnings = [wage(), business], insurance = [insured(), bi], extra = {}) => ({
    earnings,
    insurance,
    issues: [],
    serviceStatements: [{ ...full, years: 1, days: 0 }],
    requiresReview: true,
    ...extra,
});
const start = '2026-12-01';
const review = (...args) => reviewRegistry(layout(...args), start);
const draft = (...args) => divisorDraft(review(...args), 2019);
test('PDF separate draft for uniquely associated ordinary concurrent records', () => {
    const r = review();
    assert.equal(r.years.find((y) => y.year === 2019).candidate, null);
    assert.deepEqual(divisorDraft(r, 2019), { days: 365, insuredDays: 365, concurrentDays: 183, excludedDays: 0 });
    assert.equal(draft([wage(), business, absence]).days, 360);
});
// Phase 281: classification/recognition must precede the calendar union.
for (const [name, rows] of [
    ['unclassified absence', [{ ...absence, sicknessBenefit: undefined }]],
    ['explicit unpaid leave', [{ ...absence, sicknessBenefit: undefined, unpaidLeave: true }]],
    ['conflicting sickness and leave', [{ ...absence, unpaidLeave: true }]],
    ['conflicting sickness hints', [{ ...absence, accidentSicknessBenefit: true }]],
    ['duplicate sickness', [absence, { ...absence, serial: 4 }]],
    ['overlapping sickness', [absence, { ...absence, serial: 4, start: '2019-02-04', end: '2019-02-08' }]],
    ['nonzero contribution', [{ ...absence, paidPensionContribution: 1 }]],
    ['negative monetary cell', [{ ...absence, regular: -1 }]],
    ['unsupported benefit evidence', [{ ...absence, kataEvidence: true }]],
])
    test(`phase 281 divisor draft rejects ${name}`, () => {
        const r = review([wage(), business, ...rows]);
        assert.equal(divisorDraft(r, 2019), undefined);
        const row = emptyRows().find((r) => r.year === 2019);
        assert.throws(() => planDivisorDraft(r, start, row), /Cannot stage divisor draft/);
    });
test('phase 281 divisor draft preserves disjoint supported sickness with unique ownership', () => {
    const second = { ...absence, serial: 4, start: '2019-02-06', end: '2019-02-08', unpaidDays: 3 };
    const r = review([wage(), business, second, absence]),
        before = structuredClone(r);
    assert.deepEqual(divisorDraft(r, 2019), { days: 357, insuredDays: 365, concurrentDays: 183, excludedDays: 8 });
    assert.deepEqual(r, before); // order-independent, no recognised-service rewrite
});
test('phase 281 supported employee sickness can fill an explicitly reported wage gap in a timing draft', () => {
    const a = wage({ end: '2019-01-31' }),
        b = wage({ serial: 4, start: '2019-02-06' });
    assert.deepEqual(draft([a, b, business, absence]), {
        days: 360,
        insuredDays: 365,
        concurrentDays: 183,
        excludedDays: 5,
    });
});
test('phase 281 supported sickness requires employee insurance, not only a unique nonemployee owner', () => {
    const self = wage({ category: 'self-employed', regular: null, contributionBase: 1500000 });
    const other = { ...business, category: 'contractor' };
    assert.equal(
        draft([self, other, absence], [insured({ category: 'self-employed' }), { ...bi, category: 'contractor' }]),
        undefined,
    );
});
test('phase 281 source identity and invalid calendar intervals cannot be hidden by timing draft', () => {
    assert.equal(draft([wage(), business, { ...absence, serial: 1 }]), undefined);
    assert.equal(draft([wage(), { ...business, serial: 1 }]), undefined);
    assert.equal(draft([wage(), business], [insured(), { ...bi, serial: 1 }]), undefined);
    const r = review();
    r.sourceRecords.earnings.pop();
    assert.equal(divisorDraft(r, 2019), undefined);
    const invalid = review([wage(), business, { ...absence, start: '2019-02-30', end: '2019-03-04', unpaidDays: 3 }]);
    assert.equal(divisorDraft(invalid, 2019), undefined);
});
test('PDF rejects absences in concurrent relationships without identity', () => {
    assert.equal(draft([wage(), business, { ...absence, start: '2019-05-01', end: '2019-05-05' }]), undefined);
    assert.equal(draft([wage(), business, { ...absence, start: '2019-03-30', end: '2019-04-03' }]), undefined);
});
test('PDF rejects missing coverage, duplicate or ambiguous records and unknown amounts', () => {
    for (const [e, i] of [
        [
            [wage(), { ...business, end: '2019-09-29' }],
            [insured(), bi],
        ],
        [
            [wage(), business, { ...business, serial: 3 }],
            [insured(), bi],
        ],
        [
            [wage(), business],
            [insured(), bi, { ...bi, serial: 3 }],
        ],
        [
            [wage(), business],
            [insured(), { ...bi, recognisedDays: 182 }],
        ],
        [
            [wage(), { ...business, regular: 200 }],
            [insured(), bi],
        ],
        [
            [wage(), { ...business, contributionBase: 0 }],
            [insured(), bi],
        ],
        [
            [wage(), { ...business, category: 'mixed-insured' }],
            [insured(), bi],
        ],
        [
            [wage(), business, { ...absence, unpaidDays: 4 }],
            [insured(), bi],
        ],
        [[wage(), business], [insured()]],
    ])
        assert.equal(draft(e, i), undefined);
});
test('conditional benefits and structural or document coverage failures block the divisor draft', () => {
    assert.equal(draft([wage(), business], [insured(), { ...bi, category: 'conditional-benefit' }]), undefined);
    assert.equal(draft(undefined, undefined, { issues: [{ page: 2, code: 'invalid-row' }] }), undefined);
    assert.equal(draft(undefined, undefined, { serviceStatements: [] }), undefined);
});
test('overlapping same-category insurance blocks previously possible clean and partial salary proposals', () => {
    const r = review([wage()], [insured(), insured({ serial: 2, ...middle, recognisedDays: 183 })]);
    const y = r.years.find((y) => y.year === 2019);
    assert.ok(y.issues.includes('overlapping-insurance'));
    assert.equal(y.candidate, null);
    assert.equal(y.partialCandidate, undefined);
});
test('staging only writes a blank divisor, invalidates confirmations and does not resolve the year', () => {
    const r = review(),
        session = new PrefillSession(r),
        row = {
            ...emptyRows().find((r) => r.year === 2019),
            regular: '123456',
            capConfirmed: true,
            ordinaryIncome: {
                kind: 'standard-entrepreneur',
                gross: '300000',
                paymentFrom: middle.start,
                paymentTo: middle.end,
                capDays: '',
                confirmed: true,
            },
            additionalOrdinaryIncome: {
                kind: 'standard-insured-mandate',
                gross: '10',
                paymentFrom: middle.start,
                paymentTo: middle.end,
                capDays: '',
                confirmed: true,
            },
        };
    const staged = planDivisorDraft(r, start, row);
    assert.equal(staged.days, '365');
    assert.equal(staged.regular, row.regular);
    assert.equal(staged.ordinaryIncome.gross, row.ordinaryIncome.gross);
    assert.equal(staged.capConfirmed, false);
    assert.equal(staged.ordinaryIncome.confirmed, false);
    assert.equal(staged.additionalOrdinaryIncome.confirmed, false);
    assert.throws(() => planDivisorDraft(r, start, staged));
    assert.throws(() => planDivisorDraft(r, '2026-12-02', row));
    const fields = { ...demoFields(), rows: emptyRows().map((x) => (x.year === 2019 ? staged : x)) };
    assert.equal(session.status(fields, 2019), 'pending');
    assert.throws(() => session.resolveManually(fields, 2019, 'manual'));
});
