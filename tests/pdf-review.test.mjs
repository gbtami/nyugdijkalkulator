import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewRegistry, acceptedRows } from '../dist/pdf/annual-review.js';
import { divisorDraft } from '../dist/pdf/divisor-draft.js';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { calculateForm, demoFields, emptyRows } from '../dist/form-data.js';

// Entirely invented records; no authentic dates, earnings or employer names.
const start = '2026-12-01';
const wage = (overrides = {}) => ({
    page: 2,
    serial: 1,
    start: '2022-01-01',
    end: '2022-12-31',
    category: 'employee',
    unpaidDays: null,
    regular: 5400000,
    bonus: 60000,
    profitShare: 0,
    exemptRegular: 0,
    exemptBonus: 0,
    contributionBase: 0,
    paidPensionContribution: 123456,
    ...overrides,
});
const insured = (overrides = {}) => ({
    page: 1,
    serial: 1,
    start: '2022-01-01',
    end: '2022-12-31',
    category: 'employee',
    recognisedDays: 365,
    ...overrides,
});
const absence = (overrides = {}) =>
    wage({
        serial: 2,
        start: '2022-02-01',
        end: '2022-02-05',
        category: 'unpaid',
        unpaidDays: 5,
        regular: null,
        bonus: null,
        profitShare: null,
        exemptRegular: null,
        exemptBonus: null,
        contributionBase: null,
        paidPensionContribution: null,
        ...overrides,
    });
const statement = { start: '2022-01-01', end: '2022-12-31', years: 1, days: 0 };
const layout = (earnings = [wage()], insurance = [insured()], extra = {}) => ({
    insurance,
    earnings,
    issues: [],
    serviceStatements: [statement],
    requiresReview: true,
    ...extra,
});
const get = (r, year = 2022) => reviewRegistry(r, start).years.find((y) => y.year === year);
function blocked(r, code, year = 2022) {
    const y = get(r, year);
    assert.equal(y.candidate, null);
    assert.ok(y.issues.includes(code), `${code} not found: ${y.issues.join(',')}`);
}

test('ordinary wages propose gross inputs, not actual paid contributions', () => {
    const r = reviewRegistry(layout(), start);
    assert.equal(r.recognisedDays, 365);
    assert.deepEqual(r.serviceIssues, []);
    assert.deepEqual(get(layout()).candidate, { regular: 5400000, bonus: 60000, exempt: 0, days: 365 });
    assert.deepEqual(acceptedRows(r, [2022]), [
        { year: 2022, regular: '5400000', bonus: '60000', exempt: '0', days: '365', capConfirmed: false },
    ]);
    assert.equal(r.requiresReview, true);
});
test('sequential earnings aggregate within a year', () => {
    const a = wage({ end: '2022-06-30', regular: 2200000, bonus: 20000 });
    const b = wage({ serial: 2, start: '2022-07-01', regular: 3300000, bonus: 30000 });
    assert.deepEqual(get(layout([a, b])).candidate, { regular: 5500000, bonus: 50000, exempt: 0, days: 365 });
});
test('disjoint classified sickness intervals subtract inclusive days exactly once', () => {
    const r = layout([
        wage(),
        absence({ sicknessBenefit: true }),
        absence({ serial: 3, start: '2022-02-06', end: '2022-02-08', unpaidDays: 3, sicknessBenefit: true }),
    ]);
    assert.equal(get(r).candidate.days, 357);
});
for (const [name, rows] of [
    ['explicit unpaid leave', [absence({ unpaidLeave: true })]],
    ['unclassified absence', [absence()]],
    ['contradictory hints', [absence({ unpaidLeave: true, sicknessBenefit: true })]],
    ['accident sickness outside supported interval', [absence({ accidentSicknessBenefit: true })]],
    ['duplicate sickness', [absence({ sicknessBenefit: true }), absence({ serial: 3, sicknessBenefit: true })]],
    [
        'overlapping sickness',
        [
            absence({ sicknessBenefit: true }),
            absence({ serial: 3, start: '2022-02-04', end: '2022-02-06', unpaidDays: 3, sicknessBenefit: true }),
        ],
    ],
    ['negative monetary cell', [absence({ sicknessBenefit: true, regular: -1 })]],
])
    test(`phase 279 generic fully recognised wage rejects ${name}`, () => {
        const l = layout([wage(), ...rows]),
            r = reviewRegistry(l, start),
            y = get(l);
        assert.equal(r.recognisedDays, 365);
        assert.deepEqual(r.serviceIssues, []);
        assert.equal(y.candidate, null);
        assert.equal(y.documentCandidate, undefined);
        assert.equal(y.partialCandidate, undefined);
        assert.ok(y.issues.includes('absence-recognition-unresolved'));
        assert.throws(() => acceptedRows(r, [2022]));
        assert.throws(() => acceptedRows(r, [2022], true));
        assert.equal(divisorDraft(r, 2022), undefined);
    });
test('phase 279 boundary-year document candidate cannot bypass the absence guard', () => {
    const w = wage({ end: '2022-06-30' }),
        i = insured({ end: w.end, recognisedDays: 181 });
    const l = layout([w, absence({ unpaidLeave: true })], [i], {
        serviceStatements: [{ ...statement, end: w.end, years: 0, days: 181 }],
    });
    const y = get(l);
    assert.ok(y.issues.includes('partial-document-year'));
    assert.ok(y.issues.includes('absence-recognition-unresolved'));
    assert.equal(y.documentCandidate, undefined);
    assert.equal(y.partialCandidate, undefined);
    l.earnings[1] = absence({ sicknessBenefit: true });
    assert.equal(get(l).documentCandidate.days, 176);
});
test('phase 279 sickness ownership must be unique even across successive fully recognised insurance rows', () => {
    const i = insured({ end: '2022-02-03', recognisedDays: 34 }),
        j = insured({ serial: 2, start: '2022-02-04', recognisedDays: 331 });
    const l = layout([wage(), absence({ sicknessBenefit: true })], [i, j]);
    blocked(l, 'absence-recognition-unresolved');
    assert.equal(get(l).partialCandidate, undefined);
});
test('unpaid day mismatch, nonzero amounts and unmatched absences require manual review', () => {
    blocked(layout([wage(), absence({ unpaidDays: 4 })]), 'unpaid-ambiguous');
    blocked(layout([wage(), absence({ regular: 10 })]), 'unpaid-ambiguous');
    blocked(layout([wage({ start: '2022-03-01' }), absence()]), 'unpaid-unmatched');
});
test('overlapping wage records never automatically double count money or days', () => {
    blocked(layout([wage(), wage({ serial: 2, regular: 100000 })]), 'overlapping-earnings');
});
test('conditional benefits and unknown categories cannot silently be included or dropped', () => {
    for (const category of ['conditional-benefit', 'other', 'ambiguous', undefined])
        blocked(
            layout([wage({ category })]),
            category === 'conditional-benefit' ? 'conditional-benefit' : 'unrecognised-category',
        );
});
test('contribution base, profit share, tax-exempt bonus and unexpected exempt wages are explicit flags', () => {
    for (const [field, code] of [
        ['contributionBase', 'contribution-base'],
        ['profitShare', 'profit-share'],
        ['exemptBonus', 'exempt-bonus'],
        ['exemptRegular', 'exempt-after-1990'],
    ])
        blocked(layout([wage({ [field]: 20 })]), code);
    blocked(layout([wage({ regular: null })]), 'missing-regular');
});
test('missing earnings and insurance coverage cannot silently become zero', () => {
    blocked(layout([]), 'no-earnings-record');
    blocked(layout([wage({ end: '2022-11-30' })]), 'missing-earnings');
    blocked(layout([wage()], [insured({ recognisedDays: 350 })]), 'insurance-coverage');
});
test('structural issues and unconfirmed or partial coverage prevent proposals', () => {
    blocked(layout([wage()], [insured()], { issues: [{ page: 2, code: 'invalid-row' }] }), 'layout-issues');
    blocked(layout([wage()], [insured()], { serviceStatements: [] }), 'coverage-unconfirmed');
    const part = wage({ start: '2022-02-01' });
    const ins = insured({ start: '2022-02-01', recognisedDays: 334 });
    blocked(
        layout([part], [ins], { serviceStatements: [{ start: '2022-02-01', end: '2022-12-31', years: 0, days: 334 }] }),
        'partial-document-year',
    );
    blocked(layout(), 'outside-document', 2025);
});
test('service statement conflicts and overlaps remain independent review flags', () => {
    let r = reviewRegistry(
        layout([wage()], [insured()], { serviceStatements: [statement, { ...statement, days: 1 }] }),
        start,
    );
    assert.equal(r.coverage, null);
    assert.ok(r.serviceIssues.includes('unconfirmed-service'));
    r = reviewRegistry(layout([wage()], [insured(), insured({ serial: 2 })]), start);
    assert.ok(r.serviceIssues.includes('service-mismatch'));
    assert.ok(r.serviceIssues.includes('overlapping-insurance'));
});
test('historical ceilings, mixed earnings and cross-year amounts are not guessed', () => {
    const old = (year, regular) =>
        layout(
            [wage({ start: `${year}-01-01`, end: `${year}-12-31`, regular })],
            [insured({ start: `${year}-01-01`, end: `${year}-12-31`, recognisedDays: 365 })],
            { serviceStatements: [{ start: `${year}-01-01`, end: `${year}-12-31`, years: 1, days: 0 }] },
        );
    blocked(old(1993, 500000), 'early-ceiling', 1993);
    blocked(old(2001, 20000000), 'mixed-ceiling', 2001);
    blocked(layout([wage({ end: '2023-01-05' })]), 'cross-year-record');
});
test('award year partial period must not include future earnings', () => {
    const r = layout(
        [wage({ start: '2026-01-01', end: '2026-12-31' })],
        [insured({ start: '2026-01-01', end: '2026-12-31' })],
        { serviceStatements: [{ start: '2026-01-01', end: '2026-12-31', years: 1, days: 0 }] },
    );
    blocked(r, 'after-start', 2026);
    assert.ok(reviewRegistry(r, start).serviceIssues.includes('service-after-start'));
});
test('acceptance requires an explicit unique selection of eligible proposals', () => {
    const r = reviewRegistry(layout(), start);
    assert.deepEqual(acceptedRows(r, []), []);
    assert.throws(() => acceptedRows(r, [2025]));
    assert.throws(() => acceptedRows(r, [2022, 2022]));
    assert.throws(() =>
        calculateForm({
            ...demoFields(),
            rows: emptyRows().map((row) => acceptedRows(r, [2022]).find((x) => x.year === row.year) ?? row),
            confirmed: false,
        }),
    );
});
test('narrative statement is extracted and duplicate copies deduplicated without returning raw text', () => {
    const text =
        'A 2002.01.01. és 2006.12.31. dátum közötti időszakra vonatkozóan Ön összesen 4 év 12 nap nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel';
    const pages = [1, 2].map((page) => ({ page, width: 842, runs: [{ text, x: 20, y: 80, width: 600 }] }));
    assert.deepEqual(extractRegistryLayout(pages).serviceStatements, [
        { start: '2002-01-01', end: '2006-12-31', years: 4, days: 12 },
    ]);
});
test('registry row limit bounds review work', () => {
    assert.throws(() => reviewRegistry(layout(Array.from({ length: 5001 }, () => wage())), start), /row limit/);
});
test('ordinary tax-exempt earnings can be proposed only for supported historical years', () => {
    const a = wage({ start: '1988-01-01', end: '1988-12-31', regular: 120000, exemptRegular: 8000, bonus: 0 });
    const i = insured({ start: a.start, end: a.end, recognisedDays: 366 });
    const r = layout([a], [i], { serviceStatements: [{ start: a.start, end: a.end, years: 1, days: 1 }] });
    assert.deepEqual(get(r, 1988).candidate, { regular: 120000, bonus: 0, exempt: 8000, days: 366 });
});

test('insurance-only conditional benefit evidence blocks a clean-looking wage proposal', () => {
    const r = layout(
        [wage()],
        [
            insured(),
            insured({
                page: 3,
                serial: 2,
                category: 'conditional-benefit',
                start: '2022-04-01',
                end: '2022-04-30',
                recognisedDays: 30,
            }),
        ],
    );
    blocked(r, 'conditional-benefit');
    blocked(r, 'conditional-overlap');
    assert.deepEqual(get(r).conditionalSources, [{ page: 3, serial: 2, table: 'insurance' }]);
});
test('conditional earnings sources and concurrent employment are flagged separately', () => {
    const r = layout([
        wage(),
        wage({ serial: 2, category: 'conditional-benefit', start: '2022-05-01', end: '2022-05-31' }),
    ]);
    blocked(r, 'conditional-overlap');
    assert.deepEqual(get(r).conditionalSources, [{ page: 2, serial: 2, table: 'earnings' }]);
});
test('sequential benefit and wage records are not falsely flagged as concurrent', () => {
    const r = layout([
        wage({ end: '2022-06-30' }),
        wage({ serial: 2, category: 'conditional-benefit', start: '2022-07-01' }),
    ]);
    blocked(r, 'conditional-benefit');
    assert.ok(!get(r).issues.includes('conditional-overlap'));
});

test('unrecognised insurance category blocks otherwise clean earnings and retains source references', () => {
    const r = layout([wage()], [insured(), insured({ page: 3, serial: 2, category: 'ambiguous' })]);
    blocked(r, 'unrecognised-category');
    assert.deepEqual(get(r).insuranceSources, [
        { page: 1, serial: 1 },
        { page: 3, serial: 2 },
    ]);
});
test('structural warning details retain only issue code and page', () => {
    const r = reviewRegistry(layout([wage()], [insured()], { issues: [{ page: 2, code: 'invalid-row' }] }), start);
    assert.deepEqual(r.layoutIssues, [{ page: 2, code: 'invalid-row' }]);
    assert.equal(r.years.find((y) => y.year === 2022).candidate, null);
});

test('sequential ordinary earnings remain a partial proposal alongside a conditional benefit', () => {
    const a = wage({ end: '2022-06-30', regular: 2500000, bonus: 20000 });
    const b = wage({
        serial: 2,
        start: '2022-07-01',
        category: 'conditional-benefit',
        regular: null,
        contributionBase: 200000,
    });
    const r = layout(
        [a, b],
        [
            insured({ end: a.end, recognisedDays: 181 }),
            insured({ serial: 2, start: b.start, recognisedDays: 184, category: 'conditional-benefit' }),
        ],
    );
    const y = get(r);
    assert.equal(y.candidate, null);
    assert.deepEqual(y.partialCandidate, { regular: 2500000, bonus: 20000, exempt: 0, days: 181 });
    assert.deepEqual(y.partialSources, [{ page: 2, serial: 1 }]);
    assert.throws(() => acceptedRows(reviewRegistry(r, start), [2022]));
    assert.equal(acceptedRows(reviewRegistry(r, start), [2022], true)[0].days, '181');
});
test('concurrent benefit or ambiguous role prevents using an overlapping salary without splitting it', () => {
    for (const category of ['conditional-benefit', 'ambiguous']) {
        const r = layout([wage(), wage({ serial: 2, category, start: '2022-04-01', end: '2022-04-30' })]);
        assert.equal(get(r).partialCandidate, undefined);
    }
});
test('partial ordinary days subtract only matched disjoint sickness periods', () => {
    const a = wage({ end: '2022-09-30', regular: 3000000 });
    const b = wage({ serial: 3, start: '2022-10-01', category: 'other', regular: null, contributionBase: 100000 });
    const y = get(
        layout([
            a,
            absence({ sicknessBenefit: true }),
            b,
            absence({ serial: 4, start: '2022-02-06', end: '2022-02-08', unpaidDays: 3, sicknessBenefit: true }),
        ]),
    );
    assert.equal(y.partialCandidate.days, 265);
    assert.equal(y.partialSources.length, 3);
    for (const row of [absence({ unpaidDays: 2, sicknessBenefit: true }), absence(), absence({ unpaidLeave: true })])
        assert.equal(get(layout([a, row, b])).partialCandidate, undefined);
    assert.equal(
        get(layout([a, absence({ sicknessBenefit: true }), b, absence({ serial: 4, sicknessBenefit: true })]))
            .partialCandidate,
        undefined,
    );
});
test('pre-1997 overlapping alternative occupations and early ceilings are not simplified automatically', () => {
    const a = wage({ start: '1994-01-01', end: '1994-12-31', regular: 100000, bonus: 0 });
    const b = wage({ ...a, serial: 2, category: 'self-employed', regular: null, contributionBase: 50000 });
    const i = insured({ start: a.start, end: a.end });
    const l = layout([a, b], [i], { serviceStatements: [{ start: a.start, end: a.end, years: 1, days: 0 }] });
    assert.equal(get(l, 1994).partialCandidate, undefined);
    const old = JSON.parse(JSON.stringify(l).replaceAll('1994', '1993'));
    assert.equal(get(old, 1993).partialCandidate, undefined);
});
test('sole-proprietor contribution base remains visible but is not converted into employee salary', () => {
    const a = wage({ category: 'self-employed', regular: null, contributionBase: 200000 });
    const y = get(layout([a], [insured({ category: 'self-employed' })]));
    assert.ok(y.issues.includes('self-employed'));
    assert.equal(y.candidate, null);
    assert.equal(y.partialCandidate, undefined);
});
test('structural failures and absent coverage cannot generate partial proposals', () => {
    for (const extra of [{ issues: [{ page: 2, code: 'invalid-row' }] }, { serviceStatements: [] }]) {
        const y = get(
            layout(
                [wage({ end: '2022-06-30' }), wage({ serial: 2, start: '2022-07-01', category: 'other' })],
                [insured()],
                extra,
            ),
        );
        assert.equal(y.partialCandidate, undefined);
    }
});

for (const category of ['company-member', 'primary-company-member', 'mixed-insured', 'contractor'])
    test(`${category}: ordinary insured hint, not a benefit or automatic salary`, () => {
        const a = wage({ category, regular: null, contributionBase: 200000 });
        const r = layout([a], [insured({ category })]);
        const y = get(r);
        assert.ok(y.issues.includes('insured-income-regime'));
        assert.ok(y.issues.includes('contribution-base'));
        assert.ok(!y.issues.includes('conditional-benefit'));
        assert.ok(!y.issues.includes('unrecognised-category'));
        assert.ok(!y.issues.includes('missing-regular'));
        assert.equal(y.candidate, null);
        assert.equal(y.partialCandidate, undefined);
        assert.throws(() => acceptedRows(reviewRegistry(r, start), [2022], true));
    });
test('nonemployee insured income overlapping conditional benefit is also flagged', () => {
    const a = wage({ category: 'self-employed', regular: null, contributionBase: 200000 });
    const r = layout(
        [a],
        [
            insured({ category: 'self-employed' }),
            insured({
                serial: 2,
                category: 'conditional-benefit',
                start: '2022-03-01',
                end: '2022-03-05',
                recognisedDays: 5,
            }),
        ],
    );
    blocked(r, 'conditional-overlap');
});

// Independent fictional contractual records, not an actual person's data.
test('ordinary employment does not establish insurance for separate contractual earnings', () => {
    for (const category of ['contractor', 'other-work']) {
        for (const paidPensionContribution of [null, 0, 3200]) {
            const r = layout([
                wage(),
                wage({
                    serial: 2,
                    category,
                    start: '2022-04-01',
                    end: '2022-04-30',
                    regular: null,
                    bonus: null,
                    contributionBase: 32000,
                    paidPensionContribution,
                }),
            ]);
            blocked(r, 'contractual-coverage-unconfirmed');
            const review = reviewRegistry(r, start);
            assert.equal(review.sourceRecords.earnings.length, 2);
            assert.throws(() => acceptedRows(review, [2022]));
        }
    }
});
test('partially recognised or wrong category coverage is not full contractual coverage', () => {
    const w = wage({ category: 'contractor', regular: null, contributionBase: 840000, bonus: 0 });
    for (const i of [
        insured({ category: 'contractor', recognisedDays: 364 }),
        insured({ category: 'other-work' }),
        insured({ category: 'contractor', end: '2022-12-30', recognisedDays: 364 }),
    ]) {
        blocked(layout([w], [i]), 'contractual-coverage-unconfirmed');
    }
});
test('matching contractual coverage is a date/category hint only, not a verified regime', () => {
    for (const category of ['contractor', 'other-work']) {
        const w = wage({ category, regular: null, bonus: 0, contributionBase: 840000 });
        const r = layout([w], [insured({ category })]);
        const y = get(r);
        assert.ok(!y.issues.includes('contractual-coverage-unconfirmed'));
        assert.equal(y.candidate, null);
        assert.ok(y.issues.includes(category === 'contractor' ? 'insured-income-regime' : 'unrecognised-category'));
    }
});

test('EKHO evidence from either table blocks both full and partial ordinary proposals', () => {
    for (const [a, i] of [
        [true, false],
        [false, true],
        [true, true],
    ]) {
        for (const contributionBase of [null, 0, 610000, 1000000]) {
            const records = [
                wage(),
                wage({
                    serial: 2,
                    category: a ? 'ekho' : 'employee',
                    regular: null,
                    contributionBase,
                    start: '2022-05-01',
                    end: '2022-05-31',
                }),
            ];
            const insurance = [
                insured(),
                ...(i
                    ? [
                          insured({
                              serial: 2,
                              category: 'ekho',
                              start: '2022-05-01',
                              end: '2022-05-31',
                              recognisedDays: 31,
                          }),
                      ]
                    : []),
            ];
            const r = reviewRegistry(layout(records, insurance), start),
                y = r.years.find((y) => y.year === 2022);
            assert.ok(y.issues.includes('ekho-unresolved'));
            assert.equal(y.candidate, null);
            assert.equal(y.partialCandidate, undefined);
            assert.equal(r.sourceRecords.earnings[1].contributionBase, contributionBase);
            assert.throws(() => acceptedRows(r, [2022], true));
        }
    }
});

test('EKHO evidence coexisting with a benefit still blocks all proposals', () => {
    const r = reviewRegistry(
        layout([wage({ category: 'conditional-benefit', ekhoEvidence: true })], [insured()]),
        start,
    );
    const y = r.years.find((y) => y.year === 2022);
    assert.ok(y.issues.includes('ekho-unresolved'));
    assert.ok(y.issues.includes('conditional-benefit'));
    assert.equal(y.candidate, null);
    assert.equal(y.partialCandidate, undefined);
    assert.equal(r.sourceRecords.earnings[0].ekhoEvidence, true);
});

function historicExempt(year, overrides = {}) {
    const a = wage({
        start: `${year}-01-01`,
        end: `${year}-12-31`,
        regular: 93000,
        bonus: 15000,
        exemptRegular: 2000,
        exemptBonus: 5000,
        ...overrides,
    });
    const i = insured({
        start: a.start,
        end: a.end,
        recognisedDays: (Date.parse(a.end) - Date.parse(a.start)) / 86400000 + 1,
    });
    return layout([a], [i], {
        serviceStatements: [{ start: a.start, end: a.end, years: 1, days: i.recognisedDays - 365 }],
    });
}
for (const year of [1988, 1989, 1990])
    test(`aggregates both explicitly exempt columns once in ${year}`, () => {
        const l = historicExempt(year),
            copy = structuredClone(l),
            r = reviewRegistry(l, start),
            y = r.years.find((x) => x.year === year);
        assert.deepEqual(y.issues, []);
        assert.deepEqual(y.candidate, { regular: 93000, bonus: 15000, exempt: 7000, days: year === 1988 ? 366 : 365 });
        assert.equal(r.sourceRecords.earnings[0].exemptRegular, 2000);
        assert.equal(r.sourceRecords.earnings[0].exemptBonus, 5000);
        assert.equal(acceptedRows(r, [year])[0].exempt, '7000');
        assert.deepEqual(l, copy);
    });
test('1991 transition blocks exempt bonuses even when another ordinary wage could be selected', () => {
    const l = historicExempt(1991, { start: '1991-01-01', end: '1991-06-30', exemptRegular: null });
    const b = wage({ serial: 2, start: '1991-07-01', end: '1991-12-31', regular: 60000, bonus: 0 });
    l.earnings.push(b);
    l.insurance.push(insured({ serial: 2, start: b.start, end: b.end, recognisedDays: 184 }));
    l.serviceStatements = [{ start: '1991-01-01', end: '1991-12-31', years: 1, days: 0 }];
    const r = reviewRegistry(l, start),
        y = r.years.find((x) => x.year === 1991);
    assert.ok(y.issues.includes('exempt-bonus'));
    assert.equal(y.candidate, null);
    assert.equal(y.partialCandidate, undefined);
    assert.throws(() => acceptedRows(r, [1991], true));
});
for (const regular of [null, 0])
    test(`standalone historic exempt bonus without positive wages (${regular}) is not evidence of paid days`, () => {
        const l = historicExempt(1988, { regular, bonus: null, exemptRegular: null });
        blocked(l, 'exempt-bonus', 1988);
        assert.equal(get(l, 1988).partialCandidate, undefined);
    });
for (const [field, value, issue] of [
    ['contributionBase', 2000, 'contribution-base'],
    ['ekhoEvidence', true, 'ekho-unresolved'],
    ['category', 'contractor', 'exempt-bonus'],
])
    test(`historical exempt bonus does not bypass ${issue}`, () => {
        blocked(historicExempt(1988, { [field]: value }), issue, 1988);
    });
test('overlapping historical wage rows with exempt bonuses remain unresolved', () => {
    const l = historicExempt(1988);
    l.earnings.push({ ...l.earnings[0], serial: 2 });
    blocked(l, 'overlapping-earnings', 1988);
});
test('historical sequential wage and exempt bonus records aggregate without extra days', () => {
    const l = historicExempt(1988);
    l.earnings[0].end = '1988-06-30';
    l.earnings.push({
        ...l.earnings[0],
        serial: 2,
        start: '1988-07-01',
        end: '1988-12-31',
        regular: 30000,
        bonus: 0,
        exemptRegular: null,
        exemptBonus: 3000,
    });
    assert.deepEqual(get(l, 1988).candidate, { regular: 123000, bonus: 15000, exempt: 10000, days: 366 });
});

// Phase 83: equal extracted values are a warning, not deduplication evidence.
for (const category of [
    'employee',
    'contractor',
    'self-employed',
    'company-member',
    'primary-company-member',
    'mixed-insured',
    'other-work',
])
    test(`identical-looking ${category} rows remain separate and unresolved`, () => {
        const a = wage({ category }),
            b = { ...a, page: 3, serial: 9 };
        const r = reviewRegistry(layout([a, b], [insured({ category })]), start),
            y = r.years.find((y) => y.year === 2022);
        assert.ok(y.issues.includes('overlapping-earnings'));
        assert.ok(y.issues.includes('identical-looking-earnings'));
        assert.equal(y.candidate, null);
        assert.equal(y.partialCandidate, undefined);
        assert.deepEqual(r.sourceRecords.earnings, [a, b]);
        assert.throws(() => acceptedRows(r, [2022], true));
    });
for (const [label, changes] of [
    ['different amount', { regular: 5400001 }],
    ['different contribution', { paidPensionContribution: 123457 }],
    ['different absence field', { unpaidDays: 0 }],
    ['different optional cell', { bonus: null }],
    ['different end', { end: '2022-10-01' }],
    ['standalone bonus', { regular: null, bonus: 10000 }],
    ['different label in company family', { category: 'primary-company-member' }],
    ['different label in contract family', { category: 'other-work' }],
])
    test(`overlap with ${label} is not an identical-looking record`, () => {
        const category =
            changes.category === 'primary-company-member'
                ? 'company-member'
                : changes.category === 'other-work'
                  ? 'contractor'
                  : 'employee';
        const a = wage({ category }),
            b = { ...a, serial: 2, ...changes };
        const y = get(layout([b, a], [insured({ category })]));
        assert.ok(y.issues.includes('overlapping-earnings'));
        assert.ok(!y.issues.includes('identical-looking-earnings'));
        assert.equal(y.partialCandidate, undefined);
    });
test('nested intervals and inclusive boundary overlap are detected independent of order', () => {
    const a = wage({ end: '2022-10-01' }),
        b = wage({ serial: 2, start: '2022-02-01', end: '2022-03-01' }),
        c = wage({ serial: 3, start: '2022-10-01' });
    for (const rows of [
        [a, b, c],
        [c, b, a],
    ])
        assert.ok(get(layout(rows)).issues.includes('overlapping-earnings'));
});
test('adjacent ordinary base records and distinct concurrent category families are not same-family overlap', () => {
    const a = wage({ category: 'contractor', end: '2022-06-30', regular: null, contributionBase: 1000000 });
    const b = wage({ ...a, serial: 2, start: '2022-07-01', end: '2022-12-31' });
    assert.ok(!get(layout([a, b], [insured({ category: 'contractor' })])).issues.includes('overlapping-earnings'));
    const c = wage({ serial: 3 });
    assert.ok(
        !get(layout([c, a], [insured(), insured({ serial: 2, category: 'contractor' })])).issues.includes(
            'overlapping-earnings',
        ),
    );
});
test('overlap in one part of a year prevents partial transfer of otherwise clean wages', () => {
    const a = wage({ end: '2022-06-30' }),
        b = wage({ serial: 2, start: '2022-07-01', category: 'contractor' }),
        c = { ...b, serial: 3 };
    const r = reviewRegistry(layout([a, b, c], [insured()]), start),
        y = r.years.find((y) => y.year === 2022);
    assert.ok(y.issues.includes('overlapping-earnings'));
    assert.equal(y.partialCandidate, undefined);
    assert.throws(() => acceptedRows(r, [2022], true));
});

// Phase 84: a taxable nonregular payment, not a second set of paid days.
for (const y of [1988, 1989, 1990, 1991])
    test(`pre-ceiling ordinary profit share ${y} combines with bonus`, () => {
        const l = historicExempt(y, {
                profitShare: 7000,
                ...(y === 1991 ? { exemptRegular: null, exemptBonus: null } : {}),
            }),
            copy = structuredClone(l);
        const r = reviewRegistry(l, start),
            a = r.years.find((x) => x.year === y);
        assert.deepEqual(a.issues, []);
        assert.deepEqual(a.candidate, {
            regular: 93000,
            bonus: 22000,
            exempt: y === 1991 ? 0 : 7000,
            days: y === 1988 ? 366 : 365,
        });
        assert.equal(r.sourceRecords.earnings[0].bonus, 15000);
        assert.equal(r.sourceRecords.earnings[0].profitShare, 7000);
        assert.equal(acceptedRows(r, [y])[0].bonus, '22000');
        assert.deepEqual(l, copy);
    });
for (const [name, overrides] of [
    ['zero regular', { regular: 0 }],
    ['missing regular', { regular: null }],
    ['fractional', { profitShare: 0.5 }],
    ['negative', { profitShare: -1 }],
    ['nonemployee', { category: 'contractor' }],
])
    test(`profit share refuses ${name}`, () => {
        const l = historicExempt(1989, { profitShare: 7000, ...overrides });
        blocked(l, 'profit-share', 1989);
        assert.equal(get(l, 1989).partialCandidate, undefined);
    });
for (const y of [1992, 1993, 1994, 2013, 2025])
    test(`profit share ${y} remains outside the audited mapping`, () => {
        const l = historicExempt(y, { profitShare: 7000, exemptRegular: null, exemptBonus: null });
        blocked(l, 'profit-share', y);
        assert.equal(get(l, y).partialCandidate, undefined);
    });
test('unresolved profit-share record prevents otherwise usable partial wage proposal', () => {
    const l = historicExempt(1989, {
        end: '1989-06-30',
        profitShare: 7000,
        regular: 0,
        exemptRegular: null,
        exemptBonus: null,
    });
    l.earnings.push({
        ...l.earnings[0],
        serial: 2,
        start: '1989-07-01',
        end: '1989-12-31',
        regular: 90000,
        profitShare: null,
    });
    l.insurance[0].end = '1989-12-31';
    l.insurance[0].recognisedDays = 365;
    l.serviceStatements = [{ start: '1989-01-01', end: '1989-12-31', years: 1, days: 0 }];
    const r = reviewRegistry(l, start),
        a = r.years.find((x) => x.year === 1989);
    assert.ok(a.issues.includes('profit-share'));
    assert.equal(a.partialCandidate, undefined);
    assert.throws(() => acceptedRows(r, [1989], true));
});
test('supported profit sharing does not bypass overlapping earnings', () => {
    const l = historicExempt(1988, { profitShare: 7000 });
    l.earnings.push({ ...l.earnings[0], serial: 2 });
    blocked(l, 'overlapping-earnings', 1988);
});

test('cross-year profit share has no automatic allocation in either year', () => {
    const l = historicExempt(1989, { end: '1990-01-31', profitShare: 7000 });
    for (const y of [1989, 1990]) {
        blocked(l, 'profit-share', y);
        assert.equal(get(l, y).partialCandidate, undefined);
    }
});
test('sequential historical profit-sharing rows aggregate once with distinct exempt payments', () => {
    const l = historicExempt(1988, { profitShare: 7000 });
    l.earnings[0].end = '1988-06-30';
    l.earnings.push({
        ...l.earnings[0],
        serial: 2,
        start: '1988-07-01',
        end: '1988-12-31',
        regular: 30000,
        bonus: 1000,
        profitShare: 3000,
        exemptRegular: null,
        exemptBonus: 1000,
    });
    assert.deepEqual(get(l, 1988).candidate, { regular: 123000, bonus: 26000, exempt: 8000, days: 366 });
});

// Phase 91: the narrative parser accepts entitlement statements only.
const serviceNarrative = (kind, years = 4, days = 12) =>
    `A 2002.01.01. és 2006.12.31. dátum közötti időszakra vonatkozóan Ön összesen ${years} év ${days} nap ${kind}`;
const narrativePage = (text, page = 1) => ({ page, width: 842, runs: [{ text, x: 20, y: 80, width: 600 }] });
for (const kind of [
    'nyugdíj összegének megállapításához figyelembe vehető szolgálati idővel',
    'nők kedvezményes nyugdíjára jogosító idővel',
    'arányosan elismert szolgálati idővel',
])
    test(`entitlement parser does not accept ${kind}`, () => {
        const result = extractRegistryLayout([narrativePage(serviceNarrative(kind))]);
        assert.deepEqual(result.serviceStatements, []);
        const review = reviewRegistry(
            layout([wage()], [insured()], { serviceStatements: result.serviceStatements }),
            start,
        );
        assert.equal(review.recognisedDays, null);
        assert.ok(review.serviceIssues.includes('unconfirmed-service'));
    });
test('separate amount-service statement cannot override entitlement narrative', () => {
    const result = extractRegistryLayout([
        narrativePage(
            serviceNarrative('nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel') +
                ' ' +
                serviceNarrative('nyugdíj összegének megállapításához figyelembe vehető szolgálati idővel', 3, 20),
        ),
    ]);
    assert.deepEqual(result.serviceStatements, [{ start: '2002-01-01', end: '2006-12-31', years: 4, days: 12 }]);
});

// Invented dates and counts; only the narrative wording varies.
const entitlementLabel = 'nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel';
const expectedService = { start: '2002-01-01', end: '2006-12-31', years: 4, days: 12 };
for (const prefix of ['A', 'A kimutatáson szereplő adatok alapján a(z)', 'A nyilvántartás szerint']) {
    for (const range of ['dátum közötti', 'közötti']) {
        test(`service statement with ${prefix} and ${range}`, () => {
            const lines = [
                `${prefix} 2002.01.01 és 2006.12.31 ${range} időszakra vonatkozóan Ön`,
                'összesen',
                `4 év 12 nap ${entitlementLabel}`,
                'rendelkezik.',
            ];
            const p = {
                page: 1,
                width: 842,
                runs: lines.map((text, i) => ({ text, x: 20, y: 80 + i * 14, width: 600 })),
            };
            assert.deepEqual(extractRegistryLayout([p]).serviceStatements, [expectedService]);
        });
    }
}
test('different introductions deduplicate identical entitlement statements', () => {
    const a = serviceNarrative(entitlementLabel);
    const b = `A kimutatáson szereplő adatok alapján a(z) 2002.01.01 és 2006.12.31 közötti időszakra vonatkozóan Ön összesen 4 év 12 nap ${entitlementLabel}`;
    assert.deepEqual(extractRegistryLayout([narrativePage(a), narrativePage(b, 2)]).serviceStatements, [
        expectedService,
    ]);
});
for (const [name, text] of [
    [
        'invalid date',
        `2002.02.30 és 2006.12.31 közötti időszakra vonatkozóan Ön összesen 4 év 12 nap ${entitlementLabel}`,
    ],
    [
        'reversed dates',
        `2006.12.31 és 2002.01.01 közötti időszakra vonatkozóan Ön összesen 4 év 12 nap ${entitlementLabel}`,
    ],
    [
        'impossible duration',
        `2002.01.01 és 2006.12.31 közötti időszakra vonatkozóan Ön összesen 6 év 12 nap ${entitlementLabel}`,
    ],
    [
        'invalid residual days',
        `2002.01.01 és 2006.12.31 közötti időszakra vonatkozóan Ön összesen 4 év 365 nap ${entitlementLabel}`,
    ],
    [
        'unrelated narrative',
        `2002.01.01 és 2006.12.31 között született döntés. Ön összesen 4 év 12 nap ${entitlementLabel}`,
    ],
    [
        'different service type',
        '2002.01.01 és 2006.12.31 közötti időszakra vonatkozóan Ön összesen 4 év 12 nap nyugdíj összegének megállapításához figyelembe vehető szolgálati idővel',
    ],
])
    test(`variant service statement rejects ${name}`, () => {
        assert.deepEqual(extractRegistryLayout([narrativePage(text)]).serviceStatements, []);
    });

// Phase 218: employer-side replacement semantics do not establish which
// modern extract row is authoritative. PDF serials are source references.
test('same serial on different pages is not proof of a replacement or duplicate', () => {
    const a = wage({ page: 2, serial: 4 }),
        b = wage({ page: 3, serial: 4 });
    const r = reviewRegistry(layout([a, b]), start),
        y = r.years.find((y) => y.year === 2022);
    assert.ok(y.issues.includes('overlapping-earnings'));
    assert.ok(y.issues.includes('identical-looking-earnings'));
    assert.equal(y.candidate, null);
    assert.equal(y.partialCandidate, undefined);
    assert.deepEqual(r.sourceRecords.earnings, [a, b]);
    assert.equal(r.recognisedDays, 365);
    assert.throws(() => acceptedRows(r, [2022], true));
});
test('different amounts cannot establish a replacement by source order or serial', () => {
    const a = wage({ page: 2, serial: 9, regular: 3200000 }),
        b = wage({ page: 3, serial: 1, regular: 4100000 });
    for (const rows of [
        [a, b],
        [b, a],
    ]) {
        const r = reviewRegistry(layout(rows), start),
            y = r.years.find((y) => y.year === 2022);
        assert.ok(y.issues.includes('overlapping-earnings'));
        assert.ok(!y.issues.includes('identical-looking-earnings'));
        assert.equal(y.candidate, null);
        assert.equal(y.partialCandidate, undefined);
        assert.deepEqual(r.sourceRecords.earnings, rows);
        assert.equal(r.recognisedDays, 365);
        assert.throws(() => acceptedRows(r, [2022], true));
    }
});

test('phase 279 unsafe absence does not contaminate a disjoint independently usable partial wage', () => {
    const a = wage({ end: '2022-03-31', regular: 900000 }),
        b = wage({ serial: 3, start: '2022-04-01', end: '2022-06-30', regular: 1000000, bonus: 0 });
    const other = wage({ serial: 4, start: '2022-07-01', category: 'other', regular: null, contributionBase: 100000 });
    const l = layout([a, absence({ unpaidLeave: true }), b, other]);
    const y = get(l);
    assert.equal(y.candidate, null);
    assert.deepEqual(y.partialCandidate, { regular: 1000000, bonus: 0, exempt: 0, days: 91 });
    assert.deepEqual(y.partialSources, [{ page: 2, serial: 3 }]);
});

// Phase 296: observed provenance blind spot, not permission to rely on a decision.
// These headings/prose are invented test inputs, not verified authority templates.
for (const [kind, heading] of [
    ['registry extract', 'KIVONAT A NYUGDÍJBIZTOSÍTÁSI NYILVÁNTARTÁS ADATAIRÓL'],
    ['preliminary statement', 'KIMUTATÁS A NYUGDÍJBIZTOSÍTÁSI ADATOKRÓL'],
    ['decision heading', 'HATÁROZAT'],
    ['conditional finality wording', 'HATÁROZAT – a közléssel véglegessé válik'],
    ['synthetic copy', 'ADATMENTESÍTETT TESZTMÁSOLAT – NEM HATÓSÁGI IRAT'],
    ['unknown provenance', ''],
])
    test(`phase 296 ${kind} does not establish decision reliance`, () => {
        const text = `${heading} A 2022.01.01. és 2022.12.31. dátum közötti időszakra vonatkozóan Ön összesen 1 év 0 nap ${entitlementLabel}`;
        const parsed = extractRegistryLayout([narrativePage(text)]);
        assert.deepEqual(parsed.serviceStatements, [statement]);
        const l = layout([wage(), absence({ unpaidLeave: true })], [insured()], {
            serviceStatements: parsed.serviceStatements,
        });
        const r = reviewRegistry(l, start),
            y = r.years.find((y) => y.year === 2022);
        assert.equal(r.recognisedDays, 365);
        assert.deepEqual(r.serviceIssues, []);
        assert.deepEqual(r.coverage, statement);
        assert.equal(y.candidate, null);
        assert.ok(y.issues.includes('absence-recognition-unresolved'));
        assert.equal(divisorDraft(r, 2022), undefined);
        assert.throws(() => acceptedRows(r, [2022], true));
    });
test('phase 296 statement selection never resolves contradictory full-history totals by document heading', () => {
    const text = (heading, days) =>
        `${heading} A 2022.01.01. és 2022.12.31. dátum közötti időszakra vonatkozóan Ön összesen 0 év ${days} nap ${entitlementLabel}`;
    const parsed = extractRegistryLayout([
        narrativePage(text('HATÁROZAT', 360)),
        { ...narrativePage(text('KIMUTATÁS', 359)), page: 2 },
    ]);
    assert.equal(parsed.serviceStatements.length, 2);
    const r = reviewRegistry(
        layout([wage()], [insured({ recognisedDays: 360 })], { serviceStatements: parsed.serviceStatements }),
        start,
    );
    assert.equal(r.coverage, null);
    assert.equal(r.recognisedDays, null);
    assert.ok(r.serviceIssues.includes('unconfirmed-service'));
});
test('phase 296 amount-service wording is not an entitlement candidate even with a decision title', () => {
    const parsed = extractRegistryLayout([
        narrativePage(
            'HATÁROZAT A 2022.01.01. és 2022.12.31. dátum közötti időszakra vonatkozóan Ön összesen 0 év 360 nap a nyugdíj összegének kiszámításánál figyelembe vehető szolgálati idővel',
        ),
    ]);
    assert.deepEqual(parsed.serviceStatements, []);
});

// Service-proof geometry is independent of payment and annual eligibility.
// These synthetic records use known recognised counts only; no missing dates
// are fabricated. The proof is diagnostic until the final service gate agrees.
function serviceGeometry(intervals, total) {
    const rows = intervals.map(([start, end, recognisedDays], k) =>
        insured({ serial: k + 1, start, end, recognisedDays }),
    );
    const l = layout([], rows, {
        serviceStatements: [
            { start: '2017-01-01', end: '2022-12-31', years: Math.floor(total / 365), days: total % 365 },
        ],
    });
    return reviewRegistry(l, start);
}
const geometry = [
    ['2018-01-01', '2018-01-10', 10],
    ['2018-01-03', '2018-01-05', 3],
    ['2018-01-08', '2018-01-15', 8],
];
for (const [name, extra, count] of [
    ['partial before', [['2017-12-20', '2017-12-31', 5]], 20],
    ['partial after', [['2018-01-16', '2018-01-20', 2]], 17],
    [
        'partial on both sides',
        [
            ['2017-12-20', '2017-12-31', 5],
            ['2018-01-16', '2018-01-20', 2],
        ],
        22,
    ],
    [
        'two disjoint partials in same year',
        [
            ['2018-01-16', '2018-01-20', 2],
            ['2018-01-21', '2018-01-31', 7],
        ],
        24,
    ],
    ['disjoint cross-year partial', [['2019-12-29', '2020-01-03', 3]], 18],
]) {
    test(`phase 317 service geometry ${name} is order independent`, () => {
        const rows = [...geometry, ...extra];
        for (const order of [rows, [...rows].reverse(), [...extra, ...geometry]]) {
            const r = serviceGeometry(order, count);
            assert.deepEqual(r.concurrentService, { uniqueDays: count, overlapYears: [2018] });
            assert.ok(r.serviceIssues.includes('overlapping-insurance'));
        }
    });
}
for (const [name, extra] of [
    ['partial at inclusive end', ['2018-01-15', '2018-01-20', 2]],
    ['partial preceding full group', ['2017-12-30', '2018-01-01', 2]],
    ['partial nested behind short predecessor', ['2018-01-06', '2018-01-07', 1]],
    ['partial same start', ['2018-01-01', '2018-01-05', 3]],
    ['zero recognised', ['2019-01-01', '2019-01-05', 0]],
    ['negative recognised', ['2019-01-01', '2019-01-05', -1]],
    ['excess recognised', ['2019-01-01', '2019-01-05', 6]],
    ['fractional recognised', ['2019-01-01', '2019-01-05', 1.5]],
    ['reversed dates', ['2019-01-05', '2019-01-01', 1]],
])
    test(`phase 317 service geometry rejects ${name}`, () => {
        for (const rows of [
            [...geometry, extra],
            [extra, ...geometry],
        ])
            assert.equal(serviceGeometry(rows, 15).concurrentService, undefined);
    });
test('phase 317 fully recognised overlap crossing New Year retains both overlap years', () => {
    const rows = [
        ['2018-12-28', '2019-01-04', 8],
        ['2018-12-30', '2019-01-06', 8],
        ['2019-01-07', '2019-01-11', 3],
    ];
    assert.deepEqual(serviceGeometry(rows, 13).concurrentService, { uniqueDays: 13, overlapYears: [2018, 2019] });
});
test('phase 317 disjoint partials without overlap do not issue a concurrent proof', () => {
    const r = serviceGeometry(
        [
            ['2018-01-01', '2018-01-05', 3],
            ['2018-01-06', '2018-01-10', 2],
        ],
        5,
    );
    assert.equal(r.concurrentService, undefined);
    assert.deepEqual(r.serviceIssues, []);
});
