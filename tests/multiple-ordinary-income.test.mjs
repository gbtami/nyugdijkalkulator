import test from 'node:test';
import assert from 'node:assert/strict';
import { netEarnings } from '../dist/net-earnings.js';
import { calculatePension } from '../dist/pension.js';
import { calculateForm, demoFields, toPensionInput } from '../dist/form-data.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { PrefillSession, hasEnteredValues } from '../dist/pdf/prefill.js';
import { planOrdinaryDraft } from '../dist/pdf/ordinary-draft.js';

// Invented, sequential standard relationships only, independently confirmed.
const component = (kind, year, from, to, gross) => ({
    kind,
    paymentFrom: `${year}-${from}`,
    paymentTo: `${year}-${to}`,
    gross,
    regimeConfirmed: true,
});
const entrepreneur = component('standard-entrepreneur', 2019, '01-01', '06-30', 1000000);
const mandate = component('standard-insured-mandate', 2019, '07-01', '09-30', 500000);
const multi = {
    year: 2019,
    days: 365,
    regular: 500000,
    bonus: 0,
    exempt: 0,
    capAlreadyApplied: true,
    ordinaryAggregationConfirmed: true,
    ordinaryInsuredIncomes: [entrepreneur, mandate],
};

test('three ordinary income components use distinct deductions and one annual PIT calculation', () => {
    const r = netEarnings(multi);
    assert.equal(r.days, 365);
    assert.equal(r.eligibleGross, 2000000);
    assert.deepEqual(
        r.ordinaryInsuredContributions.map((c) => [c.rate, c.gross, c.contributions]),
        [
            [18.5, 1000000, 185000],
            [17, 500000, 85000],
        ],
    );
    assert.equal(r.regularAfterContributions, 1637500);
    assert.equal(r.taxBase, 1637500);
    assert.equal(r.tax, 245625);
    assert.equal(r.net, 1391875);
    assert.equal(r.ordinaryInsuredContribution, undefined);
});
test('order of distinct regimes does not alter totals, and days are not summed per component', () => {
    const r = netEarnings({ ...multi, days: 273 }),
        reversed = netEarnings({ ...multi, days: 273, ordinaryInsuredIncomes: [mandate, entrepreneur] });
    for (const k of ['days', 'eligibleGross', 'tax', 'net', 'valorised']) assert.equal(r[k], reversed[k]);
    assert.equal(r.days, 273);
});
test('legacy singular income keeps the existing trace and arithmetic', () => {
    const {
        ordinaryInsuredIncomes: _ordinaryInsuredIncomes,
        ordinaryAggregationConfirmed: _ordinaryAggregationConfirmed,
        ...base
    } = multi;
    const r = netEarnings({ ...base, ordinaryInsuredIncome: entrepreneur });
    assert.deepEqual(r.ordinaryInsuredContributions, [r.ordinaryInsuredContribution]);
    assert.equal(r.regularAfterContributions, 1222500);
});
test('plural input fails closed without complete confirmation or with malformed and repeated regimes', () => {
    for (const changed of [
        { ordinaryAggregationConfirmed: false },
        { ordinaryAggregationConfirmed: undefined },
        { capAlreadyApplied: false },
        { ordinaryInsuredIncome: entrepreneur },
        { ordinaryInsuredIncomes: [] },
        { ordinaryInsuredIncomes: [entrepreneur] },
        { ordinaryInsuredIncomes: [entrepreneur, { ...entrepreneur, gross: 1 }] },
        { ordinaryInsuredIncomes: [entrepreneur, { ...mandate, regimeConfirmed: false }] },
        { ordinaryInsuredIncomes: [entrepreneur, { ...mandate, paymentTo: '2020-01-01' }] },
        {
            ordinaryInsuredIncomes: [
                entrepreneur,
                component('standard-insured-mandate', 2018, '01-01', '12-31', 500000),
            ],
        },
        { ordinaryInsuredIncomes: [entrepreneur, null] },
        // oxlint-disable-next-line eslint/no-sparse-arrays -- malformed sparse input is intentional
        { ordinaryInsuredIncomes: [entrepreneur, , mandate] },
        { days: 0 },
        { days: 366 },
        { minimumWageSupplement: { days: 1, gross: 10000 } },
    ])
        assert.throws(() => netEarnings({ ...multi, ...changed }));
});
const historical = {
    ...multi,
    year: 1998,
    days: 200,
    regular: 100000,
    capDays: 200,
    ordinaryInsuredIncomes: [
        component('standard-entrepreneur', 1998, '01-01', '03-31', 200000),
        component('standard-insured-mandate', 1998, '04-01', '06-30', 200000),
    ],
};
test('historical combined cap is checked once across all components, not per component', () => {
    const r = netEarnings(historical);
    assert.equal(r.ceiling, 858000);
    assert.equal(r.eligibleGross, 500000);
    assert.equal(r.regularAfterContributions, 448500);
    assert.throws(() => netEarnings({ ...historical, capDays: undefined }));
    assert.throws(() => netEarnings({ ...historical, capDays: 100 })); // each component alone fits, total does not
    assert.throws(() => netEarnings({ ...historical, capDays: 366 }));
});
const field = (c, capDays = '') => ({
    kind: c.kind,
    gross: String(c.gross),
    paymentFrom: c.paymentFrom,
    paymentTo: c.paymentTo,
    capDays,
    confirmed: true,
});
const row = {
    year: 2019,
    regular: '500000',
    bonus: '',
    exempt: '',
    days: '365',
    capConfirmed: false,
    ordinaryIncome: field(entrepreneur),
    additionalOrdinaryIncome: field(mandate),
};
// The twenty complete 2006–2025 calendar years include five leap days.
const form = (r, extraDays = '5') => ({
    ...demoFields(),
    years: '20',
    days: extraDays,
    confirmed: true,
    rows: demoFields().rows.map((x) => (x.year === r.year ? r : x)),
});
test('two form slots flow through annual and final pension calculations', () => {
    const input = toPensionInput(form(row)),
        r = input.earnings.find((r) => r.year === 2019);
    assert.equal(r.ordinaryAggregationConfirmed, true);
    assert.deepEqual(r.ordinaryInsuredIncomes, [entrepreneur, mandate]);
    assert.equal(calculateForm(form(row)).annual.find((r) => r.year === 2019).net, 1391875);
    const other = input.earnings.filter((r) => r.year !== 2019);
    const baseline = calculatePension({ ...input, earnings: other });
    const full = calculatePension(input);
    assert.equal(full.days, baseline.days + 365);
    assert.equal(full.total, baseline.total + netEarnings(multi).valorised);
});
test('second slot cannot bypass first slot or reuse a regime, confirmation or ceiling', () => {
    for (const changed of [
        { ordinaryIncome: undefined },
        { additionalOrdinaryIncome: { ...row.additionalOrdinaryIncome, kind: entrepreneur.kind } },
        { additionalOrdinaryIncome: { ...row.additionalOrdinaryIncome, kind: '' } },
        { additionalOrdinaryIncome: { ...row.additionalOrdinaryIncome, confirmed: false } },
        { ordinaryIncome: { ...row.ordinaryIncome, confirmed: false } },
        { additionalOrdinaryIncome: { ...row.additionalOrdinaryIncome, capDays: '365' } },
        { additionalOrdinaryIncome: { ...row.additionalOrdinaryIncome, paymentTo: '2020-01-01' } },
    ])
        assert.throws(() => toPensionInput(form({ ...row, ...changed })));
});
test('historical form uses shared ceiling days from the first slot only', () => {
    const r = {
        ...row,
        year: 1998,
        days: '200',
        regular: '100000',
        ordinaryIncome: field(historical.ordinaryInsuredIncomes[0], '200'),
        additionalOrdinaryIncome: field(historical.ordinaryInsuredIncomes[1]),
    };
    assert.equal(toPensionInput(form(r, '205')).earnings.find((x) => x.year === 1998).capDays, 200);
    assert.throws(() =>
        toPensionInput(
            form({ ...r, additionalOrdinaryIncome: { ...r.additionalOrdinaryIncome, capDays: '200' } }, '205'),
        ),
    );
});
const period = { start: '2019-01-01', end: '2019-06-30', category: 'self-employed' };
const review = () =>
    reviewRegistry(
        {
            issues: [],
            insurance: [{ ...period, page: 1, serial: 1, recognisedDays: 181 }],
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
                    contributionBase: 1000000,
                    unpaidDays: null,
                    paidPensionContribution: null,
                },
            ],
            serviceStatements: [{ start: '2019-01-01', end: '2019-12-31', years: 0, days: 181 }],
        },
        '2026-12-01',
    );
test('review snapshots cover both components and draft cannot overwrite either slot', () => {
    const r = review(),
        s = new PrefillSession(r);
    s.resolveManually(form(row), 2019, 'manual');
    assert.equal(s.status(form(row), 2019), 'manual');
    for (const changes of [
        { gross: '510000' },
        { kind: entrepreneur.kind },
        { paymentFrom: '2019-07-02' },
        { paymentTo: '2019-09-29' },
        { confirmed: false },
    ])
        assert.equal(
            s.status(form({ ...row, additionalOrdinaryIncome: { ...row.additionalOrdinaryIncome, ...changes } }), 2019),
            'changed',
        );
    assert.throws(() =>
        s.resolveManually(
            form({ ...row, additionalOrdinaryIncome: { ...row.additionalOrdinaryIncome, confirmed: false } }),
            2019,
            'manual',
        ),
    );
    const secondOnly = { ...row, ordinaryIncome: undefined, regular: '', days: '' };
    assert.equal(hasEnteredValues(secondOnly), true);
    assert.throws(() => planOrdinaryDraft(r, '2026-12-01', secondOnly));
    assert.throws(() => s.resolveManually(form(secondOnly), 2019, 'no-earnings'));
});
