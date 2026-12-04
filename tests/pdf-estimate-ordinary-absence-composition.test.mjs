import {
    cappedOrdinaryAbsenceScope,
    ordinaryAbsenceScope,
    ordinaryAbsencePreparation,
    reconcileOrdinaryAbsences,
} from '../dist/pdf/ordinary-absence.js';
import { ordinaryDailyCeiling, ordinaryModernFloor, ordinaryTransitionCeiling } from '../dist/pdf/ordinary-money.js';
import { partialInsuranceBaseline } from '../dist/pdf/partial-insurance-baseline.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { netEarnings } from '../dist/net-earnings.js';
import {
    PreviewElement,
    absenceCareer,
    cappedAbsenceCareer,
    cappedConfirmation,
    career,
    dailyLimits229,
    days,
    get,
    historicBonusCareer,
    insurance,
    modernAbsenceCareer,
    nested2019Career,
    partialLeaveCareer,
    previewFind,
    previewText,
    renderPreview,
    wage,
    wageConfirmation,
    withheld,
    year,
} from './pdf-estimate-fixtures.mjs';

for (const y of [2013, 2014, 2015, 2016, 2017, 2018, 2019])
    for (const kind of ['leave', 'sickness'])
        for (const partial of [false, true])
            test(`count-only ${kind} in ${y}, partial=${partial}, uses count and not invented dates`, () => {
                const l = absenceCareer(y, kind, 'count', { partial }),
                    r = get(l),
                    before = structuredClone(r),
                    p = prepareSimplifiedPdf(r);
                assert.equal(p.status, 'prepared');
                const e = year(p, y),
                    i = l.insurance.find((r) => r.start.startsWith(String(y)));
                const n = days(i.start, i.end);
                assert.deepEqual(e.row, { year: y, regular: 4800000, bonus: 25000, exempt: 0, days: n - 7 });
                assert.equal(e.trace.countOnlyAbsenceDays, 7);
                assert.equal(e.trace.minimumIsUpperBound, true);
                assert.equal(e.trace.recognisedDays, n - (kind === 'leave' ? 7 : 0));
                assert.equal(e.proportionalService, undefined);
                const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
                assert.equal(p.input.serviceDays, total);
                assert.equal(p.input.amountServiceDays, total);
                assert.equal(
                    p.input.earnings.reduce((n, row) => n + row.days, 0),
                    total - (kind === 'sickness' ? 7 : 0),
                );
                const compared = estimatePdfComparison(r);
                assert.equal(compared.status, 'calculated');
                const exact = get(absenceCareer(y, kind, 'exact', { partial })),
                    exactResult = estimatePdfComparison(exact);
                assert.equal(exactResult.status, 'calculated');
                assert.deepEqual(compared.result, exactResult.result);
                assert.deepEqual(r, before);
            });

for (const y of [2013, 2014, 2015, 2016, 2017, 2018, 2019])
    test(`exact leave and bonus ${y} retain each cell and service once`, () => {
        const l = absenceCareer(y, 'leave', 'exact'),
            r = get(l),
            p = prepareSimplifiedPdf(r),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.row.regular, 4800000);
        assert.equal(e.row.bonus, 25000);
        const cells = e.trace.monetaryCells;
        assert.equal(cells.length, 14);
        assert.deepEqual(
            cells.filter((c) => c.value > 0).map((c) => [c.source.field, c.role, c.value]),
            [
                ['regular', 'regular', 4800000],
                ['bonus', 'bonus', 25000],
                ['paidPensionContribution', 'corroborating', 123456],
            ],
        );
        assert.equal(p.input.serviceDays, 7298);
        assert.equal(p.input.amountServiceDays, 7298);
        assert.equal(e.row.days, days(`${y}-01-01`, `${y}-12-31`) - 7);
        assert.equal(estimatePdfComparison(r).status, 'calculated');
    });

for (const y of [2013, 2014, 2015, 2016, 2017, 2018, 2019])
    test(`legacy exact leave parity ${y}`, () => {
        const r = get(partialLeaveCareer(y)),
            entry = year(r, y),
            legacy = partialInsuranceBaseline(r, entry),
            next = ordinaryAbsencePreparation(r, entry);
        assert.equal(next.status, 'prepared');
        const { monetaryCells: _monetaryCells, ...trace } = next.trace;
        assert.deepEqual({ ...next, trace, status: undefined }, { ...legacy, status: undefined });
    });

for (const y of [2012, 2020, 2021])
    test(`count-only sickness ${y} outside migrated income interval`, () => {
        const r = get(absenceCareer(y, 'sickness', 'count'));
        withheld(r, 'unresolved-years');
    });

test('count-only sickness below full-interval minimum withholds service inference', () => {
    const r = get(absenceCareer(2018, 'sickness', 'count', { regular: 200000, bonus: 0 })),
        p = withheld(r, 'unresolved-years');
    assert.equal(year(p, 2018).absenceFailure, 'missing-date-for-minimum');
});

test('count-only absence with multiple concurrent wage relationships has no unique owner', () => {
    const l = absenceCareer(2015, 'sickness', 'count');
    l.earnings.push(wage(2015, { serial: 1000, start: '2015-03-01', end: '2015-03-31', regular: 200000 }));
    l.insurance.push(insurance(l.earnings.at(-1), { serial: 1000 }));
    const p = withheld(get(l), 'unresolved-years');
    assert.equal(year(p, 2015).absenceFailure, 'ambiguous-owner');
});

for (const [name, mutate] of [
    ['count exceeds envelope', (l) => (l.earnings.at(-1).unpaidDays = 367)],
    ['count not integer', (l) => (l.earnings.at(-1).unpaidDays = 1.5)],
    ['missing count', (l) => (l.earnings.at(-1).unpaidDays = null)],
    ['missing regular', (l) => (l.earnings.find((w) => w.start === '2016-01-01').regular = null)],
    ['nonzero absence money', (l) => (l.earnings.at(-1).paidPensionContribution = 100)],
    ['invalid calendar date', (l) => (l.earnings.at(-1).start = '2016-02-30')],
    ['multiple unlocated counts', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 1000 })],
    ['cross-year envelope', (l) => (l.earnings.at(-1).start = '2015-12-01')],
    [
        'contradictory service',
        (l) => {
            l.earnings.at(-1).unpaidDays = 8;
        },
    ],
])
    test(`count-only leave rejects ${name}`, () =>
        withheld(
            get(
                (() => {
                    const l = absenceCareer(2016, 'leave', 'count');
                    mutate(l);
                    return l;
                })(),
            ),
            'unresolved-years',
        ));

test('reusable absence geometry is independent of historical income regime', () => {
    const period = { start: '1988-01-01', end: '1988-12-31' };
    const result = reconcileOrdinaryAbsences(period, 366, [{ ...period, kind: 'sickness', days: 4 }]);
    assert.equal(result.status, 'reconciled');
    assert.equal(result.divisorDays, 362);
    assert.equal(result.recognisedDays, 366);
    assert.deepEqual(result.exactSickness, []);
});

// Phase 228: invented pre-ceiling employment, rather than applicant-derived
// fixtures. Each calendar year is exercised with both exact and count-only
// evidence, without proportional-service or ceiling rules from later years.
function earlyAbsenceCareer(y, kind, mode, { partial = false, ...money } = {}) {
    const l = historicBonusCareer(y, {
        regular: 72000,
        bonus: 6000,
        profitShare: 3500,
        exemptRegular: y <= 1990 ? 1700 : 0,
        exemptBonus: y <= 1990 ? 2300 : 0,
        paidPensionContribution: 9000,
        ...(partial ? { start: `${y}-02-14`, end: `${y}-11-17` } : {}),
        ...money,
    });
    const w = l.earnings[0],
        i = l.insurance[0];
    i.recognisedDays -= kind === 'leave' ? 7 : 0;
    l.earnings.push(
        wage(y, {
            serial: 999,
            category: 'unpaid',
            regular: null,
            ...(kind === 'leave' ? { unpaidLeave: true } : { sicknessBenefit: true }),
            start: mode === 'count' ? w.start : `${y}-03-05`,
            end: mode === 'count' ? w.end : `${y}-03-11`,
            unpaidDays: 7,
        }),
    );
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    return l;
}

for (const y of [1988, 1989, 1990, 1991])
    for (const kind of ['leave', 'sickness'])
        for (const partial of [false, true])
            test(`pre-ceiling ${y} ${kind}, partial=${partial}: annual count and exact dates agree`, () => {
                const l = earlyAbsenceCareer(y, kind, 'count', { partial }),
                    r = get(l),
                    p = prepareSimplifiedPdf(r),
                    e = year(p, y),
                    i = l.insurance[0];
                const n = days(i.start, i.end),
                    total = l.insurance.reduce((a, b) => a + b.recognisedDays, 0);
                assert.equal(p.status, 'prepared');
                assert.deepEqual(e.row, {
                    year: y,
                    regular: 72000,
                    bonus: 9500,
                    exempt: y <= 1990 ? 4000 : 0,
                    days: n - 7,
                });
                assert.equal(e.trace.countOnlyAbsenceDays, 7);
                assert.equal(e.trace.recognisedDays, n - (kind === 'leave' ? 7 : 0));
                assert.equal(e.trace.paidPeriodMinimum, undefined);
                assert.equal(e.proportionalService, undefined);
                assert.equal(p.input.serviceDays, total);
                assert.equal(p.input.amountServiceDays, total);
                assert.ok(p.assumptions.includes('historical-profit-share'));
                assert.equal(e.trace.monetaryCells.length, 14);
                assert.deepEqual(
                    e.trace.monetaryCells.filter((c) => c.value > 0).map((c) => [c.source.field, c.role]),
                    [
                        ['regular', 'regular'],
                        ['bonus', 'bonus'],
                        ['profitShare', 'bonus'],
                        ...(y <= 1990
                            ? [
                                  ['exemptRegular', 'exempt'],
                                  ['exemptBonus', 'exempt'],
                              ]
                            : []),
                        ['paidPensionContribution', 'corroborating'],
                    ],
                );
                const comparison = estimatePdfComparison(r),
                    exact = estimatePdfComparison(get(earlyAbsenceCareer(y, kind, 'exact', { partial })));
                assert.equal(comparison.status, 'calculated');
                assert.equal(exact.status, 'calculated');
                assert.deepEqual(comparison.result, exact.result);
            });

function multiYearEarlySickness() {
    const w1 = wage(1989, { serial: 41, start: '1989-04-15', regular: 63000 }),
        w2 = wage(1990, { serial: 42, end: '1990-10-12', regular: 78000 });
    const i = insurance(w1, { end: w2.end, recognisedDays: days(w1.start, w2.end) });
    const l = career([w1, w2, ...career().earnings], { insurance: [i, ...career().insurance] });
    l.serviceStatements[0].start = w1.start;
    for (const w of [w1, w2])
        l.earnings.push({
            ...w,
            serial: w.serial + 100,
            category: 'unpaid',
            regular: null,
            sicknessBenefit: true,
            unpaidDays: 9,
        });
    return l;
}

test('fully recognised multi-year insurance is clipped independently into annual earnings periods', () => {
    const l = multiYearEarlySickness(),
        r = get(l),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    for (const y of [1989, 1990]) {
        const w = l.earnings.find((e) => e.category === 'employee' && e.start.startsWith(String(y))),
            e = year(p, y);
        assert.equal(e.row.days, days(w.start, w.end) - 9);
        assert.equal(e.trace.recognisedDays, days(w.start, w.end));
    }
    assert.equal(p.input.serviceDays, p.input.amountServiceDays);
    assert.equal(estimatePdfComparison(r).status, 'calculated');
});

test('multi-year service deficit cannot be allocated to an individual year', () => {
    const l = multiYearEarlySickness();
    l.insurance[0].recognisedDays--;
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    const p = withheld(get(l), 'unresolved-years');
    assert.equal(year(p, 1989).status, 'unavailable');
    assert.equal(year(p, 1990).status, 'unavailable');
});

for (const [name, y, mutate] of [
    ['post-1990 exempt regular', 1991, (l) => (l.earnings[0].exemptRegular = 1)],
    ['post-1990 exempt bonus', 1991, (l) => (l.earnings[0].exemptBonus = 1)],
    [
        'transition to capped year',
        1992,
        (l) => {
            l.earnings[0].profitShare = 0;
        },
    ],
    ['unclassified contribution base', 1989, (l) => (l.earnings[0].contributionBase = 72000)],
    ['missing wages', 1990, (l) => (l.earnings[0].regular = null)],
    ['absence money', 1989, (l) => (l.earnings.at(-1).paidPensionContribution = 100)],
    ['multiple unlocated absences', 1990, (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 1000 })],
    ['second relationship', 1989, (l) => l.insurance.push({ ...l.insurance[0], serial: 1000, recognisedDays: 0 })],
    ['missing days', 1990, (l) => (l.earnings.at(-1).unpaidDays = null)],
])
    test(`early count-only sickness rejects ${name}`, () => {
        const l = earlyAbsenceCareer(y, 'sickness', 'count');
        mutate(l);
        withheld(get(l), 'unresolved-years');
    });

test('fully recognised cross-year insurance also supports count-only sickness in the later uncapped regime', () => {
    const l = absenceCareer(2016, 'sickness', 'count');
    const i = l.insurance.find((r) => r.start === '2016-01-01'),
        next = l.insurance.find((r) => r.start === '2017-01-01');
    i.end = next.end;
    i.recognisedDays += next.recognisedDays;
    l.insurance = l.insurance.filter((r) => r !== next);
    const r = get(l),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2016).row.days, 359);
    assert.equal(year(p, 2016).trace.recognisedDays, 366);
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(estimatePdfComparison(r).status, 'calculated');
});

for (let y = 1994; y <= 2012; y++)
    for (const kind of ['leave', 'sickness'])
        for (const partial of [false, true])
            test(`capped ordinary ${y} ${kind}, partial=${partial}: independent scoped count and exact reconciliation`, () => {
                const l = cappedAbsenceCareer(y, kind, 'count', { partial }),
                    r = get(l),
                    copy = structuredClone(r),
                    w = l.earnings.find((e) => e.serial === 80),
                    i = l.insurance.find((e) => e.serial === 80);
                const n = days(w.start, w.end),
                    cap = dailyLimits229[y - 1994] * (n - 7),
                    total = l.insurance.reduce((a, b) => a + b.recognisedDays, 0);
                assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
                assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable'); // new rule never activated by year alone
                const accepted = cappedConfirmation(r, y),
                    p = prepareSimplifiedPdf(r, accepted),
                    e = year(p, y);
                assert.equal(p.status, 'prepared');
                assert.deepEqual(e.row, {
                    year: y,
                    regular: w.regular,
                    bonus: 25000,
                    exempt: 0,
                    days: n - 7,
                    capAlreadyApplied: true,
                    capDays: n - 7,
                });
                assert.equal(e.trace.historicalCeiling, cap);
                assert.equal(e.trace.ceilingDays, n - 7);
                assert.equal(e.trace.recognisedDays, i.recognisedDays);
                assert.equal(e.trace.countOnlyAbsenceDays, 7);
                assert.equal(p.input.serviceDays, total);
                assert.equal(p.input.amountServiceDays, total);
                assert.equal(e.trace.monetaryCells.length, 14);
                assert.deepEqual(
                    e.trace.monetaryCells.filter((c) => c.value > 0).map((c) => [c.source.field, c.role]),
                    [
                        ['regular', 'regular'],
                        ['bonus', 'bonus'],
                        ['paidPensionContribution', 'corroborating'],
                    ],
                );
                assert.ok(p.assumptions.includes('confirmed-capped-ordinary-absence'));
                const comparison = estimatePdfComparison(r, accepted);
                assert.equal(comparison.status, 'calculated');
                assert.equal(comparison.result.detailed.status, 'conditional-calculated');
                const exact = get(cappedAbsenceCareer(y, kind, 'exact', { partial }));
                // Clean exact sickness may already have the legacy automatic candidate.
                const exactScope = cappedOrdinaryAbsenceScope(exact, year(exact, y));
                const exactResult = estimatePdfComparison(
                    exact,
                    exactScope ? { confirmations: [confirmPreparationAssumption(exact, exactScope)] } : [],
                );
                assert.equal(exactResult.status, 'calculated');
                assert.equal(comparison.result.simplified.final, exactResult.result.simplified.final);
                assert.deepEqual(comparison.result.simplified.annual, exactResult.result.simplified.annual);
                assert.equal(
                    comparison.result.detailed.calculation.final,
                    exactResult.result.detailed.status === 'conditional-calculated' ||
                        exactResult.result.detailed.status === 'calculated'
                        ? exactResult.result.detailed.calculation.final
                        : exactResult.result.simplified.final,
                );
                assert.deepEqual(r, copy);
            });

test('capped component refuses above-ceiling allocation, retains exactly-at-ceiling bonus', () => {
    const cap = 10700 * (365 - 7);
    for (const [delta, expected] of [
        [0, true],
        [1, false],
    ]) {
        const r = get(cappedAbsenceCareer(2003, 'leave', 'count', { regular: cap - 25000 + delta }));
        assert.equal(!!cappedOrdinaryAbsenceScope(r, year(r, 2003)), expected);
        if (expected)
            assert.equal(year(prepareSimplifiedPdf(r, cappedConfirmation(r, 2003)), 2003).row.regular + 25000, cap);
        else assert.equal(ordinaryAbsencePreparation(r, year(r, 2003)).reason, 'above-daily-ceiling');
    }
});

test('capped component requires correct scoped confirmation and preserves local audit', () => {
    const r = get(cappedAbsenceCareer(2005, 'leave', 'count')),
        scope = cappedOrdinaryAbsenceScope(r, year(r, 2005));
    assert.ok(scope);
    for (const wrong of [
        { ...scope, rule: 'concurrent-efo' },
        { ...scope, sources: scope.sources.slice(1) },
    ]) {
        const acceptance = { confirmations: [confirmPreparationAssumption(r, wrong)], legacyYears: [2005] };
        assert.equal(year(prepareSimplifiedPdf(r, acceptance), 2005).status, 'unavailable');
    }
    const another = get(cappedAbsenceCareer(2005, 'leave', 'count'));
    assert.equal(year(prepareSimplifiedPdf(another, cappedConfirmation(r, 2005)), 2005).status, 'unavailable');
    assert.equal(year(blockedYearProbe(r), 2005).cappedOrdinaryAbsenceAvailable, true);
    const audit = coverageAudit(r);
    assert.equal(audit.automatic.status, 'unavailable');
    assert.equal(audit.allExistingScenarios.status, 'calculated');
    assert.equal(audit.newlyPreparedYearCount, 1);
    assert.throws(() => privateMakFill(r, cappedConfirmation(r, 2005)), /Historical unpaid leave scenario/);
});

for (const [label, mutate] of [
    ['missing contribution', (l) => (l.earnings.find((e) => e.serial === 80).paidPensionContribution = null)],
    ['missing wage', (l) => (l.earnings.find((e) => e.serial === 80).regular = null)],
    ['competing base', (l) => (l.earnings.find((e) => e.serial === 80).contributionBase = 100)],
    ['nonzero absence money', (l) => (l.earnings.at(-1).bonus = 1)],
    [
        'ambiguous concurrent ownership',
        (l) => {
            l.earnings.push({ ...l.earnings.find((e) => e.serial === 80), serial: 81 });
            l.insurance.push({ ...l.insurance.find((e) => e.serial === 80), serial: 81, recognisedDays: 0 });
        },
    ],
    ['contradictory absence days', (l) => (l.earnings.at(-1).unpaidDays = 8)],
    ['malformed date', (l) => (l.earnings.at(-1).start = '2004-02-30')],
    ['multiple unlocated absences', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 1000 })],
    ['low-pay proportional service', (l) => (l.earnings.find((e) => e.serial === 80).regular = 10000)],
])
    test(`capped ordinary absence rejects ${label}`, () => {
        const l = cappedAbsenceCareer(2004, 'leave', 'count');
        mutate(l);
        const r = get(l);
        assert.equal(cappedOrdinaryAbsenceScope(r, year(r, 2004)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r), 2004).status, 'unavailable');
    });

test('daily-ceiling component rejects early transitions and uncapped years', () => {
    for (const y of [1991, 1992, 1993, 2013, 2020]) assert.equal(ordinaryDailyCeiling(y, 365, 7, 500000), undefined);
    assert.equal(ordinaryDailyCeiling(2012, 366, 7, 1).ceiling, 21700 * 359);
    assert.equal(ordinaryDailyCeiling(2011, 366, 7, 1), undefined);
    assert.equal(ordinaryDailyCeiling(2012, 366, 366, 1), undefined);
});

test('capped exact leave plus sickness reconciles all three day measures independently', () => {
    const l = cappedAbsenceCareer(2004, 'leave', 'exact');
    l.earnings.push(
        wage(2004, {
            serial: 1000,
            category: 'unpaid',
            sicknessBenefit: true,
            start: '2004-04-01',
            end: '2004-04-05',
            regular: null,
            unpaidDays: 5,
        }),
    );
    const r = get(l),
        p = prepareSimplifiedPdf(r, cappedConfirmation(r, 2004)),
        e = year(p, 2004);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.days, 354);
    assert.equal(e.row.capDays, 354);
    assert.equal(e.trace.recognisedDays, 359);
    assert.equal(e.trace.historicalCeiling, 14500 * 354);
    assert.equal(e.trace.monetaryCells.length, 21);
    assert.equal(p.input.amountServiceDays, p.input.serviceDays);
});

test('scoped capped component and composed overlap in a different year can be accepted independently', () => {
    const l = cappedAbsenceCareer(2008, 'leave', 'count'),
        nested = nested2019Career();
    l.earnings = l.earnings
        .filter((e) => !e.start.startsWith('2019'))
        .concat(
            nested.earnings.filter((e) => e.start.startsWith('2019')).map((e) => ({ ...e, serial: e.serial + 100 })),
        );
    l.insurance = l.insurance
        .filter((e) => !e.start.startsWith('2019'))
        .concat(
            nested.insurance.filter((e) => e.start.startsWith('2019')).map((e) => ({ ...e, serial: e.serial + 100 })),
        );
    const r = get(l),
        accepted = cappedConfirmation(r, 2008),
        wages = wageConfirmation(r, 2019);
    for (const [a, unresolved] of [
        [accepted, 2019],
        [wages, 2008],
    ]) {
        const p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'unavailable');
        assert.equal(year(p, unresolved).status, 'unavailable');
    }
    assert.equal(
        estimatePdfComparison(r, { confirmations: [...accepted.confirmations, ...wages.confirmations] }).status,
        'calculated',
    );
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
});

test('capped component review UI accepts only the new scoped assumption and can reset it', async () => {
    const view = await renderPreview(get(cappedAbsenceCareer(2005, 'leave', 'count')));
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2005: távollét és történeti plafon – feltételes számítás',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        const accepted = view.replacement;
        assert.match(previewText(accepted), /Feltételes számítás: 2005/);
        assert.ok(previewFind(accepted, (n) => n.className === 'pdf-estimate-comparison'));
        assert.match(previewText(accepted), /plafonnap/);
        const reset = previewFind(
            accepted,
            (n) => n.tag === 'button' && n.textContent === 'Vissza az automatikus tesztszámításhoz',
        );
        assert.ok(reset);
        reset.click();
        assert.match(previewText(accepted.replacement), /Nem előkészíthető évek: 2005/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Independently invented careers, with the same absence geometry exercised
// on each side of both March transitions. No private source records.
function transitionAbsenceCareer(y, a, b, from, to, n, { regular = 45000, bonus = 2500, kind = 'sickness' } = {}) {
    const w = wage(y, { serial: 80, start: a, end: b, regular, bonus, paidPensionContribution: 2700 });
    const i = insurance(w, { recognisedDays: days(a, b) - (kind === 'leave' ? n : 0) });
    const earnings = [w, ...career().earnings];
    const l = career(earnings, { insurance: earnings.map((e) => (e === w ? i : insurance(e))) });
    l.serviceStatements[0].start = a;
    l.earnings.push(
        wage(y, {
            serial: 999,
            category: 'unpaid',
            regular: null,
            ...(kind === 'leave' ? { unpaidLeave: true } : { sicknessBenefit: true }),
            start: from,
            end: to,
            unpaidDays: n,
        }),
    );
    return l;
}

for (const kind of ['leave', 'sickness'])
    for (const [y, a, b, from, to, n, months, daily, cap] of [
        [1992, '01-01', '02-29', '01-12', '01-18', 7, 0, 0, null],
        [1992, '02-01', '05-31', '03-01', '03-31', 31, 2, 0, 75000],
        [1992, '03-01', '05-31', '04-01', '04-30', 30, 2, 0, 75000],
        [1993, '01-01', '02-28', '01-01', '01-31', 31, 1, 0, 75000],
        [1993, '01-01', '04-30', '02-01', '02-28', 28, 1, 61, 75000],
        [1993, '03-10', '07-21', '04-01', '04-07', 7, 0, 127, 317500],
    ])
        test(`transition ordinary ${y} ${a}–${b} ${kind}: full pipeline`, () => {
            const l = transitionAbsenceCareer(y, `${y}-${a}`, `${y}-${b}`, `${y}-${from}`, `${y}-${to}`, n, { kind }),
                r = get(l),
                entry = year(r, y);
            const scope = cappedOrdinaryAbsenceScope(r, entry);
            assert.ok(
                scope,
                JSON.stringify({ issues: entry.issues, preparation: ordinaryAbsencePreparation(r, entry) }),
            );
            assert.equal(scope.rule, 'transition-ordinary-absence');
            assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
            assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
            const accepted = { confirmations: [confirmPreparationAssumption(r, scope)] },
                p = prepareSimplifiedPdf(r, accepted),
                e = year(p, y);
            assert.equal(p.status, 'prepared');
            assert.deepEqual(e.row, {
                year: y,
                regular: 45000,
                bonus: 2500,
                exempt: 0,
                days: days(`${y}-${a}`, `${y}-${b}`) - n,
                capAlreadyApplied: true,
            });
            assert.equal(e.trace.transitionCeiling.cappedPeriodMonths, months);
            assert.equal(e.trace.transitionCeiling.dailyPeriodDays, daily);
            assert.equal(e.trace.transitionCeiling.allocationSafeCeiling, cap);
            const service = l.insurance.reduce((s, i) => s + i.recognisedDays, 0);
            assert.equal(p.input.serviceDays, service);
            assert.equal(p.input.amountServiceDays, service);
            assert.deepEqual(
                e.trace.monetaryCells.filter((c) => c.value > 0).map((c) => [c.source.field, c.role]),
                [
                    ['regular', 'regular'],
                    ['bonus', 'bonus'],
                    ['paidPensionContribution', 'corroborating'],
                ],
            );
            assert.ok(p.assumptions.includes('confirmed-transition-ordinary-absence'));
            const result = estimatePdfComparison(r, accepted);
            assert.equal(result.status, 'calculated');
            assert.equal(result.result.detailed.status, 'conditional-calculated');
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, accepted), /Historical unpaid leave scenario/);
            if (months === 0) {
                const count = get(
                    transitionAbsenceCareer(y, `${y}-${a}`, `${y}-${b}`, `${y}-${a}`, `${y}-${b}`, n, { kind }),
                );
                const c = estimatePdfComparison(count, cappedConfirmation(count, y));
                assert.equal(c.status, 'calculated');
                assert.deepEqual(c.result.simplified, result.result.simplified);
                assert.deepEqual(c.result.detailed.calculation, result.result.detailed.calculation);
            }
        });

test('1992–93 aggregate ceiling is not proof of monthly allocation', () => {
    const p = { start: '1992-03-01', end: '1992-12-31' },
        a = [{ start: '1992-04-01', end: '1992-04-30' }];
    const at = ordinaryTransitionCeiling(1992, p, a, 0, 75000);
    assert.equal(at.ceiling, 675000);
    assert.equal(at.withinCeiling, true);
    assert.equal(ordinaryTransitionCeiling(1992, p, a, 0, 75001).withinCeiling, false);
    const r = get(
        transitionAbsenceCareer(1992, p.start, p.end, a[0].start, a[0].end, 30, { regular: 75001, bonus: 0 }),
    );
    assert.equal(ordinaryAbsencePreparation(r, year(r, 1992)).reason, 'early-ceiling-allocation');
    assert.equal(cappedOrdinaryAbsenceScope(r, year(r, 1992)), undefined);
});

for (const [label, y, a, b, from, to, n] of [
    ['count crosses uncapped/monthly', 1992, '01-01', '12-31', '01-01', '12-31', 7],
    ['count crosses monthly/daily', 1993, '01-01', '12-31', '01-01', '12-31', 7],
    ['count in monthly regime', 1992, '03-01', '12-31', '03-01', '12-31', 7],
    ['partial monthly paid days', 1993, '01-01', '12-31', '01-15', '01-21', 7],
])
    test(`transition absence refuses ${label}`, () => {
        const r = get(transitionAbsenceCareer(y, `${y}-${a}`, `${y}-${b}`, `${y}-${from}`, `${y}-${to}`, n));
        assert.equal(cappedOrdinaryAbsenceScope(r, year(r, y)), undefined);
        assert.equal(ordinaryAbsencePreparation(r, year(r, y)).reason, 'early-ceiling-period-unresolved');
        assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
    });

test('transition component rejects malformed dates and wrong scoped assumption', () => {
    assert.equal(ordinaryTransitionCeiling(1993, { start: '1993-03-01', end: '1993-03-32' }, [], 1, 1), undefined);
    const r = get(transitionAbsenceCareer(1993, '1993-03-01', '1993-12-31', '1993-04-01', '1993-04-07', 7)),
        scope = cappedOrdinaryAbsenceScope(r, year(r, 1993));
    assert.ok(scope);
    const wrong = confirmPreparationAssumption(r, { ...scope, rule: 'capped-ordinary-absence' });
    assert.equal(
        year(prepareSimplifiedPdf(r, { confirmations: [wrong], legacyYears: [1993] }), 1993).status,
        'unavailable',
    );
});

for (let y = 2020; y <= 2026; y++)
    for (const kind of ['leave', 'sickness'])
        test(`modern ${kind} ${y}: scoped exact and count-only histories agree`, () => {
            const r = get(modernAbsenceCareer(y, kind, 'count')),
                entry = year(r, y),
                scope = ordinaryAbsenceScope(r, entry);
            assert.ok(
                scope,
                JSON.stringify({ issues: entry.issues, preparation: ordinaryAbsencePreparation(r, entry) }),
            );
            assert.equal(scope.rule, 'modern-ordinary-absence');
            assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
            const acceptance = { confirmations: [confirmPreparationAssumption(r, scope)] };
            const p = prepareSimplifiedPdf(r, acceptance);
            assert.equal(p.status, 'prepared');
            const e = year(p, y);
            assert.equal(e.row.regular, 4800000);
            assert.equal(e.row.bonus, 25000);
            assert.equal(e.row.days, days(`${y}-02-01`, `${y}-10-31`) - 7);
            assert.equal(e.trace.modernFloor.mode, 'assumed-no-monthly-uplift');
            assert.equal(e.trace.monetaryCells.length, 14);
            assert.equal(e.trace.recognisedDays, days(`${y}-02-01`, `${y}-10-31`) - (kind === 'leave' ? 7 : 0));
            assert.equal(p.input.amountServiceDays, p.input.serviceDays);
            assert.ok(p.assumptions.includes('confirmed-modern-ordinary-absence'));
            const exact = get(modernAbsenceCareer(y, kind, 'exact')),
                exactScope = ordinaryAbsenceScope(exact, year(exact, y));
            const exactResult = estimatePdfComparison(
                exact,
                exactScope ? { confirmations: [confirmPreparationAssumption(exact, exactScope)] } : [],
            );
            const result = estimatePdfComparison(r, acceptance);
            assert.equal(result.status, 'calculated');
            assert.equal(result.result.detailed.status, 'conditional-calculated');
            assert.equal(exactResult.status, 'calculated');
            assert.deepEqual(result.result.simplified, exactResult.result.simplified);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        });

test('modern floor component distinguishes July and September 2020 boundaries and monthly wage changes', () => {
    for (const [month, min, mode] of [
        ['2020-06', 161000, 'pre-floor'],
        ['2020-07', 161000, 'pre-floor'],
        ['2020-08', 161000, 'pre-floor'],
        ['2020-09', 161000, 'single-month-no-uplift'],
        ['2021-01', 161000, 'single-month-no-uplift'],
        ['2021-02', 167400, 'single-month-no-uplift'],
        ['2023-12', 266800, 'single-month-no-uplift'],
        ['2026-02', 322800, 'single-month-no-uplift'],
    ]) {
        const period = { start: month + '-01', end: month + '-20' },
            paidDays = 13,
            floor = (min * 13) / 100;
        assert.equal(ordinaryModernFloor(period, paidDays, floor, false).mode, mode);
        if (mode !== 'pre-floor') {
            assert.equal(ordinaryModernFloor(period, paidDays, floor, false).floor, floor);
            assert.equal(ordinaryModernFloor(period, paidDays, floor - 1, false), undefined);
        }
    }
    assert.equal(ordinaryModernFloor({ start: '2020-08-01', end: '2020-09-30' }, 53, 100000, false), undefined);
});

test('modern single-month exact leave at the reduced floor supports proportional service under scoped assumption', () => {
    const r = get(
        modernAbsenceCareer(2021, 'leave', 'exact', {
            from: '2021-02-01',
            to: '2021-02-28',
            absenceStart: '2021-02-05',
            absenceEnd: '2021-02-11',
            regular: 35154,
            bonus: 0,
        }),
    );
    const entry = year(r, 2021),
        scope = ordinaryAbsenceScope(r, entry);
    assert.ok(scope, JSON.stringify(ordinaryAbsencePreparation(r, entry)));
    const p = prepareSimplifiedPdf(r, { confirmations: [confirmPreparationAssumption(r, scope)] });
    assert.equal(p.status, 'prepared');
    const e = year(p, 2021);
    assert.deepEqual(e.trace.modernFloor, { mode: 'single-month-no-uplift', floor: 35154 });
    assert.equal(e.row.days, 21);
    assert.equal(e.proportionalService.amountDays, 7);
    assert.equal(p.input.serviceDays - p.input.amountServiceDays, 14);
});

test('modern low earnings below known floor and multi-month low earnings remain unresolved', () => {
    for (const opts of [
        {
            from: '2021-02-01',
            to: '2021-02-28',
            absenceStart: '2021-02-05',
            absenceEnd: '2021-02-11',
            regular: 35153,
            bonus: 0,
        },
        { regular: 200000, bonus: 0 },
    ]) {
        const r = get(modernAbsenceCareer(2021, 'leave', 'exact', opts)),
            entry = year(r, 2021);
        assert.equal(ordinaryAbsencePreparation(r, entry).reason, 'monthly-floor-unresolved');
        assert.equal(ordinaryAbsenceScope(r, entry), undefined);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    }
});

test('modern pre-floor absence retains the full ordinary standard rate across July', () => {
    const r = get(
        modernAbsenceCareer(2020, 'leave', 'exact', {
            from: '2020-06-01',
            to: '2020-08-31',
            absenceStart: '2020-07-05',
            absenceEnd: '2020-07-11',
            regular: 600000,
            bonus: 25000,
        }),
    );
    const entry = year(r, 2020),
        scope = ordinaryAbsenceScope(r, entry);
    assert.ok(scope);
    const p = prepareSimplifiedPdf(r, { confirmations: [confirmPreparationAssumption(r, scope)] });
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2020).trace.modernFloor.mode, 'pre-floor');
    assert.equal(year(p, 2020).row.days, 85);
    assert.equal(year(p, 2020).contributionFloorUnresolved, undefined);
    assert.equal(netEarnings(year(p, 2020).row).regularAfterContributions, 489000);
});

test('modern scoped assumption cannot be substituted by another rule or a previous review', () => {
    const r = get(modernAbsenceCareer(2022, 'leave', 'count')),
        scope = ordinaryAbsenceScope(r, year(r, 2022));
    assert.ok(scope);
    for (const confirmation of [
        confirmPreparationAssumption(r, { ...scope, rule: 'capped-ordinary-absence' }),
        confirmPreparationAssumption(r, scope),
    ]) {
        const other = confirmation.rule === scope.rule ? get(modernAbsenceCareer(2022, 'leave', 'count')) : r;
        assert.equal(prepareSimplifiedPdf(other, { confirmations: [confirmation] }).status, 'unavailable');
    }
});

test('modern component review UI explains the monthly fallback and can reset acceptance', async () => {
    const r = get(modernAbsenceCareer(2025, 'leave', 'count')),
        view = await renderPreview(r);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2025: távollét és járulékalap – feltételes számítás',
    );
    assert.ok(action);
    assert.match(previewText(view), /havi elszámolás nem igazolt/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        const accepted = view.replacement;
        assert.match(previewText(accepted), /Feltételes számítás: 2025/);
        assert.ok(previewFind(accepted, (n) => n.className === 'pdf-estimate-comparison'));
        assert.match(previewText(accepted), /havi alsó határ miatti többletalap hiánya feltételezett/);
        const reset = previewFind(
            accepted,
            (n) => n.tag === 'button' && n.textContent === 'Vissza az automatikus tesztszámításhoz',
        );
        assert.ok(reset);
        reset.click();
        assert.match(previewText(accepted.replacement), /Nem előkészíthető évek: 2025/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('modern absence does not compose an ambiguous concurrent relationship or invalid count', () => {
    for (const mutate of [
        (l) => (l.earnings.at(-1).unpaidDays = 1000),
        (l) => {
            const w = wage(2024, { serial: 1001, start: '2024-03-01', end: '2024-03-31', regular: 600000 });
            l.earnings.push(w);
            l.insurance.push(insurance(w));
        },
    ]) {
        const l = modernAbsenceCareer(2024, 'leave', 'count');
        mutate(l);
        const r = get(l);
        assert.equal(ordinaryAbsenceScope(r, year(r, 2024)), undefined);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    }
});
