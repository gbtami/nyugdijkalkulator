import { composedEfoPreparation } from '../dist/pdf/efo-composition.js';
import { efoIntervalBaseCandidates } from '../dist/pdf/casual-employment-reference.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { netEarnings } from '../dist/net-earnings.js';
import {
    PreviewElement,
    accepted,
    cappedComposedCareer,
    composedOrdinaryCareer,
    concurrentEfoFixture,
    dailyLimits229,
    days,
    efoConfirmation,
    get,
    insurance,
    modernComposedCareer,
    modernMonthlyComposition,
    previewFind,
    previewText,
    renderPreview,
    resetComposedService,
    scope,
    wage,
    year,
} from './pdf-estimate-fixtures.mjs';

// Phase 236: independent ordinary/EFO components; do not use sample-year gates.
function generalEfoCareer(y, date = `${y}-03-01`, base = 5480) {
    const l = y === 2026 ? modernComposedCareer(y, 'exact') : composedOrdinaryCareer(y, 'exact');
    const end = new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10);
    l.earnings.push(
        wage(y, {
            serial: 999,
            category: 'casual-employment',
            casualEmploymentEvidence: true,
            start: date,
            end,
            regular: null,
            contributionBase: base,
            paidPensionContribution: base / 10,
        }),
    );
    return l;
}

for (let y = 2013; y <= 2026; y++)
    test(`composed EFO and disjoint ordinary absences through annual engine ${y}`, () => {
        const date = `${y}-03-01`,
            base = y >= 2023 ? { 2023: 13000, 2024: 15000, 2025: 24400, 2026: 27200 }[y] : 5480;
        const l = generalEfoCareer(y, date, base),
            r = get(l),
            c = composedEfoPreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        const acceptance = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, acceptance),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'concurrent-efo-scenario');
        assert.deepEqual(e.row, {
            year: y,
            regular: 5000000 + base,
            bonus: 70000,
            exempt: 0,
            days: l.earnings.slice(0, 3).reduce((n, w) => n + days(w.start, w.end), 0) - 10,
        });
        assert.equal(e.trace.monetaryCells.length, 42);
        assert.equal(
            e.trace.monetaryCells.find((c) => c.source.serial === 999 && c.source.field === 'paidPensionContribution')
                .role,
            'corroborating',
        );
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        if (y >= 2020) {
            assert.equal(c.scopes.length, 2);
            for (const s of c.scopes)
                assert.equal(year(prepareSimplifiedPdf(r, accepted(r, s)), y).status, 'unavailable');
        }
        const estimate = estimatePdfComparison(r, acceptance);
        assert.equal(estimate.status, 'calculated');
        assert.equal(estimate.result.detailed.status, 'conditional-calculated');
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        l.earnings.reverse();
        l.insurance.reverse();
        const reversed = get(l),
            rc = composedEfoPreparation(reversed, year(reversed, y));
        assert.deepEqual(estimatePdfComparison(reversed, accepted(reversed, ...rc.scopes)).result, estimate.result);
    });

test('new EFO component uses July 2022 and December 2023 rate changes without guessing base from actual pay', () => {
    assert.deepEqual(efoIntervalBaseCandidates('2022-06-30', '2022-07-01'), []);
    assert.deepEqual(efoIntervalBaseCandidates('2022-07-01', '2022-07-02'), [5600, 11200]);
    assert.deepEqual(efoIntervalBaseCandidates('2023-11-30', '2023-12-01'), [6900, 14000]);
    assert.deepEqual(efoIntervalBaseCandidates('2025-02-02', '2025-02-02'), [4100, 6100, 8100, 12200]);
    assert.deepEqual(efoIntervalBaseCandidates('2026-03-01', '2026-03-01'), [6800, 13600, 27100]);
    const l = generalEfoCareer(2022, '2022-07-01', 11200),
        r = get(l),
        c = composedEfoPreparation(r, year(r, 2022));
    assert.ok(c);
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

for (const [name, mutate] of [
    ['EFO in unpaid leave', (l) => Object.assign(l.earnings.at(-1), { start: '2018-02-05', end: '2018-02-06' })],
    ['EFO outside ordinary pay', (l) => Object.assign(l.earnings.at(-1), { start: '2018-04-05', end: '2018-04-06' })],
    ['duplicate EFO source', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 998 })],
    ['invalid base', (l) => (l.earnings.at(-1).contributionBase = 5481)],
    ['extra earnings', (l) => (l.earnings.at(-1).regular = 100)],
    [
        'count-only absence with ambiguous paid day',
        (l) => Object.assign(l.earnings[3], { start: '2018-01-01', end: '2018-03-31' }),
    ],
    ['additional overlapping wage', (l) => l.earnings.push({ ...l.earnings[0], serial: 998 })],
])
    test(`composed EFO rejects ${name}`, () => {
        const l = generalEfoCareer(2018);
        mutate(l);
        const r = get(l);
        assert.equal(composedEfoPreparation(r, year(r, 2018)), undefined);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    });

test('retired EFO year-only and exact old tokens do not unlock any former scenario year', () => {
    for (const y of [2017, 2021, 2022]) {
        const r = get(concurrentEfoFixture(y).layout),
            c = composedEfoPreparation(r, year(r, y));
        assert.ok(c);
        const old = scope(r, y, 'concurrent-efo');
        for (const a of [
            [y],
            { legacyYears: [y], confirmations: [] },
            accepted(r, old),
            { ...accepted(r, old), legacyYears: [y] },
        ]) {
            assert.equal(prepareSimplifiedPdf(r, a).status, 'unavailable');
            assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
        }
        for (const required of c.scopes) {
            const a = { ...accepted(r, old, ...c.scopes.filter((s) => s !== required)), legacyYears: [y] };
            assert.equal(prepareSimplifiedPdf(r, a).status, 'unavailable', required.rule);
        }
        assert.throws(() => privateMakFill(r, [y]), /Preparation unavailable/);
        assert.throws(() => privateModeComparison(r, [y]), /Comparison unavailable/);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.equal(estimatePdfComparison(r, efoConfirmation(r, y)).status, 'calculated');
    }
});

test('modern EFO with checked monthly floors needs only EFO confirmation', () => {
    const l = modernMonthlyComposition('exact');
    l.earnings.push(
        wage(2020, {
            serial: 999,
            category: 'casual-employment',
            casualEmploymentEvidence: true,
            start: '2020-10-12',
            end: '2020-10-13',
            regular: null,
            contributionBase: 5480,
            paidPensionContribution: 548,
        }),
    );
    const r = get(l),
        c = composedEfoPreparation(r, year(r, 2020));
    assert.ok(c);
    assert.equal(c.scopes.length, 1);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes)),
        e = year(p, 2020);
    assert.equal(p.status, 'prepared');
    assert.equal(e.contributionFloorUnresolved, undefined);
    assert.equal(e.trace.assumedOrdinaryFloor, false);
    assert.equal(e.row.regular, 1005480);
    assert.equal(e.row.days, 113);
});

test('composed EFO UI discloses both assumptions and resets confirmations', async () => {
    const r = get(generalEfoCareer(2025, '2025-03-01', 24400)),
        view = await renderPreview(r);
    const action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2025: EFO feltételes számítása');
    assert.ok(action);
    assert.match(previewText(view), /EFO külön nettósítása nem igazolt/);
    assert.match(previewText(view), /havi járulékalapjának emelését külön feltételezésként kizárjuk/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        const next = view.replacement;
        assert.match(previewText(next), /Feltételes számítás: 2025/);
        assert.ok(previewFind(next, (n) => n.className === 'pdf-estimate-comparison'));
        const reset = previewFind(
            next,
            (n) => n.tag === 'button' && n.textContent === 'Vissza az automatikus tesztszámításhoz',
        );
        assert.ok(reset);
        reset.click();
        assert.match(previewText(next.replacement), /Nem előkészíthető évek: 2025/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('fixed EFO component rejects pre-August 2010 dates', () => {
    assert.deepEqual(efoIntervalBaseCandidates('2010-07-31', '2010-07-31'), []);
    for (const date of ['2010-08-01', '2011-03-01', '2012-02-29'])
        assert.deepEqual(efoIntervalBaseCandidates(date, date), [1370, 2740]);
    const { layout } = concurrentEfoFixture(2010),
        r = get(layout);
    assert.equal(composedEfoPreparation(r, year(r, 2010)), undefined);
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
});

// Phase 237: independent earning days require matching recognised EFO
// service records. Invented careers test both the denominator and the
// authority's unchanged service total through the complete annual pipeline.
function independentEfoCareer(y, only = false) {
    const base = y >= 2023 ? { 2023: 13000, 2024: 15000, 2025: 24400, 2026: 27200 }[y] : 5480;
    const l = generalEfoCareer(y, `${y}-04-05`, base);
    if (only) {
        l.earnings = l.earnings.filter((w) => !w.start.startsWith(`${y}-`) || w.category === 'casual-employment');
        l.insurance = l.insurance.filter((i) => !i.start.startsWith(`${y}-`));
    }
    const e = l.earnings.at(-1);
    l.insurance.push(insurance(e, { category: 'casual-employment', casualEmploymentEvidence: true }));
    resetComposedService(l);
    return l;
}

for (let y = 2013; y <= 2026; y++)
    for (const only of [false, true])
        test(`recognised independent EFO days ${y}, ${only ? 'EFO-only' : 'between jobs'}`, () => {
            const l = independentEfoCareer(y, only),
                r = get(l),
                c = composedEfoPreparation(r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            const base = l.earnings.at(-1).contributionBase;
            const ordinaryDays = only ? 0 : l.earnings.slice(0, 3).reduce((n, w) => n + days(w.start, w.end), 0) - 10;
            assert.deepEqual(c.row, {
                year: y,
                regular: (only ? 0 : 5000000) + base,
                bonus: only ? 0 : 70000,
                exempt: 0,
                days: ordinaryDays + 2,
            });
            assert.equal(c.trace.additionalEfoDays, 2);
            assert.equal(c.trace.efoDays, 2);
            assert.equal(c.trace.monetaryCells.length, only ? 7 : 42);
            const dayScope = c.scopes.find((s) => s.rule === 'composed-efo-independent-days');
            assert.deepEqual(dayScope.sources, [
                { table: 'insurance', page: 1, serial: 999 },
                { table: 'earnings', page: 2, serial: 999 },
            ]);
            for (const scope of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                    'unavailable',
                );
            assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.deepEqual(year(p, y).row, c.row);
            assert.ok(p.assumptions.includes('confirmed-independent-efo-days'));
            const service = l.insurance.reduce((n, i) => n + i.recognisedDays, 0);
            assert.equal(p.input.serviceDays, service);
            assert.equal(p.input.amountServiceDays, service);
            const e = estimatePdfComparison(r, a);
            assert.equal(e.status, 'calculated');
            assert.equal(e.result.detailed.status, 'conditional-calculated');
            assert.equal(e.result.simplified.annual.find((a) => a.year === y).net, netEarnings(c.row).net);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            l.earnings.reverse();
            l.insurance.reverse();
            const reversed = get(l),
                rc = composedEfoPreparation(reversed, year(reversed, y));
            assert.deepEqual(estimatePdfComparison(reversed, accepted(reversed, ...rc.scopes)).result, e.result);
        });

test('EFO inside and outside ordinary employment composes without adding service twice', () => {
    const l = independentEfoCareer(2018),
        e = l.earnings.at(-1);
    l.earnings.push({ ...e, serial: 998, start: '2018-03-01', end: '2018-03-02' });
    const r = get(l),
        c = composedEfoPreparation(r, year(r, 2018));
    assert.ok(c);
    assert.equal(c.trace.efoDays, 4);
    assert.equal(c.trace.additionalEfoDays, 2);
    assert.equal(c.row.regular, 5010960);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(
        p.input.serviceDays,
        l.insurance.reduce((n, i) => n + i.recognisedDays, 0),
    );
    assert.equal(c.row.days, l.earnings.slice(0, 3).reduce((n, w) => n + days(w.start, w.end), 0) - 10 + 2);
});

for (const [name, mutate] of [
    ['missing recognised counterpart', (l) => l.insurance.pop()],
    ['partial recognition', (l) => (l.insurance.at(-1).recognisedDays = 1)],
    ['mismatched dates', (l) => Object.assign(l.insurance.at(-1), { start: '2018-04-06', end: '2018-04-07' })],
    ['unclassified counterpart', (l) => delete l.insurance.at(-1).casualEmploymentEvidence],
    [
        'unmatched extra recognition',
        (l) => l.insurance.push({ ...l.insurance.at(-1), serial: 998, start: '2018-04-10', end: '2018-04-11' }),
    ],
    ['contradictory duplicate recognition', (l) => l.insurance.push({ ...l.insurance.at(-1), serial: 998 })],
    ['overlapping EFO earnings', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 998 })],
    [
        'crosses ordinary relationship',
        (l) => {
            Object.assign(l.earnings.at(-1), { start: '2018-03-31', end: '2018-04-01' });
            Object.assign(l.insurance.at(-1), { start: '2018-03-31', end: '2018-04-01' });
        },
    ],
    ['ordinary employment without wage', (l) => l.earnings.shift()],
])
    test(`independent EFO rejects ${name}`, () => {
        const l = independentEfoCareer(2018);
        mutate(l);
        resetComposedService(l);
        const r = get(l);
        assert.equal(composedEfoPreparation(r, year(r, 2018)), undefined);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    });

test('independent EFO UI discloses the separate provisional day assumption', async () => {
    const r = get(independentEfoCareer(2025, true)),
        view = await renderPreview(r);
    assert.match(previewText(view), /külön elismert EFO-napokat külön feltételezésként osztónapnak/);
    const action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2025: EFO feltételes számítása');
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(previewFind(view.replacement, (n) => n.className === 'pdf-estimate-comparison'));
        assert.match(previewText(view.replacement), /2 külön elismert EFO-nap feltételezett osztónap/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 238: the flat-levy EFO pension base does not consume ordinary cap
// capacity under the explicit historical interpretation. No extra cap days.
function historicalEfoCareer(y, kind, mode = 'exact') {
    const l = cappedComposedCareer(y, mode);
    const date = kind === 'concurrent' ? `${y}-11-02` : `${y}-10-05`;
    const e = wage(y, {
        serial: 999,
        category: 'casual-employment',
        casualEmploymentEvidence: true,
        start: date,
        end: date.slice(0, -2) + (kind === 'concurrent' ? '03' : '06'),
        regular: null,
        contributionBase: 5480,
        paidPensionContribution: 548,
    });
    if (kind === 'only') {
        l.earnings = l.earnings.filter((w) => !w.start.startsWith(`${y}-`));
        l.insurance = l.insurance.filter((i) => !i.start.startsWith(`${y}-`));
    }
    l.earnings.push(e);
    if (kind !== 'concurrent')
        l.insurance.push(insurance(e, { category: 'casual-employment', casualEmploymentEvidence: true }));
    resetComposedService(l);
    return l;
}

for (const y of [2010, 2011, 2012])
    for (const kind of ['concurrent', 'independent', 'only'])
        test(`historical EFO ${kind} in ${y} keeps ordinary cap independent`, () => {
            const l = historicalEfoCareer(y, kind),
                r = get(l),
                c = composedEfoPreparation(r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            const ordinary = l.earnings.filter((w) => w.start.startsWith(`${y}-`) && w.category === 'employee');
            const ordinaryGross = ordinary.reduce((n, w) => n + w.regular + (w.bonus ?? 0), 0);
            const capDays = kind === 'only' ? 0 : ordinary.reduce((n, w) => n + days(w.start, w.end), 0) - 10;
            const extra = kind === 'concurrent' ? 0 : 2;
            assert.equal(c.row.days, capDays + extra);
            assert.equal(c.row.capDays, capDays);
            assert.equal(c.row.assumedEfoOutsideCap, 5480);
            assert.equal(c.row.regular + c.row.bonus, ordinaryGross + 5480);
            assert.deepEqual(c.trace.historicalCeiling, {
                ordinaryGross,
                ordinaryDays: capDays,
                ordinaryLimit: capDays * dailyLimits229[y - 1994],
            });
            const scope = c.scopes.find((s) => s.rule === 'composed-efo-historical-ceiling');
            assert.ok(scope);
            for (const s of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((a) => a !== s))), y).status,
                    'unavailable',
                );
            assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.ok(p.assumptions.includes('confirmed-efo-historical-ceiling'));
            assert.equal(
                p.input.serviceDays,
                l.insurance.reduce((n, i) => n + i.recognisedDays, 0),
            );
            assert.equal(p.input.amountServiceDays, p.input.serviceDays);
            const result = estimatePdfComparison(r, a);
            assert.equal(result.status, 'calculated');
            assert.equal(result.result.detailed.status, 'conditional-calculated');
            const net = result.result.simplified.annual.find((a) => a.year === y);
            assert.equal(net.eligibleGross, ordinaryGross + 5480);
            assert.equal(net.ceiling, capDays * dailyLimits229[y - 1994]);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            const count = get(historicalEfoCareer(y, kind, 'count')),
                cc = composedEfoPreparation(count, year(count, y));
            assert.ok(cc);
            assert.deepEqual(estimatePdfComparison(count, accepted(count, ...cc.scopes)).result, result.result);
            l.earnings.reverse();
            l.insurance.reverse();
            const reversed = get(l),
                rc = composedEfoPreparation(reversed, year(reversed, y));
            assert.deepEqual(estimatePdfComparison(reversed, accepted(reversed, ...rc.scopes)).result, result.result);
        });

for (const y of [2010, 2011, 2012])
    test(`EFO cannot create ordinary cap capacity in ${y}`, () => {
        for (const delta of [0, 1]) {
            const l = historicalEfoCareer(y, 'independent'),
                [a, b, c] = l.earnings;
            const capDays = days(a.start, a.end) + days(b.start, b.end) + days(c.start, c.end) - 10,
                cap = capDays * dailyLimits229[y - 1994];
            a.regular = cap - b.regular - c.regular - 5000 + delta;
            const r = get(l),
                e = composedEfoPreparation(r, year(r, y));
            if (delta) {
                assert.equal(e, undefined);
                assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
            } else {
                assert.ok(e);
                assert.equal(e.row.regular + e.row.bonus, cap + 5480);
                assert.equal(e.row.capDays, capDays);
                assert.equal(estimatePdfComparison(r, accepted(r, ...e.scopes)).status, 'calculated');
            }
        }
    });

test('historical EFO rejects July 2010, a crossing row, and a missing ordinary contribution', () => {
    for (const mutate of [
        (l) => Object.assign(l.earnings.at(-1), { start: '2010-07-30', end: '2010-07-31' }),
        (l) => Object.assign(l.earnings.at(-1), { start: '2010-07-31', end: '2010-08-01' }),
        (l) => {
            l.earnings[0].paidPensionContribution = null;
        },
    ]) {
        const l = historicalEfoCareer(2010, 'concurrent');
        mutate(l);
        const r = get(l);
        assert.equal(composedEfoPreparation(r, year(r, 2010)), undefined);
    }
    const l = historicalEfoCareer(2010, 'concurrent');
    Object.assign(l.earnings.at(-1), { start: '2010-08-01', end: '2010-08-02' });
    const r = get(l);
    assert.ok(composedEfoPreparation(r, year(r, 2010)));
});

test('historical EFO UI discloses the separate ceiling assumption', async () => {
    const r = get(historicalEfoCareer(2012, 'independent')),
        view = await renderPreview(r);
    assert.match(previewText(view), /nem részei a munkaviszony feltételezett történeti járulékplafonjának/);
    const action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2012: EFO feltételes számítása');
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(previewFind(view.replacement, (n) => n.className === 'pdf-estimate-comparison'));
        assert.match(previewText(view.replacement), /EFO-alap külön feltételezéssel a plafonon kívül marad/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// The same amount and theoretical-contribution-shaped fields cannot establish
// qualifying special-levy status in April–July 2010. Do not silently use the
// August schedule, ordinary salary, or drop the row in either estimate.
for (const [from, to, regime] of [
    ['2010-03-30', '2010-03-31', 'outside-efo-period'],
    ['2010-03-31', '2010-04-01', 'cross-regime'],
    ['2010-04-01', '2010-04-02', 'transitional-2010'],
    ['2010-07-30', '2010-07-31', 'transitional-2010'],
    ['2010-07-31', '2010-08-01', 'cross-regime'],
])
    test(`2010 unresolved EFO reference ${from} ${to} cannot enter the pension`, () => {
        const l = historicalEfoCareer(2010, 'only'),
            e = l.earnings.at(-1),
            i = l.insurance.at(-1);
        Object.assign(e, { start: from, end: to });
        Object.assign(i, { start: from, end: to });
        const r = get(l),
            before = structuredClone(r);
        assert.equal(composedEfoPreparation(r, year(r, 2010)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [2010]), 2010).status, 'unavailable');
        assert.equal(estimatePdfComparison(r, [2010]).status, 'unavailable');
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
        const diag = year(blockedYearProbe(r), 2010);
        assert.equal(diag.concurrentEfoScenarioAvailable, false);
        assert.equal(diag.earnings.find((e) => e.category === 'casual-employment').efoReferenceRegime, regime);
        assert.equal(diag.insurance.find((e) => e.category === 'casual-employment').efoReferenceRegime, regime);
        assert.deepEqual(r, before);
    });
