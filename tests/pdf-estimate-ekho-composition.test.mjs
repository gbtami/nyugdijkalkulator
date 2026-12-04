import { composedEkhoPreparation, ekhoMonetaryComponent } from '../dist/pdf/ekho-composition.js';
import { accountMonetaryCells, monetaryFields } from '../dist/pdf/preparation-contracts.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { netEarnings } from '../dist/net-earnings.js';
import {
    PreviewElement,
    accepted,
    days,
    ekhoCareer,
    get,
    independentEkhoCareer,
    insurance,
    modernEkhoCareer,
    previewFind,
    previewText,
    recognisedOverlappingEkhoCareer,
    renderPreview,
    resetComposedService,
    resetEkhoUniqueService,
    wage,
    year,
} from './pdf-estimate-fixtures.mjs';
import { assertRetiredEkhoAcceptance } from './pdf-estimate-retirement-fixtures.mjs';

// Phase 249: general uncapped EKHO components, not applicant histories.
for (const y of [2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021])
    test(`composed EKHO ${y}: scoped preparation and one annual netting`, () => {
        const r = get(ekhoCareer(y)),
            c = composedEkhoPreparation(r, year(r, y));
        assert.ok(c);
        assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
        const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        assert.equal(p.input.serviceDays, 7305);
        assert.deepEqual(year(p, y).row, {
            year: y,
            regular: 4210000,
            bonus: 0,
            exempt: 0,
            days: days(`${y}-01-01`, `${y}-12-31`),
            assumedEkhoBase: 1000000,
        });
        assert.ok(p.assumptions.includes('confirmed-composed-ekho-scenario'));
        assert.equal(c.trace.monetaryCells.length, 2 * monetaryFields.length);
        assert.equal(
            c.trace.monetaryCells.find((c) => c.source.serial === 90 && c.source.field === 'contributionBase').value,
            1000000,
        );
        assert.equal(
            c.trace.monetaryCells.find((c) => c.source.serial === 90 && c.source.field === 'paidPensionContribution')
                .role,
            'corroborating',
        );
        assert.equal(netEarnings(c.row).assumedEkhoContribution.afterContributions, 576450);
        assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).composedEkhoAvailable, true);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        const comparison = estimatePdfComparison(r, accepted(r, ...c.scopes));
        assert.equal(comparison.status, 'calculated');
        assert.equal(
            comparison.result.detailed.calculation.annual.find((a) => a.year === y).net,
            netEarnings(c.row).net,
        );
        if (y >= 2015) assertRetiredEkhoAcceptance(r, y);
    });

test('new EKHO case requires exact scopes and does not accept a legacy year or stale token', () => {
    const r = get(ekhoCareer(2013)),
        c = composedEkhoPreparation(r, year(r, 2013));
    assert.ok(c);
    assert.equal(prepareSimplifiedPdf(r, [2013]).status, 'unavailable');
    for (const scope of [
        { ...c.scopes[0], rule: 'ekho' },
        { ...c.scopes[0], sources: c.scopes[0].sources.slice(1) },
    ])
        assert.equal(prepareSimplifiedPdf(r, accepted(r, scope)).status, 'unavailable');
    assert.equal(prepareSimplifiedPdf(get(ekhoCareer(2013)), accepted(r, ...c.scopes)).status, 'unavailable');
    assert.throws(() => privateMakFill(r, accepted(r, ...c.scopes)), /EKHO scenario not representable/);
});

test('modern composed EKHO requires separately scoped wage floor fallback', () => {
    const r = get(ekhoCareer(2021)),
        c = composedEkhoPreparation(r, year(r, 2021));
    assert.ok(c);
    assert.deepEqual(
        c.scopes.map((s) => s.rule),
        ['composed-ekho-netting', 'composed-ekho-ordinary-floor'],
    );
    for (const s of c.scopes) assert.equal(prepareSimplifiedPdf(r, accepted(r, s)).status, 'unavailable');
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.ok(p.assumptions.includes('confirmed-ekho-ordinary-floor'));
});

test('composed EKHO spans multiple adjacent ordinary jobs and aggregates distinct original bases before rounding', () => {
    const l = ekhoCareer(2014),
        w = l.earnings.find((r) => r.start === '2014-01-01'),
        i = l.insurance.find((r) => r.start === w.start);
    Object.assign(w, { end: '2014-06-30', regular: 1800000, bonus: 10000 });
    Object.assign(i, { end: w.end, recognisedDays: 181 });
    const w2 = { ...w, serial: 91, start: '2014-07-01', end: '2014-12-31', bonus: 20000 };
    l.earnings.push(w2);
    l.insurance.push(insurance(w2));
    const e = l.earnings.find((r) => r.category === 'ekho');
    Object.assign(e, { contributionBase: 1000001, paidPensionContribution: 39000 });
    l.earnings.push({
        ...e,
        serial: 92,
        start: '2014-04-01',
        end: '2014-11-30',
        contributionBase: 200001,
        paidPensionContribution: 30000,
    });
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2014));
    assert.ok(c);
    assert.deepEqual(c.row, {
        year: 2014,
        regular: 4332001,
        bonus: 30000,
        exempt: 0,
        days: 365,
        assumedEkhoBase: 1200002,
    });
    assert.equal(c.trace.records, 2);
    assert.equal(c.trace.monetaryCells.length, 4 * monetaryFields.length);
});

test('composed EKHO keeps exact ordinary leave out of divisor even with a confirmed spanning envelope', () => {
    const l = ekhoCareer(2013),
        w = l.earnings.find((r) => r.start === '2013-01-01'),
        i = l.insurance.find((r) => r.start === w.start);
    i.recognisedDays -= 4;
    const a = wage(2013, {
        serial: 91,
        category: 'unpaid',
        unpaidLeave: true,
        start: '2013-01-05',
        end: '2013-01-08',
        regular: null,
        unpaidDays: 4,
    });
    l.earnings.push(a);
    resetComposedService(l);
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2013));
    assert.ok(c, JSON.stringify(year(r, 2013).issues));
    assert.equal(c.row.days, 361);
    l.earnings.find((r) => r.category === 'ekho').start = '2013-01-01';
    const q = get(l),
        d = composedEkhoPreparation(q, year(q, 2013));
    assert.ok(d);
    assert.deepEqual(d.row, c.row);
    assert.ok(d.scopes.some((s) => s.rule === 'special-payment-absence-envelope'));
    assert.equal(
        year(
            prepareSimplifiedPdf(
                q,
                accepted(q, ...d.scopes.filter((s) => s.rule !== 'special-payment-absence-envelope')),
            ),
            2013,
        ).status,
        'unavailable',
    );
});

for (const [name, mutate] of [
    ['lower rate', (l) => (l.earnings.at(-1).paidPensionContribution = 95000)],
    ['missing explicit label', (l) => (l.earnings.at(-1).ekhoEvidence = false)],
    [
        'duplicate base with different corroboration',
        (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 91, paidPensionContribution: 150000 }),
    ],
    ['mixed monetary fields', (l) => (l.earnings.at(-1).regular = 1)],
    [
        'extra insurance',
        (l) => l.insurance.push(insurance(l.earnings.at(-1), { category: 'ekho', ekhoEvidence: true })),
    ],
    ['unresolved reduced ordinary service', (l) => (l.earnings.find((r) => r.start === '2014-01-01').regular = 10000)],
    ['cross-year envelope', (l) => (l.earnings.at(-1).end = '2015-01-01')],
    ['other special regime', (l) => (l.earnings.at(-1).casualEmploymentEvidence = true)],
    [
        'uncovered EKHO days',
        (l) => {
            const w = l.earnings.find((r) => r.start === '2014-01-01'),
                i = l.insurance.find((r) => r.start === w.start);
            w.end = i.end = '2014-06-30';
            i.recognisedDays = 181;
            resetComposedService(l);
        },
    ],
])
    test(`composed EKHO rejects ${name}`, () => {
        const l = ekhoCareer(2014);
        mutate(l);
        const r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, 2014)), undefined);
    });

for (const y of [2007])
    test(`composed EKHO rejects ${y} with the later 3.9% ratio`, () => {
        const r = get(ekhoCareer(y));
        assert.equal(composedEkhoPreparation(r, year(r, y)), undefined);
    });

test('new EKHO UI offers scoped action for a previously unsupported year', async () => {
    const r = get(ekhoCareer(2014)),
        view = await renderPreview(r),
        action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2014: EKHO feltételes számítása');
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(view.replacement);
        assert.match(previewText(view.replacement), /EKHO \(feltételes\)/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('EKHO component accounts for original base and small exact rounded corroboration without transforming cells', () => {
    const r = wage(2016, {
        serial: 90,
        category: 'ekho',
        ekhoEvidence: true,
        regular: null,
        contributionBase: 10003,
        paidPensionContribution: 1500,
    });
    const c = ekhoMonetaryComponent(r);
    assert.ok(c);
    const ledger = accountMonetaryCells([r], c);
    assert.equal(ledger.status, 'complete');
    assert.equal(ledger.totals.regular, 10003);
    assert.equal(ledger.totals.deduction, 0);
    assert.equal(ekhoMonetaryComponent({ ...r, paidPensionContribution: 1501 }), undefined);
});

test('composed EKHO supports a partial ordinary year without manufacturing gap days', () => {
    const l = ekhoCareer(2014),
        w = l.earnings.find((r) => r.start === '2014-01-01'),
        i = l.insurance.find((r) => r.start === w.start),
        e = l.earnings.at(-1);
    Object.assign(w, { end: '2014-06-30', regular: 1800000 });
    Object.assign(i, { end: w.end, recognisedDays: 181 });
    e.end = '2014-05-31';
    resetComposedService(l);
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2014));
    assert.ok(c);
    assert.equal(c.row.days, 181);
    assert.equal(c.row.regular, 2410000);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, p.input.serviceDays);
});

for (const y of [2022, 2023, 2024, 2025, 2026])
    for (const paid of [39000, 150000])
        test(`modern EKHO ${y}: corroboration ${paid}, scoped preparation and netting`, () => {
            const l = modernEkhoCareer(y);
            l.earnings.at(-1).paidPensionContribution = paid;
            const r = get(l),
                c = composedEkhoPreparation(r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
            assert.equal(prepareSimplifiedPdf(r, [y]).status, 'unavailable');
            assert.deepEqual(
                c.scopes.map((s) => s.rule),
                ['composed-ekho-netting', 'composed-ekho-ordinary-floor'],
            );
            for (const scope of c.scopes)
                assert.equal(prepareSimplifiedPdf(r, accepted(r, scope)).status, 'unavailable');
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.equal(p.input.amountServiceDays, p.input.serviceDays);
            assert.equal(p.input.serviceDays, 7305 + (y === 2026 ? 273 : 0));
            assert.deepEqual(c.row, {
                year: y,
                regular: 4210000,
                bonus: 0,
                exempt: 0,
                days: y === 2026 ? 273 : days(`${y}-01-01`, `${y}-12-31`),
                assumedEkhoBase: 1000000,
            });
            const n = netEarnings(c.row);
            assert.equal(n.regularAfterContributions, 3510450);
            assert.equal(n.assumedEkhoContribution.afterContributions, 576450);
            assert.equal(n.net, 2983882);
            assert.equal(c.trace.monetaryCells.length, 2 * monetaryFields.length);
            const comparison = estimatePdfComparison(r, a);
            assert.equal(comparison.status, 'calculated');
            assert.equal(comparison.result.detailed.calculation.annual.find((x) => x.year === y).net, n.net);
            assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).composedEkhoAvailable, true);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a), /EKHO scenario not representable/);
        });

test('2022 payer-side change does not split personal pension netting or add earning days', () => {
    const l = modernEkhoCareer(2022),
        e = l.earnings.at(-1);
    Object.assign(e, { end: '2022-08-31', contributionBase: 600000, paidPensionContribution: 23400 });
    l.earnings.push({
        ...e,
        serial: 91,
        start: '2022-09-01',
        end: '2022-12-31',
        contributionBase: 400000,
        paidPensionContribution: 60000,
    });
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2022));
    assert.ok(c);
    assert.equal(c.trace.records, 2);
    assert.equal(c.trace.originalBase, 1000000);
    assert.equal(c.row.days, 365);
    assert.equal(netEarnings(c.row).net, 2983882);
});

test('2024 EKHO across adjacent jobs uses one aggregate and 366 wage days', () => {
    const l = modernEkhoCareer(2024),
        w = l.earnings.find((r) => r.start === '2024-01-01'),
        i = l.insurance.find((r) => r.start === w.start);
    Object.assign(w, { end: '2024-06-30', regular: 1800000, bonus: 10000 });
    Object.assign(i, { end: w.end, recognisedDays: 182 });
    const w2 = { ...w, serial: 91, start: '2024-07-01', end: '2024-12-31', bonus: 20000 };
    l.earnings.push(w2);
    l.insurance.push(insurance(w2));
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2024));
    assert.ok(c);
    assert.equal(c.row.days, 366);
    assert.equal(c.row.bonus, 30000);
    assert.equal(c.row.regular, 4210000);
});

for (const [name, mutate] of [
    ['lower rate', (l) => (l.earnings.at(-1).paidPensionContribution = 95000)],
    ['missing contribution', (l) => (l.earnings.at(-1).paidPensionContribution = null)],
    ['duplicate', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 91 })],
    ['mixed earnings fields', (l) => (l.earnings.at(-1).regular = 1)],
    [
        'separate EKHO insurance',
        (l) => l.insurance.push(insurance(l.earnings.at(-1), { category: 'ekho', ekhoEvidence: true })),
    ],
    [
        'long-term mandate',
        (l) => {
            const w = wage(2026, {
                serial: 92,
                category: 'long-term-mandate',
                start: '2026-02-01',
                end: '2026-02-28',
                regular: null,
                contributionBase: 96840,
                paidPensionContribution: 17915,
            });
            l.earnings.push(w);
            l.insurance.push(insurance(w, { category: w.category }));
        },
    ],
    ['below ordinary minimum', (l) => (l.earnings.find((r) => r.start === '2026-01-01').regular = 10000)],
    ['uncovered days', (l) => (l.earnings.at(-1).end = '2026-10-01')],
    ['record at award', (l) => (l.earnings.at(-1).end = '2026-12-01')],
    ['cross-year envelope', (l) => (l.earnings.at(-1).end = '2027-01-01')],
])
    test(`modern EKHO rejects ${name}`, () => {
        const l = modernEkhoCareer(2026);
        mutate(l);
        const r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, 2026)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [2026]), 2026).status, 'unavailable');
    });

test('modern EKHO UI offers scoped action for 2026 partial year', async () => {
    const r = get(modernEkhoCareer(2026)),
        view = await renderPreview(r),
        action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2026: EKHO feltételes számítása');
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(view.replacement);
        assert.match(previewText(view.replacement), /EKHO \(feltételes\)/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 251: capped original-base screens, not historical cap allocation.
for (const [y, limit] of [
    [2008, 19500],
    [2009, 20400],
    [2010, 20420],
    [2011, 21000],
    [2012, 21700],
])
    test(`capped EKHO ${y}: original base, scoped acceptance and shared netting`, () => {
        const r = get(ekhoCareer(y)),
            c = composedEkhoPreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        const d = days(`${y}-01-01`, `${y}-12-31`);
        assert.deepEqual(c.row, {
            year: y,
            regular: 4210000,
            bonus: 0,
            exempt: 0,
            days: d,
            assumedEkhoBase: 1000000,
            capAlreadyApplied: true,
        });
        assert.equal(c.trace.historicalCeiling, limit * d);
        assert.equal(c.trace.monetaryCells.length, 2 * monetaryFields.length);
        assert.deepEqual(
            c.scopes.map((s) => s.rule),
            ['composed-ekho-netting', 'composed-ekho-historical-ceiling'],
        );
        assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
        assert.equal(prepareSimplifiedPdf(r, [y]).status, 'unavailable');
        for (const scope of c.scopes) assert.equal(prepareSimplifiedPdf(r, accepted(r, scope)).status, 'unavailable');
        const acceptance = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, acceptance);
        assert.equal(p.status, 'prepared');
        assert.ok(p.assumptions.includes('confirmed-ekho-historical-ceiling'));
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        const n = netEarnings(c.row);
        assert.equal(n.assumedEkhoContribution.afterContributions, 576450);
        assert.equal(n.ceiling, limit * d);
        assert.equal(
            n.regularAfterContributions,
            ([2011, 2012].includes(y) ? (y === 2011 ? 2970000 : 2934000) : 2988000) + 576450,
        );
        const result = estimatePdfComparison(r, acceptance);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.calculation.annual.find((a) => a.year === y).net, n.net);
        assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).composedEkhoAvailable, true);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, acceptance), /EKHO scenario not representable/);
    });

test('capped EKHO accepts the exact original-base annual ceiling and refuses one forint more', () => {
    const l = ekhoCareer(2008),
        w = l.earnings.find((r) => r.start === '2008-01-01');
    w.regular = 19500 * 366 - 1000000;
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2008));
    assert.ok(c);
    assert.equal(c.trace.historicalCeiling, 7137000);
    w.bonus = 1;
    const bad = get(l);
    assert.equal(composedEkhoPreparation(bad, year(bad, 2008)), undefined);
    assert.throws(() => netEarnings({ ...c.row, bonus: 1 }), RangeError);
    assert.throws(() => netEarnings({ ...c.row, capAlreadyApplied: undefined }), RangeError);
    assert.throws(() => netEarnings({ ...c.row, year: 2005 }), RangeError);
});

test('capped EKHO checks original period base at the exact daily ceiling', () => {
    const l = ekhoCareer(2009),
        e = l.earnings.at(-1);
    Object.assign(e, {
        start: '2009-02-01',
        end: '2009-02-28',
        contributionBase: 20400 * 28,
        paidPensionContribution: 22277,
    });
    const r = get(l);
    assert.ok(composedEkhoPreparation(r, year(r, 2009)));
    e.contributionBase++;
    const bad = get(l);
    assert.equal(composedEkhoPreparation(bad, year(bad, 2009)), undefined);
});

test('capped EKHO rejects an overloaded nested payment window even when the annual and total union cap fit', () => {
    const l = ekhoCareer(2010),
        e = l.earnings.at(-1);
    Object.assign(e, {
        start: '2010-02-01',
        end: '2010-02-10',
        contributionBase: 150000,
        paidPensionContribution: 5850,
    });
    l.earnings.push(
        { ...e, serial: 91, contributionBase: 160000, paidPensionContribution: 24000 },
        {
            ...e,
            serial: 92,
            start: '2010-02-01',
            end: '2010-09-30',
            contributionBase: 1000000,
            paidPensionContribution: 39000,
        },
    );
    const r = get(l);
    assert.equal(composedEkhoPreparation(r, year(r, 2010)), undefined);
});

test('capped EKHO composes distinct disjoint wages, bonus and payments spanning adjacent jobs', () => {
    const l = ekhoCareer(2010),
        w = l.earnings.find((r) => r.start === '2010-01-01'),
        i = l.insurance.find((r) => r.start === w.start);
    Object.assign(w, { end: '2010-06-30', regular: 1800000, bonus: 10000 });
    Object.assign(i, { end: w.end, recognisedDays: 181 });
    const w2 = { ...w, serial: 91, start: '2010-07-01', end: '2010-12-31', bonus: 20000 };
    l.earnings.push(w2);
    l.insurance.push(insurance(w2));
    const e = l.earnings.at(-2);
    l.earnings.push({
        ...e,
        serial: 92,
        start: '2010-04-01',
        end: '2010-11-30',
        contributionBase: 200001,
        paidPensionContribution: 30000,
    });
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2010));
    assert.ok(c, JSON.stringify(year(r, 2010).issues));
    assert.equal(c.row.days, 365);
    assert.equal(c.row.regular, 4332001);
    assert.equal(c.row.bonus, 30000);
});

test('capped EKHO reconciles exact leave and reduces annual ceiling without placing EKHO on absent days', () => {
    const l = ekhoCareer(2012),
        i = l.insurance.find((r) => r.start === '2012-01-01');
    i.recognisedDays -= 4;
    l.earnings.push(
        wage(2012, {
            serial: 91,
            category: 'unpaid',
            unpaidLeave: true,
            start: '2012-01-05',
            end: '2012-01-08',
            regular: null,
            unpaidDays: 4,
        }),
    );
    resetComposedService(l);
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2012));
    assert.ok(c, JSON.stringify(year(r, 2012).issues));
    assert.equal(c.row.days, 362);
    assert.equal(c.trace.historicalCeiling, 362 * 21700);
    l.earnings.find((r) => r.category === 'ekho').start = '2012-01-01';
    const q = get(l),
        d = composedEkhoPreparation(q, year(q, 2012));
    assert.ok(d);
    assert.deepEqual(d.row, c.row);
    assert.ok(d.scopes.some((s) => s.rule === 'special-payment-absence-envelope'));
    assert.equal(
        year(
            prepareSimplifiedPdf(
                q,
                accepted(q, ...d.scopes.filter((s) => s.rule !== 'special-payment-absence-envelope')),
            ),
            2012,
        ).status,
        'unavailable',
    );
});

for (const [name, paid, base] of [
    ['private pension share', 38000, 1000000],
    ['private state share', 1000, 1000000],
    ['reduced cap rate', 111000, 1000000],
    ['foreign rate', 95000, 1000000],
    ['ambiguous rounded rate', 4, 100],
])
    test(`capped EKHO rejects ${name}`, () => {
        const l = ekhoCareer(2008);
        Object.assign(l.earnings.at(-1), { contributionBase: base, paidPensionContribution: paid });
        const r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, 2008)), undefined);
    });

test('capped EKHO 2010 accepts full-rate reporting across the November private-fund allocation change without inferring membership', () => {
    const l = ekhoCareer(2010),
        e = l.earnings.at(-1);
    Object.assign(e, {
        start: '2010-10-01',
        end: '2010-11-30',
        contributionBase: 1000000,
        paidPensionContribution: 150000,
    });
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2010));
    assert.ok(c);
    assert.equal(c.trace.gross, 610000);
    assert.equal(netEarnings(c.row).assumedEkhoContribution.afterContributions, 576450);
    const probe = blockedYearProbe(r).years.find((y) => y.year === 2010);
    assert.ok(probe.composedEkhoAvailable);
    e.paidPensionContribution = 38000;
    const bad = get(l);
    assert.equal(composedEkhoPreparation(bad, year(bad, 2010)), undefined);
});

test('capped EKHO uses a partial ordinary year rather than the full calendar ceiling', () => {
    const l = ekhoCareer(2009),
        w = l.earnings.find((r) => r.start === '2009-01-01'),
        i = l.insurance.find((r) => r.start === w.start),
        e = l.earnings.at(-1);
    Object.assign(w, { end: '2009-06-30', regular: 1800000 });
    Object.assign(i, { end: w.end, recognisedDays: 181 });
    e.end = '2009-05-31';
    resetComposedService(l);
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2009));
    assert.ok(c);
    assert.equal(c.row.days, 181);
    assert.equal(c.trace.historicalCeiling, 181 * 20400);
    w.regular = 3000000;
    const bad = get(l);
    assert.equal(composedEkhoPreparation(bad, year(bad, 2009)), undefined);
});

test('capped EKHO UI exposes the historical assumption before acceptance', async () => {
    const r = get(ekhoCareer(2008)),
        view = await renderPreview(r),
        action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2008: EKHO feltételes számítása');
    assert.ok(action);
    assert.match(previewText(view), /magánnyugdíjpénztári megoszlás/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(view.replacement);
        assert.match(previewText(view.replacement), /Közös járulékplafon:/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 252: original full-rate EKHO regime, distinct statutory cap fraction.
for (const [y, limit, wageNet] of [
    [2006, 17330, 3088800],
    [2007, 18490, 2988000],
])
    test(`original EKHO ${y}: 50% conversion, scoped cap, provisional 4% netting`, () => {
        const l = ekhoCareer(y);
        l.earnings.at(-1).paidPensionContribution = 40000;
        const r = get(l),
            c = composedEkhoPreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        assert.deepEqual(c.row, {
            year: y,
            regular: 4100000,
            bonus: 0,
            exempt: 0,
            days: 365,
            assumedEkhoBase: 1000000,
            capAlreadyApplied: true,
        });
        assert.equal(c.trace.historicalCeiling, limit * 365);
        assert.equal(c.trace.afterContributions, 480000);
        assert.deepEqual(
            c.scopes.map((s) => s.rule),
            ['composed-ekho-netting', 'composed-ekho-historical-ceiling'],
        );
        assert.equal(prepareSimplifiedPdf(r, [y]).status, 'unavailable');
        for (const scope of c.scopes) assert.equal(prepareSimplifiedPdf(r, accepted(r, scope)).status, 'unavailable');
        const acceptance = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, acceptance);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        assert.equal(p.input.serviceDays, 7305);
        const n = netEarnings(c.row);
        assert.deepEqual(n.assumedEkhoContribution, {
            originalBase: 1000000,
            gross: 500000,
            rate: 4,
            afterContributions: 480000,
            contributions: 20000,
        });
        assert.equal(n.regularAfterContributions, wageNet + 480000);
        const result = estimatePdfComparison(r, acceptance);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.calculation.annual.find((a) => a.year === y).net, n.net);
        assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).composedEkhoAvailable, true);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, acceptance), /EKHO scenario not representable/);
    });

test('original EKHO cap uses half the original base, unlike 2008, including odd-forint excess', () => {
    const l = ekhoCareer(2007),
        w = l.earnings.find((r) => r.start === '2007-01-01'),
        e = l.earnings.at(-1);
    w.regular = 18490 * 365 - 500000;
    e.paidPensionContribution = 150000;
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2007));
    assert.ok(c);
    assert.equal(c.row.regular, 6748850);
    assert.ok(netEarnings(c.row));
    assert.throws(() => netEarnings({ ...c.row, bonus: 1 }), RangeError);
    assert.throws(() => netEarnings({ ...c.row, capAlreadyApplied: undefined }), RangeError);
    e.contributionBase++;
    const bad = get(l);
    assert.equal(composedEkhoPreparation(bad, year(bad, 2007)), undefined);
});

test('original EKHO retains conservative half-base envelope and grouped-payment screens', () => {
    const l = ekhoCareer(2006),
        e = l.earnings.at(-1);
    Object.assign(e, {
        start: '2006-02-01',
        end: '2006-02-10',
        contributionBase: 346600,
        paidPensionContribution: 51990,
    });
    const r = get(l);
    assert.ok(composedEkhoPreparation(r, year(r, 2006)));
    l.earnings.push({ ...e, serial: 91, contributionBase: 10000, paidPensionContribution: 1500 });
    const bad = get(l);
    assert.equal(composedEkhoPreparation(bad, year(bad, 2006)), undefined);
});

for (const paid of [1000, 39000, 110000, 111000, 55000])
    test(`original EKHO rejects alternative reported contribution ${paid}`, () => {
        const l = ekhoCareer(2007);
        l.earnings.at(-1).paidPensionContribution = paid;
        const r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, 2007)), undefined);
    });

test('original EKHO aggregates odd original bases once and supports successive wages', () => {
    const l = ekhoCareer(2007),
        w = l.earnings.find((r) => r.start === '2007-01-01'),
        i = l.insurance.find((r) => r.start === w.start),
        e = l.earnings.at(-1);
    Object.assign(w, { end: '2007-06-30', regular: 1800000, bonus: 10000 });
    Object.assign(i, { end: w.end, recognisedDays: 181 });
    const w2 = { ...w, serial: 91, start: '2007-07-01', end: '2007-12-31', bonus: 20000 };
    l.earnings.push(w2);
    l.insurance.push(insurance(w2));
    Object.assign(e, { contributionBase: 1000001, paidPensionContribution: 40000 });
    l.earnings.push({
        ...e,
        serial: 92,
        start: '2007-04-01',
        end: '2007-11-30',
        contributionBase: 200001,
        paidPensionContribution: 30000,
    });
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2007));
    assert.ok(c);
    assert.equal(c.row.regular, 4200001);
    assert.equal(c.row.bonus, 30000);
    assert.equal(c.trace.gross, 600001);
    assert.equal(c.row.days, 365);
});

test('EKHO component rejects pre-2006 and the original 4% ratio from 2008', () => {
    for (const y of [2005, 2008])
        assert.equal(
            ekhoMonetaryComponent(
                wage(y, {
                    category: 'ekho',
                    ekhoEvidence: true,
                    regular: null,
                    contributionBase: 1000000,
                    paidPensionContribution: 40000,
                }),
            ),
            undefined,
        );
});

test('original EKHO UI identifies the 50% conversion and provisional 4% before acceptance', async () => {
    const l = ekhoCareer(2007);
    l.earnings.at(-1).paidPensionContribution = 40000;
    const r = get(l),
        view = await renderPreview(r),
        action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2007: EKHO feltételes számítása');
    assert.ok(action);
    assert.match(previewText(view), /50%-át számítjuk be, feltételezett 4%-os/);
    assert.match(previewText(view), /közölt eredeti alap felét/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(view.replacement);
        assert.match(previewText(view.replacement), /az eredeti EKHO-alap 50%-ával/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

for (const y of [2006, 2007, 2008, 2012, 2013, 2020, 2021, 2024, 2026])
    test(`independent EKHO ${y}: matched insurance adds paid days, not service beyond recognition`, () => {
        const l = independentEkhoCareer(y),
            r = get(l),
            c = composedEkhoPreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        assert.equal(c.row.days, days(`${y}-01-01`, `${y}-08-31`));
        assert.equal(c.trace.independentService[0].days, 62);
        assert.equal(c.trace.independentService[0].screenGross, y <= 2007 ? 500000 : y === 2026 ? 732000 : 610000);
        assert.equal(c.row.regular, 2400000 + c.trace.gross);
        assert.equal(c.trace.monetaryCells.length, 2 * monetaryFields.length);
        if (y <= 2012)
            assert.equal(
                c.trace.historicalCeiling,
                c.row.days * { 2006: 17330, 2007: 18490, 2008: 19500, 2012: 21700 }[y],
            );
        const scope = c.scopes.find((s) => s.rule === 'composed-ekho-independent-service');
        assert.deepEqual(scope.sources, [
            { table: 'insurance', page: 1, serial: 90 },
            { table: 'earnings', page: 2, serial: 90 },
        ]);
        assert.equal(prepareSimplifiedPdf(r, [y]).status, 'unavailable');
        assert.equal(
            prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))).status,
            'unavailable',
        );
        assert.equal(
            prepareSimplifiedPdf(
                r,
                accepted(r, ...c.scopes.filter((s) => s !== scope), { ...scope, sources: scope.sources.slice(1) }),
            ).status,
            'unavailable',
        );
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.ok(p.assumptions.includes('confirmed-ekho-independent-service'));
        assert.equal(p.input.serviceDays, r.recognisedDays);
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
        const result = estimatePdfComparison(r, a);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.calculation.annual.find((x) => x.year === y).net, netEarnings(c.row).net);
        assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).composedEkhoAvailable, true);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, a), /EKHO scenario not representable/);
    });

test('independent EKHO can coexist with concurrent EKHO, and a gap is never counted', () => {
    const l = independentEkhoCareer(2021),
        e = l.earnings.at(-1);
    e.start = '2021-08-01';
    Object.assign(l.insurance.at(-1), { start: e.start, recognisedDays: 31 });
    l.earnings.push({
        ...e,
        serial: 91,
        start: '2021-02-01',
        end: '2021-03-31',
        contributionBase: 200000,
        paidPensionContribution: 7800,
    });
    resetComposedService(l);
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2021));
    assert.ok(c);
    assert.equal(c.row.days, 181 + 31);
    assert.equal(c.trace.originalBase, 1200000);
    assert.equal(c.trace.independentService[0].days, 31);
});

for (const [name, mutate] of [
    ['no insurance', (l) => l.insurance.pop()],
    ['partial recognition', (l) => l.insurance.at(-1).recognisedDays--],
    ['no explicit insurance label', (l) => delete l.insurance.at(-1).ekhoEvidence],
    [
        'mismatched dates',
        (l) => {
            l.insurance.at(-1).start = '2021-07-02';
            l.insurance.at(-1).recognisedDays--;
        },
    ],
    [
        'low converted gross',
        (l) => Object.assign(l.earnings.at(-1), { contributionBase: 200000, paidPensionContribution: 30000 }),
    ],
    [
        'competing payment',
        (l) =>
            l.earnings.push({
                ...l.earnings.at(-1),
                serial: 91,
                start: '2021-07-15',
                contributionBase: 100000,
                paidPensionContribution: 15000,
            }),
    ],
    ['absence', (l) => (l.earnings.at(-1).unpaidLeave = true)],
    ['reduced rate', (l) => (l.earnings.at(-1).paidPensionContribution = 95000)],
    [
        'overlapping insurance',
        (l) => {
            l.insurance.at(-1).start = '2021-06-01';
            l.insurance.at(-1).recognisedDays = 92;
            l.earnings.at(-1).start = '2021-06-01';
        },
    ],
    [
        'unmatched insurance',
        (l) =>
            l.insurance.push({
                ...l.insurance.at(-1),
                serial: 91,
                start: '2021-10-01',
                end: '2021-10-31',
                recognisedDays: 31,
            }),
    ],
    [
        'EKHO only year',
        (l) => {
            l.earnings = l.earnings.filter((r) => r.start !== '2021-01-01');
            l.insurance = l.insurance.filter((r) => r.start !== '2021-01-01');
        },
    ],
])
    test(`independent EKHO rejects ${name}`, () => {
        const l = independentEkhoCareer();
        mutate(l);
        resetComposedService(l);
        const r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, 2021)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [2021]), 2021).status, 'unavailable');
    });

test('independent EKHO screens converted gross rather than original base or rounded days', () => {
    const l = independentEkhoCareer(2021),
        e = l.earnings.at(-1);
    // Two months at 167,400: ceil(334800 / .61) = 548853.
    Object.assign(e, { contributionBase: 548853, paidPensionContribution: 82328 });
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2021));
    assert.ok(c);
    assert.equal(c.trace.independentService[0].minimumWageTotal, 334800);
    e.contributionBase--;
    const bad = get(l);
    assert.equal(composedEkhoPreparation(bad, year(bad, 2021)), undefined);
});

test('independent EKHO partial month uses daily minimum without counting the intervening gap', () => {
    const l = independentEkhoCareer(2021),
        e = l.earnings.at(-1),
        i = l.insurance.at(-1);
    Object.assign(e, {
        start: '2021-08-21',
        end: '2021-08-30',
        contributionBase: 100000,
        paidPensionContribution: 15000,
    });
    Object.assign(i, { start: e.start, end: e.end, recognisedDays: 10 });
    resetComposedService(l);
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2021));
    assert.ok(c);
    assert.equal(c.row.days, 191);
    assert.equal(c.trace.independentService[0].minimumWageTotal, 55800);
});

test('independent EKHO exposes the new assumption and additional divisor days in the preview', async () => {
    const r = get(independentEkhoCareer()),
        view = await renderPreview(r),
        action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2021: EKHO feltételes számítása');
    assert.ok(action);
    assert.match(previewText(view), /teljes összegszámítási szolgálati időt feltételezünk/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(view.replacement);
        assert.match(previewText(view.replacement), /Ebből 62 nap külön EKHO-időszak/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

for (const y of [2006, 2007, 2008, 2012, 2013, 2020, 2021, 2024, 2026])
    test(`partially overlapping EKHO ${y}: unique paid union and scoped acceptance`, () => {
        const l = recognisedOverlappingEkhoCareer(y),
            r = get(l),
            entry = year(r, y),
            c = composedEkhoPreparation(r, entry);
        assert.ok(c, JSON.stringify({ issues: entry.issues, service: r.serviceIssues }));
        assert.equal(c.row.days, days(`${y}-01-01`, `${y}-08-31`));
        assert.equal(c.trace.independentService[0].days, 92);
        assert.equal(c.trace.independentService[0].overlapDays, 30);
        assert.equal(c.trace.independentService[0].additionalDays, 62);
        assert.equal(c.row.regular, 2400000 + c.trace.gross);
        assert.equal(c.trace.monetaryCells.length, 2 * monetaryFields.length);
        if (y <= 2012)
            assert.equal(
                c.trace.historicalCeiling,
                c.row.days * { 2006: 17330, 2007: 18490, 2008: 19500, 2012: 21700 }[y],
            );
        const scope = c.scopes.find((s) => s.rule === 'composed-ekho-overlap-paid');
        assert.equal(scope.sources.length, 4);
        assert.equal(
            prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))).status,
            'unavailable',
        );
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared', JSON.stringify(p.blockers));
        assert.equal(p.input.serviceDays, r.recognisedDays);
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
        assert.ok(p.assumptions.includes('confirmed-ekho-overlap-paid'));
        const result = estimatePdfComparison(r, a);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.calculation.annual.find((x) => x.year === y).net, netEarnings(c.row).net);
        assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).composedEkhoAvailable, true);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, a), /EKHO scenario not representable/);
    });

test('recognised EKHO wholly contained in wages adds no divisor days', () => {
    const l = recognisedOverlappingEkhoCareer(),
        e = l.earnings.at(-1),
        i = l.insurance.at(-1);
    e.start = i.start = '2021-02-01';
    e.end = i.end = '2021-03-31';
    i.recognisedDays = 59;
    resetEkhoUniqueService(l);
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2021));
    assert.ok(c);
    assert.equal(c.row.days, 181);
    assert.equal(c.trace.independentService[0].additionalDays, 0);
    assert.equal(c.trace.independentService[0].overlapDays, 59);
    assert.equal(prepareSimplifiedPdf(r, accepted(r, ...c.scopes)).status, 'prepared');
});

test('EKHO overlaps two disjoint wages, bridges one gap and does not fill later gaps', () => {
    const l = recognisedOverlappingEkhoCareer(),
        w = l.earnings.find((r) => r.start === '2021-01-01'),
        e = l.earnings.at(-1),
        w2 = { ...w, serial: 91, start: '2021-08-15', end: '2021-09-30', regular: 800000 };
    l.earnings.push(w2);
    l.insurance.push(insurance(w2));
    l.earnings.push({
        ...e,
        serial: 92,
        start: '2021-11-01',
        end: '2021-11-30',
        contributionBase: 500000,
        paidPensionContribution: 75000,
    });
    l.insurance.push(insurance(l.earnings.at(-1), { category: 'ekho', ekhoEvidence: true }));
    resetEkhoUniqueService(l);
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2021));
    assert.ok(c);
    assert.equal(c.row.days, 273 + 30);
    assert.equal(c.trace.originalBase, 1500000);
    assert.deepEqual(
        c.trace.independentService.map((t) => [t.overlapDays, t.additionalDays]),
        [
            [47, 45],
            [0, 30],
        ],
    );
});

for (const [name, mutate] of [
    ['summed service', (l) => resetComposedService(l)],
    ['partial recognition', (l) => l.insurance.at(-1).recognisedDays--],
    [
        'same-family insurance',
        (l) => {
            const e = { ...l.earnings.at(-1), serial: 91, start: '2021-08-01', end: '2021-09-30' };
            l.earnings.push(e);
            l.insurance.push(insurance(e, { category: 'ekho', ekhoEvidence: true }));
            resetEkhoUniqueService(l);
        },
    ],
    [
        'competing earnings',
        (l) =>
            l.earnings.push({
                ...l.earnings.at(-1),
                serial: 91,
                start: '2021-06-15',
                end: '2021-06-30',
                contributionBase: 500000,
                paidPensionContribution: 75000,
            }),
    ],
    [
        'overlapping absence',
        (l) =>
            l.earnings.push(
                wage(2021, {
                    serial: 91,
                    category: 'unpaid',
                    unpaidLeave: true,
                    start: '2021-06-15',
                    end: '2021-06-15',
                    regular: null,
                    unpaidDays: 1,
                }),
            ),
    ],
    [
        'low converted gross',
        (l) => Object.assign(l.earnings.at(-1), { contributionBase: 200000, paidPensionContribution: 30000 }),
    ],
    ['unmatched dates', (l) => (l.earnings.at(-1).start = '2021-06-02')],
])
    test(`overlapping EKHO rejects ${name}`, () => {
        const l = recognisedOverlappingEkhoCareer();
        mutate(l);
        const r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, 2021)), undefined);
        assert.equal(prepareSimplifiedPdf(r, [2021]).status, 'unavailable');
    });

test('historical EKHO overlap cannot use double-counted days to pass annual cap', () => {
    const l = recognisedOverlappingEkhoCareer(2008),
        w = l.earnings.find((r) => r.start === '2008-01-01');
    w.regular = 4000000;
    const r = get(l);
    assert.equal(composedEkhoPreparation(r, year(r, 2008)), undefined); // 5m > 244 * 19,500, but < 274 * 19,500
});

test('overlap UI explicitly distinguishes additional and simultaneous paid days', async () => {
    const r = get(recognisedOverlappingEkhoCareer()),
        view = await renderPreview(r),
        action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2021: EKHO feltételes számítása');
    assert.ok(action);
    assert.match(previewText(view), /mindkét jogviszonyban keresetet feltételezünk/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(view.replacement);
        assert.match(previewText(view.replacement), /Ebből 62 nap külön EKHO-időszak/);
        assert.match(previewText(view.replacement), /30 átfedő nap egyszer számolva/);
        assert.match(previewText(view.replacement), /egyezik a közölt szolgálati idővel/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});
