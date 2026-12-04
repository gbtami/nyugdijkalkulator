import { composedOverlappingWagePreparation } from '../dist/pdf/overlapping-wage-composition.js';
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { composedEfoPreparation } from '../dist/pdf/efo-composition.js';
import { ordinaryAbsenceScope, ordinaryAbsencePreparation } from '../dist/pdf/ordinary-absence.js';
import { monetaryFields } from '../dist/pdf/preparation-contracts.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { proportionalPeriodService } from '../dist/pdf/proportional-service.js';
import { netEarnings } from '../dist/net-earnings.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import { dailyCeiling as mixedDailyCeiling } from '../dist/historical.js';
import {
    PreviewElement,
    absenceCareer,
    accepted,
    cappedAbsenceCareer,
    cappedComposedCareer,
    concurrentEfoFixture,
    concurrentMandateCareer,
    dailyLimits229,
    days,
    distinctWageCareer,
    efoConfirmation,
    ekhoCareer,
    get,
    historicalMixedCareer,
    insurance,
    leave2000Career,
    mixedRegimeCareer,
    modernAbsenceCareer,
    nested2019Career,
    overlapWageCareer,
    overlappingEkhoCareer,
    overlappingMixedCareer,
    partialLeaveCareer,
    partialMandateCareer,
    phase268Career,
    phase268Prepare,
    phase269Prepare,
    phase270Prepare,
    previewFind,
    previewText,
    recognisedOverlappingEkhoCareer,
    renderPreview,
    resetComposedService,
    resetEkhoUniqueService,
    sameWindowCareer,
    sameWindowRule,
    scope,
    unknownRule,
    wage,
    wageAbsenceCareer,
    wageAbsencePrepare,
    wageAbsenceRule,
    year,
} from './pdf-estimate-fixtures.mjs';
import {
    assertRetiredEkhoAcceptance,
    assertRetiredMandateAcceptance,
    auditComparable,
    frozenEkhoObservation,
    frozenMandateObservation,
} from './pdf-estimate-retirement-fixtures.mjs';

// Phase 262: independent handoff reproductions. Rounded service is not proof
// of a monetary threshold, and annual preparation is not career acceptance.
for (const regular of [100, 5579, 5580])
    test(`handoff 261: one paid day across months, regular ${regular}`, () => {
        const l = modernAbsenceCareer(2021, 'leave', 'exact', {
            from: '2021-02-28',
            to: '2021-03-01',
            absenceStart: '2021-02-28',
            absenceEnd: '2021-02-28',
            regular,
            bonus: 0,
        });
        l.earnings.find((w) => w.start === '2021-02-28' && w.category === 'employee').paidPensionContribution = 10;
        const r = get(l);
        const entry = year(r, 2021),
            p = ordinaryAbsencePreparation(r, entry),
            s = ordinaryAbsenceScope(r, entry);
        const service = proportionalPeriodService(
            '2021-02-28',
            '2021-03-01',
            regular,
            [],
            [{ start: '2021-02-28', end: '2021-02-28' }],
        );
        assert.equal(service.minimumWageTotal, 5580);
        assert.equal(service.amountDays, 1);
        assert.equal(service.insuredDays, 1);
        if (regular < 5580) {
            assert.equal(p.status, 'unresolved');
            assert.equal(p.reason, 'monthly-floor-unresolved');
            assert.equal(s, undefined);
            assert.equal(estimatePdfComparison(r).status, 'unavailable');
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
        } else {
            assert.equal(p.status, 'prepared');
            assert.equal(p.trace.modernFloor.mode, 'assumed-no-monthly-uplift');
            assert.ok(s);
            assert.equal(estimatePdfComparison(r).status, 'unavailable');
            assert.equal(estimatePdfComparison(r, accepted(r, s)).status, 'calculated');
        }
    });

for (const [y, mode, regular, bonus, reason] of [
    [2011, 'exact', 2599, 0, 'historical-low-pay'],
    [2018, 'exact', 4599, 1, 'bonus-service-base-unresolved'],
    [2018, 'count', 9199, 0, 'missing-date-for-minimum'],
])
    test(`handoff 261: rounded service cannot pass ${reason}`, () => {
        const r = get(
            modernAbsenceCareer(y, 'leave', mode, {
                from: `${y}-02-28`,
                to: `${y}-03-01`,
                absenceStart: `${y}-02-28`,
                absenceEnd: `${y}-02-28`,
                regular,
                bonus,
            }),
        );
        const p = ordinaryAbsencePreparation(r, year(r, y));
        assert.equal(p.status, 'unresolved');
        assert.equal(p.reason, reason);
        assert.equal(estimatePdfComparison(r).status, 'unavailable');
    });

test('handoff 261: combined disjoint minimum is monetary, not rounded days', async () => {
    const { combinedOrdinaryMinimum } = await import('../dist/pdf/ordinary-absence.js');
    const periods = [
        { start: '2021-02-01', end: '2021-02-01' },
        { start: '2021-02-03', end: '2021-02-03' },
    ];
    assert.equal(combinedOrdinaryMinimum(2021, periods, 11159), undefined);
    assert.deepEqual(combinedOrdinaryMinimum(2021, periods, 11160), { upperBound: 11160 });
});

test('handoff 261: combined mandate offer discloses the same scopes as its individual action', async () => {
    const l = concurrentMandateCareer(1998);
    l.earnings.at(-1).start = '1998-05-01';
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 1998));
    assert.ok(c);
    assert.ok(frozenMandateObservation(r, year(r, 1998)));
    assert.equal(c.scopes.length, 3);
    const view = await renderPreview(r),
        offer = previewFind(view, (n) => n.className === 'pdf-scenario-offer');
    assert.ok(offer);
    const individual = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '1998: megbízás feltételes számítása',
    );
    assert.ok(individual);
    const legacy = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === 'Megbízási jövedelem feltételes számítása',
    );
    assert.equal(legacy, undefined);
    const summary = previewFind(offer, (n) => n.tag === 'li');
    assert.match(summary.textContent, /külön biztosított kifizetés/);
    assert.match(summary.textContent, /közös plafon/);
    assert.match(summary.textContent, /részletes megbízási levonás/);
    assert.match(summary.textContent, /36 órás/);
    const action = previewFind(offer, (n) => n.tag === 'button');
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        const { renderBaseline } = await import('../dist/pdf/review-ui.js');
        const expected = previewText(renderBaseline(r, accepted(r, ...c.scopes).confirmations));
        action.click();
        assert.equal(previewText(view.replacement), expected);
        assert.ok(previewFind(view.replacement, (n) => n.className === 'pdf-estimate-comparison'));
        individual.click();
        assert.equal(previewText(view.replacement), expected);
        assertRetiredMandateAcceptance(r, 1998);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
    for (const s of c.scopes)
        assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes.filter((t) => t !== s))).status, 'unavailable');
});

test('handoff 261: EFO and overlapping EKHO coexist only after career reconciliation', () => {
    const efoLayout = concurrentEfoFixture(2018).layout,
        ekhoLayout = recognisedOverlappingEkhoCareer(2021);
    const a = get(efoLayout),
        b = get(ekhoLayout),
        ea = composedEfoPreparation(a, year(a, 2018)),
        eb = composedEkhoPreparation(b, year(b, 2021));
    assert.ok(ea);
    assert.ok(eb);
    assert.equal(estimatePdfComparison(a, accepted(a, ...ea.scopes)).status, 'calculated');
    assert.equal(estimatePdfComparison(b, accepted(b, ...eb.scopes)).status, 'calculated');
    const l = structuredClone(ekhoLayout);
    l.earnings = l.earnings
        .filter((w) => !w.start.startsWith('2018'))
        .concat(
            efoLayout.earnings
                .filter((w) => w.start.startsWith('2018'))
                .map((w, k) => ({ ...w, page: 9, serial: k + 1 })),
        );
    const r = get(l),
        e = composedEfoPreparation(r, year(r, 2018)),
        k = composedEkhoPreparation(r, year(r, 2021));
    assert.ok(e);
    assert.ok(k);
    assert.deepEqual(e.row, ea.row);
    assert.deepEqual(k.row, eb.row);
    const p = prepareSimplifiedPdf(r, accepted(r, ...e.scopes, ...k.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, r.recognisedDays);
    assert.deepEqual(year(p, 2018).row, ea.row);
    assert.deepEqual(year(p, 2021).row, eb.row);
    assert.equal(estimatePdfComparison(r, accepted(r, ...e.scopes, ...k.scopes)).status, 'calculated');
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
    const missing = k.scopes.filter((s) => s.rule !== 'composed-ekho-overlap-paid');
    assert.equal(missing.length, k.scopes.length - 1);
    assert.equal(estimatePdfComparison(r, accepted(r, ...e.scopes, ...missing)).status, 'unavailable');
    l.serviceStatements[0].days++;
    const wrong = get(l);
    assert.equal(composedEfoPreparation(wrong, year(wrong, 2018)), undefined);
    assert.equal(coverageAudit(wrong).allExistingScenarios.status, 'unavailable');
    assert.equal(estimatePdfComparison(wrong).status, 'unavailable');
});

test('handoff 261: private mode comparison preserves automatic absence and rejects retired historical year tokens', () => {
    const modern = get(absenceCareer(2018, 'leave', 'count')),
        a = privateModeComparison(modern);
    assert.deepEqual(a.confirmedYears, []);
    assert.equal(a.comparisonBasis, 'unchanged-baseline');
    assert.ok(Object.values(a.delta).every((n) => n === 0));
    assert.equal(estimatePdfComparison(modern).result.detailed.status, 'not-prepared');
    assert.equal(a.annual.find((y) => y.year === 2018).preparation, 'partial-insurance-baseline');
    assert.throws(() => privateModeComparison(modern, [2018]), /Unmatched confirmation/);
    const historical = get(leave2000Career());
    assert.throws(() => privateModeComparison(historical, [2000]), /Comparison unavailable/);
    assert.throws(() => privateModeComparison(historical, [2000, 2001]), /Comparison unavailable/);
    assert.equal(
        a.annual.reduce((n, y) => n + y.delta.valorised, 0),
        a.delta.total,
    );
});

// Phase 263: retain the valid old-domain matrix and reject malformed legacy
// inputs. The old implementation was run against these variants before removal.
for (const y of [2017, 2021, 2022])
    test(`retired EFO valid full-year source matrix ${y}`, () => {
        const minimum = { 2017: 127500 * 12, 2021: 161000 + 167400 * 11, 2022: 200000 * 12 }[y];
        for (const bonus of [null, 0, 1, 40000])
            for (const paid of [1, 364000])
                for (const variant of ['ordinary', 'minimum', 'two-payments', 'one-day']) {
                    const { layout, efo } = concurrentEfoFixture(y),
                        w = layout.earnings.find((w) => w.start === `${y}-01-01`);
                    Object.assign(w, { bonus, paidPensionContribution: paid });
                    if (variant === 'minimum') w.regular = minimum;
                    if (variant === 'two-payments')
                        layout.earnings.push({
                            ...efo,
                            serial: 71,
                            start: `${y}-06-01`,
                            end: `${y}-06-02`,
                            contributionBase: 2740,
                            paidPensionContribution: 274,
                        });
                    if (variant === 'one-day')
                        Object.assign(efo, { end: efo.start, contributionBase: 1370, paidPensionContribution: 137 });
                    const r = get(layout),
                        c = composedEfoPreparation(r, year(r, y));
                    assert.ok(c, variant);
                    const base = variant === 'two-payments' ? 8220 : variant === 'one-day' ? 1370 : 5480;
                    assert.deepEqual(c.row, {
                        year: y,
                        regular: w.regular + base,
                        bonus: bonus ?? 0,
                        exempt: 0,
                        days: 365,
                    });
                    assert.equal(c.trace.monetaryCells.length, variant === 'two-payments' ? 21 : 14);
                    assert.equal(prepareSimplifiedPdf(r, efoConfirmation(r, y)).status, 'prepared');
                }
    });

for (const y of [2017, 2021, 2022])
    test(`retired EFO rejects malformed old-domain source records ${y}`, () => {
        for (const variant of ['duplicate-ref', 'bad-ten-hour']) {
            const { layout, efo } = concurrentEfoFixture(y);
            if (variant === 'duplicate-ref')
                layout.earnings.push({
                    ...efo,
                    start: `${y}-06-01`,
                    end: `${y}-06-02`,
                    contributionBase: 2740,
                    paidPensionContribution: 274,
                });
            else layout.insurance.find((i) => i.start === `${y}-01-01`).tenHourWorkdays = -1;
            const r = get(layout);
            assert.equal(composedEfoPreparation(r, year(r, y)), undefined, variant);
            assert.equal(year(blockedYearProbe(r), y).concurrentEfoScenarioAvailable, false);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
            assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        }
    });

for (const y of [2017, 2021, 2022])
    test(`retired EFO UI exposes only the composed offer ${y}`, async () => {
        const r = get(concurrentEfoFixture(y).layout),
            view = await renderPreview(r);
        const button = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === `${y}: EFO feltételes számítása`,
        );
        assert.ok(button);
        const combined = previewFind(view, (n) => n.className === 'primary pdf-scenario-primary');
        assert.ok(combined);
        assert.match(previewText(view), /EFO-alapokat külön kifizetéseknek tekintjük/);
        assert.match(previewText(view), /EFO külön nettósítása nem igazolt/);
        if (y >= 2020)
            assert.match(previewText(view), /havi járulékalapjának emelését külön feltételezésként kizárjuk/);
        const previous = globalThis.document;
        globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
        try {
            combined.click();
            assert.ok(previewFind(view.replacement, (n) => n.className === 'pdf-estimate-comparison'));
        } finally {
            if (previous === undefined) delete globalThis.document;
            else globalThis.document = previous;
        }
    });

test('retired EFO preserves the 2021 common rejection controls', () => {
    for (const mutate of [
        (l) => (l.earnings.at(-1).paidPensionContribution = null),
        (l) => (l.earnings.at(-1).regular = 1),
        (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 999 }),
    ]) {
        const l = concurrentEfoFixture(2021).layout;
        mutate(l);
        const r = get(l);
        assert.equal(composedEfoPreparation(r, year(r, 2021)), undefined);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
        assert.equal(prepareSimplifiedPdf(r, accepted(r, scope(r, 2021, 'concurrent-efo'))).status, 'unavailable');
    }
});

// Phase 264: the daily amount times the reported window is a reference,
// not an established per-payment pension cap. Preserve the legacy guard.
for (const y of [1997, 1998, 2006])
    for (const delta of [-1, 0, 1, 100000])
        test(`mandate reporting window ${y}: daily reference plus ${delta}`, () => {
            const l = concurrentMandateCareer(y),
                m = l.earnings.at(-1),
                daily = mixedDailyCeiling(y);
            if (y === 2006) l.earnings.find((w) => w.start === `${y}-01-01`).regular = 900000;
            Object.assign(m, { start: `${y}-05-01`, end: `${y}-05-01`, contributionBase: daily + delta });
            const r = get(l),
                entry = year(r, y),
                c = composedMandatePreparation(r, entry);
            assert.ok(c);
            const scope = c.scopes.find((s) => s.rule === 'mandate-reporting-window-ceiling');
            assert.equal(!!frozenMandateObservation(r, entry), delta <= 0);
            assert.equal(!!scope, delta > 0);
            const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
            assert.equal(p.status, 'prepared');
            assert.equal(
                year(p, y).row.regular,
                l.earnings.find((w) => w.start === `${y}-01-01`).regular + 60000 + m.contributionBase,
            );
            assert.equal(year(p, y).row.days, 365);
            assert.equal(year(p, y).row.capDays, 365);
            assert.equal(p.input.amountServiceDays, p.input.serviceDays);
            assert.equal(p.assumptions.includes('confirmed-mandate-reporting-window-ceiling'), delta > 0);
            if (delta > 0) {
                assert.deepEqual(scope.sources, [{ table: 'earnings', page: m.page, serial: m.serial }]);
                assert.deepEqual(c.trace.mandateWindowExcesses, [
                    { page: m.page, serial: m.serial, base: m.contributionBase, windowReference: daily },
                ]);
                assert.equal(
                    estimatePdfComparison(r, accepted(r, ...c.scopes.filter((s) => s !== scope))).status,
                    'unavailable',
                );
                assert.equal(estimatePdfComparison(r, [y]).status, 'unavailable');
            } else assert.equal(c.trace.mandateWindowExcesses, undefined);
            assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, accepted(r, ...c.scopes)), /Concurrent mandate scenario/);
        });

for (const y of [2006, 2007, 2008, 2010, 2012, 2013])
    test(`mixed mandate reporting window ${y}: scope without cap enlargement`, () => {
        const l =
            y === 2013
                ? mixedRegimeCareer(y, ['contractor', 'ekho'])
                : historicalMixedCareer(y, ['contractor', 'ekho']);
        const m = l.earnings.find((e) => e.category === 'contractor');
        Object.assign(m, { start: `${y}-05-01`, end: `${y}-05-01` });
        const r = get(l),
            c = composedMixedRegimePreparation(r, year(r, y));
        assert.ok(c);
        const scope = c.scopes.find((s) => s.rule === 'mandate-reporting-window-ceiling');
        assert.equal(!!scope, y <= 2012);
        assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`));
        if (scope) {
            assert.deepEqual(scope.sources, [{ table: 'earnings', page: m.page, serial: m.serial }]);
            assert.equal(c.trace.historicalCeiling, c.row.days * mixedDailyCeiling(y));
            assert.equal(
                estimatePdfComparison(r, accepted(r, ...c.scopes.filter((s) => s !== scope))).status,
                'unavailable',
            );
            const w = l.earnings.find((e) => e.start === `${y}-01-01`);
            w.regular =
                c.trace.historicalCeiling - c.trace.mandateBase - (y <= 2007 ? 500000 : 1000000) - c.trace.bonus + 1;
            const over = get(l);
            assert.equal(composedMixedRegimePreparation(over, year(over, y)), undefined);
        }
        assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
        assert.throws(() => privateMakFill(r, accepted(r, ...c.scopes)), /(Mixed regime|EKHO) scenario/);
    });

test('1998 short mandate window: original audit reproduction and explicit UI offer', async () => {
    const l = concurrentMandateCareer(1998);
    Object.assign(l.earnings.at(-1), { start: '1998-05-01', end: '1998-05-01' });
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 1998));
    assert.ok(c);
    assert.equal(c.row.regular, 750000);
    assert.equal(c.trace.historicalCeiling, 1565850);
    assert.equal(c.trace.mandateWindowExcesses[0].windowReference, 4290);
    const view = await renderPreview(r),
        offer = previewFind(view, (n) => n.className === 'pdf-scenario-offer');
    assert.ok(offer);
    assert.match(previewText(offer), /tényleges jogviszonyi plafonelszámolás nem igazolt/);
    const action = previewFind(offer, (n) => n.tag === 'button');
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(view.replacement);
        assert.match(previewText(view.replacement), /tényleges jogviszonyi plafonelszámolás nem igazolt/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

for (const y of [2006, 2012, 2013, 2018, 2020, 2024])
    test(`distinct wage composition with multiple extra payments ${y}`, () => {
        const r = get(distinctWageCareer(y)),
            entry = year(r, y),
            c = composedOverlappingWagePreparation(r, entry);
        assert.ok(c, JSON.stringify(entry.issues));
        assert.deepEqual(c.row, {
            year: y,
            regular: 3900000,
            bonus: 0,
            exempt: 0,
            days: days(`${y}-01-01`, `${y}-12-31`),
        });
        assert.equal(c.trace.overlapDays, 92);
        assert.equal(c.trace.monetaryCells.length, 21);
        assert.equal(c.trace.assumedOrdinaryFloor, y >= 2020);
        assert.equal(c.scopes.length, y <= 2012 || y >= 2020 ? 2 : 1);
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        for (const s of c.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((t) => s !== t))), y).status,
                'unavailable',
            );
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, a), /Overlapping wage scenario/);
    });

// Captured from the actual legacy implementation before phase 271 retirement.
for (const [y, fixture, regular, service, net, valorised, final] of [
    [2002, () => overlapWageCareer(2002), 2300000, 7670, 1487750, 9311827, 289615],
    [2003, () => overlapWageCareer(2003), 2300000, 7670, 1558266, 8540856, 288270],
    [2019, nested2019Career, 3600000, 7305, 2493900, 4927946, 274490],
])
    test(`phase 271 retired wage adapter checkpoints ${y}`, () => {
        const r = get(fixture()),
            c = composedOverlappingWagePreparation(r, year(r, y));
        assert.ok(c);
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a),
            result = estimatePdfComparison(r, a);
        assert.equal(p.status, 'prepared');
        assert.deepEqual(year(p, y).row, { year: y, regular, bonus: 0, exempt: 0, days: 365 });
        assert.equal(p.input.serviceDays, service);
        assert.equal(p.input.amountServiceDays, service);
        assert.equal(c.trace.monetaryCells.length, 21);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        for (const calc of [result.result.simplified, result.result.detailed.calculation]) {
            assert.equal(calc.final, final);
            const annual = calc.annual.find((e) => e.year === y);
            assert.equal(annual.net, net);
            assert.equal(annual.valorised, valorised);
        }
        for (const acceptance of [
            [y],
            { confirmations: [], legacyYears: [y] },
            accepted(r, scope(r, y, 'overlapping-wages')),
            ...c.scopes.map((s) => accepted(r, ...c.scopes.filter((t) => s !== t))),
        ]) {
            assert.equal(year(prepareSimplifiedPdf(r, acceptance), y).status, 'unavailable');
        }
        assert.throws(() => privateMakFill(r, a), /Overlapping wage scenario/);
        assert.throws(() => privateModeComparison(r, [y]), /Comparison unavailable/);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
    });

test('distinct wages generalize 2014 EKHO while retaining separate scoped confirmation', () => {
    const r = get(overlappingEkhoCareer()),
        c = composedEkhoPreparation(r, year(r, 2014));
    assert.ok(c);
    const scope = c.scopes.find((s) => s.rule === 'distinct-overlapping-wage-payments');
    assert.ok(scope);
    assert.equal(c.trace.overlapDays, 183);
    assert.equal(c.trace.monetaryCells.length, 35);
    assert.equal(
        year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), 2014).status,
        'unavailable',
    );
    const a = accepted(r, ...c.scopes),
        p = prepareSimplifiedPdf(r, a);
    assert.deepEqual(year(p, 2014).row, frozenEkhoObservation(r, year(r, 2014)).row);
    assertRetiredEkhoAcceptance(r, 2014);
    const comparison = estimatePdfComparison(r, a);
    assert.equal(comparison.status, 'calculated');
    assert.equal(comparison.result.simplified.final, 279180);
    assert.equal(comparison.result.detailed.calculation.final, 279180);
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
});

test('distinct wages compose with ordinary mandate without extra days', () => {
    const l = distinctWageCareer(2018);
    l.earnings.push(
        wage(2018, {
            serial: 987,
            category: 'contractor',
            start: '2018-06-01',
            end: '2018-06-30',
            regular: null,
            contributionBase: 100000,
            paidPensionContribution: 10000,
        }),
    );
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 2018));
    assert.ok(c);
    assert.equal(c.trace.wageOverlapDays, 92);
    assert.equal(c.trace.salary, 3900000);
    assert.equal(c.trace.mandateBase, 100000);
    assert.equal(c.row.days, 365);
    assert.equal(c.trace.monetaryCells.length, 28);
    const a = accepted(r, ...c.scopes);
    assert.equal(prepareSimplifiedPdf(r, a).status, 'prepared');
    assert.equal(
        year(
            prepareSimplifiedPdf(
                r,
                accepted(r, ...c.scopes.filter((s) => s.rule !== 'distinct-overlapping-wage-payments')),
            ),
            2018,
        ).status,
        'unavailable',
    );
});

for (const [name, mutate] of [
    [
        'duplicate-looking amounts',
        (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 988, paidPensionContribution: 9999 }),
    ],
    ['duplicate source reference', (l) => (l.earnings.at(-1).serial = l.earnings.at(-2).serial)],
    [
        'duplicate exact-window amount',
        (l) => Object.assign(l.earnings.at(-1), { start: '2018-01-01', end: '2018-12-31', regular: 3600000 }),
    ],
    [
        'low anchor cannot be cured by extras',
        (l) => {
            l.earnings.find((w) => w.start === '2018-01-01').regular = 100;
        },
    ],
    ['negative bonus', (l) => (l.earnings.at(-1).bonus = -1)],
    ['missing contribution', (l) => (l.earnings.at(-1).paidPensionContribution = null)],
    ['unrecognised day', (l) => l.insurance.find((w) => w.start === '2018-01-01').recognisedDays--],
    ['negative workdays', (l) => (l.insurance.find((w) => w.start === '2018-01-01').tenHourWorkdays = -1)],
])
    test(`distinct wage composition rejects ${name}`, () => {
        const l = distinctWageCareer();
        mutate(l);
        const r = get(l);
        assert.equal(composedOverlappingWagePreparation(r, year(r, 2018)), undefined);
    });

test('distinct wages preserve historical row and annual ceiling checks', () => {
    const l = distinctWageCareer(2006),
        cap = 17330 * 365;
    const anchor = l.earnings.find((w) => w.start === '2006-01-01');
    anchor.regular = cap - 300000;
    let r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2006));
    assert.ok(c);
    assert.equal(c.trace.annualLimit, cap);
    assert.equal(c.row.regular, cap);
    anchor.regular++;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2006)), undefined);
    anchor.regular = 3600000;
    const extra = l.earnings.at(-1);
    extra.regular = 17330 * 61 + 1;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2006)), undefined);
});

test('distinct wages do not extend a partial paid period or invent missing days', () => {
    const l = distinctWageCareer(2018),
        anchor = l.earnings.find((w) => w.start === '2018-01-01'),
        i = l.insurance.find((w) => w.start === '2018-01-01');
    anchor.end = i.end = '2018-06-30';
    i.recognisedDays = 181;
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    let r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2018));
    assert.ok(c);
    assert.equal(c.row.days, 181);
    l.earnings.at(-1).end = '2018-07-01';
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2018)), undefined);
});

test('distinct wage scope and Hungarian UI offer agree, modern floor separately disclosed', async () => {
    const r = get(distinctWageCareer(2024)),
        view = await renderPreview(r);
    const button = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2024: átfedő munkabérek – külön kifizetések',
    );
    assert.ok(button);
    assert.match(previewText(view), /nem helyesbítésnek/);
    assert.match(previewText(view), /havi járulékalap-emelés hiánya külön feltételezés/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        button.click();
        assert.match(previewText(view.replacement), /Feltételes számítás: 2024/);
        assert.match(previewText(view.replacement), /Átfedő munkabér \(feltételes\)/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

function unidentifiedOrdinaryFixture(y, category = 'other') {
    const l = partialLeaveCareer(y),
        w = l.earnings.find((w) => w.start === `${y}-01-01`);
    w.regular = 3600000;
    w.paidPensionContribution = 300000;
    const a = l.earnings.at(-1);
    delete a.unpaidLeave;
    a.category = category;
    return l;
}

for (const y of [2006, 2008, 2012])
    for (const category of ['other', 'unpaid'])
        test(`phase 266 exact unidentified ${category} ${y}`, () => {
            const l = unidentifiedOrdinaryFixture(y, category),
                r = get(l),
                copy = structuredClone(r),
                entry = year(r, y),
                c = ordinaryAbsencePreparation(r, entry),
                scope = ordinaryAbsenceScope(r, entry);
            assert.equal(c.status, 'prepared', JSON.stringify({ issues: entry.issues, c }));
            assert.equal(scope.rule, unknownRule);
            assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`) - 10);
            assert.equal(c.row.capDays, c.row.days);
            assert.equal(c.trace.assumedUnidentifiedAbsenceDays, 10);
            assert.equal(c.trace.monetaryCells.length, 2 * monetaryFields.length);
            assert.equal(c.proportionalService, undefined);
            assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
            assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, { ...scope, rule: 'capped-ordinary-absence' })), y).status,
                'unavailable',
            );
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, { ...scope, sources: scope.sources.slice(1) })), y).status,
                'unavailable',
            );
            const a = accepted(r, scope),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.equal(p.input.serviceDays, r.recognisedDays);
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            assert.ok(p.assumptions.includes('confirmed-unidentified-non-earning-absence'));
            assert.equal(estimatePdfComparison(r, a).status, 'calculated');
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a), /Historical unpaid leave scenario/);
            assert.deepEqual(r, copy);
        });

test('phase 266 legacy 2004 mandate agrees with composed calculation', () => {
    const r = get(partialMandateCareer()),
        { next } = auditComparable(r, 2004, 'concurrent-mandate', frozenMandateObservation, composedMandatePreparation);
    assert.equal(next.trace.assumedUnidentifiedAbsenceDays, 10);
    assert.ok(next.scopes.some((s) => s.rule === unknownRule));
});

for (const y of [2006, 2007, 2008, 2012])
    test(`phase 266 EKHO and independent unidentified wage absence ${y}`, () => {
        const l = ekhoCareer(y),
            i = l.insurance.find((r) => r.start === `${y}-01-01`),
            e = l.earnings.at(-1);
        i.recognisedDays -= 5;
        resetComposedService(l);
        l.earnings.push(
            wage(y, {
                serial: 91,
                category: 'unpaid',
                start: `${y}-10-01`,
                end: `${y}-10-05`,
                regular: null,
                unpaidDays: 5,
            }),
        );
        e.paidPensionContribution = y <= 2007 ? 40000 : 39000;
        const r = get(l),
            c = composedEkhoPreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        assert.equal(c.trace.assumedUnidentifiedAbsenceDays, 5);
        assert.equal(c.row.days, i.recognisedDays);
        const scope = c.scopes.find((s) => s.rule === unknownRule);
        assert.ok(scope);
        assert.equal(c.trace.monetaryCells.length, 3 * monetaryFields.length);
        assert.equal(
            year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
            'unavailable',
        );
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, p.input.amountServiceDays);
        assert.equal(estimatePdfComparison(r, a).status, 'calculated');
        assert.throws(() => privateMakFill(r, a), /EKHO scenario not representable/);
        e.end = `${y}-10-01`;
        const overlap = get(l),
            d = composedEkhoPreparation(overlap, year(overlap, y));
        assert.ok(d);
        assert.deepEqual(d.row, c.row);
        for (const rule of [unknownRule, 'special-payment-absence-envelope']) {
            assert.ok(d.scopes.some((s) => s.rule === rule));
            assert.equal(
                year(prepareSimplifiedPdf(overlap, accepted(overlap, ...d.scopes.filter((s) => s.rule !== rule))), y)
                    .status,
                'unavailable',
            );
        }
        assert.equal(prepareSimplifiedPdf(overlap, accepted(overlap, ...d.scopes)).status, 'prepared');
    });

test('phase 266 rejects malformed or insufficient unknown absence evidence', () => {
    for (const modify of [
        (l) => l.earnings.at(-1).unpaidDays--,
        (l) => (l.earnings.at(-1).regular = 1),
        (l) => (l.earnings.at(-1).paidPensionContribution = 1),
        (l) => (l.earnings.at(-1).sicknessBenefit = true),
        (l) => (l.earnings.at(-1).cooperativeSubtype = 'member'),
        (l) => (l.earnings.at(-1).category = 'ambiguous'),
        (l) => (l.earnings.at(-1).start = '2008-02-30'),
        (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 51 }),
        (l) => {
            l.insurance.find((i) => i.start === '2008-01-01').recognisedDays++;
            resetComposedService(l);
        },
        (l) => {
            l.earnings.find((w) => w.start === '2008-01-01').regular = 10000;
        },
        (l) => {
            l.earnings.find((w) => w.start === '2008-01-01').regular = 1e9;
        },
        (l) => {
            l.serviceStatements[0].days++;
        },
        (l) => {
            l.earnings.pop();
        },
    ]) {
        const l = unidentifiedOrdinaryFixture(2008);
        modify(l);
        const r = get(l);
        assert.equal(ordinaryAbsenceScope(r, year(r, 2008)), undefined, modify.toString());
        assert.equal(year(prepareSimplifiedPdf(r), 2008).status, 'unavailable');
    }
});

test('phase 266 unidentified absorption does not leak into modern or early regimes', () => {
    for (const y of [2013, 2021]) {
        const r = get(unidentifiedOrdinaryFixture(y));
        assert.equal(ordinaryAbsenceScope(r, year(r, y)), undefined);
        assert.notEqual(ordinaryAbsencePreparation(r, year(r, y)).status, 'prepared');
    }
});

test('phase 266 unknown absence offer explicitly discloses the unresolved cause', async () => {
    const r = get(unidentifiedOrdinaryFixture(2008)),
        view = await renderPreview(r),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2008: nem azonosított távollét – feltételes számítás',
        );
    assert.ok(action);
    assert.match(previewText(view), /a távollét jogcíme nem igazolt/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /10 nap nem azonosított távollét/);
        assert.match(previewText(view.replacement), /Feltételes számítás: 2008/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('phase 266 first supported year, previous year and partial-period cap boundary', () => {
    for (const y of [1996, 1997, 2012]) {
        const l = cappedAbsenceCareer(y, 'leave', 'exact', { partial: true, bonus: 0 }),
            a = l.earnings.at(-1),
            w = l.earnings.find((e) => e.serial === 80);
        delete a.unpaidLeave;
        a.category = 'other';
        const cap = (days(w.start, w.end) - 7) * dailyLimits229[y - 1994];
        w.regular = cap;
        const r = get(l),
            scope = ordinaryAbsenceScope(r, year(r, y));
        if (y === 1996) {
            assert.equal(scope, undefined);
            continue;
        }
        assert.equal(scope.rule, unknownRule);
        const c = ordinaryAbsencePreparation(r, year(r, y));
        assert.equal(c.trace.historicalCeiling, cap);
        w.regular++;
        const excess = get(l);
        assert.equal(ordinaryAbsenceScope(excess, year(excess, y)), undefined);
    }
});

test('phase 266 disjoint ordinary owners with exact sickness retain separate recognised and divisor days', () => {
    const l = cappedComposedCareer(2008, 'exact'),
        a = l.earnings.find((e) => e.serial === 904);
    delete a.unpaidLeave;
    a.category = 'other';
    const r = get(l),
        scope = ordinaryAbsenceScope(r, year(r, 2008)),
        c = ordinaryAbsencePreparation(r, year(r, 2008));
    assert.equal(scope.rule, unknownRule);
    assert.equal(c.status, 'prepared');
    assert.equal(c.trace.assumedUnidentifiedAbsenceDays, 4);
    assert.equal(c.trace.recognisedDays - c.row.days, 6);
    assert.equal(c.trace.relationships.length, 3);
    assert.equal(c.trace.relationships[0].absences[0].serial, 904);
    assert.equal(c.trace.monetaryCells.length, 5 * monetaryFields.length);
    assert.equal(estimatePdfComparison(r, accepted(r, scope)).status, 'calculated');
    a.end = '2008-05-15';
    a.unpaidDays = days(a.start, a.end);
    const unowned = get(l);
    assert.equal(ordinaryAbsenceScope(unowned, year(unowned, 2008)), undefined);
});

for (const [y, kind, family] of [
    [2006, 'leave', 'ordinary'],
    [2008, 'sickness', 'ordinary'],
    [2012, 'unknown', 'ordinary'],
    [2013, 'leave', 'ordinary'],
    [2018, 'sickness', 'ordinary'],
    [2024, 'leave', 'ordinary'],
    [2006, 'leave', 'mandate'],
    [2012, 'unknown', 'mandate'],
    [2018, 'sickness', 'mandate'],
    [2020, 'leave', 'mandate'],
    [2007, 'leave', 'ekho'],
    [2012, 'unknown', 'ekho'],
    [2013, 'leave', 'ekho'],
    [2024, 'sickness', 'ekho'],
])
    test(`phase 267 distinct wage and exact absence ${y} ${kind} ${family}`, () => {
        const l = wageAbsenceCareer(y, kind, family),
            r = get(l),
            copy = structuredClone(r),
            entry = year(r, y),
            c = wageAbsencePrepare[family](r, entry);
        assert.ok(c, JSON.stringify(entry.issues));
        const expectedDays = days(`${y}-01-01`, `${y}-12-31`) - 10;
        const gross = 3900000 + (family === 'mandate' ? 100000 : family === 'ekho' ? (y <= 2007 ? 500000 : 610000) : 0);
        assert.equal(c.row.regular, gross);
        assert.equal(c.row.days, expectedDays);
        assert.deepEqual(c.trace.wageAbsences, {
            leaveDays: kind === 'sickness' ? 0 : 10,
            sicknessDays: kind === 'sickness' ? 10 : 0,
        });
        assert.equal(c.trace.monetaryCells.length, entry.sources.length * monetaryFields.length);
        assert.equal(
            c.trace.monetaryCells.filter((x) => x.source.serial === 990 && x.value !== null && x.value !== 0).length,
            0,
        );
        assert.equal(c.trace.assumedUnidentifiedAbsenceDays, kind === 'unknown' ? 10 : undefined);
        if (y <= 2012)
            assert.equal(c.trace.historicalCeiling ?? c.trace.annualLimit, expectedDays * mixedDailyCeiling(y));
        const scope = c.scopes.find((s) => s.rule === wageAbsenceRule);
        assert.ok(scope);
        assert.ok(scope.sources.some((s) => s.table === 'earnings' && s.serial === 990));
        assert.ok(c.scopes.some((s) => s.rule === 'distinct-overlapping-wage-payments'));
        assert.equal(
            c.scopes.some((s) => s.rule === unknownRule),
            kind === 'unknown',
        );
        for (const s of c.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((t) => t !== s))), y).status,
                'unavailable',
                s.rule,
            );
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.deepEqual(year(p, y).row, c.row);
        assert.equal(p.input.serviceDays, r.recognisedDays);
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
        assert.ok(p.assumptions.includes('confirmed-distinct-wage-exact-absences'));
        if (kind === 'unknown') assert.ok(p.assumptions.includes('confirmed-unidentified-non-earning-absence'));
        assert.equal(estimatePdfComparison(r, a).status, 'calculated');
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, a), /(Overlapping wage|Concurrent mandate|EKHO) scenario/);
        assert.deepEqual(r, copy);
    });

for (const [name, mutate] of [
    [
        'extra entirely within absence',
        (l) =>
            Object.assign(
                l.earnings.find((w) => w.serial === 986),
                { start: '2012-10-01', end: '2012-10-10' },
            ),
    ],
    [
        'unreconciled recognition',
        (l) => {
            l.insurance.find((i) => i.start === '2012-01-01').recognisedDays--;
            resetComposedService(l);
        },
    ],
    ['count-only absence', (l) => (l.earnings.find((w) => w.serial === 990).end = '2012-10-11')],
    ['monetary absence', (l) => (l.earnings.find((w) => w.serial === 990).regular = 1)],
    [
        'identical same-window anchor',
        (l) =>
            Object.assign(
                l.earnings.find((w) => w.serial === 986),
                {
                    start: '2012-01-01',
                    end: '2012-12-31',
                    regular: l.earnings.find((w) => w.start === '2012-01-01').regular,
                },
            ),
    ],
    [
        'low anchor cannot be cured by extra wage',
        (l) => (l.earnings.find((w) => w.start === '2012-01-01').regular = 100),
    ],
    ['duplicate absence', (l) => l.earnings.push({ ...l.earnings.find((w) => w.serial === 990), serial: 992 })],
    ['duplicate source reference', (l) => (l.earnings.find((w) => w.serial === 990).serial = 986)],
])
    test(`phase 267 distinct wages reject ${name}`, () => {
        const l = wageAbsenceCareer(2012);
        mutate(l);
        const r = get(l);
        assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
    });

for (const family of ['mandate', 'ekho'])
    test(`phase 267 special payment entirely within exact absence remains blocked ${family}`, () => {
        const l = wageAbsenceCareer(2012, 'leave', family);
        Object.assign(l.earnings.at(-1), { start: '2012-10-01', end: '2012-10-10' });
        const r = get(l);
        assert.equal(wageAbsencePrepare[family](r, year(r, 2012)), undefined);
    });

test('phase 267 reduced historical ceiling exact boundary; extra wages do not restore cap days', () => {
    const l = wageAbsenceCareer(2012),
        w = l.earnings.find((w) => w.start === '2012-01-01'),
        cap = 356 * 21700;
    w.regular = cap - 300000;
    let r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.trace.annualLimit, cap);
    assert.equal(c.row.regular, cap);
    w.regular++;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
});

test('phase 267 UI discloses exact and unidentified absences with distinct wage acceptance', async () => {
    const r = get(wageAbsenceCareer(2012, 'unknown')),
        view = await renderPreview(r),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2012: átfedő munkabérek – külön kifizetések',
        );
    assert.ok(action);
    assert.match(previewText(view), /a további munkabérsorok nem fedhetik ezeket a napokat/);
    assert.match(previewText(view), /a távollét jogcíme nem igazolt/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /10 nap nem azonosított távollét/);
        assert.match(previewText(view.replacement), /Feltételes számítás: 2012/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('phase 267 disjoint wage anchors reconcile each absence; extras can bridge adjacent paid anchors', () => {
    const l = wageAbsenceCareer(2012, 'unknown'),
        w = l.earnings.find((w) => w.start === '2012-01-01'),
        i = l.insurance.find((w) => w.start === '2012-01-01');
    Object.assign(w, { end: '2012-06-30', regular: 1800000 });
    Object.assign(i, { end: w.end, recognisedDays: 182 });
    const second = wage(2012, { serial: 993, start: '2012-07-01', regular: 1800000, paidPensionContribution: 180000 });
    l.earnings.push(second);
    l.insurance.push(insurance(second, { recognisedDays: 174 }));
    l.earnings.push(
        wage(2012, {
            serial: 994,
            category: 'unpaid',
            sicknessBenefit: true,
            start: '2012-02-01',
            end: '2012-02-04',
            regular: null,
            unpaidDays: 4,
        }),
    );
    Object.assign(
        l.earnings.find((e) => e.serial === 986),
        { start: '2012-06-15', end: '2012-07-15' },
    );
    resetComposedService(l);
    let r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.days, 352);
    assert.equal(c.row.regular, 3900000);
    assert.deepEqual(c.trace.wageAbsences, { leaveDays: 10, sicknessDays: 4 });
    assert.equal(c.trace.annualLimit, 352 * 21700);
    assert.equal(prepareSimplifiedPdf(r, accepted(r, ...c.scopes)).input.serviceDays, r.recognisedDays);
    // An exact absence straddling two separate owners is not attributable.
    Object.assign(
        l.earnings.find((e) => e.serial === 990),
        { start: '2012-06-26', end: '2012-07-05' },
    );
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
});

for (const family of ['ordinary', 'mandate', 'ekho'])
    test(`phase 267 ${family} agrees with equivalent single-payment reference netting`, () => {
        // Synthetic reference only: a separate record set with the same known
        // aggregate amounts and day evidence, not a reconstruction in production.
        const l = wageAbsenceCareer(2012, 'unknown', family),
            r = get(l),
            c = wageAbsencePrepare[family](r, year(r, 2012));
        assert.ok(c);
        const a = accepted(r, ...c.scopes),
            p = estimatePdfComparison(r, a);
        assert.equal(p.status, 'calculated');
        const q = structuredClone(l);
        q.earnings = q.earnings.filter((e) => ![985, 986].includes(e.serial));
        q.earnings.find((e) => e.start === '2012-01-01').regular = 3900000;
        const reference = get(q),
            entry = year(reference, 2012);
        const scopes =
            family === 'ordinary'
                ? [ordinaryAbsenceScope(reference, entry)]
                : wageAbsencePrepare[family](reference, entry).scopes;
        const b = estimatePdfComparison(reference, accepted(reference, ...scopes));
        assert.equal(b.status, 'calculated');
        assert.deepEqual(p.result.simplified, b.result.simplified);
        assert.deepEqual(p.result.detailed.calculation, b.result.detailed.calculation);
    });

test('phase 267 modern floor scope includes absence evidence and rejects wrong career total', () => {
    const l = wageAbsenceCareer(2024),
        r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2024));
    assert.ok(c);
    assert.ok(
        c.scopes
            .find((s) => s.rule === 'distinct-wage-ordinary-floor')
            .sources.some((s) => s.table === 'earnings' && s.serial === 990),
    );
    l.serviceStatements[0].days++;
    const wrong = get(l);
    assert.equal(composedOverlappingWagePreparation(wrong, year(wrong, 2024)), undefined);
});

for (const family of ['efo', 'mixed'])
    for (const [y, kind] of [
        [2010, null],
        [2012, 'unknown'],
        [2018, 'leave'],
        [2020, null],
        [2024, 'sickness'],
    ])
        test(`phase 268 ${family} distinct wages ${y} ${kind}`, () => {
            const l = phase268Career(y, kind, family),
                r = get(l),
                entry = year(r, y),
                c = phase268Prepare[family](r, entry);
            assert.ok(c, JSON.stringify(entry.issues));
            const expected = days(`${y}-01-01`, `${y}-12-31`) - (kind ? 10 : 0);
            assert.equal(c.trace.salary, 3900000);
            assert.equal(c.row.days, expected);
            assert.equal(c.trace.wageOverlapDays, 92);
            assert.equal(
                c.row.regular,
                3900000 + l.earnings.find((e) => e.serial === 995).contributionBase + (family === 'mixed' ? 710000 : 0),
            );
            assert.equal(c.trace.monetaryCells.length, entry.sources.length * monetaryFields.length);
            if (y <= 2012) assert.equal(c.row.capDays, expected);
            assert.equal(
                c.scopes.some((s) => s.rule === wageAbsenceRule),
                !!kind,
            );
            assert.ok(c.scopes.some((s) => s.rule === 'distinct-overlapping-wage-payments'));
            assert.equal(
                c.scopes.some((s) => s.rule === unknownRule),
                kind === 'unknown',
            );
            for (const scope of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                    'unavailable',
                    scope.rule,
                );
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.deepEqual(year(p, y).row, c.row);
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            assert.equal(p.input.serviceDays, r.recognisedDays);
            assert.equal(p.assumptions.includes('confirmed-distinct-wage-exact-absences'), !!kind);
            assert.equal(p.assumptions.includes('confirmed-unidentified-non-earning-absence'), kind === 'unknown');
            assert.equal(estimatePdfComparison(r, a).status, 'calculated');
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a));
        });

for (const family of ['efo', 'mixed'])
    for (const [name, mutate] of [
        [
            'extra entirely within leave',
            (l) =>
                Object.assign(
                    l.earnings.find((e) => e.serial === 986),
                    { start: '2012-10-01', end: '2012-10-10' },
                ),
        ],
        [
            'EFO crosses leave',
            (l) =>
                Object.assign(
                    l.earnings.find((e) => e.serial === 995),
                    { start: '2012-10-01', end: '2012-10-02' },
                ),
        ],
        [
            'identical same-window anchor',
            (l) =>
                Object.assign(
                    l.earnings.find((e) => e.serial === 986),
                    {
                        start: '2012-01-01',
                        end: '2012-12-31',
                        regular: l.earnings.find((e) => e.start === '2012-01-01').regular,
                    },
                ),
        ],
        ['low anchor', (l) => (l.earnings.find((e) => e.start === '2012-01-01').regular = 100)],
        ['duplicate source', (l) => (l.earnings.find((e) => e.serial === 995).serial = 986)],
        [
            'unreconciled service',
            (l) => {
                l.insurance.find((i) => i.start === '2012-01-01').recognisedDays--;
                resetComposedService(l);
            },
        ],
    ])
        test(`phase 268 ${family} rejects ${name}`, () => {
            const l = phase268Career(2012, 'leave', family);
            mutate(l);
            const r = get(l);
            assert.equal(phase268Prepare[family](r, year(r, 2012)), undefined);
        });

for (const family of ['efo', 'mixed'])
    test(`phase 268 ${family} matches equivalent aggregate wage without absences`, () => {
        const l = phase268Career(2018, null, family),
            r = get(l),
            c = phase268Prepare[family](r, year(r, 2018));
        assert.ok(c);
        const p = estimatePdfComparison(r, accepted(r, ...c.scopes));
        assert.equal(p.status, 'calculated');
        l.earnings = l.earnings.filter((e) => ![985, 986].includes(e.serial));
        l.earnings.find((e) => e.start === '2018-01-01').regular = 3900000;
        const q = get(l),
            d = phase268Prepare[family](q, year(q, 2018));
        assert.ok(d);
        assert.deepEqual(c.row, d.row);
        const v = estimatePdfComparison(q, accepted(q, ...d.scopes));
        assert.equal(v.status, 'calculated');
        assert.deepEqual(p.result.simplified, v.result.simplified);
        assert.deepEqual(p.result.detailed.calculation, v.result.detailed.calculation);
    });

for (const family of ['efo', 'mixed'])
    test(`phase 268 ${family} reduced cap at exact boundary`, () => {
        const l = phase268Career(2012, 'leave', family),
            w = l.earnings.find((e) => e.start === '2012-01-01'),
            cap = 356 * 21700;
        w.regular = cap - 300000 - (family === 'mixed' ? 1100000 : 0);
        let r = get(l),
            c = phase268Prepare[family](r, year(r, 2012));
        assert.ok(c);
        assert.equal(c.row.capDays, 356);
        assert.equal(netEarnings(c.row).ceiling, cap);
        w.regular++;
        r = get(l);
        assert.equal(phase268Prepare[family](r, year(r, 2012)), undefined);
    });

for (const y of [2006, 2007, 2008, 2009])
    test(`phase 268 historical mixed distinct wages without EFO ${y}`, () => {
        const l = distinctWageCareer(y),
            e = historicalMixedCareer(y, ['contractor', 'ekho']).earnings.filter((e) => e.category !== 'employee');
        l.earnings.push(...e);
        const r = get(l),
            c = composedMixedRegimePreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        assert.equal(c.trace.salary, 3900000);
        assert.equal(c.row.regular, 4150000 + (y <= 2007 ? 500000 : 610000));
        assert.equal(c.row.capDays, days(`${y}-01-01`, `${y}-12-31`));
        assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
    });

for (const family of ['efo', 'mixed'])
    test(`phase 268 ${family} UI discloses and accepts distinct wage and absence scopes`, async () => {
        const r = get(phase268Career(2012, 'unknown', family)),
            view = await renderPreview(r),
            label = family === 'efo' ? '2012: EFO feltételes számítása' : '2012: vegyes keresetek feltételes számítása',
            action = previewFind(view, (n) => n.tag === 'button' && n.textContent === label);
        assert.ok(action);
        assert.match(previewText(view), /külön kifizetésnek tekintjük, nem helyesbítésnek/);
        assert.match(previewText(view), /a további munkabérsorok nem fedhetik ezeket a napokat/);
        assert.match(previewText(view), /a távollét jogcíme nem igazolt/);
        const previous = globalThis.document;
        globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
        try {
            action.click();
            assert.match(previewText(view.replacement), /10 nap nem azonosított távollét/);
            assert.match(previewText(view.replacement), /Feltételes számítás: 2012/);
        } finally {
            if (previous === undefined) delete globalThis.document;
            else globalThis.document = previous;
        }
    });

test('phase 268 mixed overlap with distinct wages still reconciles unique service', () => {
    const l = overlappingMixedCareer(2021);
    l.earnings.push(
        wage(2021, {
            serial: 985,
            start: '2021-03-01',
            end: '2021-04-30',
            regular: 200000,
            paidPensionContribution: 20000,
        }),
    );
    const r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2021));
    assert.ok(c, JSON.stringify(year(r, 2021).issues));
    assert.equal(c.trace.salary, 2000000);
    assert.equal(c.row.days, 244);
    assert.equal(c.trace.overlapDays, 62);
    assert.equal(c.trace.wageOverlapDays, 61);
    assert.equal(prepareSimplifiedPdf(r, accepted(r, ...c.scopes)).status, 'prepared');
});

for (const family of ['efo', 'mixed'])
    test(`phase 268 ${family} independent EFO days do not enlarge reduced historical ceiling`, () => {
        const l = phase268Career(2012, 'leave', family),
            w = l.earnings.find((e) => e.start === '2012-01-01'),
            i = l.insurance.find((e) => e.start === w.start),
            e = l.earnings.find((e) => e.serial === 995);
        w.end = '2012-11-30';
        i.end = w.end;
        i.recognisedDays = days(i.start, i.end) - 10;
        Object.assign(e, { start: '2012-12-01', end: '2012-12-02' });
        l.insurance.push(insurance(e, { category: 'casual-employment', casualEmploymentEvidence: true }));
        resetComposedService(l);
        const capDays = 325,
            cap = capDays * 21700;
        w.regular = cap - 300000 - (family === 'mixed' ? 1100000 : 0);
        let r = get(l),
            c = phase268Prepare[family](r, year(r, 2012));
        assert.ok(c, JSON.stringify(year(r, 2012).issues));
        assert.equal(c.row.days, 327);
        assert.equal(c.row.capDays, capDays);
        assert.equal(netEarnings(c.row).ceiling, cap);
        const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
        w.regular++;
        r = get(l);
        assert.equal(phase268Prepare[family](r, year(r, 2012)), undefined);
    });

test('phase 268 mixed exact absences do not relax cross-category insurance overlap guard', () => {
    const l = phase268Career(2012, 'leave', 'mixed'),
        m = l.earnings.find((e) => e.serial === 996);
    m.contributionBase = 200000;
    m.paidPensionContribution = 20000;
    l.insurance.push(insurance(m, { category: 'contractor' }));
    resetEkhoUniqueService(l);
    const r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2012)), undefined);
});

// 2024 minimum wage is higher than 3.6m; use 2021 for the modern test.
for (const family of ['ordinary', 'mandate', 'ekho', 'efo', 'mixed'])
    for (const y of [2012, 2018, 2021])
        test(`phase 269 ${family} same-window group ${y}`, () => {
            const l = sameWindowCareer(y, family),
                r = get(l),
                entry = year(r, y),
                c = phase269Prepare[family](r, entry);
            assert.ok(c, JSON.stringify(entry.issues));
            assert.equal(c.trace.sameWindowGroups, 1);
            assert.equal(c.trace.salary ?? c.trace.regular, 3800001);
            assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`));
            assert.equal(c.trace.monetaryCells.length, entry.sources.length * monetaryFields.length);
            const group = c.scopes.find((s) => s.rule === sameWindowRule);
            assert.ok(group);
            assert.equal(group.sources.length, 3);
            assert.ok(group.sources.some((s) => s.serial === 986));
            assert.ok(!group.sources.some((s) => s.serial === 985 && s.table === 'earnings'));
            for (const scope of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                    'unavailable',
                    scope.rule,
                );
            const a = accepted(r, ...c.scopes),
                p = estimatePdfComparison(r, a);
            assert.equal(p.status, 'calculated');
            const prepared = prepareSimplifiedPdf(r, a);
            assert.ok(prepared.assumptions.includes('confirmed-distinct-wage-same-window'));
            assert.equal(prepared.input.serviceDays, prepared.input.amountServiceDays);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a));
            if (y >= 2020)
                assert.ok(
                    c.scopes
                        .find((s) => s.rule.endsWith('ordinary-floor'))
                        .sources.some((s) => s.serial === 986 && s.table === 'earnings'),
                );
            // Independent reference: explicitly supplied single anchor with the known
            // same-window total, not a synthetic production source row.
            const q = structuredClone(l);
            q.earnings = q.earnings.filter((e) => e.serial !== 986);
            q.earnings.find((e) => e.start === `${y}-01-01`).regular = 3600001;
            const ref = get(q),
                d = phase269Prepare[family](ref, year(ref, y));
            assert.ok(d);
            assert.deepEqual(c.row, d.row);
            const result = estimatePdfComparison(ref, accepted(ref, ...d.scopes));
            assert.equal(result.status, 'calculated');
            assert.deepEqual(p.result.simplified, result.result.simplified);
            assert.deepEqual(p.result.detailed.calculation, result.result.detailed.calculation);
        });

test('phase 269 same-window 2003 group retains its separate evidence scope', () => {
    const r = get(overlapWageCareer(2003)),
        c = composedOverlappingWagePreparation(r, year(r, 2003));
    assert.ok(c);
    assert.equal(c.trace.sameWindowGroups, 1);
    assert.equal(c.trace.overlapDays, 181);
    assert.ok(c.scopes.some((s) => s.rule === 'distinct-wage-same-window'));
    assert.equal(
        prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s.rule !== 'distinct-wage-same-window'))).status,
        'unavailable',
    );
});

test('phase 269 same-window group minimum is a monetary threshold and excludes narrower extras', () => {
    const l = sameWindowCareer(2018),
        w = l.earnings.find((e) => e.start === '2018-01-01'),
        b = l.earnings.find((e) => e.serial === 986),
        minimum = 138000 * 12;
    w.regular = 800000;
    b.regular = minimum - w.regular - 1;
    let r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2018)), undefined);
    b.regular++;
    r = get(l);
    assert.ok(composedOverlappingWagePreparation(r, year(r, 2018)));
});

test('phase 269 same-window group order does not change calculation', () => {
    const l = sameWindowCareer(2018),
        r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2018));
    assert.ok(c);
    l.earnings.reverse();
    const q = get(l),
        d = composedOverlappingWagePreparation(q, year(q, 2018));
    assert.ok(d);
    assert.deepEqual(c.row, d.row);
});

test('phase 269 historical same-window group cap is shared by the matched interval', () => {
    const l = overlapWageCareer(2003),
        a = l.earnings.find((e) => e.serial === 80),
        b = l.earnings.find((e) => e.serial === 82),
        other = l.earnings.find((e) => e.serial === 81);
    const limit = mixedDailyCeiling(2003) * 181;
    other.regular = 600000;
    a.regular = Math.floor(limit / 2) - 1;
    b.regular = limit - a.regular;
    let r = get(l);
    assert.ok(composedOverlappingWagePreparation(r, year(r, 2003)));
    b.regular++;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2003)), undefined);
});

for (const [name, mutate] of [
    [
        'identical amounts',
        (l) =>
            (l.earnings.find((e) => e.serial === 986).regular = l.earnings.find(
                (e) => e.start === '2018-01-01',
            ).regular),
    ],
    ['missing contribution', (l) => (l.earnings.find((e) => e.serial === 986).paidPensionContribution = null)],
    [
        'duplicate reference',
        (l) =>
            (l.earnings.find((e) => e.serial === 986).serial = l.earnings.find((e) => e.start === '2018-01-01').serial),
    ],
    ['negative bonus', (l) => (l.earnings.find((e) => e.serial === 986).bonus = -1)],
    [
        'partial recognition',
        (l) => {
            l.insurance.find((e) => e.start === '2018-01-01').recognisedDays--;
            resetComposedService(l);
        },
    ],
])
    test(`phase 269 rejects ${name}`, () => {
        const l = sameWindowCareer(2018);
        mutate(l);
        const r = get(l);
        assert.equal(composedOverlappingWagePreparation(r, year(r, 2018)), undefined);
    });

test('phase 269 same-window offer discloses group minimum and accepts separate scope', async () => {
    const r = get(sameWindowCareer(2018)),
        view = await renderPreview(r),
        button = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2018: átfedő munkabérek – külön kifizetések',
        );
    assert.ok(button);
    assert.match(previewText(view), /A minimálbért az összegükhöz mérjük/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        button.click();
        assert.match(previewText(view.replacement), /Feltételes számítás: 2018/);
        assert.match(previewText(view.replacement), /A minimálbért az összegükhöz mérjük/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 270: a separately confirmed, money-only additional wage payment
// may span exact reconciled absences of its unique ordinary owner.
const wageEnvelopeRule = 'distinct-wage-absence-envelope';

function wageEnvelopeCareer(y, kind, family) {
    const l = ['efo', 'mixed'].includes(family) ? phase268Career(y, kind, family) : wageAbsenceCareer(y, kind, family);
    Object.assign(
        l.earnings.find((w) => w.serial === 986),
        { start: `${y}-09-20`, end: `${y}-10-10` },
    );
    return l;
}

for (const family of ['ordinary', 'mandate', 'ekho', 'efo', 'mixed'])
    for (const [y, kind] of [
        [2012, 'unknown'],
        [2018, 'leave'],
        [2024, 'sickness'],
    ])
        test(`phase 270 ${family} ${y} ${kind} payment envelope`, () => {
            const l = wageEnvelopeCareer(y, kind, family),
                r = get(l),
                entry = year(r, y),
                prepare = phase270Prepare[family],
                c = prepare(r, entry);
            assert.ok(c, JSON.stringify(entry.issues));
            const reference = get(
                    ['efo', 'mixed'].includes(family)
                        ? phase268Career(y, kind, family)
                        : wageAbsenceCareer(y, kind, family),
                ),
                d = prepare(reference, year(reference, y));
            assert.ok(d);
            assert.deepEqual(c.row, d.row);
            assert.equal(c.trace.wageAbsences.spanningPayments, 1);
            assert.equal(c.trace.monetaryCells.length, entry.sources.length * monetaryFields.length);
            assert.equal(
                c.trace.monetaryCells.find((x) => x.source.serial === 986 && x.source.field === 'regular').value,
                100000,
            );
            const scope = c.scopes.find((s) => s.rule === wageEnvelopeRule);
            assert.ok(scope);
            for (const serial of [986, 990])
                assert.ok(scope.sources.some((s) => s.table === 'earnings' && s.serial === serial));
            assert.ok(scope.sources.some((s) => s.table === 'insurance'));
            for (const s of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((t) => t !== s))), y).status,
                    'unavailable',
                    s.rule,
                );
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.deepEqual(year(p, y).row, c.row);
            assert.ok(p.assumptions.includes('confirmed-distinct-wage-absence-envelope'));
            assert.equal(p.input.serviceDays, r.recognisedDays);
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            const v = estimatePdfComparison(r, a),
                w = estimatePdfComparison(reference, accepted(reference, ...d.scopes));
            assert.equal(v.status, 'calculated');
            assert.equal(w.status, 'calculated');
            assert.deepEqual(v.result.simplified, w.result.simplified);
            assert.deepEqual(v.result.detailed.calculation, w.result.detailed.calculation);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a));
        });

test('phase 270 reduced paid-window cap is a conservative screen, not an allocation', () => {
    const l = wageEnvelopeCareer(2012, 'leave', 'ordinary'),
        w = l.earnings.find((e) => e.serial === 986);
    // September 20–30: eleven paid days; October 1–10: ten leave days.
    w.regular = 11 * 21700;
    let r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.days, 356);
    assert.equal(c.trace.annualLimit, 356 * 21700);
    w.regular++;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
});

test('phase 270 multiple reconciled absence intersections do not supply paid days', () => {
    const l = wageEnvelopeCareer(2012, 'leave', 'ordinary'),
        w = l.earnings.find((e) => e.serial === 986);
    l.earnings.push(
        wage(2012, {
            serial: 994,
            category: 'unpaid',
            sicknessBenefit: true,
            start: '2012-09-20',
            end: '2012-09-29',
            regular: null,
            unpaidDays: 10,
        }),
    );
    w.regular = 21700;
    let r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.days, 346);
    assert.deepEqual(c.trace.wageAbsences, { leaveDays: 10, sicknessDays: 10, spanningPayments: 1 });
    w.regular++;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
    w.regular = 1;
    w.start = '2012-10-01';
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
});

test('phase 270 extra crossing absence and adjacent owners remains unresolved', () => {
    const l = wageEnvelopeCareer(2012, 'leave', 'ordinary'),
        w = l.earnings.find((e) => e.start === '2012-01-01'),
        i = l.insurance.find((e) => e.start === w.start);
    Object.assign(w, { end: '2012-09-30', regular: 2700000 });
    Object.assign(i, { end: w.end, recognisedDays: 274 });
    const second = wage(2012, { serial: 993, start: '2012-10-01', regular: 900000, paidPensionContribution: 90000 });
    l.earnings.push(second);
    l.insurance.push(insurance(second, { recognisedDays: 82 }));
    resetComposedService(l);
    const r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
});

test('phase 270 exact-window group with absence now requires both phase 276 scopes', () => {
    const l = wageEnvelopeCareer(2018, 'leave', 'ordinary');
    Object.assign(
        l.earnings.find((e) => e.serial === 986),
        { start: '2018-01-01', end: '2018-12-31' },
    );
    const r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2018));
    assert.ok(c);
    assert.equal(c.row.days, 355);
    assert.equal(c.row.regular, 3900000);
    for (const rule of [sameWindowRule, wageAbsenceRule]) {
        assert.ok(c.scopes.some((s) => s.rule === rule));
        assert.equal(
            year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s.rule !== rule))), 2018).status,
            'unavailable',
        );
    }
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

for (const family of ['ordinary', 'mandate', 'ekho', 'efo', 'mixed'])
    test(`phase 270 ${family} UI discloses envelope scope before and after acceptance`, async () => {
        const r = get(wageEnvelopeCareer(2012, 'leave', family)),
            view = await renderPreview(r);
        const label = {
            ordinary: 'átfedő munkabérek – külön kifizetések',
            mandate: 'megbízás feltételes számítása',
            ekho: 'EKHO feltételes számítása',
            efo: 'EFO feltételes számítása',
            mixed: 'vegyes keresetek feltételes számítása',
        }[family];
        const action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent.startsWith('2012: ') && n.textContent.includes(label),
        );
        assert.ok(action, previewText(view));
        assert.match(previewText(view), /közlési időszaka nem igazolja a kereset napjait/);
        const previous = globalThis.document;
        globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
        try {
            action.click();
            assert.match(previewText(view.replacement), /Feltételes számítás: 2012/);
            assert.match(previewText(view.replacement), /közlési időszaka nem igazolja a kereset napjait/);
        } finally {
            if (previous === undefined) delete globalThis.document;
            else globalThis.document = previous;
        }
    });

// Phase 271: valid-looking low-pay legacy inputs cannot bypass the monetary
// minimum, and malformed source identity/workdays cannot bypass the ledger.
for (const [y, fixture] of [
    [2002, () => overlapWageCareer(2002)],
    [2003, () => overlapWageCareer(2003)],
    [2019, nested2019Career],
])
    for (const variant of ['duplicate source', 'negative workdays'])
        test(`phase 271 retired wage guard ${y}: ${variant}`, () => {
            const l = fixture();
            if (variant === 'duplicate source') l.earnings.at(-1).serial = l.earnings.at(-3).serial;
            else l.insurance.find((e) => e.serial === 80).tenHourWorkdays = -1;
            const r = get(l);
            assert.equal(composedOverlappingWagePreparation(r, year(r, y)), undefined);
            assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).overlappingWageScenarioAvailable, false);
            assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        });

for (const y of [2002, 2003])
    test(`phase 271 legacy low wage cannot establish full amount-service ${y}`, () => {
        const l = overlapWageCareer(y);
        l.earnings.find((e) => e.serial === 80).regular = 1;
        l.earnings.find((e) => e.serial === 82).regular = 100000;
        const r = get(l);
        assert.equal(composedOverlappingWagePreparation(r, year(r, y)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
    });

// Freeze the common domain of the pre-retirement 432-case synthetic audit.
// A same-window group above its shared window limit stays unresolved even
// when each original report and the annual sum separately fit their limits.
test('phase 271 sampled legacy compatibility and conservative exclusions', () => {
    const common = {
        2002: { 500000: [1, 100000, 300000], 900000: [1, 100000, 300000] },
        2003: {
            1: [300000, 900000],
            100000: [300000, 900000],
            500000: [1, 100000, 300000, 900000],
            900000: [1, 100000, 300000],
            1800000: [1, 100000],
        },
        2019: {
            900000: [1, 100000, 300000, 900000],
            1800000: [1, 100000, 300000, 900000],
            2500000: [1, 100000, 300000, 900000],
        },
    };
    let matched = 0,
        blocked = 0;
    for (const [y, fixture] of [
        [2002, () => overlapWageCareer(2002)],
        [2003, () => overlapWageCareer(2003)],
        [2019, nested2019Career],
    ]) {
        for (const first of [1, 100000, 500000, 900000, 1800000, 2500000])
            for (const extra of [1, 100000, 300000, 900000])
                for (const variant of [
                    'normal',
                    'duplicate-ref',
                    'negative-workdays',
                    'duplicate-amount',
                    'missing-contribution',
                    'bonus',
                    'negative-bonus',
                ]) {
                    const l = fixture(),
                        a = l.earnings.find((e) => e.serial === 80),
                        b = l.earnings.find((e) => e.serial === 82);
                    a.regular = first;
                    b.regular = extra;
                    if (variant === 'duplicate-ref') b.serial = a.serial;
                    if (variant === 'negative-workdays') l.insurance.find((e) => e.serial === 80).tenHourWorkdays = -1;
                    if (variant === 'duplicate-amount')
                        Object.assign(b, { start: a.start, end: a.end, regular: a.regular });
                    if (variant === 'missing-contribution') b.paidPensionContribution = null;
                    if (variant === 'bonus') b.bonus = 1;
                    if (variant === 'negative-bonus') b.bonus = -1;
                    const r = get(l),
                        entry = year(r, y),
                        c = composedOverlappingWagePreparation(r, entry),
                        expected = ['normal', 'bonus'].includes(variant) && common[y][first]?.includes(extra);
                    if (expected) {
                        assert.ok(c);
                        assert.deepEqual(c.row, {
                            year: y,
                            regular: first + extra + (y === 2019 ? 2400000 : 1100000),
                            bonus: variant === 'bonus' ? 1 : 0,
                            exempt: 0,
                            days: 365,
                        });
                        assert.equal(c.trace.monetaryCells.length, 21);
                        matched++;
                    } else {
                        assert.equal(c, undefined, `${y}/${first}/${extra}/${variant}`);
                        blocked++;
                    }
                }
    }
    assert.equal(matched, 62);
    assert.equal(blocked, 442);
});

test('phase 271 legacy-only 2003 same-window group excess stays unresolved', () => {
    for (const extra of [300000, 900000]) {
        const l = overlapWageCareer(2003),
            a = l.earnings.find((e) => e.serial === 80),
            b = l.earnings.find((e) => e.serial === 82);
        a.regular = 1800000;
        b.regular = extra;
        const limit = mixedDailyCeiling(2003);
        assert.ok(a.regular <= 181 * limit && b.regular <= 181 * limit);
        assert.ok(a.regular + b.regular > 181 * limit);
        assert.ok(a.regular + b.regular + 1100000 <= 365 * limit);
        const r = get(l);
        assert.equal(composedOverlappingWagePreparation(r, year(r, 2003)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [2003]), 2003).status, 'unavailable');
    }
});
