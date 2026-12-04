import { composedOverlappingWagePreparation } from '../dist/pdf/overlapping-wage-composition.js';
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { composedEfoPreparation } from '../dist/pdf/efo-composition.js';
import { efoIntervalBaseCandidates } from '../dist/pdf/casual-employment-reference.js';
import { ordinaryAbsenceScope } from '../dist/pdf/ordinary-absence.js';
import { monetaryFields } from '../dist/pdf/preparation-contracts.js';
import { sourceRecordsForYear } from '../dist/pdf/source-records.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import { dailyCeiling as mixedDailyCeiling } from '../dist/historical.js';
import {
    PreviewElement,
    acceptMixed2011,
    accepted,
    cappedEkhoCareer,
    career,
    concurrentMandateCareer,
    crossOwnerRule,
    crossOwnerWageCareer,
    days,
    ekhoCareer,
    ekhoLeaveCareer,
    get,
    historicalMixedCareer,
    insurance,
    mixedEkho2011Career,
    mixedRegimeCareer,
    otherWorkCareer,
    otherWorkRule,
    partitionRule,
    partitionWageCareer,
    phase268Career,
    phase269Prepare,
    phase270Prepare,
    previewFind,
    previewText,
    renderPreview,
    resetComposedService,
    sameWindowAbsenceCareer,
    sameWindowRule,
    specialCrossRule,
    specialEnvelopeRule,
    unknownRule,
    wage,
    wageAbsenceCareer,
    wageAbsenceRule,
    withheld,
    year,
} from './pdf-estimate-fixtures.mjs';
import {
    assertRetiredEkhoAcceptance,
    auditComparable,
    ekhoAcceptance,
    frozenMandateObservation,
    mandateAcceptance,
} from './pdf-estimate-retirement-fixtures.mjs';

// Phase 273: overlap of payment-only mandate envelopes does not add days.
for (const y of [1997, 1998, 2006])
    test(`phase 273 legacy overlapping mandate equivalence ${y}`, () => {
        const l = concurrentMandateCareer(y);
        if (y === 2006) l.earnings.find((w) => w.start === '2006-01-01').regular = 900000;
        const r = get(l),
            { old, next } = auditComparable(
                r,
                y,
                'concurrent-mandate',
                frozenMandateObservation,
                composedMandatePreparation,
            );
        assert.equal(old.trace.mandateBase, next.trace.mandateBase);
        assert.equal(next.trace.overlappingMandatePayments, 2);
        const scope = next.scopes.find((s) => s.rule === 'distinct-overlapping-mandate-payments');
        assert.ok(scope);
        assert.equal(scope.sources.filter((s) => s.table === 'insurance').length, 1);
        assert.equal(scope.sources.filter((s) => s.table === 'earnings').length, 2);
        assert.equal(
            year(prepareSimplifiedPdf(r, accepted(r, ...next.scopes.filter((s) => s !== scope))), y).status,
            'unavailable',
        );
    });

for (const y of [2006, 2012, 2018, 2020, 2021, 2026])
    test(`phase 273 mixed overlap ${y}`, () => {
        const l = mixedRegimeCareer(y, ['contractor', 'ekho']),
            m = l.earnings.find((e) => e.category === 'contractor');
        // Use smaller historical wage/EKHO bases to fit both the historical annual and window screens.
        if (y === 2006 || y === 2012) {
            l.earnings.find((e) => e.category === 'employee' && e.start === `${y}-01-01`).regular = 1800000;
            const e = l.earnings.find((e) => e.category === 'ekho');
            e.contributionBase = 400000;
            e.paidPensionContribution = y === 2006 ? 16000 : 15600;
        }
        l.earnings.push({
            ...m,
            serial: 98,
            start: `${y}-03-05`,
            end: `${y}-03-20`,
            contributionBase: 100000,
            paidPensionContribution: 10000,
        });
        const r = get(l),
            c = composedMixedRegimePreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        assert.equal(c.trace.overlappingMandatePayments, 2);
        assert.equal(c.trace.mandateBase, 350000);
        const scope = c.scopes.find((s) => s.rule === 'distinct-overlapping-mandate-payments');
        assert.ok(scope);
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
        assert.ok(p.assumptions.includes('confirmed-distinct-overlapping-mandate-payments'));
        assert.equal(
            year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
            'unavailable',
        );
        assert.equal(estimatePdfComparison(r, a).status, 'calculated');
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, a), /scenario not (representable|independently verified)/);
        if (y === 2020) assert.equal(c.trace.oldLawBase, 350000);
    });

for (const [name, mutate] of [
    [
        'same window duplicate base',
        (l, m, n) => {
            n.start = m.start;
            n.end = m.end;
            n.contributionBase = m.contributionBase;
        },
    ],
    [
        'duplicate reference',
        (l, m, n) => {
            n.serial = m.serial;
        },
    ],
    [
        'uncovered',
        (l, m, n) => {
            n.end = '2026-03-20';
        },
    ],
    [
        'separate insurance',
        (l, m, _n) => {
            l.insurance.push(insurance(m, { category: 'contractor' }));
        },
    ],
    [
        'crossing 2020 transition',
        (l, m, n) => {
            m.start = '2020-06-20';
            m.end = '2020-06-30';
            n.start = '2020-06-25';
            n.end = '2020-07-03';
        },
    ],
])
    test(`phase 273 mixed overlap rejects ${name}`, () => {
        const l = mixedRegimeCareer(2020, ['contractor', 'ekho']),
            m = l.earnings.find((e) => e.category === 'contractor'),
            n = { ...m, serial: 98, start: '2020-03-05', end: '2020-03-20', contributionBase: 100000 };
        l.earnings.push(n);
        mutate(l, m, n);
        const r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, 2020)), undefined);
    });

test('phase 273 overlap offer discloses distinct payment assumption before and after acceptance', async () => {
    const l = concurrentMandateCareer(1998),
        r = get(l),
        view = await renderPreview(r);
    assert.match(previewText(view), /Az átfedő megbízási időszakokra közölt alapokat külön kifizetésnek tekintjük/);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '1998: megbízás feltételes számítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(
            previewText(view.replacement),
            /Az átfedő megbízási időszakokra közölt alapokat külön kifizetésnek tekintjük/,
        );
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('phase 273 historical annual cap remains binding across overlapping payment windows', () => {
    const l = concurrentMandateCareer(1998),
        w = l.earnings.find((e) => e.start === '1998-01-01');
    w.regular = 4290 * 365 - 150000;
    let r = get(l),
        c = composedMandatePreparation(r, year(r, 1998));
    assert.ok(c);
    assert.equal(c.row.regular, 4290 * 365);
    assert.equal(c.row.capDays, 365);
    w.regular++;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 1998)), undefined);
});

test('phase 273 reporting-window excess needs its own scope alongside distinct overlaps', () => {
    const l = concurrentMandateCareer(1998),
        m = l.earnings.at(-1);
    Object.assign(m, { start: '1998-03-01', end: '1998-03-01' });
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 1998));
    assert.ok(c);
    assert.equal(c.trace.mandateWindowExcesses[0].windowReference, 4290);
    for (const rule of ['distinct-overlapping-mandate-payments', 'mandate-reporting-window-ceiling']) {
        assert.ok(c.scopes.some((s) => s.rule === rule));
        assert.equal(
            year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s.rule !== rule))), 1998).status,
            'unavailable',
        );
    }
    assert.equal(prepareSimplifiedPdf(r, accepted(r, ...c.scopes)).status, 'prepared');
});

test('phase 273 three distinct nested mandate envelopes have one unique scope per source', () => {
    const l = concurrentMandateCareer(1998),
        m = l.earnings.at(-1);
    l.earnings.push({
        ...m,
        serial: 98,
        start: '1998-03-15',
        end: '1998-03-20',
        contributionBase: 20000,
        paidPensionContribution: 1400,
    });
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 1998));
    assert.ok(c);
    assert.equal(c.trace.overlappingMandatePayments, 3);
    assert.equal(c.trace.mandateBase, 170000);
    assert.equal(c.row.days, 365);
    const scope = c.scopes.find((s) => s.rule === 'distinct-overlapping-mandate-payments');
    assert.equal(scope.sources.length, 4);
    const a = estimatePdfComparison(r, accepted(r, ...c.scopes));
    assert.equal(a.status, 'calculated');
    l.earnings.reverse();
    const reversed = get(l),
        d = composedMandatePreparation(reversed, year(reversed, 1998));
    assert.ok(d);
    assert.deepEqual(estimatePdfComparison(reversed, accepted(reversed, ...d.scopes)).result, a.result);
});

for (const family of ['mandate', 'mixed'])
    test(`phase 273 ${family} overlapping payments need separate absence scope`, () => {
        const l =
                family === 'mandate'
                    ? wageAbsenceCareer(2018, 'leave', 'mandate')
                    : phase268Career(2018, 'leave', 'mixed'),
            prepare = family === 'mandate' ? composedMandatePreparation : composedMixedRegimePreparation;
        const m = l.earnings.find((e) => e.category === 'contractor'),
            n = { ...m, serial: 998, start: '2018-06-15', end: '2018-07-10', contributionBase: 20000 };
        l.earnings.push(n);
        let r = get(l),
            c = prepare(r, year(r, 2018));
        assert.ok(c);
        assert.equal(c.row.days, 355);
        assert.equal(c.trace.overlappingMandatePayments, 2);
        n.end = '2018-10-05';
        r = get(l);
        c = prepare(r, year(r, 2018));
        assert.ok(c);
        assert.equal(c.row.days, 355);
        assert.ok(c.scopes.some((s) => s.rule === 'special-payment-absence-envelope'));
        assert.equal(
            year(
                prepareSimplifiedPdf(
                    r,
                    accepted(r, ...c.scopes.filter((s) => s.rule !== 'special-payment-absence-envelope')),
                ),
                2018,
            ).status,
            'unavailable',
        );
    });

function specialEnvelopeCareer(y, kind, family) {
    const l = family === 'mixed' ? phase268Career(y, kind, family) : wageAbsenceCareer(y, kind, family);
    for (const r of l.earnings.filter(
        (r) => r.start.startsWith(`${y}-`) && ['ekho', 'contractor'].includes(r.category),
    )) {
        r.end = `${y}-10-10`;
    }
    return l;
}

for (const family of ['mandate', 'ekho', 'mixed'])
    for (const [y, kind] of [
        [2012, 'unknown'],
        [2018, 'leave'],
        [2020, 'leave'],
        [2024, 'sickness'],
    ])
        test(`phase 274 ${family} ${y} ${kind}`, () => {
            const l = specialEnvelopeCareer(y, kind, family);
            // 2020 first-half mandate cannot be attributed across July 1. Use a
            // separately reported second-half payment instead in both histories.
            if (y === 2020)
                for (const e of l.earnings.filter((e) => e.category === 'contractor')) e.start = '2020-07-01';
            const prepare = phase270Prepare[family],
                r = get(l),
                entry = year(r, y),
                c = prepare(r, entry);
            assert.ok(c, JSON.stringify(entry.issues));
            const ref = structuredClone(l);
            for (const e of ref.earnings.filter((e) => e.category === 'contractor' || e.category === 'ekho'))
                e.end = `${y}-09-30`;
            const q = get(ref),
                d = prepare(q, year(q, y));
            assert.ok(d);
            assert.deepEqual(c.row, d.row);
            assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`) - 10);
            assert.equal(c.trace.monetaryCells.length, entry.sources.length * monetaryFields.length);
            const scope = c.scopes.find((s) => s.rule === specialEnvelopeRule);
            assert.ok(scope);
            assert.ok(scope.sources.some((s) => s.table === 'insurance'));
            assert.ok(scope.sources.some((s) => s.table === 'earnings' && s.serial === 990));
            assert.equal(scope.sources.filter((s) => s.table === 'earnings').length, family === 'mixed' ? 3 : 2);
            for (const missing of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== missing))), y).status,
                    'unavailable',
                    missing.rule,
                );
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.ok(p.assumptions.includes('confirmed-special-payment-absence-envelope'));
            assert.equal(p.input.serviceDays, r.recognisedDays);
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            const v = estimatePdfComparison(r, a),
                w = estimatePdfComparison(q, accepted(q, ...d.scopes));
            assert.equal(v.status, 'calculated');
            assert.equal(w.status, 'calculated');
            assert.deepEqual(v.result.simplified, w.result.simplified);
            assert.deepEqual(v.result.detailed.calculation, w.result.detailed.calculation);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a));
        });

for (const family of ['mandate', 'ekho', 'mixed'])
    test(`phase 274 ${family} reduced window ceiling`, () => {
        const l = specialEnvelopeCareer(2012, 'leave', family),
            e = l.earnings.find((r) => r.category === (family === 'mandate' ? 'contractor' : 'ekho'));
        Object.assign(e, {
            start: '2012-09-20',
            end: '2012-10-10',
            contributionBase: 11 * 21700,
            paidPensionContribution: family === 'mandate' ? 10000 : Math.round(11 * 21700 * 0.039),
        });
        const prepare = phase270Prepare[family];
        let r = get(l),
            c = prepare(r, year(r, 2012));
        assert.ok(c);
        assert.equal(c.trace.historicalCeiling, 356 * 21700);
        e.contributionBase++;
        r = get(l);
        assert.equal(prepare(r, year(r, 2012)), undefined);
    });

for (const y of [2006, 2007, 2008])
    test(`phase 274 original EKHO fraction in reduced window ${y}`, () => {
        const l = specialEnvelopeCareer(y, 'leave', 'ekho'),
            e = l.earnings.find((r) => r.category === 'ekho');
        const limit = 11 * mixedDailyCeiling(y) * (y <= 2007 ? 2 : 1);
        Object.assign(e, {
            start: `${y}-09-20`,
            end: `${y}-10-10`,
            contributionBase: limit,
            paidPensionContribution: Math.round(limit * (y <= 2007 ? 0.04 : 0.039)),
        });
        let r = get(l);
        assert.ok(composedEkhoPreparation(r, year(r, y)));
        e.contributionBase++;
        r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, y)), undefined);
    });

for (const family of ['mandate', 'ekho', 'mixed'])
    for (const [name, mutate] of [
        [
            'absence only',
            (l, e) => {
                e.start = '2018-10-01';
            },
        ],
        [
            'wrong recognition',
            (l, _e) => {
                l.insurance.find((i) => i.start === '2018-01-01').recognisedDays--;
                resetComposedService(l);
            },
        ],
        [
            'count-only absence',
            (l, _e) => {
                l.earnings.find((a) => a.serial === 990).end = '2018-10-11';
            },
        ],
        [
            'separate special insurance',
            (l, e) => {
                l.insurance.push(insurance(e, { category: e.category, ekhoEvidence: e.ekhoEvidence }));
                resetComposedService(l);
            },
        ],
    ])
        test(`phase 274 ${family} rejects ${name}`, () => {
            const l = specialEnvelopeCareer(2018, 'leave', family),
                e = l.earnings.find((r) => r.category === (family === 'mandate' ? 'contractor' : 'ekho'));
            mutate(l, e);
            const r = get(l);
            assert.equal(phase270Prepare[family](r, year(r, 2018)), undefined);
        });

test('phase 274 2020 spanning mandate still cannot cross the contribution transition', () => {
    const r = get(specialEnvelopeCareer(2020, 'leave', 'mandate'));
    assert.equal(composedMandatePreparation(r, year(r, 2020)), undefined);
});

for (const family of ['mandate', 'ekho', 'mixed'])
    test(`phase 274 ${family} UI discloses special envelope scope`, async () => {
        const r = get(specialEnvelopeCareer(2012, 'leave', family)),
            view = await renderPreview(r),
            label = {
                mandate: 'megbízás feltételes számítása',
                ekho: 'EKHO feltételes számítása',
                mixed: 'vegyes keresetek feltételes számítása',
            }[family];
        const action = previewFind(view, (n) => n.tag === 'button' && n.textContent === `2012: ${label}`);
        assert.ok(action);
        assert.match(previewText(view), /a távolléti napokra nem feltételezünk keresetet vagy külön biztosítást/);
        const previous = globalThis.document;
        globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
        try {
            action.click();
            assert.match(
                previewText(view.replacement),
                /a távolléti napokra nem feltételezünk keresetet vagy külön biztosítást/,
            );
        } finally {
            if (previous === undefined) delete globalThis.document;
            else globalThis.document = previous;
        }
    });

for (const family of ['ekho', 'mixed'])
    test(`phase 274 ${family} grouped historical window excludes the same absence only once`, () => {
        const l = specialEnvelopeCareer(2012, 'leave', family),
            e = l.earnings.find((r) => r.category === 'ekho');
        // Two overlapping intervals: 11 paid days in the union, with a nested
        // payment that has 6 paid days. The shared window, not the sum of spans,
        // constrains their combined original base.
        Object.assign(e, {
            start: '2012-09-20',
            end: '2012-10-10',
            contributionBase: 200000,
            paidPensionContribution: 7800,
        });
        const extra = {
            ...e,
            serial: 997,
            start: '2012-09-25',
            contributionBase: 38700,
            paidPensionContribution: 1509,
        };
        l.earnings.push(extra);
        const prepare = phase270Prepare[family];
        let r = get(l),
            c = prepare(r, year(r, 2012));
        assert.ok(c);
        assert.equal(c.row.days, 356);
        extra.contributionBase++;
        r = get(l);
        assert.equal(prepare(r, year(r, 2012)), undefined);
    });

test('phase 274 shared annual cap remains binding with special absence envelope', () => {
    const l = specialEnvelopeCareer(2012, 'leave', 'mandate'),
        w = l.earnings.find((e) => e.start === '2012-01-01');
    w.regular = 356 * 21700 - 400000;
    let r = get(l),
        c = composedMandatePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.regular, 356 * 21700);
    assert.equal(c.row.capDays, 356);
    w.regular++;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2012)), undefined);
});

test('phase 274 EKHO spanning absence across adjacent owners now composes', () => {
    const l = ekhoCareer(2013),
        w = l.earnings.find((e) => e.start === '2013-01-01'),
        i = l.insurance.find((e) => e.start === w.start),
        e = l.earnings.find((r) => r.category === 'ekho');
    Object.assign(w, { end: '2013-06-30', regular: 1800000 });
    Object.assign(i, { end: w.end, recognisedDays: 181 });
    const w2 = wage(2013, { serial: 993, start: '2013-07-01', regular: 1800000, paidPensionContribution: 180000 });
    l.earnings.push(w2);
    l.insurance.push(insurance(w2, { recognisedDays: 180 }));
    l.earnings.push(
        wage(2013, {
            serial: 990,
            category: 'unpaid',
            unpaidLeave: true,
            start: '2013-07-01',
            end: '2013-07-04',
            regular: null,
            unpaidDays: 4,
        }),
    );
    resetComposedService(l);
    Object.assign(e, { start: '2013-06-01', end: '2013-09-30' });
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2013));
    assert.ok(c);
    assert.equal(c.row.days, 361);
    assert.ok(c.scopes.some((s) => s.rule === specialEnvelopeRule));
    assert.ok(c.scopes.some((s) => s.rule === specialCrossRule));
});

for (const family of ['mandate', 'ekho', 'efo', 'mixed'])
    for (const y of [2012, 2018, 2021])
        test(`phase 275 ${family} partition ${y}`, () => {
            const l = partitionWageCareer(y, family),
                r = get(l),
                entry = year(r, y),
                prepare = phase269Prepare[family],
                c = prepare(r, entry);
            assert.ok(c, JSON.stringify(entry.issues));
            assert.equal(c.trace.partitionGroups, 1);
            assert.equal(c.trace.salary, 3600000);
            assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`));
            assert.equal(c.trace.monetaryCells.length, entry.sources.length * monetaryFields.length);
            const scope = c.scopes.find((s) => s.rule === partitionRule);
            assert.ok(scope);
            assert.equal(scope.sources.length, 3);
            assert.ok(!c.scopes.some((s) => s.rule === 'distinct-overlapping-wage-payments'));
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                'unavailable',
            );
            const a = accepted(r, ...c.scopes),
                p = estimatePdfComparison(r, a);
            assert.equal(p.status, 'calculated');
            assert.ok(prepareSimplifiedPdf(r, a).assumptions.includes('confirmed-distinct-wage-partition-coverage'));
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a));
            if (y >= 2020)
                assert.ok(
                    c.scopes
                        .find((s) => s.rule.endsWith('ordinary-floor'))
                        .sources.some((s) => s.serial === 986 && s.table === 'earnings'),
                );
            // Separate synthetic reference with a single complete wage report.
            const q = structuredClone(l);
            q.earnings = q.earnings.filter((e) => e.serial !== 986);
            Object.assign(
                q.earnings.find((e) => e.start === `${y}-01-01`),
                { end: `${y}-12-31`, regular: 3600000, paidPensionContribution: 360000 },
            );
            const ref = get(q),
                d = prepare(ref, year(ref, y));
            assert.ok(d);
            assert.deepEqual(c.row, d.row);
            const result = estimatePdfComparison(ref, accepted(ref, ...d.scopes));
            assert.equal(result.status, 'calculated');
            assert.deepEqual(p.result.simplified, result.result.simplified);
            assert.deepEqual(p.result.detailed.calculation, result.result.detailed.calculation);
        });

for (const [name, mutate] of [
    [
        'one-day gap',
        (l, a, b) => {
            b.start = '2018-07-02';
        },
    ],
    [
        'one-day overlap',
        (l, a, b) => {
            b.start = '2018-06-30';
        },
    ],
    [
        'mid-month partition',
        (l, a, b) => {
            a.end = '2018-06-15';
            b.start = '2018-06-16';
        },
    ],
    [
        'missing contribution',
        (l, a, b) => {
            b.paidPensionContribution = null;
        },
    ],
    [
        'insufficient segment',
        (l, a, b) => {
            a.regular = 138000 * 6 - 1;
            b.regular = 3600000 - a.regular;
        },
    ],
    [
        'negative bonus',
        (l, a, b) => {
            b.bonus = -1;
        },
    ],
    [
        'duplicate reference',
        (l, a, b) => {
            b.serial = a.serial;
        },
    ],
    [
        'partial recognition',
        (l, _a, _b) => {
            l.insurance.find((i) => i.start === '2018-01-01').recognisedDays--;
            resetComposedService(l);
        },
    ],
    [
        'absence',
        (l, _a, _b) => {
            l.earnings.push(
                wage(2018, {
                    serial: 990,
                    category: 'unpaid',
                    unpaidLeave: true,
                    start: '2018-06-01',
                    end: '2018-06-03',
                    regular: null,
                    unpaidDays: 3,
                }),
            );
            l.insurance.find((i) => i.start === '2018-01-01').recognisedDays -= 3;
            resetComposedService(l);
        },
    ],
])
    test(`phase 275 rejects ${name}`, () => {
        const l = partitionWageCareer(2018, 'ekho');
        mutate(
            l,
            l.earnings.find((e) => e.start === '2018-01-01'),
            l.earnings.find((e) => e.serial === 986),
        );
        const r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, 2018)), undefined);
    });

test('phase 275 historical per-segment ceiling and shared annual ceiling', () => {
    const l = partitionWageCareer(2012, 'mandate'),
        a = l.earnings.find((e) => e.start === '2012-01-01'),
        b = l.earnings.find((e) => e.serial === 986),
        m = l.earnings.find((e) => e.category === 'contractor');
    a.regular = 182 * 21700;
    b.regular = 184 * 21700 - m.contributionBase;
    let r = get(l);
    assert.ok(composedMandatePreparation(r, year(r, 2012)));
    b.regular++;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2012)), undefined);
    b.regular -= 2;
    a.regular++;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2012)), undefined);
});

test('phase 275 EFO payment spanning partition boundary adds no days', () => {
    const l = partitionWageCareer(2021, 'efo'),
        e = l.earnings.find((r) => r.category === 'casual-employment');
    e.start = '2021-06-30';
    e.end = '2021-07-01';
    e.contributionBase = efoIntervalBaseCandidates(e.start, e.end).at(-1);
    e.paidPensionContribution = e.contributionBase / 10;
    const r = get(l),
        c = composedEfoPreparation(r, year(r, 2021));
    assert.ok(c);
    assert.equal(c.row.days, 365);
    assert.equal(c.trace.additionalEfoDays, undefined);
});

test('phase 275 ordinary overlapping wage path can combine partition and exact owner', () => {
    const l = partitionWageCareer(2018, 'ordinary'),
        a = l.earnings.find((e) => e.start === '2018-01-01'),
        b = l.earnings.find((e) => e.serial === 986),
        i = l.insurance.find((i) => i.start === '2018-01-01');
    a.end = '2018-03-31';
    a.regular = 900000;
    b.start = '2018-04-01';
    b.end = '2018-06-30';
    b.regular = 900000;
    i.end = b.end;
    i.recognisedDays = 181;
    const w = wage(2018, { serial: 987, start: '2018-07-01', regular: 1800000, paidPensionContribution: 180000 });
    l.earnings.push(
        w,
        wage(2018, {
            serial: 988,
            start: '2018-08-01',
            end: '2018-08-31',
            regular: 100000,
            paidPensionContribution: 10000,
        }),
    );
    l.insurance.push(insurance(w));
    resetComposedService(l);
    const r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2018));
    assert.ok(c);
    assert.equal(c.trace.partitionGroups, 1);
    assert.equal(c.row.regular, 3700000);
    assert.equal(c.row.days, 365);
    assert.equal(c.trace.overlapDays, 31);
    assert.ok(c.scopes.some((s) => s.rule === partitionRule));
    assert.ok(c.scopes.some((s) => s.rule === 'distinct-overlapping-wage-payments'));
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
    assert.equal(
        year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s.rule !== partitionRule))), 2018).status,
        'unavailable',
    );
});

test('phase 275 split wages alone retain existing ordinary baseline', () => {
    const l = partitionWageCareer(2018, 'ordinary'),
        r = get(l),
        p = prepareSimplifiedPdf(r);
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2018).row.regular, 3600000);
    assert.equal(year(p, 2018).row.days, 365);
});

test('phase 275 EKHO confirmation discloses collective coverage', async () => {
    const r = get(partitionWageCareer(2018, 'ekho')),
        view = await renderPreview(r),
        action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2018: EKHO feltételes számítása');
    assert.ok(action);
    assert.match(previewText(view), /Minden szakasz külön eléri a rá vonatkozó minimálbért/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /Minden szakasz külön eléri a rá vonatkozó minimálbért/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

for (const y of [2006, 2007, 2008, 2020, 2024])
    test(`phase 275 EKHO partition regime boundary ${y}`, () => {
        const r = get(partitionWageCareer(y, 'ekho')),
            c = composedEkhoPreparation(r, year(r, y));
        assert.ok(c);
        assert.equal(c.trace.partitionGroups, 1);
        assert.equal(c.trace.gross, y <= 2007 ? 500000 : 610000);
        assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`));
        assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
    });

test('phase 275 historical 1997 concurrent mandate partition preserves legacy result', () => {
    const l = concurrentMandateCareer(1997),
        r = get(l),
        legacy = estimatePdfComparison(r, mandateAcceptance(r, 1997));
    assert.equal(legacy.status, 'calculated');
    const w = l.earnings.find((e) => e.start === '1997-01-01');
    Object.assign(w, { end: '1997-06-30', regular: 300000, paidPensionContribution: 21000 });
    l.earnings.push(wage(1997, { serial: 986, start: '1997-07-01', regular: 300000, paidPensionContribution: 21000 }));
    const q = get(l),
        c = composedMandatePreparation(q, year(q, 1997));
    assert.ok(c);
    assert.equal(c.trace.partitionGroups, 1);
    assert.equal(c.row.days, 365);
    const result = estimatePdfComparison(q, accepted(q, ...c.scopes));
    assert.equal(result.status, 'calculated');
    assert.deepEqual(result.result.simplified, legacy.result.simplified);
    assert.deepEqual(result.result.detailed.calculation, legacy.result.detailed.calculation);
});

test('phase 275 three segments with partial exterior months and no source mutation', () => {
    const l = partitionWageCareer(2021, 'ekho'),
        a = l.earnings.find((e) => e.start === '2021-01-01'),
        b = l.earnings.find((e) => e.serial === 986),
        i = l.insurance.find((e) => e.start === a.start);
    Object.assign(a, { start: '2021-02-10', end: '2021-04-30', regular: 1000000 });
    Object.assign(b, { start: '2021-05-01', end: '2021-08-31', regular: 1200000 });
    l.earnings.push(
        wage(2021, {
            serial: 987,
            start: '2021-09-01',
            end: '2021-11-20',
            regular: 1000000,
            paidPensionContribution: 100000,
        }),
    );
    Object.assign(i, { start: a.start, end: '2021-11-20', recognisedDays: days(a.start, '2021-11-20') });
    resetComposedService(l);
    const r = get(l),
        copy = structuredClone(r),
        c = composedEkhoPreparation(r, year(r, 2021));
    assert.ok(c);
    assert.equal(c.trace.partitionGroups, 1);
    assert.equal(c.trace.salary, 3200000);
    assert.equal(c.row.days, i.recognisedDays);
    assert.deepEqual(r, copy);
    const token = accepted(r, ...c.scopes);
    l.earnings.reverse();
    const q = get(l),
        d = composedEkhoPreparation(q, year(q, 2021));
    assert.ok(d);
    assert.deepEqual(c.row, d.row);
    assert.equal(prepareSimplifiedPdf(q, token).status, 'unavailable');
    assert.equal(estimatePdfComparison(q, accepted(q, ...d.scopes)).status, 'calculated');
    l.serviceStatements[0].days++;
    const wrong = get(l);
    assert.equal(composedEkhoPreparation(wrong, year(wrong, 2021)), undefined);
});

test('phase 275 original 2011 cross-owner wage report now requires mixed composition', () => {
    const r = get(mixedEkho2011Career());
    assert.equal(composedEkhoPreparation(r, year(r, 2011)), undefined);
    assert.ok(composedMixedRegimePreparation(r, year(r, 2011)));
    assert.equal(estimatePdfComparison(r, acceptMixed2011(r)).status, 'calculated');
});

test('phase 275 mixed 2020 retains old-law mandate subtotal across partition', () => {
    const l = partitionWageCareer(2020, 'mixed'),
        r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2020));
    assert.ok(c);
    assert.equal(c.trace.oldLawBase, 100000);
    assert.equal(c.row.days, 366);
    assert.ok(c.scopes.some((s) => s.rule === 'mixed-regime-2020-timing'));
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

for (const family of ['ordinary', 'mandate', 'ekho', 'efo', 'mixed'])
    for (const [y, kind] of [
        [2012, 'unknown'],
        [2018, 'sickness'],
        [2021, 'leave'],
    ])
        test(`phase 276 ${family} ${y} ${kind} same-window group`, () => {
            const l = sameWindowAbsenceCareer(y, kind, family),
                r = get(l),
                entry = year(r, y),
                prepare = phase269Prepare[family],
                c = prepare(r, entry);
            assert.ok(c, JSON.stringify(entry.issues));
            assert.equal(c.trace.sameWindowGroups, 1);
            assert.equal(c.trace.salary ?? c.trace.regular, 3800001);
            assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`) - 10);
            assert.deepEqual(c.trace.wageAbsences, {
                leaveDays: kind === 'sickness' ? 0 : 10,
                sicknessDays: kind === 'sickness' ? 10 : 0,
            });
            assert.equal(c.trace.monetaryCells.length, entry.sources.length * monetaryFields.length);
            assert.equal(c.trace.monetaryCells.filter((x) => x.source.serial === 990).length, monetaryFields.length);
            const group = c.scopes.find((s) => s.rule === sameWindowRule);
            assert.ok(group);
            assert.ok(group.sources.some((s) => s.table === 'earnings' && s.serial === 990));
            assert.ok(c.scopes.some((s) => s.rule === wageAbsenceRule));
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
            const token = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, token);
            assert.equal(p.status, 'prepared');
            assert.deepEqual(year(p, y).row, c.row);
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            assert.equal(p.input.serviceDays, r.recognisedDays);
            assert.throws(() => privateMakFill(r, token));
            const result = estimatePdfComparison(r, token);
            assert.equal(result.status, 'calculated');
            // Equivalent single-anchor reference, preserving a narrower extra payment.
            l.earnings = l.earnings.filter((e) => e.serial !== 986);
            l.earnings.find((e) => e.start === `${y}-01-01`).regular = 3600001;
            const q = get(l),
                d = prepare(q, year(q, y));
            assert.ok(d);
            assert.deepEqual(c.row, d.row);
            const reference = estimatePdfComparison(q, accepted(q, ...d.scopes));
            assert.equal(reference.status, 'calculated');
            assert.deepEqual(result.result.simplified, reference.result.simplified);
            assert.deepEqual(result.result.detailed.calculation, reference.result.detailed.calculation);
        });

for (const [name, mutate] of [
    [
        'count-only absence',
        (l) => {
            l.earnings.find((e) => e.serial === 990).end = '2018-10-11';
        },
    ],
    [
        'recognition inconsistent',
        (l) => {
            l.insurance.find((e) => e.start === '2018-01-01').recognisedDays++;
            resetComposedService(l);
        },
    ],
    [
        'duplicate monetary amount',
        (l) => {
            l.earnings.find((e) => e.serial === 986).regular = 1800000;
        },
    ],
    [
        'duplicate reference',
        (l) => {
            l.earnings.find((e) => e.serial === 986).serial = l.earnings.find((e) => e.start === '2018-01-01').serial;
        },
    ],
    [
        'monetary absence',
        (l) => {
            l.earnings.find((e) => e.serial === 990).paidPensionContribution = 1;
        },
    ],
    [
        'overlapping absence',
        (l) => {
            l.earnings.push({ ...l.earnings.find((e) => e.serial === 990), serial: 992 });
        },
    ],
])
    test(`phase 276 rejects ${name}`, () => {
        const l = sameWindowAbsenceCareer(2018, 'leave', 'ordinary');
        mutate(l);
        const r = get(l);
        assert.equal(composedOverlappingWagePreparation(r, year(r, 2018)), undefined);
    });

test('phase 276 group reaches exact reduced historical ceiling, not the full-calendar limit', () => {
    const l = sameWindowAbsenceCareer(2012, 'leave', 'ordinary'),
        a = l.earnings.find((e) => e.start === '2012-01-01'),
        b = l.earnings.find((e) => e.serial === 986),
        cap = 356 * 21700;
    l.earnings = l.earnings.filter((e) => e.serial !== 985);
    a.regular = cap / 2 - 1;
    b.regular = cap - a.regular;
    let r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.regular, cap);
    assert.equal(c.trace.annualLimit, cap);
    b.regular++;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
});

test('phase 276 original 2013 EKHO recognition conflict requires a separate assumption', () => {
    const l = ekhoLeaveCareer(),
        r = get(l);
    assert.ok(composedEkhoPreparation(r, year(r, 2013)).scopes.some((s) => s.rule === 'recognition-preserving-leave'));
    assertRetiredEkhoAcceptance(r, 2013);
    assert.equal(estimatePdfComparison(r, ekhoAcceptance(r, 2013)).status, 'calculated');
    l.insurance.find((i) => i.start === '2013-01-01').recognisedDays -= 8;
    resetComposedService(l);
    const q = get(l),
        c = composedEkhoPreparation(q, year(q, 2013));
    assert.ok(c, JSON.stringify(year(q, 2013).issues));
    assert.equal(c.row.days, 357);
    assert.equal(c.trace.salary, 4000000);
    assert.equal(c.trace.originalBase, 1200000);
    assert.equal(estimatePdfComparison(q, accepted(q, ...c.scopes)).status, 'calculated');
});

test('phase 276 exact paid-period minimum is monetary and excludes narrower extra payments', () => {
    const l = sameWindowAbsenceCareer(2018, 'leave', 'ordinary'),
        a = l.earnings.find((e) => e.start === '2018-01-01'),
        b = l.earnings.find((e) => e.serial === 986);
    // October has 31 days; the ten exact leave days leave 21 thirtieths.
    const minimum = 11 * 138000 + 21 * 4600;
    a.regular = 800000;
    b.regular = minimum - a.regular;
    let r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2018));
    assert.ok(c);
    assert.equal(c.row.regular, minimum + 200000);
    b.regular--;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2018)), undefined);
});

test('phase 276 exact group is order-independent without mutating sources', () => {
    const l = sameWindowAbsenceCareer(2021, 'leave', 'mixed'),
        r = get(l),
        copy = structuredClone(r),
        c = composedMixedRegimePreparation(r, year(r, 2021));
    assert.ok(c);
    assert.deepEqual(r, copy);
    l.earnings.reverse();
    const q = get(l),
        d = composedMixedRegimePreparation(q, year(q, 2021));
    assert.ok(d);
    assert.deepEqual(c.row, d.row);
    assert.equal(prepareSimplifiedPdf(q, accepted(r, ...c.scopes)).status, 'unavailable');
    assert.equal(estimatePdfComparison(q, accepted(q, ...d.scopes)).status, 'calculated');
});

for (const y of [2006, 2007, 2008, 2020, 2024])
    test(`phase 276 EKHO regime boundary ${y}`, () => {
        const l = sameWindowAbsenceCareer(y, 'leave', 'ekho');
        if (y === 2024) l.earnings.find((e) => e.serial === 986).regular = 2000001;
        const r = get(l),
            c = composedEkhoPreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        assert.equal(c.trace.gross, y <= 2007 ? 500000 : 610000);
        assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`) - 10);
        assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
    });

test('phase 276 same-window groups and narrower absence envelopes compose without extra days', () => {
    const l = sameWindowAbsenceCareer(2012, 'leave', 'ordinary'),
        w = l.earnings.find((e) => e.serial === 985);
    Object.assign(w, { start: '2012-09-20', end: '2012-10-10', regular: 238700 });
    let r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.days, 356);
    assert.equal(c.trace.wageAbsences.spanningPayments, 1);
    assert.ok(c.scopes.some((s) => s.rule === 'distinct-wage-absence-envelope'));
    w.regular++;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
});

test('phase 276 2018 UI discloses group and exact absence together', async () => {
    const r = get(sameWindowAbsenceCareer(2018, 'leave', 'ordinary')),
        view = await renderPreview(r),
        button = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2018: átfedő munkabérek – külön kifizetések',
        );
    assert.ok(button);
    const explanation = /csak a fennmaradó kereseti napokra vonatkozó minimálbért vizsgáljuk/;
    assert.match(previewText(view), explanation);
    assert.match(previewText(view), /10 nap nem elismert távollét/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        button.click();
        assert.match(previewText(view.replacement), explanation);
        assert.match(previewText(view.replacement), /Feltételes számítás: 2018/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

for (const family of ['ordinary', 'mandate', 'ekho', 'efo', 'mixed'])
    for (const y of [2012, 2018, 2021])
        test(`phase 277 ${family} cross-owner wage ${y}`, () => {
            const l = crossOwnerWageCareer(y, family),
                r = get(l),
                entry = year(r, y),
                prepare = phase269Prepare[family],
                c = prepare(r, entry);
            assert.ok(c, JSON.stringify(entry.issues));
            assert.equal(c.trace.crossOwnerEnvelopes, 1);
            assert.equal(c.trace.salary ?? c.trace.regular, 3600000);
            assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`));
            assert.equal(c.trace.monetaryCells.length, entry.sources.length * monetaryFields.length);
            const scope = c.scopes.find((s) => s.rule === crossOwnerRule);
            assert.ok(scope);
            assert.equal(scope.sources.length, 4);
            for (const s of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((t) => t !== s))), y).status,
                    'unavailable',
                    s.rule,
                );
            const a = accepted(r, ...c.scopes),
                p = estimatePdfComparison(r, a);
            assert.equal(p.status, 'calculated');
            assert.ok(prepareSimplifiedPdf(r, a).assumptions.includes('confirmed-distinct-wage-cross-owner-envelope'));
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a));
            const q = structuredClone(l);
            q.earnings.find((e) => e.serial === 986).start = `${y}-07-01`;
            const ref = get(q),
                d = prepareSimplifiedPdf(ref, accepted(ref, ...(prepare(ref, year(ref, y))?.scopes ?? [])));
            assert.equal(d.status, 'prepared');
            const expected = year(d, y).row;
            assert.equal(c.row.regular, expected.regular);
            assert.equal(c.row.days, expected.days);
            const result = estimatePdfComparison(ref, accepted(ref, ...(prepare(ref, year(ref, y))?.scopes ?? [])));
            assert.equal(result.status, 'calculated');
            assert.deepEqual(p.result.simplified, result.result.simplified);
            assert.deepEqual(
                p.result.detailed.calculation,
                result.result.detailed.calculation ?? result.result.simplified,
            );
        });

for (const [name, mutate] of [
    [
        'two missing anchors',
        (l, a, _b) => {
            a.end = '2018-07-10';
        },
    ],
    [
        'envelope fully covers both owners',
        (l, a, b) => {
            b.start = '2018-01-01';
        },
    ],
    [
        'uncovered last day',
        (l, a, b) => {
            b.end = '2018-12-30';
        },
    ],
    [
        'low neighbour',
        (l, a, _b) => {
            a.regular = 100;
        },
    ],
    [
        'low owner',
        (l, a, b) => {
            b.regular = 100;
        },
    ],
    [
        'duplicate refs',
        (l, a, b) => {
            b.serial = a.serial;
        },
    ],
    [
        'partially recognised owner',
        (l, _a, _b) => {
            l.insurance.find((i) => i.start === '2018-07-01').recognisedDays--;
            resetComposedService(l);
        },
    ],
    [
        'count-only absence',
        (l, _a, _b) => {
            l.earnings.push(
                wage(2018, {
                    serial: 990,
                    category: 'unpaid',
                    unpaidLeave: true,
                    start: '2018-06-01',
                    end: '2018-06-03',
                    regular: null,
                    unpaidDays: 2,
                }),
            );
            l.insurance.find((i) => i.start === '2018-01-01').recognisedDays -= 2;
            resetComposedService(l);
        },
    ],
])
    test(`phase 277 rejects ${name}`, () => {
        const l = crossOwnerWageCareer(2018, 'ekho');
        mutate(
            l,
            l.earnings.find((e) => e.start === '2018-01-01'),
            l.earnings.find((e) => e.serial === 986),
        );
        const r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, 2018)), undefined);
    });

test('phase 277 forward spill retains original monetary references and owner days', () => {
    const l = crossOwnerWageCareer(2021, 'ekho'),
        a = l.earnings.find((e) => e.start === '2021-01-01'),
        b = l.earnings.find((e) => e.serial === 986);
    a.end = '2021-07-12';
    b.start = '2021-07-01';
    const r = get(l),
        before = structuredClone(r),
        c = composedEkhoPreparation(r, year(r, 2021));
    assert.ok(c);
    assert.equal(c.trace.crossOwnerEnvelopes, 1);
    assert.equal(c.row.days, 365);
    assert.deepEqual(r, before);
    assert.ok(
        c.scopes
            .find((s) => s.rule.endsWith('ordinary-floor'))
            .sources.some((s) => s.table === 'earnings' && s.serial === 986),
    );
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

test('phase 277 historical cap uses actual owner window, not spilling envelope', () => {
    const l = crossOwnerWageCareer(2012, 'ekho'),
        b = l.earnings.find((e) => e.serial === 986),
        cap = 184 * 21700;
    b.regular = cap;
    const r = get(l),
        c = composedEkhoPreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.days, 366);
    b.regular = cap + 1;
    const q = get(l);
    assert.equal(composedEkhoPreparation(q, year(q, 2012)), undefined);
});

test('phase 277 owner minimum checked independently of neighbour', () => {
    const l = crossOwnerWageCareer(2018, 'ekho'),
        b = l.earnings.find((e) => e.serial === 986);
    b.regular = 6 * 138000;
    const r = get(l);
    assert.ok(composedEkhoPreparation(r, year(r, 2018)));
    b.regular--;
    const q = get(l);
    assert.equal(composedEkhoPreparation(q, year(q, 2018)), undefined);
});

test('phase 277 crossing a gap is not a continuous paid envelope', () => {
    const l = crossOwnerWageCareer(2018, 'ekho');
    l.insurance.find((i) => i.start === '2018-07-01').start = '2018-07-02';
    l.insurance.find((i) => i.start === '2018-07-02').recognisedDays--;
    resetComposedService(l);
    const r = get(l);
    assert.equal(composedEkhoPreparation(r, year(r, 2018)), undefined);
});

test('phase 277 Hungarian confirmation and result disclose whole-payment ownership assumption', async () => {
    const r = get(crossOwnerWageCareer(2018, 'ekho')),
        view = await renderPreview(r),
        action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2018: EKHO feltételes számítása');
    assert.ok(action);
    assert.match(previewText(view), /A két szomszédos jogviszony határát átfedő munkabérsort/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /A két szomszédos jogviszony határát átfedő munkabérsort/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 278: recognition and absence counts are separate evidence. The
// composed hypotheses remain conditional; a count comparison never activates
// general preparation or changes the authority's original service statement.
for (const [y, make, expected, recognised, divisor] of [
    [2011, mixedEkho2011Career, ['full-recognition-with-explicit-leave', 'no-reported-leave'], 365, 360],
    [2012, cappedEkhoCareer, ['deficit-matches-with-unidentified', 'full-recognition-with-explicit-leave'], 361, 358],
    [2013, ekhoLeaveCareer, ['full-recognition-with-explicit-leave'], 365, 357],
])
    test(`phase 278 ${y} recognition discrepancy is descriptive, not a preparation decision`, () => {
        const r = get(make()),
            before = structuredClone(r),
            probe = year(blockedYearProbe(r), y);
        assert.deepEqual(probe.absenceRecognitionCheck, { status: 'compared', relationships: expected });
        assert.equal(probe.composedEkhoAvailable, y !== 2011);
        assert.equal(estimatePdfComparison(r).status, 'unavailable');
        assert.equal(prepareSimplifiedPdf(r, [y]).status, 'unavailable');
        const a = y === 2011 ? acceptMixed2011(r) : accepted(r, ...composedEkhoPreparation(r, year(r, y)).scopes);
        const p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, y).row.days, divisor);
        assert.equal(
            r.sourceRecords.insurance
                .filter((i) => i.start.startsWith(String(y)))
                .reduce((n, i) => n + i.recognisedDays, 0),
            recognised,
        );
        assert.equal(p.input.serviceDays, r.recognisedDays);
        assert.deepEqual(r, before);
    });

test('phase 278 composed EKHO confirmation discloses unresolved recognition title', async () => {
    const view = await renderPreview(get(ekhoLeaveCareer()));
    assert.match(previewText(view), /az eltérés jogcíme nem igazolt/);
});

for (const [name, mutate, expected] of [
    [
        'exact deficit',
        (l) => {
            l.insurance.find((i) => i.start === '2013-01-01').recognisedDays -= 8;
        },
        'deficit-matches-explicit-leave',
    ],
    [
        'insufficient deficit',
        (l) => {
            l.insurance.find((i) => i.start === '2013-01-01').recognisedDays -= 1;
        },
        'deficit-smaller-than-explicit-leave',
    ],
    [
        'excess deficit',
        (l) => {
            l.insurance.find((i) => i.start === '2013-01-01').recognisedDays -= 9;
        },
        'deficit-larger-than-reported-leave',
    ],
])
    test(`phase 278 ${name}`, () => {
        const l = ekhoLeaveCareer();
        mutate(l);
        resetComposedService(l);
        assert.deepEqual(year(blockedYearProbe(get(l)), 2013).absenceRecognitionCheck, {
            status: 'compared',
            relationships: [expected],
        });
    });

for (const [name, mutate, status] of [
    [
        'absence amount',
        (l) => {
            l.earnings.find((e) => e.serial === 93).paidPensionContribution = 1;
        },
        'unresolved-absence-fields',
    ],
    [
        'count-only leave',
        (l) => {
            l.earnings.find((e) => e.serial === 93).unpaidDays = 4;
        },
        'unresolved-absence-fields',
    ],
    [
        'duplicate leave',
        (l) => {
            l.earnings.push({ ...l.earnings.find((e) => e.serial === 93), serial: 95 });
        },
        'overlapping-absence-intervals',
    ],
    [
        'ambiguous owner',
        (l) => {
            l.insurance.push({ ...l.insurance.find((i) => i.start === '2013-01-01'), serial: 95 });
        },
        'unresolved-absence-owner',
    ],
])
    test(`phase 278 ${name} is not a recognition match`, () => {
        const l = ekhoLeaveCareer();
        mutate(l);
        resetComposedService(l);
        assert.deepEqual(year(blockedYearProbe(get(l)), 2013).absenceRecognitionCheck, { status });
    });

// Phase 279: the generic candidate and the coverage audit must not bypass
// recognition reconciliation. Dedicated historical/modern paths stay scoped.
for (const y of [2009, 2016, 2022])
    test(`phase 279 fully recognised unpaid leave ${y} requires evidence, not a calendar union`, () => {
        const l = career(),
            a = wage(y, {
                serial: 999,
                category: 'unpaid',
                unpaidLeave: true,
                start: `${y}-02-01`,
                end: `${y}-02-05`,
                regular: null,
                unpaidDays: 5,
            });
        l.earnings.push(a);
        const r = get(l);
        assert.deepEqual(r.serviceIssues, []);
        const entry = year(r, y);
        assert.ok(entry.issues.includes('absence-recognition-unresolved'));
        assert.equal(entry.candidate, null);
        assert.equal(entry.partialCandidate, undefined);
        assert.equal(ordinaryAbsenceScope(r, entry), undefined);
        withheld(r, 'unresolved-years');
        const audit = coverageAudit(r);
        assert.equal(audit.automatic.status, 'unavailable');
        assert.equal(audit.allExistingScenarios.status, 'unavailable');
        assert.equal(audit.newlyPreparedYearCount, 0);
        const forced = prepareSimplifiedPdf(r, { legacyYears: [y], confirmations: [] });
        assert.equal(forced.status, 'unavailable');
        a.unpaidLeave = undefined;
        a.sicknessBenefit = true;
        const clean = get(l),
            p = prepareSimplifiedPdf(clean);
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, y).row.days, days(`${y}-01-01`, `${y}-12-31`) - 5);
        assert.equal(p.input.serviceDays, r.recognisedDays);
    });

test('phase 279 low pay with unclassified absence cannot retain full service via the generic fallback', () => {
    const l = career();
    l.earnings.find((e) => e.start === '2017-01-01').regular = 10000;
    l.earnings.push(
        wage(2017, {
            serial: 99,
            category: 'unpaid',
            start: '2017-02-01',
            end: '2017-02-05',
            regular: null,
            unpaidDays: 5,
        }),
    );
    const r = get(l);
    assert.ok(year(r, 2017).issues.includes('absence-recognition-unresolved'));
    withheld(r, 'unresolved-years');
});

for (const y of [2010, 2011, 2012])
    for (const family of ['mandate', 'mixed'])
        test(`phase 280 ${family} other-work ${y}`, () => {
            const l = otherWorkCareer(y, family),
                r = get(l),
                copy = structuredClone(r),
                prepare = family === 'mixed' ? composedMixedRegimePreparation : composedMandatePreparation;
            const c = prepare(r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            assert.equal(c.trace.assumedOtherWorkRegime, true);
            assert.equal(c.trace.mandateBase, 250000);
            assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`));
            const scope = c.scopes.find((s) => s.rule === otherWorkRule);
            assert.ok(scope);
            assert.deepEqual(scope.sources.map((s) => s.table).sort(), ['earnings', 'insurance']);
            assert.equal(c.trace.monetaryCells.length, year(r, y).sources.length * monetaryFields.length);
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                'unavailable',
            );
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.ok(p.assumptions.includes('confirmed-other-work-standard-mandate-regime'));
            const comparison = estimatePdfComparison(r, a);
            assert.equal(comparison.status, 'calculated');
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a));
            assert.deepEqual(r, copy);
            assert.equal(sourceRecordsForYear(r, y).earnings.find((e) => e.serial === 91).category, 'other-work');
            const q = structuredClone(l);
            q.earnings.find((e) => e.category === 'other-work').category = 'contractor';
            const ref = get(q),
                d = prepare(ref, year(ref, y));
            assert.ok(d);
            assert.deepEqual(c.row, d.row);
            const result = estimatePdfComparison(ref, accepted(ref, ...d.scopes));
            assert.equal(result.status, 'calculated');
            assert.deepEqual(comparison.result.simplified, result.result.simplified);
            assert.deepEqual(comparison.result.detailed.calculation, result.result.detailed.calculation);
        });

for (const family of ['mandate', 'mixed'])
    for (const [name, mutate] of [
        ['wrong ratio', (l, m) => m.paidPensionContribution--],
        ['missing contribution', (l, m) => (m.paidPensionContribution = null)],
        ['EKHO hint', (l, m) => (m.ekhoEvidence = true)],
        ['competing money', (l, m) => (m.regular = 1)],
        [
            'separate insurance',
            (l, m) => {
                l.insurance.push(insurance(m, { category: 'other-work' }));
                resetComposedService(l);
            },
        ],
        ['duplicate reference', (l, m) => l.earnings.push({ ...m })],
        ['same-window duplicate base', (l, m) => l.earnings.push({ ...m, serial: 998 })],
    ])
        test(`phase 280 ${family} rejects ${name}`, () => {
            const l = otherWorkCareer(2012, family),
                m = l.earnings.find((e) => e.category === 'other-work');
            mutate(l, m);
            const r = get(l);
            assert.equal(
                (family === 'mixed' ? composedMixedRegimePreparation : composedMandatePreparation)(r, year(r, 2012)),
                undefined,
            );
        });

test('phase 280 retains 2010 January 11 boundary', () => {
    const l = otherWorkCareer(2010, 'mandate'),
        m = l.earnings.find((e) => e.category === 'other-work');
    m.start = '2010-01-10';
    let r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2010)), undefined);
    m.start = '2010-01-11';
    r = get(l);
    assert.ok(composedMandatePreparation(r, year(r, 2010)));
});

for (const y of [2009, 2013, 2020, 2026])
    test(`phase 280 outside audited window ${y}`, () => {
        const l = historicalMixedCareer(y, ['contractor', 'ekho']),
            m = l.earnings.find((e) => e.category === 'contractor');
        m.category = 'other-work';
        const r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, y)), undefined);
    });

for (const family of ['mandate', 'mixed'])
    test(`phase 280 ${family} UI discloses classification hypothesis`, async () => {
        const r = get(otherWorkCareer(2012, family)),
            view = await renderPreview(r),
            label = family === 'mixed' ? 'vegyes keresetek feltételes számítása' : 'megbízás feltételes számítása';
        const action = previewFind(view, (n) => n.tag === 'button' && n.textContent === `2012: ${label}`);
        assert.ok(action);
        assert.match(previewText(view), /A munkavégzésre irányuló egyéb jogviszony közölt alapját/);
        const previous = globalThis.document;
        globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
        try {
            action.click();
            assert.match(previewText(view.replacement), /A munkavégzésre irányuló egyéb jogviszony közölt alapját/);
        } finally {
            if (previous === undefined) delete globalThis.document;
            else globalThis.document = previous;
        }
    });

for (const family of ['mandate', 'mixed'])
    test(`phase 280 ${family} other-work with exact absence`, () => {
        const l = specialEnvelopeCareer(2012, 'leave', family),
            m = l.earnings.find((e) => e.category === 'contractor');
        m.category = 'other-work';
        m.paidPensionContribution = Math.round(m.contributionBase / 10);
        const r = get(l),
            prepare = family === 'mixed' ? composedMixedRegimePreparation : composedMandatePreparation,
            c = prepare(r, year(r, 2012));
        assert.ok(c);
        assert.equal(c.row.days, 356);
        assert.ok(c.trace.specialAbsenceEnvelope);
        assert.ok(c.scopes.some((s) => s.rule === otherWorkRule));
        const q = structuredClone(l);
        q.earnings.find((e) => e.category === 'other-work').category = 'contractor';
        const ref = get(q);
        assert.deepEqual(c.row, prepare(ref, year(ref, 2012)).row);
        assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
        l.insurance.find((i) => i.start === '2012-01-01').recognisedDays++;
        resetComposedService(l);
        const bad = get(l);
        assert.equal(prepare(bad, year(bad, 2012)), undefined);
    });

test('phase 280 mixed other-work respects combined original-base ceiling', () => {
    const l = otherWorkCareer(2012, 'mixed'),
        w = l.earnings.find((e) => e.start === '2012-01-01');
    w.regular = 366 * 21700 - 250000 - 1000000;
    let r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.capDays, 366);
    w.regular++;
    r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2012)), undefined);
});

test('phase 280 broad payment outside ordinary coverage cannot create days', () => {
    const l = otherWorkCareer(2012, 'mandate'),
        i = l.insurance.find((i) => i.start === '2012-01-01'),
        w = l.earnings.find((e) => e.start === i.start);
    i.start = w.start = '2012-04-01';
    i.recognisedDays = 275;
    resetComposedService(l);
    const r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2012)), undefined);
});

test('phase 280 differently labelled overlapping payments still require distinct-payment scope', () => {
    const l = otherWorkCareer(2011, 'mandate'),
        m = l.earnings.find((e) => e.category === 'other-work');
    l.earnings.push({
        ...m,
        category: 'contractor',
        serial: 999,
        start: '2011-03-15',
        end: '2011-04-30',
        contributionBase: 100000,
        paidPensionContribution: 10000,
    });
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 2011));
    assert.ok(c);
    assert.equal(c.trace.mandateBase, 350000);
    assert.equal(c.trace.overlappingMandatePayments, 2);
    assert.ok(c.scopes.some((s) => s.rule === 'distinct-overlapping-mandate-payments'));
    assert.equal(c.row.days, 365);
});

function specialCrossCareer(y, family) {
    const l = partitionWageCareer(y, family),
        a = l.earnings.find((e) => e.start === `${y}-01-01`),
        b = l.earnings.find((e) => e.serial === 986),
        i = l.insurance.find((i) => i.start === a.start);
    Object.assign(i, { end: a.end, recognisedDays: days(a.start, a.end) });
    l.insurance.push(insurance(b));
    for (const e of l.earnings.filter((e) => ['contractor', 'ekho'].includes(e.category)))
        Object.assign(e, { start: `${y}-06-01`, end: `${y}-08-31` });
    // Avoid the 2020 rate boundary for the positive case; use a different
    // ordinary relationship boundary for that year's first-half mandate.
    if (y === 2020) {
        a.end = i.end = '2020-03-31';
        i.recognisedDays = 91;
        a.regular = 900000;
        b.start = '2020-04-01';
        b.regular = 2700000;
        const j = l.insurance.find((i) => i.serial === b.serial && i.start === '2020-07-01');
        j.start = b.start;
        j.recognisedDays = 275;
        for (const e of l.earnings.filter((e) => ['contractor', 'ekho'].includes(e.category)))
            Object.assign(e, { start: '2020-02-01', end: '2020-06-30' });
    }
    resetComposedService(l);
    return l;
}

for (const family of ['mandate', 'ekho', 'mixed'])
    for (const y of [2012, 2018, 2021])
        test(`phase 282 ${family} cross-relationship payment ${y}`, () => {
            const l = specialCrossCareer(y, family),
                r = get(l),
                entry = year(r, y),
                prepare = phase269Prepare[family],
                c = prepare(r, entry);
            assert.ok(c, JSON.stringify(entry.issues));
            assert.equal(c.trace.specialCrossRelationship, true);
            assert.equal(c.trace.salary, 3600000);
            assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`));
            const s = c.scopes.find((s) => s.rule === specialCrossRule);
            assert.ok(s);
            assert.equal(s.sources.filter((s) => s.table === 'insurance').length, 2);
            assert.equal(s.sources.filter((s) => s.table === 'earnings').length, family === 'mixed' ? 2 : 1);
            assert.equal(c.trace.monetaryCells.length, entry.sources.length * monetaryFields.length);
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((t) => t !== s))), y).status,
                'unavailable',
            );
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a),
                result = estimatePdfComparison(r, a);
            assert.equal(p.status, 'prepared');
            assert.ok(p.assumptions.includes('confirmed-special-payment-cross-relationship'));
            assert.equal(result.status, 'calculated');
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a));
            // Separate reference: same two owners, special records wholly inside one.
            const q = structuredClone(l);
            for (const e of q.earnings.filter((e) => ['contractor', 'ekho'].includes(e.category)))
                e.start = `${y}-07-01`;
            const ref = get(q),
                d = prepare(ref, year(ref, y));
            assert.ok(d);
            assert.deepEqual(c.row, d.row);
            assert.ok(!d.scopes.some((s) => s.rule === specialCrossRule));
            const expected = estimatePdfComparison(ref, accepted(ref, ...d.scopes));
            assert.equal(expected.status, 'calculated');
            assert.deepEqual(result.result.simplified, expected.result.simplified);
            assert.deepEqual(result.result.detailed.calculation, expected.result.detailed.calculation);
        });

for (const family of ['mandate', 'ekho', 'mixed'])
    for (const [name, mutate] of [
        [
            'one-day uninsured gap',
            (l, a, b) => {
                b.start = '2018-07-02';
                const i = l.insurance.find((i) => i.serial === b.serial && i.start === '2018-07-01');
                i.start = b.start;
                i.recognisedDays--;
            },
        ],
        [
            'unreconciled recognition',
            (l, a, _b) => {
                l.insurance.find((i) => i.start === a.start).recognisedDays--;
            },
        ],
        [
            'count-only absence in payment window',
            (l, a, _b) => {
                l.earnings.push(
                    wage(2018, {
                        serial: 999,
                        category: 'unpaid',
                        unpaidLeave: true,
                        start: '2018-06-10',
                        end: '2018-06-12',
                        regular: null,
                        unpaidDays: 2,
                    }),
                );
                l.insurance.find((i) => i.start === a.start).recognisedDays -= 2;
            },
        ],
        [
            'insufficient first wage',
            (l, a, _b) => {
                a.regular = 1;
            },
        ],
    ])
        test(`phase 282 ${family} rejects ${name}`, () => {
            const l = specialCrossCareer(2018, family);
            mutate(
                l,
                l.earnings.find((e) => e.start === '2018-01-01'),
                l.earnings.find((e) => e.serial === 986),
            );
            resetComposedService(l);
            const r = get(l);
            assert.equal(phase269Prepare[family](r, year(r, 2018)), undefined);
        });

for (const family of ['mandate', 'mixed'])
    test(`phase 282 ${family} 2020 preserves timing and rejects July crossing`, () => {
        const l = specialCrossCareer(2020, family),
            prepare = phase269Prepare[family];
        let r = get(l),
            c = prepare(r, year(r, 2020));
        assert.ok(c);
        assert.equal(c.trace.oldLawBase, c.trace.mandateBase);
        assert.equal(c.row.days, 366);
        assert.ok(c.scopes.some((s) => s.rule === specialCrossRule));
        l.earnings.find((e) => e.category === 'contractor').end = '2020-07-01';
        r = get(l);
        assert.equal(prepare(r, year(r, 2020)), undefined);
    });

test('phase 282 mixed 2011 broad overlapping payments across owners retain classification and two separate scopes', () => {
    const l = specialCrossCareer(2011, 'mixed'),
        m = l.earnings.find((e) => e.category === 'contractor');
    m.category = 'other-work';
    m.paidPensionContribution = Math.round(m.contributionBase / 10);
    l.earnings.push({
        ...m,
        serial: 997,
        start: '2011-05-01',
        end: '2011-07-31',
        contributionBase: 100000,
        paidPensionContribution: 10000,
    });
    const r = get(l),
        copy = structuredClone(r),
        c = composedMixedRegimePreparation(r, year(r, 2011));
    assert.ok(c);
    assert.equal(c.trace.overlappingMandatePayments, 2);
    assert.equal(c.trace.specialCrossRelationship, true);
    assert.ok(c.trace.assumedOtherWorkRegime);
    assert.equal(c.row.days, 365);
    assert.ok(c.scopes.some((s) => s.rule === otherWorkRule));
    assert.ok(c.scopes.some((s) => s.rule === 'distinct-overlapping-mandate-payments'));
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
    assert.deepEqual(r, copy);
});

test('phase 282 original 2011 fixture composes with both special-payment assumptions', () => {
    const r = get(mixedEkho2011Career()),
        c = composedMixedRegimePreparation(r, year(r, 2011));
    assert.ok(c);
    assert.ok(c.scopes.some((s) => s.rule === specialCrossRule));
    assert.ok(c.scopes.some((s) => s.rule === specialEnvelopeRule));
    assert.equal(estimatePdfComparison(r, acceptMixed2011(r)).status, 'calculated');
});

for (const y of [2007, 2008])
    test(`phase 282 mixed ${y} original EKHO base ceiling across owners`, () => {
        const l = specialCrossCareer(y, 'mixed');
        l.earnings = l.earnings.filter((e) => e.category !== 'casual-employment');
        const e = l.earnings.find((e) => e.category === 'ekho'),
            m = l.earnings.find((e) => e.category === 'contractor');
        // 20 days across the boundary: original EKHO base uses half before 2008.
        Object.assign(e, {
            start: `${y}-06-21`,
            end: `${y}-07-10`,
            contributionBase: 20 * mixedDailyCeiling(y) * (y === 2007 ? 2 : 1),
        });
        e.paidPensionContribution = Math.round(e.contributionBase * (y === 2007 ? 0.04 : 0.039));
        m.contributionBase = 100000;
        let r = get(l),
            c = composedMixedRegimePreparation(r, year(r, y));
        assert.ok(c);
        assert.ok(c.scopes.some((s) => s.rule === specialCrossRule));
        assert.equal(c.row.capDays, c.row.days);
        e.contributionBase++;
        r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, y)), undefined);
    });

test('phase 282 mixed shared annual cap remains binding across owners', () => {
    const l = specialCrossCareer(2012, 'mixed'),
        a = l.earnings.find((e) => e.start === '2012-01-01'),
        b = l.earnings.find((e) => e.serial === 986),
        e = l.earnings.find((e) => e.category === 'ekho'),
        m = l.earnings.find((e) => e.category === 'contractor');
    a.regular = 182 * 21700;
    b.regular = 184 * 21700 - e.contributionBase - m.contributionBase;
    let r = get(l),
        c = composedMixedRegimePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.row.capDays, 366);
    assert.equal(c.trace.historicalCeiling, 366 * 21700);
    b.regular++;
    r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2012)), undefined);
});

test('phase 282 mixed does not broaden EFO cross-relationship envelope', () => {
    const l = specialCrossCareer(2021, 'mixed'),
        e = l.earnings.find((e) => e.category === 'casual-employment');
    Object.assign(e, { start: '2021-06-30', end: '2021-07-01' });
    const r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, 2021)), undefined);
});

for (const family of ['mandate', 'ekho', 'mixed'])
    test(`phase 282 ${family} UI discloses cross-relationship hypothesis`, async () => {
        const r = get(specialCrossCareer(2012, family)),
            view = await renderPreview(r),
            label = {
                mandate: 'megbízás feltételes számítása',
                ekho: 'EKHO feltételes számítása',
                mixed: 'vegyes keresetek feltételes számítása',
            }[family];
        const action = previewFind(view, (n) => n.tag === 'button' && n.textContent === `2012: ${label}`);
        assert.ok(action);
        assert.match(previewText(view), /a jogviszonyok között nem osztjuk fel/);
        const previous = globalThis.document;
        globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
        try {
            action.click();
            assert.match(previewText(view.replacement), /a jogviszonyok között nem osztjuk fel/);
        } finally {
            if (previous === undefined) delete globalThis.document;
            else globalThis.document = previous;
        }
    });
