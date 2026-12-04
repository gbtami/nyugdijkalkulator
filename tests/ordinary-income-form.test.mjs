import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateForm, demoFields, toPensionInput } from '../dist/form-data.js';
import { netEarnings } from '../dist/net-earnings.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import {
    ordinaryBaseDraft,
    planOrdinaryDraft,
    jenyiSalaryDraft,
    planJenyiSalaryDraft,
} from '../dist/pdf/ordinary-draft.js';
import { hasEnteredValues, PrefillSession } from '../dist/pdf/prefill.js';

const start = '2026-12-01';
const ordinary = {
    gross: '160000',
    paymentFrom: '1995-05-01',
    paymentTo: '1995-08-31',
    capDays: '123',
    confirmed: true,
};
const row = (year, changes) => ({
    year,
    regular: '',
    bonus: '',
    exempt: '',
    days: '',
    capConfirmed: false,
    ...changes,
});
const form = (r) => ({
    ...demoFields(),
    confirmed: true,
    rows: demoFields().rows.map((x) => (x.year === r.year ? r : x)),
});
const sole = row(1995, { days: '123', ordinaryIncome: ordinary });
const company = row(1996, {
    regular: '180000',
    bonus: '10000',
    days: '366',
    ordinaryIncome: {
        gross: '200000',
        paymentFrom: '1996-07-01',
        paymentTo: '1996-12-31',
        capDays: '366',
        confirmed: true,
    },
});

test('reviewed nonemployee-only and mixed years flow through form into the existing engine', () => {
    const a = toPensionInput(form(sole)).earnings.find((r) => r.year === 1995);
    assert.equal(a.regular, 0);
    assert.equal(a.ordinaryInsuredIncome.gross, 160000);
    assert.equal(a.capAlreadyApplied, true);
    assert.equal(a.capDays, 123);
    assert.equal(netEarnings(a).regularAfterContributions, 144000);
    const b = calculateForm(form(company)).annual.find((r) => r.year === 1996);
    assert.equal(b.eligibleGross, 390000);
    assert.equal(b.regularAfterContributions, 339300);
    assert.equal(b.net, 255797);
});
test('unconfirmed, incomplete and out-of-scope nonemployee data fail closed', () => {
    for (const x of [
        { ...sole, ordinaryIncome: { ...ordinary, confirmed: false } },
        { ...sole, ordinaryIncome: { ...ordinary, paymentFrom: '' } },
        { ...sole, ordinaryIncome: { ...ordinary, paymentFrom: '1995-03-31' } },
        { ...sole, ordinaryIncome: { ...ordinary, capDays: '' } },
        { ...sole, ordinaryIncome: { ...ordinary, gross: '1000000' } },
        { ...sole, days: '' },
        row(1997, { days: '123', ordinaryIncome: ordinary }),
        row(1992, { earlyPeriods: [], ordinaryIncome: ordinary }),
    ])
        assert.throws(() => calculateForm(form(x)));
});
const period = { start: '1995-05-01', end: '1995-08-31', category: 'self-employed' };
function layout() {
    return {
        issues: [],
        insurance: [{ ...period, page: 1, serial: 1, recognisedDays: 123 }],
        earnings: [
            {
                ...period,
                page: 2,
                serial: 1,
                regular: null,
                bonus: null,
                profitShare: null,
                exemptRegular: null,
                exemptBonus: null,
                contributionBase: 160000,
                unpaidDays: null,
                paidPensionContribution: null,
            },
        ],
        serviceStatements: [{ start: '1995-01-01', end: '1995-12-31', years: 0, days: 123 }],
    };
}
test('PDF draft copies only base, preserves employee input, and never resolves a year', () => {
    const review = reviewRegistry(layout(), start),
        s = new PrefillSession(review);
    assert.equal(review.years.find((y) => y.year === 1995).candidate, null);
    assert.deepEqual(ordinaryBaseDraft(review, 1995), { gross: 160000, page: 2, serial: 1 });
    const original = row(1995, { regular: '10000', days: '10' }),
        draft = planOrdinaryDraft(review, start, original);
    assert.equal(draft.regular, '10000');
    assert.equal(draft.days, '10');
    assert.deepEqual(draft.ordinaryIncome, {
        gross: '160000',
        paymentFrom: '',
        paymentTo: '',
        capDays: '',
        confirmed: false,
    });
    assert.equal(s.status(form(draft), 1995), 'pending');
    assert.throws(() => s.resolveManually(form(draft), 1995, 'manual'));
    assert.throws(() => s.resolveManually(form(draft), 1995, 'no-earnings'));
    assert.throws(() => planOrdinaryDraft(review, start, draft));
    assert.throws(() => planOrdinaryDraft(review, '2026-11-01', original));
});
test('draft rejects unsupported or ambiguous source evidence', () => {
    for (const mutate of [
        (l) => l.issues.push({ page: 1, code: 'invalid-row' }),
        (l) => (l.earnings[0].category = 'mixed-insured'),
        (l) => (l.earnings[0].contributionBase = 0),
        (l) => (l.earnings[0].regular = 100),
        (l) => l.earnings.push({ ...l.earnings[0], serial: 2 }),
        (l) => l.insurance.push({ ...l.insurance[0], serial: 2, category: 'conditional-benefit' }),
        (l) => (l.earnings[0].start = '1995-03-01'),
        (l) => (l.serviceStatements = []),
    ]) {
        const l = layout();
        mutate(l);
        assert.equal(ordinaryBaseDraft(reviewRegistry(l, start), 1995), undefined);
    }
});
test('company-member source can stage a base, JENYI cannot establish the contribution regime', () => {
    const l = layout();
    for (const r of [...l.insurance, ...l.earnings])
        Object.assign(r, { start: '1996-05-01', end: '1996-08-31', category: 'primary-company-member' });
    l.serviceStatements = [{ start: '1996-01-01', end: '1996-12-31', years: 0, days: 123 }];
    l.insurance[0].category = 'company-member';
    assert.equal(ordinaryBaseDraft(reviewRegistry(l, start), 1996).gross, 160000);
    l.earnings[0].category = 'mixed-insured';
    assert.equal(ordinaryBaseDraft(reviewRegistry(l, start), 1996), undefined);
});
test('nonemployee inputs participate in review snapshots and empty-state checks', () => {
    const s = new PrefillSession(reviewRegistry(layout(), start)),
        f = form(sole);
    assert.equal(hasEnteredValues(row(1995, { ordinaryIncome: { ...ordinary, confirmed: false } })), true);
    s.resolveManually(f, 1995, 'manual');
    assert.equal(s.status(f, 1995), 'manual');
    for (const changes of [
        { gross: '170000' },
        { paymentFrom: '1995-05-02' },
        { paymentTo: '1995-08-30' },
        { capDays: '122' },
        { confirmed: false },
    ])
        assert.equal(s.status(form({ ...sole, ordinaryIncome: { ...ordinary, ...changes } }), 1995), 'changed');
    assert.equal(
        hasEnteredValues(
            row(1995, { ordinaryIncome: { gross: '', paymentFrom: '', paymentTo: '', capDays: '', confirmed: false } }),
        ),
        false,
    );
});

test('new historical and modern form regimes use the supported interval and cap policy', () => {
    const historic = row(2009, {
        days: '181',
        ordinaryIncome: {
            kind: 'standard-entrepreneur',
            gross: '400000',
            paymentFrom: '2009-01-01',
            paymentTo: '2009-06-30',
            capDays: '181',
            confirmed: true,
        },
    });
    assert.equal(
        netEarnings(toPensionInput(form(historic)).earnings.find((r) => r.year === 2009)).ordinaryInsuredContribution
            .rate,
        19.5,
    );
    assert.throws(() =>
        toPensionInput(form({ ...historic, ordinaryIncome: { ...historic.ordinaryIncome, paymentTo: '2009-07-01' } })),
    );
    const modern = row(2026, {
        days: '120',
        ordinaryIncome: {
            gross: '1600000',
            paymentFrom: '2026-01-01',
            paymentTo: '2026-04-30',
            capDays: '',
            confirmed: true,
        },
    });
    const r = toPensionInput(form(modern)).earnings.find((r) => r.year === 2026);
    assert.equal(r.capDays, undefined);
    assert.equal(netEarnings(r).ordinaryInsuredContribution.rate, 18.5);
    assert.throws(() =>
        calculateForm(form({ ...modern, ordinaryIncome: { ...modern.ordinaryIncome, paymentTo: start } })),
    );
    assert.throws(() =>
        calculateForm(form({ ...modern, ordinaryIncome: { ...modern.ordinaryIncome, capDays: '120' } })),
    );
    assert.throws(() =>
        calculateForm(form({ ...modern, ordinaryIncome: { ...modern.ordinaryIncome, confirmed: false } })),
    );
});
function datedLayout(year, category, from = `${year}-01-01`, to = `${year}-12-31`) {
    const l = layout();
    const count = (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
    for (const r of [...l.insurance, ...l.earnings]) Object.assign(r, { start: from, end: to, category });
    l.insurance[0].recognisedDays = count;
    l.serviceStatements = [
        { start: `${year}-01-01`, end: `${year}-12-31`, years: Math.floor(count / 365), days: count % 365 },
    ];
    return l;
}
test('new PDF base drafts retain uncertainty and never copy dates or confirmation', () => {
    for (const [year, category] of [
        [2005, 'self-employed'],
        [2006, 'self-employed'],
        [2007, 'primary-company-member'],
        [2024, 'contractor'],
    ]) {
        const review = reviewRegistry(datedLayout(year, category), start);
        const draft = planOrdinaryDraft(review, start, row(year, {}));
        assert.deepEqual(draft.ordinaryIncome, {
            ...(year < 2020 ? { kind: 'standard-entrepreneur' } : {}),
            gross: '160000',
            paymentFrom: '',
            paymentTo: '',
            capDays: '',
            confirmed: false,
        });
        assert.equal(new PrefillSession(review).status(form(draft), year), 'pending');
    }
});
test('new draft rules reject ambiguous categories and unsupported windows', () => {
    for (const [year, category, from, to] of [
        [2009, 'self-employed', '2009-01-01', '2009-12-31'],
        [2020, 'self-employed', '2020-01-01', '2020-12-31'],
        [2024, 'mixed-insured'],
        [2024, 'company-member'],
    ]) {
        assert.equal(ordinaryBaseDraft(reviewRegistry(datedLayout(year, category, from, to), start), year), undefined);
    }
});

test('2010–2019 entrepreneur draft and form share the same supported windows', () => {
    for (const year of [2010, 2011, 2012, 2013, 2019]) {
        const from = year === 2010 ? '2010-01-11' : `${year}-01-01`,
            to = `${year}-12-31`;
        const review = reviewRegistry(datedLayout(year, 'self-employed', from, to), start);
        const draft = planOrdinaryDraft(review, start, row(year, {}));
        assert.equal(draft.ordinaryIncome.gross, '160000');
        assert.equal(draft.ordinaryIncome.confirmed, false);
        const days = String((Date.parse(to) - Date.parse(from)) / 86400000 + 1);
        const complete = {
            ...draft,
            days,
            ordinaryIncome: {
                ...draft.ordinaryIncome,
                paymentFrom: from,
                paymentTo: to,
                capDays: year <= 2012 ? days : '',
                confirmed: true,
            },
        };
        const result = toPensionInput(form(complete)).earnings.find((r) => r.year === year);
        assert.equal(
            netEarnings(result).ordinaryInsuredContribution.rate,
            year === 2010 ? 17 : year === 2011 ? 17.5 : 18.5,
        );
        assert.equal(result.capDays, year <= 2012 ? Number(days) : undefined);
    }
    assert.equal(ordinaryBaseDraft(reviewRegistry(datedLayout(2010, 'self-employed'), start), 2010), undefined);
});

function jenyiLayout() {
    const l = datedLayout(1996, 'mixed-insured', '1996-01-01', '1996-02-29');
    Object.assign(l.earnings[0], { regular: 120000, bonus: 5000, contributionBase: null });
    return l;
}
test('JENYI salary draft copies only reported salary cells, not a confirmed regime or days', () => {
    const review = reviewRegistry(jenyiLayout(), start);
    assert.deepEqual(jenyiSalaryDraft(review, 1996), { regular: 120000, bonus: 5000, page: 2, serial: 1 });
    assert.equal(review.years.find((y) => y.year === 1996).candidate, null);
    const staged = planJenyiSalaryDraft(review, start, row(1996, {}));
    assert.equal(staged.regular, '120000');
    assert.equal(staged.bonus, '5000');
    assert.equal(staged.days, '');
    assert.equal(new PrefillSession(review).status(form(staged), 1996), 'pending');
    assert.throws(() => toPensionInput(form(staged)));
    assert.throws(() => planJenyiSalaryDraft(review, start, staged));
    assert.throws(() => planJenyiSalaryDraft(review, '2026-11-01', row(1996, {})));
});
test('JENYI staging preserves business input but invalidates combined confirmation', () => {
    const review = reviewRegistry(jenyiLayout(), start);
    const original = { ...company, regular: '', bonus: '' };
    const staged = planJenyiSalaryDraft(review, start, original);
    assert.equal(staged.days, original.days);
    assert.equal(staged.ordinaryIncome.gross, original.ordinaryIncome.gross);
    assert.equal(staged.ordinaryIncome.confirmed, false);
    assert.throws(() => toPensionInput(form(staged)));
    const s = new PrefillSession(review);
    s.resolveManually(form(original), 1996, 'manual');
    assert.equal(s.status(form(staged), 1996), 'changed');
});
test('JENYI staging preserves null bonus and rejects unsafe source combinations', () => {
    const l = jenyiLayout();
    l.earnings[0].bonus = null;
    assert.equal(planJenyiSalaryDraft(reviewRegistry(l, start), start, row(1996, {})).bonus, '');
    for (const mutate of [
        (l) => (l.earnings[0].contributionBase = 100),
        (l) => (l.earnings[0].unpaidDays = 1),
        (l) => (l.earnings[0].regular = null),
        (l) => l.earnings.push({ ...l.earnings[0], serial: 2 }),
        (l) => l.earnings.push({ ...l.earnings[0], serial: 2, category: 'employee' }),
        (l) => (l.insurance[0].category = 'conditional-benefit'),
        (l) => l.issues.push({ page: 1, code: 'invalid-row' }),
        (l) => (l.serviceStatements = []),
    ]) {
        const l = jenyiLayout();
        mutate(l);
        assert.equal(jenyiSalaryDraft(reviewRegistry(l, start), 1996), undefined);
    }
    assert.equal(jenyiSalaryDraft(reviewRegistry(datedLayout(1993, 'mixed-insured'), start), 1993), undefined);
});

test('explicit regime selection is required when a year has multiple options', () => {
    const o = { gross: '100000', paymentFrom: '2019-01-01', paymentTo: '2019-12-31', capDays: '', confirmed: true };
    for (const kind of [undefined, '', 'standard-unified-insured', 'primary-sole-proprietor', 'invalid']) {
        assert.throws(
            () => toPensionInput(form(row(2019, { days: '365', ordinaryIncome: { ...o, kind } }))),
            (e) => e.field === 'insured-kind-2019',
        );
    }
    for (const [kind, rate] of [
        ['standard-insured-mandate', 17],
        ['standard-entrepreneur', 18.5],
    ]) {
        const r = toPensionInput(form(row(2019, { days: '365', ordinaryIncome: { ...o, kind } }))).earnings.find(
            (r) => r.year === 2019,
        );
        assert.equal(netEarnings(r).ordinaryInsuredContribution.rate, rate);
    }
});
test('mandate PDF draft preselects a possible regime, never confirms the deduction', () => {
    const review = reviewRegistry(datedLayout(2019, 'contractor'), start);
    const draft = planOrdinaryDraft(review, start, row(2019, {}));
    assert.deepEqual(draft.ordinaryIncome, {
        kind: 'standard-insured-mandate',
        gross: '160000',
        paymentFrom: '',
        paymentTo: '',
        capDays: '',
        confirmed: false,
    });
    assert.equal(draft.days, '');
    assert.equal(new PrefillSession(review).status(form(draft), 2019), 'pending');
    assert.throws(() => toPensionInput(form(draft)));
    assert.throws(() => planOrdinaryDraft(review, start, draft));
    const complete = {
        ...draft,
        days: '365',
        ordinaryIncome: {
            ...draft.ordinaryIncome,
            paymentFrom: '2019-01-01',
            paymentTo: '2019-12-31',
            confirmed: true,
        },
    };
    assert.equal(
        netEarnings(toPensionInput(form(complete)).earnings.find((r) => r.year === 2019)).ordinaryInsuredContribution
            .rate,
        17,
    );
    const session = new PrefillSession(review);
    session.resolveManually(form(complete), 2019, 'manual');
    assert.equal(
        session.status(
            form({ ...complete, ordinaryIncome: { ...complete.ordinaryIncome, kind: 'standard-entrepreneur' } }),
            2019,
        ),
        'changed',
    );
});
test('choosing a regime is an edit, and a second distinct source regime blocks a single-component draft', () => {
    const l = datedLayout(2019, 'contractor', '2019-01-01', '2019-06-30');
    const review = reviewRegistry(l, start);
    const chosen = row(2019, {
        ordinaryIncome: {
            kind: 'standard-insured-mandate',
            gross: '',
            paymentFrom: '',
            paymentTo: '',
            capDays: '',
            confirmed: false,
        },
    });
    assert.equal(hasEnteredValues(chosen), true);
    assert.throws(() => planOrdinaryDraft(review, start, chosen));
    l.earnings.push({ ...l.earnings[0], start: '2019-07-01', end: '2019-12-31', serial: 2, category: 'self-employed' });
    assert.equal(ordinaryBaseDraft(reviewRegistry(l, start), 2019), undefined);
});
test('mandate draft refuses mixed financial cells, overlap, benefits and transition windows', () => {
    for (const mutate of [
        (l) => (l.earnings[0].regular = 100),
        (l) => l.insurance.push({ ...l.insurance[0], serial: 2, category: 'employee' }),
        (l) => l.earnings.push({ ...l.earnings[0], serial: 2, category: 'employee' }),
        (l) => (l.insurance[0].category = 'conditional-benefit'),
    ]) {
        const l = datedLayout(2019, 'contractor');
        mutate(l);
        assert.equal(ordinaryBaseDraft(reviewRegistry(l, start), 2019), undefined);
    }
    assert.equal(ordinaryBaseDraft(reviewRegistry(datedLayout(2010, 'contractor'), start), 2010), undefined);
    assert.equal(
        ordinaryBaseDraft(reviewRegistry(datedLayout(1998, 'contractor'), start), 1998).kind,
        'standard-insured-mandate',
    );
});

test('1997–2004 PDF drafts offer explicit regime selection without confirming eligibility', () => {
    for (const year of [1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004]) {
        for (const [category, kind] of [
            ['self-employed', 'standard-entrepreneur'],
            ['primary-company-member', 'standard-entrepreneur'],
            ['contractor', 'standard-insured-mandate'],
        ]) {
            const review = reviewRegistry(datedLayout(year, category), start);
            const draft = planOrdinaryDraft(review, start, row(year, {}));
            assert.deepEqual(draft.ordinaryIncome, {
                kind,
                gross: '160000',
                paymentFrom: '',
                paymentTo: '',
                capDays: '',
                confirmed: false,
            });
            assert.equal(draft.days, '');
            assert.equal(new PrefillSession(review).status(form(draft), year), 'pending');
            assert.throws(() => toPensionInput(form(draft)));
            const days = String((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000);
            const complete = {
                ...draft,
                days,
                ordinaryIncome: {
                    ...draft.ordinaryIncome,
                    paymentFrom: `${year}-01-01`,
                    paymentTo: `${year}-12-31`,
                    capDays: days,
                    confirmed: true,
                },
            };
            const result = toPensionInput(form(complete)).earnings.find((r) => r.year === year);
            assert.equal(
                netEarnings(result).ordinaryInsuredContribution.rate,
                year <= 1998 ? 10 : year <= 2002 ? 11 : year === 2003 ? 11.5 : 12.5,
            );
        }
    }
});
test('1998 concurrent relationship or benefit evidence continues to block a mandate draft', () => {
    for (const category of ['employee', 'conditional-benefit']) {
        const l = datedLayout(1998, 'contractor');
        l.insurance.push({ ...l.insurance[0], serial: 2, category });
        assert.equal(ordinaryBaseDraft(reviewRegistry(l, start), 1998), undefined);
    }
});

test('2005–09 mandate drafts preserve explicit category and never confirm payment dates', () => {
    for (const year of [2005, 2006, 2007, 2008, 2009]) {
        const review = reviewRegistry(datedLayout(year, 'contractor'), start);
        const draft = planOrdinaryDraft(review, start, row(year, {}));
        assert.deepEqual(draft.ordinaryIncome, {
            kind: 'standard-insured-mandate',
            gross: '160000',
            paymentFrom: '',
            paymentTo: '',
            capDays: '',
            confirmed: false,
        });
    }
});
