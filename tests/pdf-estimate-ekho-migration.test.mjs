import {
    composedOverlappingWagePreparation,
    distinctOverlappingWages,
} from '../dist/pdf/overlapping-wage-composition.js';
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { annualSourceRefs, monetaryFields } from '../dist/pdf/preparation-contracts.js';
import { sourceRecordsForYear } from '../dist/pdf/source-records.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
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
    crossOwnerRule,
    crossOwnerWageCareer,
    crossSpecialAbsenceCareer,
    days,
    ekhoLeaveCareer,
    get,
    insurance,
    mixedEkho2011Career,
    overlappingEkhoCareer,
    phase269Prepare,
    previewFind,
    previewText,
    recognitionPreservingEkhoCareer,
    renderPreview,
    resetComposedService,
    specialCrossRule,
    specialEnvelopeRule,
    wage,
    year,
} from './pdf-estimate-fixtures.mjs';
import {
    auditComparable,
    ekhoAcceptance,
    frozenEkhoObservation,
    legacyAuditScope,
} from './pdf-estimate-retirement-fixtures.mjs';

// Phase 293: independently invented original legacy observations. Freeze the
// numerical reference, not the current absence of a composed implementation.
// A future migration must compare against these values, not recompute the
// expected values from the adapter under test.
const ekhoRetirementCheckpoints = [
    {
        y: 2011,
        fixture: mixedEkho2011Career,
        regular: 4610000,
        originalBase: 1000000,
        salary: 3600000,
        mandateBase: 400000,
        days: 360,
        cap: 7560000,
        service: 7305,
        simplified: [3231966, 11082411, 279010],
        detailed: [3236747, 11098805, 279040],
    },
    {
        y: 2012,
        fixture: cappedEkhoCareer,
        regular: 4732000,
        originalBase: 1200000,
        salary: 4000000,
        mandateBase: 0,
        days: 358,
        cap: 7768600,
        service: 7300,
        simplified: [3251174, 10923945, 279545],
        detailed: [3251174, 10923945, 279545],
    },
    {
        y: 2013,
        fixture: ekhoLeaveCareer,
        regular: 4732000,
        originalBase: 1200000,
        salary: 4000000,
        mandateBase: 0,
        days: 357,
        cap: null,
        service: 7305,
        simplified: [3319462, 10628917, 279580],
        detailed: [3319462, 10628917, 279580],
    },
    {
        y: 2014,
        fixture: overlappingEkhoCareer,
        regular: 4732000,
        originalBase: 1200000,
        salary: 4000000,
        mandateBase: 0,
        days: 365,
        cap: null,
        service: 7305,
        simplified: [3319462, 10320207, 279180],
        detailed: [3319462, 10320207, 279180],
    },
];

for (const x of ekhoRetirementCheckpoints)
    test(`phase 293 frozen original EKHO checkpoint ${x.y}`, () => {
        const { y, fixture, regular, originalBase, salary, mandateBase, days, cap, service } = x;
        const r = get(fixture()),
            copy = structuredClone(r),
            entry = year(r, y),
            legacy = frozenEkhoObservation(r, entry);
        assert.ok(legacy);
        const a = ekhoAcceptance(r, y),
            p = prepareSimplifiedPdf(r, a),
            c = estimatePdfComparison(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(c.status, 'calculated');
        assert.equal(c.result.detailed.status, 'conditional-calculated');
        assert.deepEqual(year(p, y).row, {
            year: y,
            regular,
            bonus: 0,
            exempt: 0,
            days,
            assumedEkhoBase: originalBase,
            ...(cap === null ? {} : { capAlreadyApplied: true }),
            ...(y === 2011 ? { capDays: days, assumedCappedMixedRegime: true } : {}),
        });
        assert.equal(legacy.trace.salary, salary);
        assert.equal(legacy.trace.mandateBase ?? 0, mandateBase);
        assert.equal(legacy.trace.historicalCeiling ?? null, cap);
        assert.equal(p.input.serviceDays, service);
        assert.equal(p.input.amountServiceDays, service);
        for (const [calc, expected] of [
            [c.result.simplified, x.simplified],
            [c.result.detailed.calculation, x.detailed],
        ]) {
            const annual = year({ years: calc.annual }, y);
            assert.equal(annual.days, days);
            assert.equal(annual.ceiling, cap);
            assert.equal(annual.eligibleGross, regular);
            assert.deepEqual([annual.net, annual.valorised, calc.final], expected);
        }
        if (y === 2011)
            assert.equal(year(c.result.detailed, y).row.assumedMandatePeriod, '1997-2012-composed-standard');
        assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
        assert.throws(() => privateMakFill(r, a), /EKHO scenario not representable/);
        assert.deepEqual(r, copy);
    });

test('phase 293 unchanged 2014 composes with separate payment and cross-relationship scopes', () => {
    const y = 2014,
        r = get(overlappingEkhoCareer()),
        copy = structuredClone(r),
        { next } = auditComparable(r, y, 'ekho', frozenEkhoObservation, composedEkhoPreparation);
    assert.deepEqual(
        next.scopes.map((s) => s.rule).sort(),
        ['composed-ekho-netting', 'distinct-overlapping-wage-payments', 'special-payment-cross-relationship'].sort(),
    );
    assert.equal(next.trace.monetaryCells.length, sourceRecordsForYear(r, y).earnings.length * monetaryFields.length);
    assert.throws(() => privateMakFill(r, accepted(r, ...next.scopes)), /EKHO scenario not representable/);
    assert.deepEqual(r, copy);
});

// Counterfactual synthetic histories isolate the recognition conflict; they
// are NOT proposed repairs to a source PDF or evidence of equivalent service.
for (const [y, fixture, owner, leave, service, divisor] of [
    [2012, cappedEkhoCareer, '2012-07-01', 3, 7297, 358],
    [2013, ekhoLeaveCareer, '2013-01-01', 8, 7297, 357],
])
    test(`phase 293 EKHO recognition-conflict isolation ${y}`, () => {
        const l = fixture(),
            original = get(l),
            entry = year(original, y),
            old = frozenEkhoObservation(original, entry);
        assert.ok(old);
        assert.ok(
            composedEkhoPreparation(original, entry).scopes.some((s) => s.rule === 'recognition-preserving-leave'),
        );
        const i = l.insurance.find((i) => i.start === owner);
        assert.equal(i.recognisedDays, days(i.start, i.end));
        i.recognisedDays -= leave;
        const total = l.insurance.reduce((n, i) => n + i.recognisedDays, 0);
        Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
        const r = get(l),
            copy = structuredClone(r),
            next = composedEkhoPreparation(r, year(r, y));
        assert.ok(next);
        assert.deepEqual(next.row, old.row);
        assert.equal(next.row.days, divisor);
        assert.ok(!next.scopes.some((s) => s.rule === 'recognition-preserving-leave'));
        const a = accepted(r, ...next.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, service);
        assert.equal(p.input.amountServiceDays, service);
        assert.ok(next.scopes.some((s) => s.rule === 'distinct-wage-exact-absences'));
        assert.ok(next.scopes.some((s) => s.rule === 'special-payment-absence-envelope'));
        assert.equal(
            next.scopes.some((s) => s.rule === 'unidentified-non-earning-absence'),
            y === 2012,
        );
        for (const scope of next.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...next.scopes.filter((s) => s !== scope))), y).status,
                'unavailable',
                scope.rule,
            );
        assert.deepEqual(r, copy);
    });

test('phase 293 mixed EKHO 2011 absence-free counterfactual already composes cross-owner payments', () => {
    const l = mixedEkho2011Career(),
        original = get(l),
        y = 2011;
    assert.ok(composedMixedRegimePreparation(original, year(original, y)));
    // Exact non-overlapping wage anchors now reconcile without an
    // overlapping-wage or cross-owner wage hypothesis.
    const exact = structuredClone(l);
    exact.earnings.find((e) => e.serial === 301).start = '2011-05-01';
    const q = get(exact),
        exactPrepared = composedMixedRegimePreparation(q, year(q, y));
    assert.ok(exactPrepared);
    assert.deepEqual(exactPrepared.row, composedMixedRegimePreparation(original, year(original, y)).row);
    assert.ok(exactPrepared.scopes.some((s) => s.rule === 'distinct-wage-exact-absences'));
    assert.ok(
        !exactPrepared.scopes.some((s) => s.rule === crossOwnerRule || s.rule === 'distinct-overlapping-wage-payments'),
    );
    l.earnings = l.earnings.filter((e) => !(e.start.startsWith('2011') && e.category === 'unpaid'));
    const r = get(l),
        next = composedMixedRegimePreparation(r, year(r, y));
    assert.ok(next);
    assert.equal(next.row.days, 365);
    assert.equal(next.row.regular, 4610000);
    assert.equal(next.trace.mandateBase, 400000);
    assert.equal(next.trace.ekhoOriginalBase, 1000000);
    for (const rule of [
        'other-work-standard-mandate-regime',
        'distinct-wage-cross-owner-envelope',
        'special-payment-cross-relationship',
        'distinct-overlapping-mandate-payments',
        'mixed-regime-historical-ceiling',
    ])
        assert.ok(
            next.scopes.some((s) => s.rule === rule),
            rule,
        );
    const p = prepareSimplifiedPdf(r, accepted(r, ...next.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(estimatePdfComparison(r, accepted(r, ...next.scopes)).status, 'calculated');
    // Neither the legacy adapter nor the otherwise composable absence-free
    // counterfactual may accept a positive but contradictory contribution.
    const bad = mixedEkho2011Career();
    bad.earnings.find((e) => e.serial === 302).paidPensionContribution = 1;
    const b = get(bad);
    assert.equal(frozenEkhoObservation(b, year(b, y)), undefined);
    bad.earnings = bad.earnings.filter((e) => !(e.start.startsWith('2011') && e.category === 'unpaid'));
    const s = get(bad);
    assert.equal(composedMixedRegimePreparation(s, year(s, y)), undefined);
});

// Phase 295: the 2011 legacy mixed EKHO adapter shares the exact rounded
// standard other-work screen. Neither acceptance API can repair evidence.
for (const [serial, contribution] of [
    [302, 1],
    [302, 3600],
    [302, 19200],
    [302, 22800],
    [302, 23999],
    [302, 24001],
    [303, 1],
    [303, 15999],
    [303, 16001],
    [303, 24000],
])
    test(`phase 295 mixed EKHO unresolved other-work ${serial}/${contribution}`, async () => {
        const l = mixedEkho2011Career(),
            y = 2011;
        l.earnings.find((e) => e.serial === serial).paidPensionContribution = contribution;
        const r = get(l),
            entry = year(r, y),
            copy = structuredClone(r);
        let reason;
        assert.equal(
            frozenEkhoObservation(r, entry, (x) => {
                reason = x;
            }),
            undefined,
        );
        assert.equal(reason, 'mandate-contribution-unresolved');
        const d = year(blockedYearProbe(r), y);
        assert.equal(d.composedEkhoCheck, 'composed-evidence-unresolved');
        assert.equal(d.ekhoScenarioAvailable, false);
        assert.ok(!('paidPensionContribution' in d));
        assert.equal(composedEkhoPreparation(r, entry), undefined);
        assert.equal(composedMixedRegimePreparation(r, entry), undefined);
        for (const a of [[y], { confirmations: [], legacyYears: [y] }, accepted(r, legacyAuditScope(r, y, 'ekho'))]) {
            assert.equal(year(prepareSimplifiedPdf(r, a), y).status, 'unavailable');
            assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
            assert.throws(() => privateMakFill(r, a), /Preparation unavailable/);
            assert.throws(() => privateModeComparison(r, a), /Comparison unavailable/);
        }
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
        const view = await renderPreview(r);
        assert.equal(
            !!previewFind(
                view,
                (n) =>
                    n.tag === 'button' &&
                    ['EKHO feltételes számítása', '2011: EKHO feltételes számítása'].includes(n.textContent),
            ),
            false,
        );
        assert.deepEqual(r, copy);
        // Isolate corroboration from the still-unresolved leave issue.
        l.earnings = l.earnings.filter((e) => !(e.start.startsWith('2011') && e.category === 'unpaid'));
        const withoutLeave = get(l);
        assert.equal(composedMixedRegimePreparation(withoutLeave, year(withoutLeave, y)), undefined);
    });

for (const [base, contribution, available] of [
    [240000, 24000, true],
    [240004, 24000, true],
    [240005, 24001, true],
    [240005, 24000, false],
    [240004, 24001, false],
])
    test(`phase 295 mixed EKHO exact other-work rounding ${base}/${contribution}`, () => {
        const l = mixedEkho2011Career(),
            y = 2011;
        Object.assign(
            l.earnings.find((e) => e.serial === 302),
            { contributionBase: base, paidPensionContribution: contribution },
        );
        const r = get(l),
            entry = year(r, y),
            old = frozenEkhoObservation(r, entry);
        assert.equal(!!old, available);
        if (available) {
            assert.equal(old.trace.mandateBase, base + 160000);
            assert.equal(old.row.days, 360);
            assert.equal(estimatePdfComparison(r, acceptMixed2011(r)).status, 'calculated');
        }
        l.earnings = l.earnings.filter((e) => !(e.start.startsWith('2011') && e.category === 'unpaid'));
        const withoutLeave = get(l),
            next = composedMixedRegimePreparation(withoutLeave, year(withoutLeave, y));
        assert.equal(!!next, available);
        if (available) assert.equal(next.trace.mandateBase, base + 160000);
    });

// Phase 298: document-neutral estimation, not a statutory leave exception.
for (const x of ekhoRetirementCheckpoints.filter((x) => [2012, 2013].includes(x.y)))
    test(`phase 298 original EKHO ${x.y} preserves reported service through composed scopes`, () => {
        const { y, fixture, service, days, cap } = x,
            r = get(fixture()),
            copy = structuredClone(r),
            c = composedEkhoPreparation(r, year(r, y));
        assert.ok(c);
        assert.deepEqual(c.row, frozenEkhoObservation(r, year(r, y)).row);
        assert.equal(c.trace.recognitionPreservedLeaveDays, y === 2012 ? 3 : 8);
        assert.equal(c.trace.historicalCeiling ?? null, cap);
        assert.equal(c.row.days, days);
        assert.equal(c.trace.monetaryCells.length, sourceRecordsForYear(r, y).earnings.length * monetaryFields.length);
        const scope = c.scopes.find((s) => s.rule === 'recognition-preserving-leave');
        assert.ok(scope);
        assert.deepEqual(scope.sources, annualSourceRefs(r, y));
        for (const s of c.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((t) => t !== s))), y).status,
                'unavailable',
                s.rule,
            );
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a),
            q = estimatePdfComparison(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, service);
        assert.equal(p.input.amountServiceDays, service);
        assert.ok(p.assumptions.includes('confirmed-recognition-preserving-leave'));
        assert.equal(q.status, 'calculated');
        for (const [calc, expected] of [
            [q.result.simplified, x.simplified],
            [q.result.detailed.calculation, x.detailed],
        ]) {
            const annual = year({ years: calc.annual }, y);
            assert.deepEqual([annual.net, annual.valorised, calc.final], expected);
        }
        assert.throws(() => privateMakFill(r, a), /EKHO scenario not representable/);
        assert.equal(prepareSimplifiedPdf(get(fixture()), a).status, 'unavailable');
        assert.deepEqual(r, copy);
    });

for (const y of [2006, 2007, 2008, 2010, 2012, 2013, 2016, 2019])
    test(`phase 298 recognition preservation ${y}`, () => {
        const r = get(recognitionPreservingEkhoCareer(y)),
            c = composedEkhoPreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        assert.equal(c.trace.recognitionPreservedLeaveDays, 5);
        assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`) - 5);
        const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, r.recognisedDays);
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
    });

for (const [name, mutate] of [
    [
        'count-only leave',
        (l) => {
            l.earnings.at(-1).unpaidDays = 4;
        },
    ],
    [
        'monetary leave',
        (l) => {
            l.earnings.at(-1).paidPensionContribution = 1;
        },
    ],
    [
        'overlapping leave',
        (l) => {
            l.earnings.push({ ...l.earnings.at(-1), serial: 92 });
        },
    ],
    [
        'partial recognition mismatch',
        (l) => {
            l.insurance.find((i) => i.start === '2013-01-01').recognisedDays--;
            resetComposedService(l);
        },
    ],
    [
        'unidentified leave',
        (l) => {
            l.earnings.at(-1).unpaidLeave = false;
        },
    ],
    [
        'additional independent insurance',
        (l) => {
            l.insurance.push(
                insurance(
                    l.earnings.find((e) => e.category === 'ekho'),
                    { category: 'ekho', ekhoEvidence: true },
                ),
            );
            resetComposedService(l);
        },
    ],
    [
        'regular pay reaches reduced minimum only',
        (l) => {
            l.earnings.find((e) => e.start === '2013-01-01').regular = 1170000;
        },
    ],
    [
        'bonus cannot establish full service',
        (l) => {
            const w = l.earnings.find((e) => e.start === '2013-01-01');
            w.regular = 1170000;
            w.bonus = 100000;
        },
    ],
])
    test(`phase 298 rejects ${name}`, () => {
        const l = recognitionPreservingEkhoCareer(2013);
        mutate(l);
        const r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, 2013)), undefined);
    });

test('phase 298 modern floor regime remains outside the new assumption', () => {
    const r = get(recognitionPreservingEkhoCareer(2021));
    assert.equal(composedEkhoPreparation(r, year(r, 2021)), undefined);
});

test('phase 298 recognition conflict is disclosed before and after composed confirmation', async () => {
    const r = get(ekhoLeaveCareer()),
        view = await renderPreview(r),
        action = previewFind(view, (n) => n.tag === 'button' && n.textContent === '2013: EKHO feltételes számítása');
    assert.ok(action);
    assert.match(previewText(view), /8 nap eltérés\. A közölt elismert szolgálati idő/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /8 nap eltérés\. A közölt elismert szolgálati idő/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('phase 298 full-period regular minimum is an exact monetary boundary', () => {
    const l = recognitionPreservingEkhoCareer(2013),
        w = l.earnings.find((e) => e.start === '2013-01-01');
    w.regular = 12 * 98000;
    let r = get(l),
        c = composedEkhoPreparation(r, year(r, 2013));
    assert.ok(c);
    assert.equal(c.trace.recognitionPreservedLeaveDays, 5);
    w.regular--;
    r = get(l);
    assert.equal(composedEkhoPreparation(r, year(r, 2013)), undefined);
});

test('phase 298 historical ceiling is reduced even when reported service is preserved', () => {
    const l = recognitionPreservingEkhoCareer(2012),
        w = l.earnings.find((e) => e.start === '2012-01-01'),
        cap = 361 * 21700;
    w.regular = cap - 1000000;
    let r = get(l),
        c = composedEkhoPreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.trace.historicalCeiling, cap);
    w.regular++;
    r = get(l);
    assert.equal(composedEkhoPreparation(r, year(r, 2012)), undefined);
});

// Phase 299: a cross-owner wage envelope is money-only, including when
// its actual owner or its exact-anchor neighbour has documented absences.
function crossOwnerAbsenceCareer(y, family, kind, owner = 'neighbour') {
    const l = crossOwnerWageCareer(y, family),
        start = owner === 'neighbour' ? `${y}-01-10` : `${y}-11-10`,
        end = start.slice(0, 8) + '14';
    l.earnings.push(
        wage(y, {
            serial: 999,
            category: 'unpaid',
            start,
            end,
            regular: null,
            unpaidDays: 5,
            ...(kind === 'sickness' ? { sicknessBenefit: true } : { unpaidLeave: true }),
        }),
    );
    if (kind === 'leave')
        l.insurance.find((i) => i.start === `${y}-${owner === 'neighbour' ? '01' : '07'}-01`).recognisedDays -= 5;
    resetComposedService(l);
    return l;
}

for (const family of ['ordinary', 'mandate', 'ekho', 'efo', 'mixed'])
    for (const [y, kind, owner] of [
        [2012, 'leave', 'neighbour'],
        [2018, 'sickness', 'owner'],
    ])
        test(`phase 299 ${family} ${y} ${kind} ${owner}`, () => {
            const l = crossOwnerAbsenceCareer(y, family, kind, owner),
                r = get(l),
                before = structuredClone(r),
                c = phase269Prepare[family](r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            assert.equal(c.trace.crossOwnerEnvelopes, 1);
            assert.equal(c.trace.salary ?? c.trace.regular, 3600000);
            assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`) - 5);
            assert.deepEqual(c.trace.wageAbsences, {
                leaveDays: kind === 'leave' ? 5 : 0,
                sicknessDays: kind === 'sickness' ? 5 : 0,
            });
            assert.equal(c.trace.monetaryCells.length, year(r, y).sources.length * monetaryFields.length);
            assert.equal(c.trace.monetaryCells.filter((x) => x.source.serial === 999).length, monetaryFields.length);
            const scope = c.scopes.find((s) => s.rule === crossOwnerRule);
            assert.ok(scope.sources.some((s) => s.table === 'earnings' && s.serial === 999));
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
            assert.equal(p.input.serviceDays, r.recognisedDays);
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            assert.equal(estimatePdfComparison(r, a).status, 'calculated');
            assert.throws(() => privateMakFill(r, a));
            assert.deepEqual(r, before);
        });

for (const owner of ['neighbour', 'owner'])
    for (const family of ['ekho', 'mixed'])
        test(`phase 299 ${family} recognition-preserving leave in ${owner}`, () => {
            const y = 2012,
                l = crossOwnerAbsenceCareer(y, family, 'preserved', owner),
                r = get(l),
                c = phase269Prepare[family](r, year(r, y));
            assert.ok(c);
            assert.equal(c.row.days, 361);
            assert.equal(c.trace.recognitionPreservedLeaveDays, 5);
            const scope = c.scopes.find((s) => s.rule === 'recognition-preserving-leave');
            assert.deepEqual(scope.sources, annualSourceRefs(r, y));
            const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
            assert.equal(p.status, 'prepared');
            assert.equal(p.input.serviceDays, 7305);
            assert.equal(p.input.amountServiceDays, 7305);
            assert.ok(p.assumptions.includes('confirmed-recognition-preserving-leave'));
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                'unavailable',
            );
        });

for (const [name, mutate] of [
    ['overlapping absence', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 998 })],
    [
        'unknown absence',
        (l) => {
            l.earnings.at(-1).unpaidLeave = false;
        },
    ],
    [
        'count-only absence',
        (l) => {
            l.earnings.at(-1).unpaidDays = 4;
        },
    ],
    [
        'unexplained recognition deficit',
        (l) => {
            l.insurance.find((i) => i.start === '2012-07-01').recognisedDays--;
            resetComposedService(l);
        },
    ],
    [
        'cross-boundary absence',
        (l) => {
            Object.assign(l.earnings.at(-1), { start: '2012-06-29', end: '2012-07-03' });
        },
    ],
    [
        'positive absence money',
        (l) => {
            l.earnings.at(-1).bonus = 1;
        },
    ],
])
    test(`phase 299 rejects ${name}`, () => {
        const l = crossOwnerAbsenceCareer(2012, 'mixed', 'leave');
        mutate(l);
        const r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, 2012)), undefined);
    });

test('phase 299 modern cross-owner absence floor remains unresolved', () => {
    const r = get(crossOwnerAbsenceCareer(2021, 'ekho', 'leave'));
    assert.equal(composedEkhoPreparation(r, year(r, 2021)), undefined);
});

test('phase 299 reduced actual owner ceiling includes bonus, not spill days', () => {
    const y = 2012,
        l = crossOwnerAbsenceCareer(y, 'ekho', 'leave', 'owner'),
        w = l.earnings.find((e) => e.serial === 986);
    w.regular = (184 - 5) * 21700 - 1;
    w.bonus = 1;
    let r = get(l),
        c = composedEkhoPreparation(r, year(r, y));
    assert.ok(c);
    assert.equal(c.row.days, 361);
    w.bonus++;
    r = get(l);
    assert.equal(composedEkhoPreparation(r, year(r, y)), undefined);
});

test('phase 299 preserved service requires actual owner full-period minimum', () => {
    const y = 2012,
        l = crossOwnerAbsenceCareer(y, 'mixed', 'preserved', 'owner'),
        w = l.earnings.find((e) => e.serial === 986);
    w.regular = 6 * 93000;
    let r = get(l),
        c = composedMixedRegimePreparation(r, year(r, y));
    assert.ok(c);
    w.regular--;
    w.bonus = 1;
    r = get(l);
    assert.equal(composedMixedRegimePreparation(r, year(r, y)), undefined);
});

test('phase 299 original 2011 wage records compose unchanged with special cross-absence payments', () => {
    const y = 2011,
        l = mixedEkho2011Career(),
        r = get(l),
        before = structuredClone(r),
        records = sourceRecordsForYear(r, y);
    const wages = records.earnings.filter((e) => e.category === 'employee'),
        absences = records.earnings.filter((e) => e.category === 'unpaid');
    const group = distinctOverlappingWages(y, records.insurance, wages, absences, false, true);
    assert.ok(group);
    assert.equal(group.crossOwnerEnvelopes, 1);
    assert.equal(
        [...group.components.values()].reduce((n, c) => n + c.row.days, 0),
        360,
    );
    assert.equal(
        [...group.components.values()].reduce((n, c) => n + (c.trace.recognitionPreservedLeaveDays ?? 0), 0),
        5,
    );
    const original = composedMixedRegimePreparation(r, year(r, y));
    assert.ok(original);
    assert.deepEqual(r, before);
    // Independently constructed counterfactual: both mandate reports start
    // inside the second owner and do not cross the five leave days.
    l.earnings.find((e) => e.serial === 302).start = '2011-05-01';
    l.earnings.find((e) => e.serial === 303).start = '2011-05-02';
    const q = get(l),
        c = composedMixedRegimePreparation(q, year(q, y));
    assert.ok(c);
    assert.equal(c.row.days, 360);
    assert.equal(c.row.regular, 4610000);
    assert.equal(c.trace.historicalCeiling, 7560000);
    assert.deepEqual(c.row, original.row);
    const p = estimatePdfComparison(q, accepted(q, ...c.scopes));
    assert.equal(p.status, 'calculated');
    assert.equal(p.result.simplified.final, 279010);
    assert.equal(p.result.detailed.calculation.final, 279040);
});

test('phase 299 spill into neighbour leave does not restore paid days or consume absence twice', () => {
    const y = 2012,
        l = crossOwnerAbsenceCareer(y, 'ordinary', 'leave');
    Object.assign(l.earnings.at(-1), { start: '2012-06-20', end: '2012-06-24' });
    const r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, y));
    assert.ok(c);
    assert.equal(c.row.days, 361);
    assert.equal(c.row.regular, 3600000);
    assert.equal(c.trace.monetaryCells.filter((x) => x.source.serial === 999).length, monetaryFields.length);
    assert.ok(
        c.scopes.find((s) => s.rule === crossOwnerRule).sources.some((s) => s.table === 'earnings' && s.serial === 999),
    );
});

test('phase 299 forward spill with leave uses unmatched first owner days', () => {
    const y = 2012,
        l = crossOwnerAbsenceCareer(y, 'ordinary', 'leave'),
        a = l.earnings.find((e) => e.start === '2012-01-01'),
        b = l.earnings.find((e) => e.serial === 986);
    a.end = '2012-07-12';
    b.start = '2012-07-01';
    const r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, y));
    assert.ok(c);
    assert.equal(c.row.days, 361);
    a.regular = (182 - 5) * 21700 + 1;
    const q = get(l);
    assert.equal(composedOverlappingWagePreparation(q, year(q, y)), undefined);
});

test('phase 299 mixed recognition-preserving leave disclosed before and after confirmation', async () => {
    const r = get(crossOwnerAbsenceCareer(2012, 'mixed', 'preserved', 'owner')),
        view = await renderPreview(r),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2012: vegyes keresetek feltételes számítása',
        );
    assert.ok(action);
    assert.match(previewText(view), /5 nap eltérés\. A közölt elismert szolgálati idő/);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /5 nap eltérés\. A közölt elismert szolgálati idő/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

for (const family of ['mandate', 'ekho', 'mixed'])
    for (const [y, kind] of [
        [2012, 'leave'],
        [2018, 'sickness'],
    ])
        test(`phase 300 ${family} ${y} ${kind} on both sides of the owner boundary`, () => {
            const l = crossSpecialAbsenceCareer(y, family, kind),
                r = get(l),
                copy = structuredClone(r),
                c = phase269Prepare[family](r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            const expected = days(`${y}-01-01`, `${y}-12-31`) - 4;
            assert.equal(c.row.days, expected);
            assert.equal(c.trace.salary, 3600000);
            assert.ok(c.trace.specialCrossRelationship);
            assert.ok(c.trace.specialAbsenceEnvelope);
            if (y <= 2012) assert.equal(c.trace.historicalCeiling, expected * 21700);
            const cross = c.scopes.find((s) => s.rule === specialCrossRule),
                absence = c.scopes.find((s) => s.rule === specialEnvelopeRule);
            assert.equal(cross.sources.filter((s) => s.table === 'insurance').length, 2);
            assert.equal(absence.sources.filter((s) => s.table === 'insurance').length, 2);
            for (const serial of [998, 999])
                assert.ok(absence.sources.some((s) => s.table === 'earnings' && s.serial === serial));
            assert.equal(c.trace.monetaryCells.length, year(r, y).sources.length * monetaryFields.length);
            for (const scope of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                    'unavailable',
                    scope.rule,
                );
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.equal(p.input.serviceDays, r.recognisedDays);
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            assert.ok(p.assumptions.includes('confirmed-special-payment-cross-relationship'));
            assert.ok(p.assumptions.includes('confirmed-special-payment-absence-envelope'));
            assert.equal(estimatePdfComparison(r, a).status, 'calculated');
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.throws(() => privateMakFill(r, a));
            assert.deepEqual(r, copy);
        });

for (const family of ['mandate', 'ekho', 'mixed'])
    for (const [name, mutate] of [
        ['fully absent special window', (l, e) => Object.assign(e, { start: '2012-06-29', end: '2012-07-02' })],
        [
            'cross-boundary absence',
            (l, _e) => {
                Object.assign(
                    l.earnings.find((a) => a.serial === 998),
                    { start: '2012-06-30', end: '2012-07-01' },
                );
            },
        ],
        [
            'count-only absence',
            (l, _e) => {
                l.earnings.find((a) => a.serial === 998).unpaidDays = 1;
            },
        ],
        [
            'one-day uninsured gap',
            (l, _e) => {
                const i = l.insurance.find((i) => i.start === '2012-07-01');
                i.start = '2012-07-02';
                i.recognisedDays--;
            },
        ],
        [
            'separate special insurance',
            (l, e) => l.insurance.push(insurance(e, { category: e.category, ekhoEvidence: e.ekhoEvidence })),
        ],
    ])
        test(`phase 300 ${family} rejects ${name}`, () => {
            const l = crossSpecialAbsenceCareer(2012, family),
                e = l.earnings.find((e) => e.category === (family === 'ekho' ? 'ekho' : 'contractor'));
            mutate(l, e);
            resetComposedService(l);
            const r = get(l);
            assert.equal(phase269Prepare[family](r, year(r, 2012)), undefined);
        });

for (const [y, family] of [
    [2007, 'ekho'],
    [2008, 'ekho'],
    [2012, 'mandate'],
    [2012, 'ekho'],
    [2012, 'mixed'],
])
    test(`phase 300 ${family} ${y} paid-window ceiling boundary`, () => {
        const l = crossSpecialAbsenceCareer(y, family),
            e = l.earnings.find((e) => e.category === (family === 'mandate' ? 'contractor' : 'ekho'));
        const cap = 17 * mixedDailyCeiling(y) * (e.category === 'ekho' && y <= 2007 ? 2 : 1);
        Object.assign(e, {
            contributionBase: cap,
            paidPensionContribution: Math.round(cap * (e.category === 'ekho' ? (y <= 2007 ? 0.04 : 0.039) : 0.1)),
        });
        let r = get(l),
            c = phase269Prepare[family](r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        e.contributionBase++;
        e.paidPensionContribution = Math.round(
            e.contributionBase * (e.category === 'ekho' ? (y <= 2007 ? 0.04 : 0.039) : 0.1),
        );
        r = get(l);
        assert.equal(phase269Prepare[family](r, year(r, y)), undefined);
    });

test('phase 300 same-window mandate group across owners shares reduced ceiling', () => {
    const y = 2012,
        l = crossSpecialAbsenceCareer(y, 'mandate'),
        m = l.earnings.find((e) => e.category === 'contractor');
    const limit = 17 * 21700;
    Object.assign(m, { contributionBase: 100000, paidPensionContribution: 10000 });
    const n = {
        ...m,
        serial: 997,
        contributionBase: limit - 100000,
        paidPensionContribution: Math.round((limit - 100000) / 10),
    };
    l.earnings.push(n);
    let r = get(l),
        c = composedMandatePreparation(r, year(r, y));
    assert.ok(c);
    assert.equal(c.trace.mandateBase, limit);
    assert.equal(c.trace.sameWindowMandateGroups, 1);
    n.contributionBase++;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, y)), undefined);
});

test('phase 300 unchanged mixed 2011 has full scoped parity and no legacy bypass', () => {
    const y = 2011,
        r = get(mixedEkho2011Career()),
        copy = structuredClone(r),
        c = composedMixedRegimePreparation(r, year(r, y));
    assert.ok(c);
    assert.equal(c.trace.recognitionPreservedLeaveDays, 5);
    assert.equal(c.trace.salary, 3600000);
    assert.equal(c.trace.mandateBase, 400000);
    assert.equal(c.trace.ekhoOriginalBase, 1000000);
    assert.equal(c.trace.historicalCeiling, 7560000);
    assert.equal(c.row.days, 360);
    for (const rule of [
        specialCrossRule,
        specialEnvelopeRule,
        'recognition-preserving-leave',
        'other-work-standard-mandate-regime',
        'distinct-overlapping-mandate-payments',
        crossOwnerRule,
    ])
        assert.ok(
            c.scopes.some((s) => s.rule === rule),
            rule,
        );
    for (const s of c.scopes)
        assert.equal(
            year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((t) => t !== s))), y).status,
            'unavailable',
            s.rule,
        );
    const a = accepted(r, ...c.scopes),
        p = prepareSimplifiedPdf(r, a),
        v = estimatePdfComparison(r, a);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7305);
    assert.equal(v.status, 'calculated');
    assert.equal(v.result.simplified.final, 279010);
    assert.equal(v.result.detailed.calculation.final, 279040);
    for (const t of [
        [y],
        { confirmations: [], legacyYears: [y] },
        accepted(r, legacyAuditScope(r, y, 'ekho')),
        accepted(get(mixedEkho2011Career()), ...c.scopes),
    ])
        assert.equal(year(prepareSimplifiedPdf(r, t), y).status, 'unavailable');
    const scope = c.scopes.find((s) => s.rule === specialEnvelopeRule);
    assert.equal(
        year(
            prepareSimplifiedPdf(
                r,
                accepted(r, ...c.scopes.filter((s) => s !== scope), {
                    ...scope,
                    sources: scope.sources.filter((s) => s.serial !== 306),
                }),
            ),
            y,
        ).status,
        'unavailable',
    );
    assert.throws(
        () => privateModeComparison(r, { confirmations: [...a.confirmations, a.confirmations[0]] }),
        /Unmatched confirmation/,
    );
    assert.throws(() => privateMakFill(r, a), /EKHO scenario not representable/);
    assert.deepEqual(r, copy);
});
