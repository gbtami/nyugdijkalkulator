import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { monetaryFields } from '../dist/pdf/preparation-contracts.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { netEarnings } from '../dist/net-earnings.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import { dailyCeiling as mixedDailyCeiling, employeeRate as mixedEmployeeRate } from '../dist/historical.js';
import {
    PreviewElement,
    accepted,
    days,
    get,
    historicalMixedCareer,
    independentMixedCareer,
    insurance,
    mixedRegimeCareer,
    moveMixedPair,
    overlappingMixedCareer,
    previewFind,
    previewText,
    renderPreview,
    resetComposedService,
    resetEkhoUniqueService,
    wage,
    year,
} from './pdf-estimate-fixtures.mjs';

for (const y of [2013, 2019, 2020, 2021, 2024, 2026])
    for (const fs of [
        ['contractor', 'ekho'],
        ['contractor', 'casual-employment'],
        ['ekho', 'casual-employment'],
        ['contractor', 'ekho', 'casual-employment'],
    ])
        test(`mixed regimes ${y} ${fs.join('+')}: complete ledger and one annual tax`, () => {
            const l = mixedRegimeCareer(y, fs),
                r = get(l),
                c = composedMixedRegimePreparation(r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            const { salary, mandateBase, efoBase, ekhoGross, ekhoOriginalBase } = c.trace;
            assert.equal(salary, 3600000);
            assert.equal(c.row.regular, salary + mandateBase + efoBase + ekhoGross);
            assert.equal(mandateBase, fs.includes('contractor') ? 250000 : 0);
            assert.equal(ekhoGross, fs.includes('ekho') ? 610000 : 0);
            assert.equal(ekhoOriginalBase, fs.includes('ekho') ? 1000000 : 0);
            assert.equal(
                efoBase,
                fs.includes('casual-employment') ? (y === 2024 ? 15000 : y === 2026 ? 27200 : 5480) : 0,
            );
            assert.equal(c.row.days, y === 2026 ? 273 : days(`${y}-01-01`, `${y}-12-31`));
            assert.equal(c.trace.monetaryCells.length, (fs.length + 1) * monetaryFields.length);
            assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
            for (const scope of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                    'unavailable',
                );
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            assert.ok(p.assumptions.includes('confirmed-mixed-regime-scenario'));
            assert.equal(year(p, y).status, 'mixed-regime-scenario');
            const e = estimatePdfComparison(r, a);
            assert.equal(e.status, 'calculated');
            assert.notEqual(e.result.detailed.status, 'unavailable');
            const n = e.result.detailed.calculation.annual.find((x) => x.year === y);
            const m = mandateBase && y <= 2020 ? mandateBase : 0;
            const rate = 0.815;
            const expected =
                Math.round((salary + mandateBase + efoBase - m) * rate) +
                Math.round(m * 0.83) +
                Math.round(ekhoGross * 0.945);
            assert.equal(n.regularAfterContributions, expected);
            assert.equal(n.net, expected - n.tax);
            assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).mixedRegimeAvailable, true);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a), /scenario not (representable|independently verified)/);
        });

for (const fs of [
    ['contractor', 'ekho'],
    ['contractor', 'casual-employment'],
    ['contractor', 'ekho', 'casual-employment'],
])
    for (const mode of ['H1', 'H2', 'split'])
        test(`2020 mixed regimes ${fs.join('+')} ${mode}: timing scope and rate subtotals`, () => {
            const l = mixedRegimeCareer(2020, fs),
                m = l.earnings.find((e) => e.category === 'contractor');
            Object.assign(
                m,
                mode === 'H2' ? { start: '2020-07-01', end: '2020-07-10' } : { start: '2020-06-21', end: '2020-06-30' },
            );
            if (mode === 'split')
                l.earnings.push({
                    ...m,
                    serial: 96,
                    start: '2020-07-01',
                    end: '2020-07-10',
                    contributionBase: 100000,
                    paidPensionContribution: 10000,
                });
            l.earnings.find((e) => e.category === 'employee' && e.start === '2020-01-01').bonus = 10000;
            const r = get(l),
                c = composedMixedRegimePreparation(r, year(r, 2020));
            assert.ok(c, JSON.stringify(year(r, 2020).issues));
            const t = c.trace,
                h1 = mode === 'H2' ? 0 : 250000,
                h2 = mode === 'H2' ? 250000 : mode === 'split' ? 100000 : 0;
            assert.equal(t.oldLawBase, h1);
            assert.equal(t.mandateBase, h1 + h2);
            assert.equal(t.days, 366);
            assert.equal(c.row.bonus, 10000);
            assert.equal(c.row.assumedMandateBase, undefined);
            const timing = c.scopes.find((s) => s.rule === 'mixed-regime-2020-timing');
            assert.ok(timing);
            assert.deepEqual(
                timing.sources.map((s) => [s.table, s.serial]),
                mode === 'split'
                    ? [
                          ['earnings', 91],
                          ['earnings', 96],
                      ]
                    : [['earnings', 91]],
            );
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== timing))), 2020).status,
                'unavailable',
            );
            const a = accepted(r, ...c.scopes),
                e = estimatePdfComparison(r, a);
            assert.equal(e.status, 'calculated');
            const b = netEarnings(c.row),
                n = e.result.detailed.calculation.annual.find((x) => x.year === 2020);
            assert.equal(b.assumedMandateContribution, undefined);
            assert.equal(
                b.regularAfterContributions,
                Math.round((t.salary + t.efoBase + h1 + h2) * 0.815) + Math.round(t.ekhoGross * 0.945),
            );
            assert.equal(
                n.regularAfterContributions,
                Math.round((t.salary + t.efoBase + h2) * 0.815) +
                    Math.round(h1 * 0.83) +
                    Math.round(t.ekhoGross * 0.945),
            );
            assert.equal(n.assumedMandateContribution?.gross, h1 || undefined);
            assert.equal(n.assumedMandateContribution?.rate, h1 ? 17 : undefined);
            assert.equal(n.bonusAfterContributions, 8150);
            assert.equal(n.net, n.regularAfterContributions + 8150 - n.tax);
            assert.equal(prepareSimplifiedPdf(r, a).input.amountServiceDays, r.recognisedDays);
            assert.throws(() => privateMakFill(r, a), /scenario not (representable|independently verified)/);
        });

test('2020 EFO plus EKHO does not require a mandate timing scope', () => {
    const r = get(mixedRegimeCareer(2020, ['ekho', 'casual-employment'])),
        c = composedMixedRegimePreparation(r, year(r, 2020));
    assert.ok(c);
    assert.equal(c.trace.oldLawBase, undefined);
    assert.ok(!c.scopes.some((s) => s.rule === 'mixed-regime-2020-timing'));
});

for (const additional of [false, true])
    test(`2020 mixed regimes reject crossing mandate even with separate H1 record: ${additional}`, () => {
        const l = mixedRegimeCareer(2020),
            m = l.earnings.find((e) => e.category === 'contractor');
        Object.assign(m, { start: '2020-06-30', end: '2020-07-01' });
        if (additional) l.earnings.push({ ...m, serial: 96, start: '2020-04-01', end: '2020-04-10' });
        const r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, 2020)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [2020]), 2020).status, 'unavailable');
    });

test('2020 mixed regime UI describes the timing assumption and split', async () => {
    const r = get(mixedRegimeCareer(2020)),
        view = await renderPreview(r),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2020: vegyes keresetek feltételes számítása',
        );
    assert.ok(action);
    assert.match(previewText(view), /július 1. előtt 17%, attól kezdve 18,5%/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(view.replacement);
        assert.match(previewText(view.replacement), /július 1. előtti megbízási alap/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

for (const [name, mutate] of [
    [
        'unmatched special insurance',
        (l) =>
            l.insurance.push(
                insurance(l.earnings.at(-1), {
                    category: 'casual-employment',
                    casualEmploymentEvidence: true,
                    end: '2021-03-03',
                    recognisedDays: 3,
                }),
            ),
    ],
    ['partial recognition', (l) => l.insurance.find((i) => i.start === '2021-01-01').recognisedDays--],
    ['missing corroboration', (l) => (l.earnings.at(-1).paidPensionContribution = null)],
    ['invalid EFO base', (l) => l.earnings.at(-1).contributionBase++],
    ['duplicate EKHO', (l) => l.earnings.push({ ...l.earnings.find((e) => e.category === 'ekho'), serial: 93 })],
    [
        'duplicate same-window mandate',
        (l) => l.earnings.push({ ...l.earnings.find((e) => e.category === 'contractor'), serial: 93 }),
    ],
    ['ambiguous label', (l) => (l.earnings.find((e) => e.category === 'contractor').ekhoEvidence = true)],
    [
        'duplicate across families',
        (l) => {
            const m = l.earnings.find((e) => e.category === 'contractor'),
                e = l.earnings.find((e) => e.category === 'casual-employment');
            Object.assign(m, { start: e.start, end: e.end, contributionBase: e.contributionBase });
        },
    ],
    ['extra benefit', (l) => l.earnings.push(wage(2021, { serial: 93, category: 'benefit', benefitKind: 'gyes' }))],
    ['unpaid absence', (l) => (l.earnings.find((e) => e.start === '2021-01-01').unpaidDays = 5)],
    [
        'uncovered earnings',
        (l) => {
            const w = l.earnings.find((e) => e.start === '2021-01-01');
            w.end = '2021-06-30';
            Object.assign(
                l.insurance.find((i) => i.start === w.start),
                { end: w.end, recognisedDays: 181 },
            );
            resetComposedService(l);
        },
    ],
    ['low wages', (l) => (l.earnings.find((e) => e.start === '2021-01-01').regular = 100000)],
])
    test(`mixed regime rejects ${name}`, () => {
        const l = mixedRegimeCareer(2021);
        mutate(l);
        const r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, 2021)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [2021]), 2021).status, 'unavailable');
    });

test('mixed regimes retain unsupported historical EFO and single-family boundaries', () => {
    for (const [y, fs] of [
        [2009, ['contractor', 'casual-employment']],
        [2010, ['contractor', 'casual-employment']],
        [2021, ['ekho']],
    ]) {
        const r = get(mixedRegimeCareer(y, fs));
        assert.equal(composedMixedRegimePreparation(r, year(r, y)), undefined);
    }
});

test('mixed regime confirmation is bound to the exact original review', () => {
    const r = get(mixedRegimeCareer(2021)),
        c = composedMixedRegimePreparation(r, year(r, 2021));
    assert.ok(c);
    const fresh = get(mixedRegimeCareer(2021));
    assert.equal(year(prepareSimplifiedPdf(fresh, accepted(r, ...c.scopes)), 2021).status, 'unavailable');
});

test('mixed regimes UI offers combined confirmation and displays all amounts', async () => {
    const r = get(mixedRegimeCareer(2021)),
        view = await renderPreview(r),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2021: vegyes keresetek feltételes számítása',
        );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(view.replacement);
        assert.match(previewText(view.replacement), /Feltételes vegyes keresetek/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('mixed regimes compose multiple wage and special records without annualising or rounding each payment', () => {
    const l = mixedRegimeCareer(2021),
        w = l.earnings.find((e) => e.start === '2021-01-01'),
        i = l.insurance.find((e) => e.start === w.start);
    w.end = '2021-09-30';
    w.regular = 2700000;
    i.end = w.end;
    i.recognisedDays = 273;
    const w2 = wage(2021, {
        serial: 94,
        start: '2021-11-01',
        end: '2021-12-31',
        regular: 900000,
        bonus: 10000,
        paidPensionContribution: 166500,
    });
    l.earnings.push(w2);
    l.insurance.push(insurance(w2));
    const e = l.earnings.find((e) => e.category === 'ekho');
    Object.assign(e, { contributionBase: 1000001, paidPensionContribution: 39000 });
    l.earnings.push({
        ...e,
        serial: 95,
        start: '2021-11-01',
        end: '2021-11-30',
        contributionBase: 1000001,
        paidPensionContribution: 39000,
    });
    l.earnings.push(
        wage(2021, {
            serial: 96,
            category: 'contractor',
            start: '2021-11-01',
            end: '2021-11-10',
            regular: null,
            contributionBase: 100000,
            paidPensionContribution: 10000,
        }),
    );
    resetComposedService(l);
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2021));
    assert.ok(c, JSON.stringify(year(r, 2021).issues));
    assert.equal(c.trace.ekhoGross, 1220001);
    assert.equal(c.trace.mandateBase, 350000);
    assert.equal(c.row.bonus, 10000);
    assert.equal(c.row.days, 334);
    assert.equal(c.trace.monetaryCells.length, 7 * monetaryFields.length);
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

test('annual EKHO and mandate subsets cannot consume all ordinary earnings or exceed the regular total', () => {
    const row = {
        year: 2018,
        regular: 610000 + 250000,
        bonus: 0,
        exempt: 0,
        days: 365,
        assumedEkhoBase: 1000000,
        assumedMandateBase: 250000,
        assumedMandatePeriod: '2013-2019-composed-standard',
    };
    assert.throws(() => netEarnings(row), /Unsupported assumed EKHO scenario/);
    assert.throws(() => netEarnings({ ...row, regular: row.regular - 1 }), /Unsupported assumed EKHO scenario/);
    assert.throws(
        () => netEarnings({ ...row, year: 2020, assumedMandatePeriod: '2020-H1-composed-standard' }),
        /Unsupported assumed EKHO scenario/,
    );
    assert.throws(
        () =>
            netEarnings({
                ...row,
                year: 2020,
                regular: row.regular - 1,
                assumedMandatePeriod: '2020-H1-composed-standard',
            }),
        /Unsupported assumed EKHO scenario/,
    );
    assert.throws(
        () => netEarnings({ ...row, year: 2020, regular: 1000000, assumedMandatePeriod: '2020-H1' }),
        /Unsupported assumed EKHO scenario/,
    );
    const n = netEarnings({ ...row, year: 2020, regular: 1000000, assumedMandatePeriod: '2020-H1-composed-standard' });
    assert.equal(n.regularAfterContributions, Math.round(140000 * 0.815) + 207500 + 576450);
});

for (const y of [2006, 2007, 2008, 2009, 2010, 2011, 2012])
    for (const fs of y < 2010
        ? [['contractor', 'ekho']]
        : [
              ['contractor', 'ekho'],
              ['contractor', 'casual-employment'],
              ['ekho', 'casual-employment'],
              ['contractor', 'ekho', 'casual-employment'],
          ])
        test(`capped mixed ${y} ${fs.join('+')}: complete ledger and shared ceiling`, () => {
            const l = historicalMixedCareer(y, fs),
                r = get(l),
                c = composedMixedRegimePreparation(r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            const t = c.trace,
                m = fs.includes('contractor') ? 250000 : 0,
                efo = fs.includes('casual-employment') ? 5480 : 0,
                ekho = fs.includes('ekho') ? (y <= 2007 ? 500000 : 610000) : 0;
            assert.equal(t.salary, 3600000);
            assert.equal(t.mandateBase, m);
            assert.equal(t.efoBase, efo);
            assert.equal(t.ekhoGross, ekho);
            assert.equal(c.row.regular, 3600000 + m + efo + ekho);
            assert.equal(c.row.assumedEfoOutsideCap, efo || undefined);
            assert.equal(c.row.assumedCappedMixedRegime, true);
            assert.equal(c.row.capDays, c.row.days);
            assert.equal(t.historicalCeiling, mixedDailyCeiling(y) * c.row.days);
            assert.equal(t.monetaryCells.length, (fs.length + 1) * monetaryFields.length);
            for (const scope of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                    'unavailable',
                );
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            const result = estimatePdfComparison(r, a);
            assert.equal(result.status, 'calculated');
            assert.equal(result.result.detailed.status, 'conditional-calculated');
            const b = netEarnings(c.row),
                n = result.result.detailed.calculation.annual.find((x) => x.year === y),
                rate = 1 - mixedEmployeeRate(y) / 100,
                mrate = 1 - { 2006: 131, 2007: 155, 2008: 155, 2009: 155, 2010: 155, 2011: 160, 2012: 170 }[y] / 1000;
            const ekhoAfter = Math.round(ekho * (y <= 2007 ? 0.96 : 0.945));
            assert.equal(b.regularAfterContributions, Math.round((3600000 + m + efo) * rate) + ekhoAfter);
            assert.equal(
                n.regularAfterContributions,
                Math.round((3600000 + efo) * rate) + Math.round(m * mrate) + ekhoAfter,
            );
            assert.equal(n.net, n.regularAfterContributions - n.tax);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a), /scenario not (representable|independently verified)/);
        });

for (const y of [2007, 2008, 2012])
    test(`capped mixed ${y}: exact original-base ceiling with bonus and EFO outside cap`, () => {
        const l = historicalMixedCareer(
            y,
            y < 2010 ? ['contractor', 'ekho'] : ['contractor', 'ekho', 'casual-employment'],
        );
        const w = l.earnings.find((e) => e.start === `${y}-01-01`),
            limit = mixedDailyCeiling(y) * days(w.start, w.end),
            efo = y >= 2010 ? 5480 : 0;
        w.bonus = 10000;
        w.regular = limit - 250000 - 10000 - (y <= 2007 ? 500000 : 1000000);
        let r = get(l),
            c = composedMixedRegimePreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        assert.equal(c.trace.historicalCeiling, limit);
        assert.equal(c.row.assumedEfoOutsideCap, efo || undefined);
        assert.equal(netEarnings(c.row).ceiling, limit);
        assert.throws(() => netEarnings({ ...c.row, regular: c.row.regular + 1 }), RangeError);
        w.regular++;
        r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, y)), undefined);
    });

for (const [start, end, ok] of [
    ['2010-01-01', '2010-01-10', false],
    ['2010-01-10', '2010-01-11', false],
    ['2010-01-11', '2010-01-20', true],
])
    test(`capped mixed 2010 mandate window ${start}`, () => {
        const l = historicalMixedCareer(2010),
            m = l.earnings.find((e) => e.category === 'contractor');
        Object.assign(m, { start, end });
        const r = get(l);
        assert.equal(!!composedMixedRegimePreparation(r, year(r, 2010)), ok);
    });

test('capped mixed 2012 rejects EKHO original-base envelope exceeding its own ceiling', () => {
    const l = historicalMixedCareer(2012),
        e = l.earnings.find((e) => e.category === 'ekho');
    Object.assign(e, { start: '2012-02-01', end: '2012-02-01' });
    const r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2012)), undefined);
});

test('capped mixed 2012: annual netting rejects overlapping subsets and legacy combinations', () => {
    const r = get(historicalMixedCareer(2012)),
        c = composedMixedRegimePreparation(r, year(r, 2012));
    assert.ok(c);
    const row = {
        ...c.row,
        assumedMandateBase: c.trace.mandateBase,
        assumedMandatePeriod: '1997-2012-composed-standard',
    };
    assert.equal(netEarnings(row).assumedMandateContribution.rate, 17);
    for (const invalid of [
        { assumedCappedMixedRegime: undefined },
        { assumedCappedMixedRegime: false },
        { capDays: row.days - 1 },
        { capAlreadyApplied: false },
        { assumedMandateBase: row.regular - row.assumedEfoOutsideCap - c.trace.ekhoGross },
        { assumedMandatePeriod: '2011-2012-concurrent-standard' },
        { assumedEfoOutsideCap: 5481 },
        { assumedHistoricalRegime: 'standard-entrepreneur' },
        { year: 2013 },
    ])
        assert.throws(() => netEarnings({ ...row, ...invalid }), RangeError);
});

test('capped mixed 2007 UI explains early EKHO conversion and the shared ceiling', async () => {
    const r = get(historicalMixedCareer(2007, ['contractor', 'ekho'])),
        view = await renderPreview(r);
    assert.match(previewText(view), /50%-át számítjuk be, feltételezett 4%-os/);
    assert.match(previewText(view), /közös plafon/);
});

test('capped mixed 2012: disjoint wage periods share only their actual paid cap days', () => {
    const l = historicalMixedCareer(2012),
        w = l.earnings.find((e) => e.start === '2012-01-01'),
        i = l.insurance.find((e) => e.start === w.start),
        e = l.earnings.find((e) => e.category === 'ekho');
    Object.assign(w, { end: '2012-06-30', regular: 1800000 });
    Object.assign(i, { end: w.end, recognisedDays: 182 });
    e.end = '2012-06-30';
    const w2 = wage(2012, {
        serial: 95,
        start: '2012-08-01',
        end: '2012-12-31',
        regular: 1800000,
        paidPensionContribution: 180000,
    });
    l.earnings.push(w2);
    l.insurance.push(insurance(w2));
    resetComposedService(l);
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2012));
    assert.ok(c, JSON.stringify(year(r, 2012).issues));
    assert.equal(c.row.days, 335);
    assert.equal(c.row.capDays, 335);
    assert.equal(c.trace.historicalCeiling, 335 * 21700);
    assert.equal(netEarnings(c.row).ceiling, 335 * 21700);
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

test('capped mixed 2010: EFO July 31/August 1 transition remains closed to crossing records', () => {
    const l = historicalMixedCareer(2010),
        e = l.earnings.find((e) => e.category === 'casual-employment');
    for (const [a, b, ok] of [
        ['2010-07-30', '2010-07-31', false],
        ['2010-07-31', '2010-08-01', false],
        ['2010-08-01', '2010-08-02', true],
    ]) {
        Object.assign(e, { start: a, end: b });
        const r = get(l);
        assert.equal(!!composedMixedRegimePreparation(r, year(r, 2010)), ok);
    }
});

test('capped mixed 2007: odd original EKHO base cannot exceed exact half-base ceiling', () => {
    const l = historicalMixedCareer(2007, ['contractor', 'ekho']),
        w = l.earnings.find((e) => e.start === '2007-01-01'),
        e = l.earnings.find((e) => e.category === 'ekho');
    w.regular = 6748850 - 250000 - 500000;
    e.contributionBase = 999999;
    let r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2007));
    assert.ok(c);
    assert.equal(c.trace.ekhoGross, 500000);
    assert.equal(netEarnings(c.row).ceiling, 6748850);
    e.contributionBase = 1000001;
    r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2007)), undefined);
});

for (const y of [2006, 2007, 2008, 2010, 2012, 2013, 2020, 2021, 2024, 2026])
    test(`independent mixed ${y}: distinct days, cap, amount service and scoped estimate`, () => {
        const fs = y < 2010 ? ['contractor', 'ekho'] : ['contractor', 'ekho', 'casual-employment'],
            l = independentMixedCareer(y, fs),
            r = get(l),
            c = composedMixedRegimePreparation(r, year(r, y));
        assert.ok(c, JSON.stringify({ issues: year(r, y).issues, service: r.serviceIssues }));
        const ordinary = days(`${y}-01-01`, `${y}-06-30`),
            efo = y >= 2010 ? 2 : 0;
        assert.equal(c.row.days, ordinary + 31 + 30 + efo);
        assert.equal(c.trace.independentPeriods.length, fs.length);
        assert.equal(c.trace.monetaryCells.length, (fs.length + 1) * monetaryFields.length);
        assert.equal(c.row.capDays, y <= 2012 ? ordinary + 61 : undefined);
        if (y <= 2012) {
            assert.equal(c.row.assumedMixedIndependentEfoDays, efo || undefined);
            assert.equal(netEarnings(c.row).ceiling, (ordinary + 61) * mixedDailyCeiling(y));
        }
        for (const scope of c.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                'unavailable',
            );
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, r.recognisedDays);
        assert.equal(p.input.amountServiceDays, r.recognisedDays - (y === 2021 ? 14 : 0));
        const result = estimatePdfComparison(r, a);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, a), /scenario not (representable|independently verified)/);
    });

for (const fs of [
    ['contractor', 'casual-employment'],
    ['ekho', 'casual-employment'],
    ['contractor', 'ekho'],
])
    test(`independent mixed 2012 ${fs.join('+')}`, () => {
        const r = get(independentMixedCareer(2012, fs)),
            c = composedMixedRegimePreparation(r, year(r, 2012));
        assert.ok(c);
        assert.equal(c.trace.independentPeriods.length, 2);
        assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
    });

for (const [name, mutate] of [
    ['missing insurance', (l) => l.insurance.pop()],
    ['partial recognition', (l) => l.insurance.at(-1).recognisedDays--],
    ['mismatched dates', (l) => (l.insurance.at(-1).end = '2021-08-03')],
    [
        'ambiguous second payment',
        (l) =>
            l.earnings.push({
                ...l.earnings.find((e) => e.category === 'ekho'),
                serial: 98,
                contributionBase: 200000,
                paidPensionContribution: 7800,
            }),
    ],
    [
        'low EKHO',
        (l) =>
            Object.assign(
                l.earnings.find((e) => e.category === 'ekho'),
                { contributionBase: 100000, paidPensionContribution: 3900 },
            ),
    ],
    ['below mandate threshold', (l) => (l.earnings.find((e) => e.category === 'contractor').contributionBase = 10000)],
    [
        'shared month mandate',
        (l) => {
            for (const r of [...l.insurance, ...l.earnings].filter((r) => r.category === 'contractor')) {
                r.start = '2021-08-03';
                r.end = '2021-08-31';
                if ('recognisedDays' in r) r.recognisedDays = 29;
            }
        },
    ],
    [
        'overlapping insurance',
        (l) => {
            for (const r of [...l.insurance, ...l.earnings].filter((r) => r.category === 'contractor')) {
                r.start = '2021-06-01';
                r.end = '2021-06-30';
                if ('recognisedDays' in r) r.recognisedDays = 30;
            }
        },
    ],
    [
        'two low mandates',
        (l) => {
            const e = wage(2021, {
                serial: 98,
                category: 'contractor',
                start: '2021-10-01',
                end: '2021-10-31',
                regular: null,
                contributionBase: 90000,
                paidPensionContribution: 9000,
            });
            l.earnings.push(e);
            l.insurance.push(insurance(e, { category: 'contractor' }));
        },
    ],
])
    test(`independent mixed rejects ${name}`, () => {
        const l = independentMixedCareer(2021);
        mutate(l);
        resetComposedService(l);
        const r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, 2021)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [2021]), 2021).status, 'unavailable');
    });

test('independent mixed 2012: EFO days cannot expand ceiling or relax annual guard', () => {
    const l = independentMixedCareer(2012),
        w = l.earnings.find((e) => e.start === '2012-01-01'),
        cap = (182 + 61) * 21700;
    w.regular = cap - 400000 - 400000;
    let r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.days, 245);
    assert.equal(c.row.capDays, 243);
    const row = {
        ...c.row,
        assumedMandateBase: c.trace.mandateBase,
        assumedMandatePeriod: '1997-2012-composed-standard',
    };
    assert.equal(netEarnings(row).ceiling, cap);
    for (const invalid of [
        { assumedMixedIndependentEfoDays: undefined },
        { assumedMixedIndependentEfoDays: 1 },
        { assumedMixedIndependentEfoDays: 5 },
        { capDays: 245 },
        { assumedCappedMixedRegime: undefined },
        { assumedEfoOutsideCap: undefined },
    ])
        assert.throws(() => netEarnings({ ...row, ...invalid }), RangeError);
    w.regular++;
    r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2012)), undefined);
});

test('independent mixed 2021 UI discloses the day and amount-service assumptions', async () => {
    const r = get(independentMixedCareer(2021)),
        view = await renderPreview(r);
    assert.match(previewText(view), /összegszámítási szolgálati ideje/);
    assert.match(previewText(view), /nem növelik a történeti plafont/);
});

test('independent mixed 2020: H1 mandate with independent EKHO and payment-only EFO', () => {
    const l = independentMixedCareer(2020),
        w = l.earnings.find((e) => e.start === '2020-01-01'),
        wi = l.insurance.find((i) => i.start === w.start);
    Object.assign(w, { end: '2020-04-30' });
    Object.assign(wi, { end: w.end, recognisedDays: 121 });
    const m = l.earnings.find((e) => e.category === 'contractor'),
        mi = l.insurance.find((i) => i.category === 'contractor');
    Object.assign(m, { start: '2020-06-01', end: '2020-06-30' });
    Object.assign(mi, { start: m.start, end: m.end, recognisedDays: 30 });
    const e = l.earnings.find((e) => e.category === 'casual-employment');
    Object.assign(e, { start: '2020-03-01', end: '2020-03-02' });
    l.insurance = l.insurance.filter((i) => i.category !== 'casual-employment');
    resetComposedService(l);
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2020));
    assert.ok(c);
    assert.equal(c.row.days, 181);
    assert.equal(c.trace.oldLawBase, 400000);
    assert.equal(c.trace.independentPeriods.length, 2);
    const p = estimatePdfComparison(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'calculated');
    assert.equal(p.result.detailed.calculation.annual.find((a) => a.year === 2020).assumedMandateContribution.rate, 17);
});

test('independent mixed 2012: proportional mandate reduction leaves ceiling and divisor unchanged', () => {
    const l = independentMixedCareer(2012);
    l.earnings.find((e) => e.category === 'contractor').contributionBase = 46500;
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.days, 245);
    assert.equal(c.row.capDays, 243);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, r.recognisedDays - 15);
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

// Phase 259: exactly matched, independently recognised long-term mandates.
function mixedLongTermCareer(
    fs = ['contractor', 'ekho', 'casual-employment'],
    { base = 96840, from = '2026-10-01', to = '2026-10-31' } = {},
) {
    const l = mixedRegimeCareer(2026, fs),
        m = wage(2026, {
            serial: 99,
            category: 'long-term-mandate',
            start: from,
            end: to,
            regular: null,
            contributionBase: base,
            paidPensionContribution: Math.round(base * 0.185),
        });
    l.earnings.push(m);
    l.insurance.push(insurance(m, { category: m.category }));
    l.serviceStatements[0].end = to > l.serviceStatements[0].end ? to : l.serviceStatements[0].end;
    resetComposedService(l);
    return l;
}

for (const fs of [
    ['ekho'],
    ['casual-employment'],
    ['ekho', 'casual-employment'],
    ['contractor', 'ekho'],
    ['contractor', 'casual-employment'],
    ['contractor', 'ekho', 'casual-employment'],
])
    test(`mixed long-term mandate with ${fs.join('+')}: full service, shared netting, scoped acceptance`, () => {
        const l = mixedLongTermCareer(fs),
            r = get(l),
            c = composedMixedRegimePreparation(r, year(r, 2026));
        assert.ok(c, JSON.stringify(year(r, 2026).issues));
        const t = c.trace,
            m = fs.includes('contractor') ? 250000 : 0,
            efo = fs.includes('casual-employment') ? 27200 : 0,
            ekho = fs.includes('ekho') ? 610000 : 0;
        assert.equal(t.mandateBase, 96840 + m);
        assert.equal(c.row.regular, 3600000 + 96840 + m + efo + ekho);
        assert.equal(c.row.days, 304);
        assert.equal(t.longTerm[0].floor, 96840);
        assert.equal(t.longTerm[0].additionalDays, 31);
        assert.equal(t.independentPeriods[0].amountDays, 31);
        assert.equal(t.monetaryCells.length, (fs.length + 2) * monetaryFields.length);
        const scope = c.scopes.find((s) => s.rule === 'mixed-regime-long-term-reported-base');
        assert.ok(scope);
        assert.deepEqual(scope.sources.map((s) => s.table).sort(), ['earnings', 'insurance']);
        assert.equal(year(prepareSimplifiedPdf(r, [2026]), 2026).status, 'unavailable');
        for (const s of c.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((x) => x !== s))), 2026).status,
                'unavailable',
            );
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared', JSON.stringify(p.blockers));
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
        const result = estimatePdfComparison(r, a);
        assert.equal(result.status, 'calculated');
        assert.equal(
            result.result.detailed.calculation.annual.find((x) => x.year === 2026).regularAfterContributions,
            Math.round((3600000 + 96840 + m + efo) * 0.815) + Math.round(ekho * 0.945),
        );
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, a), /scenario not (representable|independently verified)/);
    });

for (const [from, to, base, floor] of [
    ['2026-10-15', '2026-10-31', 54876, 54876],
    ['2026-10-01', '2026-11-30', 193680, 193680],
    ['2026-10-31', '2026-11-01', 6456, 6456],
    ['2026-11-30', '2026-11-30', 3228, 3228],
])
    test(`mixed long-term floor ${from} ${to}`, () => {
        const r = get(mixedLongTermCareer(['ekho'], { base, from, to })),
            c = composedMixedRegimePreparation(r, year(r, 2026));
        assert.ok(c);
        assert.equal(c.trace.longTerm[0].floor, floor);
        assert.equal(c.row.days, 273 + days(from, to));
        const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
    });

for (const [name, mutate] of [
    ['below floor', (l) => (l.earnings.at(-1).contributionBase = 96839)],
    ['missing insurance', (l) => l.insurance.pop()],
    ['missing paid contribution', (l) => (l.earnings.at(-1).paidPensionContribution = null)],
    ['mismatched category', (l) => (l.insurance.at(-1).category = 'contractor')],
    [
        'mismatched period',
        (l) => {
            l.insurance.at(-1).start = '2026-10-02';
            l.insurance.at(-1).recognisedDays--;
        },
    ],
    ['partly recognised', (l) => l.insurance.at(-1).recognisedDays--],
    [
        'ambiguous second payment',
        (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 100, contributionBase: 100000 }),
    ],
    ['absence', (l) => (l.earnings.at(-1).sicknessBenefit = true)],
    ['competing regular field', (l) => (l.earnings.at(-1).regular = 96840)],
    [
        'overlapping insurance',
        (l) => {
            for (const r of [l.insurance.at(-1), l.earnings.at(-1)])
                Object.assign(r, { start: '2026-09-01', end: '2026-09-30' });
            l.insurance.at(-1).recognisedDays = 30;
        },
    ],
])
    test(`mixed long-term rejects ${name}`, () => {
        const l = mixedLongTermCareer();
        mutate(l);
        resetComposedService(l);
        const r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, 2026)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [2026]), 2026).status, 'unavailable');
    });

test('mixed long-term cannot enter the 2025 regime', () => {
    const l = independentMixedCareer(2025),
        m = l.earnings.find((e) => e.category === 'contractor'),
        i = l.insurance.find((e) => e.category === 'contractor');
    m.category = i.category = 'long-term-mandate';
    const r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2025)), undefined);
});

test('mixed long-term: low ordinary mandate reduces only its own amount service', () => {
    const l = independentMixedCareer(2026),
        m = l.earnings.find((e) => e.category === 'contractor');
    m.contributionBase = 161400;
    const lt = wage(2026, {
        serial: 99,
        category: 'long-term-mandate',
        start: '2026-10-01',
        end: '2026-10-31',
        regular: null,
        contributionBase: 96840,
        paidPensionContribution: 17915,
    });
    l.earnings.push(lt);
    l.insurance.push(insurance(lt, { category: lt.category }));
    l.serviceStatements[0].end = lt.end;
    resetComposedService(l);
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2026));
    assert.ok(c);
    assert.equal(c.trace.longTerm[0].days, 31);
    assert.equal(c.row.days, 275);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, r.recognisedDays - 15);
});

test('mixed long-term only with ordinary mandate stays in the standalone family', () => {
    const r = get(mixedLongTermCareer(['contractor']));
    assert.equal(composedMixedRegimePreparation(r, year(r, 2026)), undefined);
    assert.ok(composedMandatePreparation(r, year(r, 2026)));
});

test('mixed long-term UI distinguishes the registered mandate and ordinary mandate', async () => {
    const r = get(mixedLongTermCareer(['ekho'])),
        view = await renderPreview(r);
    assert.match(previewText(view), /tartós megbízás közölt alapját teljes nyugdíjalapnak/);
    assert.doesNotMatch(previewText(view), /nem tartós jogviszonynak feltételezett/);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2026: vegyes keresetek feltételes számítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(previewFind(view.replacement, (n) => n.className === 'pdf-estimate-comparison'));
        assert.match(previewText(view.replacement), /Tartós megbízás \(a megbízási alapon belül\)/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('mixed long-term: separate reported floors cannot be pooled between mandates', () => {
    const l = mixedLongTermCareer(['ekho']),
        m = wage(2026, {
            serial: 100,
            category: 'long-term-mandate',
            start: '2026-11-01',
            end: '2026-11-30',
            regular: null,
            contributionBase: 200000,
            paidPensionContribution: 37000,
        });
    l.earnings.push(m);
    l.insurance.push(insurance(m, { category: m.category }));
    l.serviceStatements[0].end = m.end;
    resetComposedService(l);
    let r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2026));
    assert.ok(c);
    assert.equal(c.trace.longTerm.length, 2);
    assert.equal(c.row.days, 334);
    assert.equal(c.trace.mandateBase, 296840);
    assert.equal(c.scopes.find((s) => s.rule === 'mixed-regime-long-term-reported-base').sources.length, 4);
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
    l.earnings.find((e) => e.serial === 99 && e.category === 'long-term-mandate').contributionBase = 96839;
    r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2026)), undefined);
});

test('mixed long-term: an independently accepted ordinary mandate scope cannot replace the registered-base scope', () => {
    const r = get(mixedLongTermCareer(['contractor', 'ekho'])),
        c = composedMixedRegimePreparation(r, year(r, 2026));
    assert.ok(c);
    const scope = c.scopes.find((s) => s.rule === 'mixed-regime-long-term-reported-base'),
        a = accepted(r, ...c.scopes.filter((s) => s !== scope), {
            ...scope,
            rule: 'composed-mandate-long-term-reported-base',
        });
    assert.equal(year(prepareSimplifiedPdf(r, a), 2026).status, 'unavailable');
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.ok(p.assumptions.includes('confirmed-mandate-long-term-reported-base'));
    assert.equal(blockedYearProbe(r).years.find((e) => e.year === 2026).mixedRegimeAvailable, true);
});

for (const y of [2006, 2007, 2008, 2010, 2012, 2013, 2020, 2021, 2024, 2026])
    test(`mixed overlap ${y}: union, ledger and separate scoped consent`, () => {
        const l = overlappingMixedCareer(y),
            r = get(l),
            c = composedMixedRegimePreparation(r, year(r, y));
        assert.ok(c, JSON.stringify({ issues: year(r, y).issues, service: r.serviceIssues }));
        const union = days(`${y}-01-01`, `${y}-08-31`),
            efo = y >= 2010 ? 1 : 0;
        assert.equal(c.row.days, union + efo);
        assert.equal(c.trace.overlapDays, y === 2020 ? 31 : 61 + efo);
        assert.equal(
            c.trace.independentPeriods.reduce((n, p) => n + p.additionalDays, 0),
            union + efo - days(`${y}-01-01`, `${y}-06-30`),
        );
        assert.equal(
            c.trace.independentPeriods.reduce((n, p) => n + p.days - p.amountDays, 0),
            0,
        );
        assert.equal(c.trace.monetaryCells.length, (y < 2010 ? 3 : 4) * monetaryFields.length);
        if (y <= 2012) {
            assert.equal(c.row.capDays, union);
            assert.equal(c.row.assumedMixedIndependentEfoDays, efo || undefined);
            assert.equal(netEarnings(c.row).ceiling, union * mixedDailyCeiling(y));
        }
        const scope = c.scopes.find((s) => s.rule === 'mixed-regime-overlap-paid');
        assert.ok(scope);
        assert.equal(scope.sources.length, y < 2010 ? 6 : 8);
        for (const s of c.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((t) => t !== s))), y).status,
                'unavailable',
            );
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared', JSON.stringify(p.blockers));
        assert.ok(p.assumptions.includes('confirmed-mixed-regime-overlap-paid'));
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
        assert.equal(estimatePdfComparison(r, a).status, 'calculated');
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, a), /scenario not (representable|independently verified)/);
    });

test('2020 mixed overlap without EKHO: H1 mandate and EFO inside wages', () => {
    const l = independentMixedCareer(2020, ['contractor', 'casual-employment']);
    moveMixedPair(l, 'contractor', '2020-06-01', '2020-06-30', 400000);
    moveMixedPair(l, 'casual-employment', '2020-06-15', '2020-06-16');
    resetEkhoUniqueService(l);
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2020));
    assert.ok(c);
    assert.equal(c.row.days, 182);
    assert.equal(c.trace.overlapDays, 30);
    assert.equal(c.trace.oldLawBase, 400000);
    const a = accepted(r, ...c.scopes),
        p = estimatePdfComparison(r, a);
    assert.equal(p.status, 'calculated');
    assert.equal(p.result.detailed.calculation.annual.find((a) => a.year === 2020).assumedMandateContribution.rate, 17);
});

test('mixed overlap 2012: EFO entirely within ordinary/EKHO union adds no ceiling-day adjustment', () => {
    const l = overlappingMixedCareer(2012);
    moveMixedPair(l, 'casual-employment', '2012-07-15', '2012-07-16');
    resetEkhoUniqueService(l);
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.days, 244);
    assert.equal(c.row.capDays, 244);
    assert.equal(c.row.assumedMixedIndependentEfoDays, undefined);
    assert.equal(c.trace.overlapDays, 61);
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

test('mixed overlap 2012: EFO-only tail cannot finance earnings above unique ceiling', () => {
    const l = overlappingMixedCareer(2012),
        w = l.earnings.find((e) => e.start === '2012-01-01');
    w.regular = 244 * 21700 - 900000 - 1000000;
    let r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.days, 245);
    assert.equal(c.row.capDays, 244);
    w.regular++;
    r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2012)), undefined);
});

test('mixed overlap 2026: long-term floor and overlapping days, no proportional reduction', () => {
    const l = mixedLongTermCareer(['ekho', 'casual-employment'], {
        from: '2026-09-01',
        to: '2026-10-31',
        base: 193680,
    });
    resetEkhoUniqueService(l);
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2026));
    assert.ok(c, JSON.stringify(year(r, 2026).issues));
    assert.equal(c.row.days, 304);
    assert.equal(c.trace.overlapDays, 30);
    assert.equal(c.trace.longTerm[0].floor, 193680);
    assert.equal(c.trace.longTerm[0].additionalDays, 31);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, r.recognisedDays);
});

test('mixed overlap 2021: low disjoint mandate remains reduced despite overlap elsewhere', () => {
    const l = independentMixedCareer(2021);
    moveMixedPair(l, 'ekho', '2021-06-01', '2021-06-30', 900000);
    resetEkhoUniqueService(l);
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2021));
    assert.ok(c);
    assert.equal(c.trace.overlapDays, 30);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, r.recognisedDays - 14);
});

for (const [name, mutate] of [
    ['summed service', (l) => resetComposedService(l)],
    ['partial recognition', (l) => l.insurance.find((i) => i.category === 'ekho').recognisedDays--],
    ['low overlapping mandate', (l) => (l.earnings.find((e) => e.category === 'contractor').contributionBase = 180000)],
    [
        'low overlapping EKHO',
        (l) =>
            Object.assign(
                l.earnings.find((e) => e.category === 'ekho'),
                { contributionBase: 200000, paidPensionContribution: 7800 },
            ),
    ],
    ['unmatched dates', (l) => (l.earnings.find((e) => e.category === 'ekho').start = '2021-07-02')],
    [
        'same-category overlap',
        (l) => {
            const e = {
                ...l.earnings.find((e) => e.category === 'ekho'),
                serial: 98,
                start: '2021-08-01',
                end: '2021-09-30',
            };
            l.earnings.push(e);
            l.insurance.push(insurance(e, { category: 'ekho', ekhoEvidence: true }));
            resetEkhoUniqueService(l);
        },
    ],
    [
        'ambiguous second payment',
        (l) =>
            l.earnings.push({
                ...l.earnings.find((e) => e.category === 'ekho'),
                serial: 98,
                contributionBase: 900000,
                paidPensionContribution: 35100,
            }),
    ],
    [
        'unpaid days',
        (l) => (l.earnings.find((e) => e.category === 'employee' && e.start === '2021-01-01').unpaidDays = 1),
    ],
])
    test(`mixed overlap rejects ${name}`, () => {
        const l = overlappingMixedCareer(2021);
        mutate(l);
        const r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, 2021)), undefined);
        assert.equal(prepareSimplifiedPdf(r, [2021]).status, 'unavailable');
    });

test('mixed overlap 2020: crossing July cannot be resolved by exact match', () => {
    const l = overlappingMixedCareer(2020);
    moveMixedPair(l, 'contractor', '2020-06-01', '2020-07-31', 900000);
    resetEkhoUniqueService(l);
    const r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2020)), undefined);
});

test('mixed overlap UI discloses unique extra days and simultaneous paid assumption', async () => {
    const r = get(overlappingMixedCareer(2021)),
        view = await renderPreview(r);
    assert.match(previewText(view), /mindegyikében keresetet feltételezünk/);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2021: vegyes keresetek feltételes számítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(view.replacement);
        assert.match(previewText(view.replacement), /63 további elismert nap/);
        assert.match(previewText(view.replacement), /62 átfedő nap egyszer számolva/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('mixed overlap 2026: all five categories, separately recognised, unique days', () => {
    const l = overlappingMixedCareer(2026),
        e = wage(2026, {
            serial: 99,
            category: 'long-term-mandate',
            start: '2026-07-01',
            end: '2026-08-31',
            regular: null,
            contributionBase: 193680,
            paidPensionContribution: 35831,
        });
    l.earnings.push(e);
    l.insurance.push(insurance(e, { category: e.category }));
    resetEkhoUniqueService(l);
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2026));
    assert.ok(c);
    assert.equal(c.row.days, 244);
    assert.equal(c.trace.overlapDays, 92);
    assert.equal(c.trace.mandateBase, 1093680);
    assert.equal(c.trace.longTerm[0].floor, 193680);
    assert.equal(c.trace.independentPeriods.length, 4);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, r.recognisedDays);
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

test('mixed overlap: low ordinary wages cannot be cured by special earnings', () => {
    const l = overlappingMixedCareer(2021);
    l.earnings.find((e) => e.category === 'employee' && e.start === '2021-01-01').regular = 100000;
    const r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2021)), undefined);
});

test('mixed overlap: payment-only record outside ordinary paid envelope remains unsupported', () => {
    const l = overlappingMixedCareer(2021);
    l.insurance = l.insurance.filter((i) => i.category !== 'casual-employment');
    resetEkhoUniqueService(l);
    const r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2021)), undefined);
});

test('mixed overlap: no overlap consent transfer from standalone EKHO', () => {
    const r = get(overlappingMixedCareer(2021)),
        c = composedMixedRegimePreparation(r, year(r, 2021));
    assert.ok(c);
    const scope = c.scopes.find((s) => s.rule === 'mixed-regime-overlap-paid');
    assert.ok(scope);
    const a = accepted(r, ...c.scopes.filter((s) => s !== scope), { ...scope, rule: 'composed-ekho-overlap-paid' });
    assert.equal(year(prepareSimplifiedPdf(r, a), 2021).status, 'unavailable');
});

test('mixed overlap: matched EFO inside wages adds no divisor days, requires overlap scope', () => {
    const l = mixedRegimeCareer(2021);
    l.insurance.push(insurance(l.earnings.at(-1), { category: 'casual-employment', casualEmploymentEvidence: true }));
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2021));
    assert.ok(c);
    assert.equal(c.row.days, 365);
    assert.equal(c.trace.overlapDays, 2);
    assert.equal(c.trace.independentPeriods[0].additionalDays, 0);
    assert.equal(c.trace.monetaryCells.length, 4 * monetaryFields.length);
    const scope = c.scopes.find((s) => s.rule === 'mixed-regime-overlap-paid');
    assert.ok(scope);
    assert.equal(
        year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), 2021).status,
        'unavailable',
    );
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});
