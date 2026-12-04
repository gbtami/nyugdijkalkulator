import {
    cappedOrdinaryAbsenceScope,
    ordinaryAbsenceScope,
    ordinaryAbsencePreparation,
    reconcileOrdinaryAbsences,
} from '../dist/pdf/ordinary-absence.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { netEarnings } from '../dist/net-earnings.js';
import {
    PreviewElement,
    cappedComposedCareer,
    cappedConfirmation,
    career,
    composedOrdinaryCareer,
    dailyLimits229,
    days,
    get,
    insurance,
    modernComposedCareer,
    modernMonthlyComposition,
    previewFind,
    previewText,
    renderPreview,
    resetComposedService,
    wage,
    withheld,
    year,
} from './pdf-estimate-fixtures.mjs';

for (const y of [1988, 1989, 1990, 1991, 2013, 2014, 2015, 2016, 2017, 2018, 2019])
    test(`disjoint ordinary components compose in ${y}`, () => {
        const l = composedOrdinaryCareer(y),
            r = get(l),
            p = prepareSimplifiedPdf(r),
            e = year(p, y),
            early = y < 1992;
        assert.equal(p.status, 'prepared', JSON.stringify({ issues: year(r, y).issues, failure: e.absenceFailure }));
        const calendar = days(`${y}-01-01`, `${y}-03-31`) + days(`${y}-05-15`, `${y}-09-30`) + 61;
        assert.deepEqual(e.row, {
            year: y,
            regular: early ? 116000 : 5000000,
            bonus: early ? 6000 : 70000,
            exempt: 0,
            days: calendar - 10,
        });
        assert.equal(e.trace.relationships.length, 3);
        assert.deepEqual(
            e.trace.relationships.map((c) => c.absences.map((a) => a.serial)),
            [[904], [905], []],
        );
        assert.equal(e.trace.recognisedDays, calendar - 4);
        assert.equal(e.trace.countOnlyAbsenceDays, 10);
        assert.equal(e.trace.monetaryCells.length, 35);
        assert.equal(e.trace.monetaryCells.filter((c) => c.role === 'corroborating').length, 3);
        const recognised = l.insurance.reduce((n, i) => n + i.recognisedDays, 0);
        assert.equal(p.input.serviceDays, recognised);
        assert.equal(p.input.amountServiceDays, recognised);
        const result = estimatePdfComparison(r);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.simplified.annual.find((a) => a.year === y).net, netEarnings(e.row).net);
        const exact = estimatePdfComparison(get(composedOrdinaryCareer(y, 'exact')));
        assert.equal(exact.status, 'calculated');
        assert.deepEqual(result.result, exact.result);
        l.earnings.reverse();
        l.insurance.reverse();
        const reversed = estimatePdfComparison(get(l));
        assert.equal(reversed.status, 'calculated');
        assert.deepEqual(reversed.result, result.result);
    });

for (const [name, mutate] of [
    [
        'unowned absence',
        (l) => {
            l.earnings[3].end = '2016-05-20';
        },
    ],
    [
        'missing wages',
        (l) => {
            l.earnings[1].regular = null;
        },
    ],
    [
        'overlapping insurance',
        (l) => {
            l.insurance[1].start = '2016-03-31';
        },
    ],
    [
        'nonzero absence contribution',
        (l) => {
            l.earnings[3].paidPensionContribution = 100;
        },
    ],
    [
        'duplicate source reference',
        (l) => {
            l.earnings[2].serial = l.earnings[1].serial;
        },
    ],
    [
        'unresolved low pay in absence-free component',
        (l) => {
            l.earnings[2].regular = 10000;
        },
    ],
    [
        'special income alongside ordinary periods',
        (l) => {
            l.earnings[2].ekhoEvidence = true;
        },
    ],
])
    test(`composed ordinary periods reject ${name}`, () => {
        const l = composedOrdinaryCareer(2016);
        mutate(l);
        const p = withheld(get(l), 'unresolved-years');
        assert.equal(year(p, 2016).status, 'unavailable');
    });

test('no-absence relationship requires the entire calendar period to be recognised', () => {
    const period = { start: '2016-02-01', end: '2016-02-29' };
    assert.equal(reconcileOrdinaryAbsences(period, 29, []).divisorDays, 29);
    assert.equal(reconcileOrdinaryAbsences(period, 28, []).reason, 'service-deficit');
});

test('disjoint periods sharing February must also satisfy the combined minimum reference', () => {
    const y = 2016,
        l = composedOrdinaryCareer(y),
        [first, second, third, leave, sick] = l.earnings;
    // Two partial periods cover February; each partial reference uses 1/30
    // per day, so independently sufficient wages need not meet a full month.
    Object.assign(first, { start: '2016-02-01', end: '2016-02-14', regular: 51800, bonus: 0 });
    Object.assign(second, { start: '2016-02-15', end: '2016-02-29', regular: 55500, bonus: 0 });
    Object.assign(leave, { start: first.start, end: first.end, unpaidDays: 1 });
    Object.assign(sick, { start: second.start, end: second.end, unpaidDays: 1 });
    Object.assign(third, { start: '2016-03-01', end: '2016-03-31', regular: 111000, bonus: 0 });
    Object.assign(l.insurance[0], insurance(first, { recognisedDays: 13 }));
    Object.assign(l.insurance[1], insurance(second));
    Object.assign(l.insurance[2], insurance(third));
    const reset = () => {
        const n = l.insurance.reduce((s, i) => s + i.recognisedDays, 0);
        Object.assign(l.serviceStatements[0], { years: Math.floor(n / 365), days: n % 365 });
    };
    reset();
    const rejected = withheld(get(l), 'unresolved-years');
    assert.equal(year(rejected, y).absenceFailure, 'multiple-service-unresolved');
    third.regular += 3700;
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, y).row.days, 58);
});

test('two independently reconciled periods are sufficient; no fixed component count', () => {
    const l = composedOrdinaryCareer(2018);
    l.earnings = l.earnings.filter((r) => r.serial !== 903);
    l.insurance = l.insurance.filter((r) => r.serial !== 903);
    const n = l.insurance.reduce((s, i) => s + i.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(n / 365), days: n % 365 });
    const p = prepareSimplifiedPdf(get(l));
    assert.equal(p.status, 'prepared');
    const e = year(p, 2018);
    assert.equal(e.trace.relationships.length, 2);
    assert.equal(e.row.regular, 4100000);
    assert.equal(e.row.bonus, 70000);
    assert.equal(e.row.days, days('2018-01-01', '2018-03-31') + days('2018-05-15', '2018-09-30') - 10);
});

for (let y = 1994; y <= 2012; y++)
    test(`shared daily ceiling composes disjoint ordinary periods in ${y}`, () => {
        const l = cappedComposedCareer(y),
            r = get(l),
            scope = cappedOrdinaryAbsenceScope(r, year(r, y));
        assert.ok(
            scope,
            JSON.stringify({ issues: year(r, y).issues, decision: ordinaryAbsencePreparation(r, year(r, y)) }),
        );
        const [a, b, c] = l.earnings,
            limit = dailyLimits229[y - 1994];
        const calendar = days(a.start, a.end) + days(b.start, b.end) + days(c.start, c.end),
            capDays = calendar - 10;
        const regular = a.regular + b.regular + c.regular;
        assert.ok(a.regular > limit * (days(a.start, a.end) - 4));
        assert.ok(regular + 5000 < limit * capDays);
        assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        const accepted = cappedConfirmation(r, y),
            p = prepareSimplifiedPdf(r, accepted),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.deepEqual(e.row, {
            year: y,
            regular,
            bonus: 5000,
            exempt: 0,
            days: capDays,
            capAlreadyApplied: true,
            capDays,
        });
        assert.equal(e.trace.historicalCeiling, limit * capDays);
        assert.equal(e.trace.recognisedDays, calendar - 4);
        assert.equal(e.trace.relationships.length, 3);
        assert.equal(e.trace.monetaryCells.length, 35);
        assert.equal(e.trace.monetaryCells.filter((c) => c.role === 'corroborating').length, 3);
        const recognised = l.insurance.reduce((n, i) => n + i.recognisedDays, 0);
        assert.equal(p.input.serviceDays, recognised);
        assert.equal(p.input.amountServiceDays, recognised);
        const result = estimatePdfComparison(r, accepted);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        assert.equal(result.result.simplified.annual.find((a) => a.year === y).net, netEarnings(e.row).net);
        const exact = get(cappedComposedCareer(y, 'exact'));
        const exactResult = estimatePdfComparison(exact, cappedConfirmation(exact, y));
        assert.equal(exactResult.status, 'calculated');
        assert.deepEqual(result.result, exactResult.result);
        l.earnings.reverse();
        l.insurance.reverse();
        const reversed = get(l);
        assert.deepEqual(estimatePdfComparison(reversed, cappedConfirmation(reversed, y)).result, result.result);
    });

test('shared ceiling accepts equality and refuses one forint excess without clipping', () => {
    const y = 2004;
    for (const delta of [0, 1]) {
        const l = cappedComposedCareer(y),
            [a, b, c] = l.earnings;
        const cap =
            dailyLimits229[y - 1994] * (days(a.start, a.end) + days(b.start, b.end) + days(c.start, c.end) - 10);
        a.regular = cap - b.regular - c.regular - 5000 + delta;
        const r = get(l),
            d = ordinaryAbsencePreparation(r, year(r, y));
        if (delta) {
            assert.equal(d.reason, 'above-daily-ceiling');
            assert.equal(cappedOrdinaryAbsenceScope(r, year(r, y)), undefined);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
        } else {
            assert.equal(d.status, 'prepared');
            assert.equal(d.row.regular + d.row.bonus, cap);
            assert.equal(d.trace.historicalCeiling, cap);
        }
    }
});

for (const [label, mutate] of [
    ['missing contribution', (l) => (l.earnings[2].paidPensionContribution = null)],
    ['low pay', (l) => (l.earnings[2].regular = 100)],
    ['overlapping employment', (l) => (l.insurance[1].start = '2004-03-31')],
    ['unowned absence', (l) => (l.earnings[3].end = '2004-05-20')],
    ['unexplained service deficit', (l) => l.insurance[2].recognisedDays--],
    ['positive absence money', (l) => (l.earnings[4].bonus = 1)],
])
    test(`shared capped preparation rejects ${label}`, () => {
        const l = cappedComposedCareer(2004);
        mutate(l);
        const r = get(l);
        assert.equal(cappedOrdinaryAbsenceScope(r, year(r, 2004)), undefined);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    });

test('shared cap confirmation must include every relationship and absence source', () => {
    const r = get(cappedComposedCareer(2012)),
        scope = cappedOrdinaryAbsenceScope(r, year(r, 2012));
    assert.ok(scope);
    const subset = { ...scope, sources: scope.sources.filter((s) => s.serial !== 903) };
    assert.equal(
        year(
            prepareSimplifiedPdf(r, { confirmations: [confirmPreparationAssumption(r, subset)], legacyYears: [2012] }),
            2012,
        ).status,
        'unavailable',
    );
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
});

function modernCompositionAcceptance(r, y) {
    const scope = ordinaryAbsenceScope(r, year(r, y));
    assert.ok(
        scope,
        JSON.stringify({ issues: year(r, y).issues, decision: ordinaryAbsencePreparation(r, year(r, y)) }),
    );
    assert.equal(scope.rule, 'modern-ordinary-absence');
    return { confirmations: [confirmPreparationAssumption(r, scope)] };
}

for (let y = 2020; y <= 2026; y++)
    test(`modern disjoint ordinary periods compose in ${y}`, () => {
        const l = modernComposedCareer(y),
            r = get(l),
            accepted = modernCompositionAcceptance(r, y);
        assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        const p = prepareSimplifiedPdf(r, accepted),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        const calendar = l.earnings.slice(0, 3).reduce((n, w) => n + days(w.start, w.end), 0);
        assert.deepEqual(e.row, { year: y, regular: 5000000, bonus: 70000, exempt: 0, days: calendar - 10 });
        assert.equal(e.trace.recognisedDays, calendar - 4);
        assert.equal(e.trace.monetaryCells.length, 35);
        assert.equal(e.trace.monetaryCells.filter((c) => c.role === 'corroborating').length, 3);
        assert.deepEqual(
            e.trace.relationships.map((c) => c.absences.map((a) => a.serial)),
            [[904], [905], []],
        );
        assert.deepEqual(
            e.trace.relationships.map((c) => c.modernFloor.mode),
            [
                y === 2020 ? 'pre-floor' : 'assumed-no-monthly-uplift',
                'assumed-no-monthly-uplift',
                y === 2026 ? 'single-month-no-uplift' : 'assumed-no-monthly-uplift',
            ],
        );
        assert.equal(e.trace.modernFloor.mode, 'assumed-no-monthly-uplift');
        assert.equal(e.contributionFloorUnresolved, true);
        assert.equal(
            p.input.serviceDays,
            l.insurance.reduce((n, i) => n + i.recognisedDays, 0),
        );
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        const result = estimatePdfComparison(r, accepted);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        assert.equal(result.result.simplified.annual.find((a) => a.year === y).net, netEarnings(e.row).net);
        const exact = get(modernComposedCareer(y, 'exact'));
        assert.deepEqual(estimatePdfComparison(exact, modernCompositionAcceptance(exact, y)).result, result.result);
        l.earnings.reverse();
        l.insurance.reverse();
        const reversed = get(l);
        assert.deepEqual(
            estimatePdfComparison(reversed, modernCompositionAcceptance(reversed, y)).result,
            result.result,
        );
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
    });

test('modern composition retains independent monthly floor references across September 2020', () => {
    for (const mode of ['exact', 'count']) {
        const r = get(modernMonthlyComposition(mode)),
            p = prepareSimplifiedPdf(r, modernCompositionAcceptance(r, 2020)),
            e = year(p, 2020);
        assert.equal(p.status, 'prepared');
        assert.deepEqual(e.row, { year: 2020, regular: 1000000, bonus: 70000, exempt: 0, days: 113 });
        assert.deepEqual(
            e.trace.relationships.map((c) => c.modernFloor),
            [
                { mode: 'pre-floor' },
                { mode: 'single-month-no-uplift', floor: 38640 },
                { mode: 'single-month-no-uplift', floor: 48300 },
            ],
        );
        assert.equal(e.trace.modernFloor.mode, 'composed-no-uplift');
        assert.equal(e.contributionFloorUnresolved, undefined);
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
    }
});

test('modern composition cannot subsidise another relationship below its monthly floor', () => {
    const l = modernMonthlyComposition();
    l.earnings[1].regular = 38639;
    l.earnings[1].bonus = 0;
    l.earnings[0].regular = 10000000;
    const r = get(l);
    assert.equal(ordinaryAbsencePreparation(r, year(r, 2020)).reason, 'monthly-floor-unresolved');
    assert.equal(ordinaryAbsenceScope(r, year(r, 2020)), undefined);
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
});

test('modern composition refuses individually reduced amount service rather than rounding and summing it', () => {
    const l = modernMonthlyComposition();
    l.earnings[1].regular = 38640;
    l.earnings[1].bonus = 0;
    const r = get(l);
    assert.equal(ordinaryAbsencePreparation(r, year(r, 2020)).reason, 'multiple-service-unresolved');
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
});

test('modern disjoint pre-floor periods require scoped acceptance but no floor fallback', () => {
    const l = modernMonthlyComposition(),
        c = l.earnings[2];
    Object.assign(c, { start: '2020-02-01', end: '2020-02-29' });
    l.insurance[2] = insurance(c);
    Object.assign(l.earnings[1], { start: '2020-06-01', end: '2020-06-30' });
    Object.assign(l.earnings[4], { start: '2020-06-01', end: '2020-06-06' });
    l.insurance[1] = insurance(l.earnings[1]);
    resetComposedService(l);
    const r = get(l),
        p = prepareSimplifiedPdf(r, modernCompositionAcceptance(r, 2020));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2020).trace.modernFloor.mode, 'pre-floor');
    assert.equal(year(p, 2020).contributionFloorUnresolved, undefined);
});

test('modern composition rejects partial record-scoped acceptance', () => {
    const r = get(modernComposedCareer(2024)),
        scope = ordinaryAbsenceScope(r, year(r, 2024));
    assert.ok(scope);
    const subset = { ...scope, sources: scope.sources.filter((s) => s.serial !== 903) };
    assert.equal(
        year(
            prepareSimplifiedPdf(r, { confirmations: [confirmPreparationAssumption(r, subset)], legacyYears: [2024] }),
            2024,
        ).status,
        'unavailable',
    );
});

for (const [label, mutate] of [
    [
        'overlapping relationships',
        (l) => {
            l.insurance[1].start = '2024-03-31';
        },
    ],
    [
        'unowned absence',
        (l) => {
            l.earnings[3].end = '2024-05-20';
        },
    ],
    [
        'low multi-month pay',
        (l) => {
            l.earnings[2].regular = 1000;
            l.earnings[0].regular = 10000000;
        },
    ],
    [
        'special income',
        (l) => {
            l.earnings[2].ekhoEvidence = true;
        },
    ],
    [
        'unexpected absence money',
        (l) => {
            l.earnings[4].contributionBase = 1;
        },
    ],
])
    test(`modern composition rejects ${label}`, () => {
        const l = modernComposedCareer(2024);
        mutate(l);
        const r = get(l);
        assert.equal(ordinaryAbsenceScope(r, year(r, 2024)), undefined);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    });

test('modern sequential partial relationships in the same February preserve separate floor and combined service checks', () => {
    const y = 2021,
        l = modernComposedCareer(y),
        [a, b, c, leave, sick] = l.earnings;
    Object.assign(a, { start: '2021-02-01', end: '2021-02-14', regular: 78120, bonus: 0 });
    Object.assign(b, { start: '2021-02-15', end: '2021-02-28', regular: 78120, bonus: 0 });
    Object.assign(c, { start: '2021-03-01', end: '2021-03-31', regular: 167400, bonus: 0 });
    Object.assign(leave, { start: a.start, end: a.end, unpaidDays: 1 });
    Object.assign(sick, { start: b.start, end: b.end, unpaidDays: 1 });
    l.insurance[0] = insurance(a, { recognisedDays: 13 });
    l.insurance[1] = insurance(b);
    l.insurance[2] = insurance(c);
    resetComposedService(l);
    let r = get(l);
    assert.equal(ordinaryAbsencePreparation(r, year(r, y)).reason, 'multiple-service-unresolved');
    a.regular += 11160;
    r = get(l);
    const p = prepareSimplifiedPdf(r, modernCompositionAcceptance(r, y)),
        e = year(p, y);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.days, 57);
    assert.equal(e.trace.combinedMinimumUpperBound, 334800);
    assert.deepEqual(
        e.trace.relationships.map((c) => c.modernFloor.floor),
        [21762, 21762, 50220],
    );
    assert.equal(e.trace.modernFloor.mode, 'composed-no-uplift');
    assert.equal(e.contributionFloorUnresolved, undefined);
});

test('modern composed floor UI distinguishes local monthly references and aggregate fallback', async () => {
    for (const [layout, expected] of [
        [modernMonthlyComposition(), /egy hónap, ellenőrzött alsó határ/],
        [modernComposedCareer(2020), /havi többletalap hiánya feltételezett/],
    ]) {
        const r = get(layout),
            view = await renderPreview(r),
            action = previewFind(
                view,
                (n) => n.tag === 'button' && n.textContent === '2020: távollét és járulékalap – feltételes számítás',
            );
        assert.ok(action);
        const previous = globalThis.document;
        globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
        try {
            action.click();
            assert.match(previewText(view.replacement), expected);
            assert.match(previewText(view.replacement), /3 egymást nem átfedő/);
        } finally {
            if (previous === undefined) delete globalThis.document;
            else globalThis.document = previous;
        }
    }
});

// Phase 235: complete synthetic careers with independently located monthly,
// uncapped and daily components. The same gross may bound more than one
// possible allocation, but enters the annual ledger only once.
function transitionComposedCareer(y, mode = 'count') {
    const a = wage(y, {
        serial: 901,
        start: `${y}-01-01`,
        end: `${y}-02-${y === 1992 ? '29' : '28'}`,
        regular: y === 1992 ? 90000 : 70000,
        bonus: 5000,
        paidPensionContribution: 4500,
    });
    const b = wage(y, {
        serial: 902,
        start: `${y}-03-01`,
        end: `${y}-05-31`,
        regular: y === 1992 ? 68000 : 260000,
        bonus: 7000,
        paidPensionContribution: 4500,
    });
    const c = wage(y, {
        serial: 903,
        start: `${y}-07-01`,
        end: `${y}-09-30`,
        regular: y === 1992 ? 69000 : 120000,
        bonus: 6000,
        paidPensionContribution: 4500,
    });
    const leave = wage(y, {
        serial: 904,
        category: 'unpaid',
        regular: null,
        unpaidLeave: true,
        unpaidDays: y === 1992 ? 5 : 28,
        start: y === 1992 ? (mode === 'count' ? a.start : '1992-01-05') : '1993-02-01',
        end: y === 1992 ? (mode === 'count' ? a.end : '1992-01-09') : '1993-02-28',
    });
    const sick = wage(y, {
        serial: 905,
        category: 'unpaid',
        regular: null,
        sicknessBenefit: true,
        unpaidDays: y === 1992 ? 30 : 6,
        start: y === 1992 ? '1992-04-01' : mode === 'count' ? b.start : '1993-04-03',
        end: y === 1992 ? '1992-04-30' : mode === 'count' ? b.end : '1993-04-08',
    });
    const other = career().earnings;
    const l = career([a, b, c, leave, sick, ...other], {
        insurance: [
            insurance(a, { recognisedDays: days(a.start, a.end) - leave.unpaidDays }),
            insurance(b),
            insurance(c),
            ...other.map((w) => insurance(w)),
        ],
    });
    l.serviceStatements[0].start = a.start;
    return l;
}

for (const y of [1992, 1993])
    test(`shared transition ${y} composes independent periods and preserves all earnings`, () => {
        const l = transitionComposedCareer(y),
            r = get(l),
            entry = year(r, y),
            scope = cappedOrdinaryAbsenceScope(r, entry);
        assert.ok(scope, JSON.stringify({ issues: entry.issues, decision: ordinaryAbsencePreparation(r, entry) }));
        assert.equal(scope.rule, 'transition-ordinary-absence');
        assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        const accepted = cappedConfirmation(r, y),
            p = prepareSimplifiedPdf(r, accepted),
            e = year(p, y);
        const [a, b, c, leave, sick] = l.earnings,
            calendar = [a, b, c].reduce((n, w) => n + days(w.start, w.end), 0);
        assert.equal(p.status, 'prepared');
        assert.deepEqual(e.row, {
            year: y,
            regular: a.regular + b.regular + c.regular,
            bonus: 18000,
            exempt: 0,
            days: calendar - leave.unpaidDays - sick.unpaidDays,
            capAlreadyApplied: true,
        });
        assert.equal(e.trace.relationships.length, 3);
        assert.equal(e.trace.recognisedDays, calendar - leave.unpaidDays);
        assert.equal(e.trace.monetaryCells.length, 35);
        assert.equal(e.trace.monetaryCells.filter((c) => c.role === 'corroborating').length, 3);
        const service = l.insurance.reduce((n, i) => n + i.recognisedDays, 0);
        assert.equal(p.input.serviceDays, service);
        assert.equal(p.input.amountServiceDays, service);
        const buckets = e.trace.transitionCeiling.allocationBuckets;
        if (y === 1992) {
            assert.equal(e.trace.transitionCeiling.ceiling, 375000);
            assert.equal(e.trace.transitionCeiling.dailyPeriodDays, 0);
            assert.deepEqual(
                buckets.map((b) => [b.period, b.ceiling, b.possibleGross]),
                ['03', '05', '07', '08', '09'].map((m) => [`1992-${m}`, 75000, 75000]),
            );
        } else {
            assert.equal(e.trace.transitionCeiling.cappedPeriodMonths, 1);
            assert.equal(e.trace.transitionCeiling.dailyPeriodDays, 178);
            assert.deepEqual(buckets, [
                { period: '1993-01', ceiling: 75000, possibleGross: 75000 },
                { period: '1993-03..12', ceiling: 445000, possibleGross: 393000 },
            ]);
            assert.ok(b.regular + b.bonus > 2500 * (days(b.start, b.end) - sick.unpaidDays));
        }
        const result = estimatePdfComparison(r, accepted);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        assert.equal(result.result.simplified.annual.find((a) => a.year === y).net, netEarnings(e.row).net);
        const exact = get(transitionComposedCareer(y, 'exact'));
        assert.deepEqual(estimatePdfComparison(exact, cappedConfirmation(exact, y)).result, result.result);
        l.earnings.reverse();
        l.insurance.reverse();
        const reversed = get(l);
        assert.deepEqual(estimatePdfComparison(reversed, cappedConfirmation(reversed, y)).result, result.result);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, accepted), /Historical unpaid leave scenario/);
    });

test('transition composition checks shared daily equality and one forint excess', () => {
    for (const delta of [0, 1]) {
        const l = transitionComposedCareer(1993),
            [_a, b, c] = l.earnings;
        b.regular = 445000 - b.bonus - c.regular - c.bonus + delta;
        const r = get(l),
            decision = ordinaryAbsencePreparation(r, year(r, 1993));
        if (delta) {
            assert.equal(decision.reason, 'early-ceiling-allocation');
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
        } else {
            assert.equal(decision.status, 'prepared');
            assert.equal(decision.trace.transitionCeiling.allocationBuckets.at(-1).possibleGross, 445000);
        }
    }
});

for (const [label, y, mutate] of [
    ['monthly excess', 1992, (l) => l.earnings[1].regular++],
    [
        'partial capped month',
        1992,
        (l) => {
            l.earnings[4].end = '1992-04-29';
            l.earnings[4].unpaidDays = 29;
        },
    ],
    [
        'count-only capped month',
        1993,
        (l) => {
            l.earnings[3].start = '1993-01-01';
        },
    ],
    [
        'unowned absence',
        1993,
        (l) => {
            l.earnings[4].end = '1993-07-01';
        },
    ],
    [
        'missing contribution',
        1992,
        (l) => {
            l.earnings[2].paidPensionContribution = null;
        },
    ],
    [
        'overlapping insurance',
        1992,
        (l) => {
            l.insurance[1].start = '1992-02-28';
        },
    ],
    [
        'unexplained service deficit',
        1993,
        (l) => {
            l.insurance[2].recognisedDays--;
        },
    ],
    [
        'positive absence money',
        1993,
        (l) => {
            l.earnings[4].bonus = 1;
        },
    ],
])
    test(`transition composition rejects ${label}`, () => {
        const l = transitionComposedCareer(y);
        mutate(l);
        const r = get(l);
        assert.equal(cappedOrdinaryAbsenceScope(r, year(r, y)), undefined);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    });

test('transition composition requires exact record scope', () => {
    const r = get(transitionComposedCareer(1992)),
        scope = cappedOrdinaryAbsenceScope(r, year(r, 1992));
    assert.ok(scope);
    const subset = { ...scope, sources: scope.sources.filter((s) => s.serial !== 903) };
    assert.equal(
        year(
            prepareSimplifiedPdf(r, { confirmations: [confirmPreparationAssumption(r, subset)], legacyYears: [1992] }),
            1992,
        ).status,
        'unavailable',
    );
});

test('transition composition crossing source is bounded in both buckets, not double counted', () => {
    const l = transitionComposedCareer(1993),
        [a, b, _c, _leave, sick] = l.earnings;
    Object.assign(a, { end: '1993-03-31', regular: 70000, bonus: 5000 });
    Object.assign(b, { start: '1993-04-01', regular: 100000, bonus: 7000 });
    Object.assign(sick, { start: b.start, end: b.end });
    l.insurance[0] = insurance(a, { recognisedDays: days(a.start, a.end) - 28 });
    l.insurance[1] = insurance(b);
    resetComposedService(l);
    const r = get(l),
        p = prepareSimplifiedPdf(r, cappedConfirmation(r, 1993)),
        e = year(p, 1993);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.regular + e.row.bonus, 308000);
    assert.deepEqual(e.trace.transitionCeiling.allocationBuckets, [
        { period: '1993-01', ceiling: 75000, possibleGross: 75000 },
        { period: '1993-03..12', ceiling: 445000, possibleGross: 308000 },
    ]);
});

test('transition composed UI shows possible gross per capped bucket rather than total gross as a monthly amount', async () => {
    const r = get(transitionComposedCareer(1993)),
        view = await renderPreview(r),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '1993: távollét és történeti plafon – feltételes számítás',
        );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /plafonrészenként ellenőriztük/);
        assert.match(previewText(view.replacement), /1993-03\.\.12: legfeljebb/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('transition composition does not infer a full monthly allowance from two partial contracts', () => {
    const l = transitionComposedCareer(1992),
        [_a, b, c, _leave, sick] = l.earnings;
    Object.assign(b, { start: '1992-03-01', end: '1992-03-15', regular: 15000, bonus: 0 });
    Object.assign(c, { start: '1992-03-16', end: '1992-03-31', regular: 15000, bonus: 0 });
    l.earnings = l.earnings.filter((w) => w !== sick);
    l.insurance[1] = insurance(b);
    l.insurance[2] = insurance(c);
    resetComposedService(l);
    const r = get(l);
    assert.equal(ordinaryAbsencePreparation(r, year(r, 1992)).reason, 'early-ceiling-period-unresolved');
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
});

test('transition composition can combine entirely uncapped early 1992 relationships', () => {
    const l = transitionComposedCareer(1992),
        [a, b, c, leave, sick] = l.earnings;
    Object.assign(a, { end: '1992-01-31' });
    Object.assign(b, { start: '1992-02-01', end: '1992-02-29', regular: 130000 });
    Object.assign(leave, { end: a.end });
    l.earnings = l.earnings.filter((w) => w !== c && w !== sick);
    l.insurance[0] = insurance(a, { recognisedDays: 26 });
    l.insurance[1] = insurance(b);
    l.insurance = l.insurance.filter((i) => i.serial !== c.serial);
    resetComposedService(l);
    const r = get(l),
        p = prepareSimplifiedPdf(r, cappedConfirmation(r, 1992)),
        e = year(p, 1992);
    assert.equal(p.status, 'prepared');
    assert.deepEqual(e.row, {
        year: 1992,
        regular: 220000,
        bonus: 12000,
        exempt: 0,
        days: 55,
        capAlreadyApplied: true,
    });
    assert.equal(e.trace.transitionCeiling.ceiling, null);
    assert.deepEqual(e.trace.transitionCeiling.allocationBuckets, []);
});

test('transition composition supports daily-only 1993 disjoint periods with unlocated absence counts', () => {
    const l = transitionComposedCareer(1993),
        [a, b, _c, leave] = l.earnings;
    l.earnings = l.earnings.filter((w) => w !== a && w !== leave);
    l.insurance = l.insurance.filter((i) => i.serial !== a.serial);
    l.serviceStatements[0].start = b.start;
    resetComposedService(l);
    const r = get(l),
        p = prepareSimplifiedPdf(r, cappedConfirmation(r, 1993)),
        e = year(p, 1993);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.days, 178);
    assert.equal(e.trace.transitionCeiling.cappedPeriodMonths, 0);
    assert.deepEqual(e.trace.transitionCeiling.allocationBuckets, [
        { period: '1993-03..12', ceiling: 445000, possibleGross: 393000 },
    ]);
});
