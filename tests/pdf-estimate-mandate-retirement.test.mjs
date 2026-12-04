import { composedOverlappingWagePreparation } from '../dist/pdf/overlapping-wage-composition.js';
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { ordinaryAbsencePreparation, reconcileOrdinaryAbsences } from '../dist/pdf/ordinary-absence.js';
import { annualSourceRefs, confirmPreparationAssumption, monetaryFields } from '../dist/pdf/preparation-contracts.js';
import { sourceRecordsForYear } from '../dist/pdf/source-records.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { proportionalPeriodService } from '../dist/pdf/proportional-service.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import { dailyCeiling as mixedDailyCeiling } from '../dist/historical.js';
import {
    PreviewElement,
    accepted,
    career,
    concurrentMandateCareer,
    crossOwnerWageCareer,
    days,
    distinctWageCareer,
    get,
    historicalMixedCareer,
    insurance,
    mixed2010Career,
    mixed2010UnexplainedCareer,
    mixedRegimeCareer,
    otherWorkCareer,
    otherWorkRule,
    partialMandateCareer,
    partitionWageCareer,
    phase268Career,
    phase269Prepare,
    previewFind,
    previewText,
    renderPreview,
    resetComposedService,
    sameWindowAbsenceCareer,
    wage,
    year,
} from './pdf-estimate-fixtures.mjs';
import {
    assertRetiredMandateAcceptance,
    auditComparable,
    frozenMandateObservation,
    legacyAuditScope,
} from './pdf-estimate-retirement-fixtures.mjs';

// Phase 283: observed legacy checkpoints, captured before any retirement.
// These synthetic observations are software compatibility evidence only.
// [label, year, fixture, composed available, regular, bonus, days, cap,
//  service, simplified [final, net, valorised], detailed [final, net, valorised]]
const mandateRetirementCheckpoints = [
    [
        'original',
        1997,
        () => concurrentMandateCareer(1997),
        true,
        750000,
        0,
        365,
        1204500,
        7670,
        [285255, 526637, 6812050],
        [285285, 528100, 6830974],
    ],
    [
        'original',
        1998,
        () => concurrentMandateCareer(1998),
        true,
        750000,
        0,
        365,
        1565850,
        7670,
        [283765, 545453, 5959074],
        [283795, 546955, 5975483],
    ],
    [
        'original',
        2004,
        partialMandateCareer,
        true,
        1300000,
        0,
        356,
        5162000,
        7661,
        [272405, 999430, 5178047],
        [272410, 1000170, 5181881],
    ],
    [
        'original',
        2006,
        () => concurrentMandateCareer(2006),
        true,
        750000,
        0,
        365,
        6325450,
        7305,
        [261145, 635670, 2780421],
        [261155, 637023, 2786339],
    ],
    [
        'original',
        2010,
        mixed2010Career,
        true,
        2150000,
        100000,
        355,
        7249100,
        7295,
        [258955, 1640542, 5984697],
        [258970, 1642894, 5993277],
    ],
    [
        'unexplained deficit',
        2010,
        mixed2010UnexplainedCareer,
        true,
        2150000,
        100000,
        351,
        7167420,
        7291,
        [259060, 1638557, 5977456],
        [259075, 1640908, 5986032],
    ],
    [
        'no bonus',
        2010,
        () => {
            const l = mixed2010Career();
            l.earnings.find((w) => w.start === '2010-01-01').bonus = 0;
            return l;
        },
        true,
        2150000,
        0,
        355,
        7249100,
        7295,
        [258550, 1575462, 5747285],
        [258565, 1577815, 5755869],
    ],
    [
        'adequate wage',
        2006,
        () => {
            const l = concurrentMandateCareer(2006);
            l.earnings.find((w) => w.start === '2006-01-01').regular = 900000;
            return l;
        },
        true,
        1050000,
        0,
        365,
        6325450,
        7305,
        [262775, 846738, 3703632],
        [262785, 848091, 3709550],
    ],
];

for (const [
    label,
    y,
    fixture,
    composable,
    regular,
    bonus,
    days,
    cap,
    service,
    simplified,
    detailed,
] of mandateRetirementCheckpoints)
    test(`phase 292 frozen mandate checkpoint ${y} ${label}`, () => {
        const r = get(fixture()),
            copy = structuredClone(r),
            entry = year(r, y),
            old = frozenMandateObservation(r, entry),
            next = composedMandatePreparation(r, entry);
        assert.ok(old);
        assert.equal(!!next, composable);
        assert.deepEqual(old.row, { year: y, regular, bonus, exempt: 0, days, capAlreadyApplied: true });
        assert.equal(old.trace.annualLimit, cap);
        const scope = legacyAuditScope(r, y, 'concurrent-mandate'),
            a = accepted(r, ...next.scopes);
        const p = prepareSimplifiedPdf(r, a),
            q = estimatePdfComparison(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, y).status, 'composed-mandate-scenario');
        assert.equal(p.input.serviceDays, service);
        assert.equal(p.input.amountServiceDays, service);
        assert.equal(q.status, 'calculated');
        assert.equal(q.result.detailed.status, 'conditional-calculated');
        for (const [calc, expected] of [
            [q.result.simplified, simplified],
            [q.result.detailed.calculation, detailed],
        ]) {
            const annual = calc.annual.find((e) => e.year === y);
            assert.equal(annual.days, days);
            assert.equal(annual.ceiling, cap);
            assert.deepEqual([calc.final, annual.net, annual.valorised], expected);
        }
        assert.equal(year(prepareSimplifiedPdf(r, []), y).status, 'unavailable');
        assert.equal(
            year(prepareSimplifiedPdf(r, accepted(r, { ...scope, sources: scope.sources.slice(1) })), y).status,
            'unavailable',
        );
        assert.equal(year(prepareSimplifiedPdf(r, accepted(get(fixture()), scope)), y).status, 'unavailable');
        assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).concurrentMandateScenarioAvailable, true);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assertRetiredMandateAcceptance(r, y);
        assert.throws(() => privateMakFill(r, a), /Concurrent mandate scenario/);
        assert.throws(() => privateModeComparison(r, [y]), /Comparison unavailable/);
        if (next) {
            auditComparable(r, y, 'concurrent-mandate', frozenMandateObservation, composedMandatePreparation);
            assert.equal(next.trace.historicalCeiling, cap);
            assert.equal(
                next.trace.monetaryCells.length,
                sourceRecordsForYear(r, y).earnings.length * monetaryFields.length,
            );
            assert.throws(() => privateMakFill(r, accepted(r, ...next.scopes)), /mandate scenario/i);
        } else assert.equal(composedMixedRegimePreparation(r, entry), undefined);
        assert.deepEqual(r, copy);
    });

// Probe the old domain rather than changing the fixtures to manufacture parity.
// Compare the raw preparation proposals independently of the dispatch order.
function mandateAuditOutcome(l, y) {
    const r = get(l),
        entry = year(r, y),
        old = frozenMandateObservation(r, entry),
        next = composedMandatePreparation(r, entry);
    if (old && next) {
        const { capDays, ...row } = next.row;
        assert.deepEqual(row, old.row);
        assert.equal(capDays, old.row.days);
        assert.equal(old.trace.mandateBase, next.trace.mandateBase);
        assert.equal(old.trace.annualLimit, next.trace.historicalCeiling);
        assert.equal(
            next.trace.monetaryCells.length,
            sourceRecordsForYear(r, y).earnings.length * monetaryFields.length,
        );
    }
    const pooled = next?.trace.pooledService;
    if (pooled && pooled.amountDays < pooled.insuredDays) {
        assert.equal(old, undefined);
        const p = prepareSimplifiedPdf(r, accepted(r, legacyAuditScope(r, y, 'concurrent-mandate'))),
            q = prepareSimplifiedPdf(r, accepted(r, ...next.scopes));
        assert.equal(year(p, y).status, 'unavailable');
        assert.equal(q.status, 'prepared');
        assert.equal(q.input.serviceDays - q.input.amountServiceDays, pooled.insuredDays - pooled.amountDays);
        return 'composed-reduced';
    }
    return old ? (next ? 'both' : 'legacy-only') : next ? 'composed-only' : 'neither';
}

for (const [y, minimum] of [
    [1997, 204000],
    [1998, 234000],
    [2006, 750000],
])
    test(`phase 283 full-year mandate domain ${y}`, () => {
        const counts = {},
            byVariant = {};
        for (const gross of [
            1,
            minimum - 1,
            minimum,
            minimum + 1,
            600000,
            900000,
            mixedDailyCeiling(y) * 365 - 150000,
            mixedDailyCeiling(y) * 365 - 149999,
        ])
            for (const variant of [
                'overlap',
                'disjoint',
                'above-window',
                'duplicate-payment',
                'duplicate-ref',
                'missing-contribution',
                'negative-workdays',
                'wage-bonus',
            ]) {
                const l = concurrentMandateCareer(y),
                    w = l.earnings.find((r) => r.start === `${y}-01-01`),
                    m = l.earnings.at(-1),
                    first = l.earnings.at(-2);
                w.regular = gross;
                if (variant === 'disjoint') m.start = `${y}-05-01`;
                if (variant === 'above-window') Object.assign(m, { start: `${y}-05-01`, end: `${y}-05-01` });
                if (variant === 'duplicate-payment')
                    Object.assign(m, { start: first.start, end: first.end, contributionBase: first.contributionBase });
                if (variant === 'duplicate-ref') m.serial = first.serial;
                if (variant === 'missing-contribution') m.paidPensionContribution = null;
                if (variant === 'negative-workdays') l.insurance.find((r) => r.start === w.start).tenHourWorkdays = -1;
                if (variant === 'wage-bonus') w.bonus = 1;
                const outcome = mandateAuditOutcome(l, y);
                counts[outcome] = (counts[outcome] ?? 0) + 1;
                byVariant[variant] ??= {};
                byVariant[variant][outcome] = (byVariant[variant][outcome] ?? 0) + 1;
            }
        const common = y === 2006 ? 4 : 5; // adequate wages, without pooling
        assert.deepEqual(counts, {
            neither: y === 2006 ? 43 : 41,
            both: 12,
            'composed-reduced': 2,
            'composed-only': y === 2006 ? 7 : 9,
        });
        for (const variant of ['overlap', 'disjoint'])
            assert.deepEqual(byVariant[variant], { both: 6, 'composed-reduced': 1, neither: 1 });
        assert.deepEqual(byVariant['above-window'], { neither: 8 - common, 'composed-only': common });
        for (const variant of ['duplicate-payment', 'duplicate-ref', 'missing-contribution', 'negative-workdays'])
            assert.deepEqual(byVariant[variant], { neither: 8 });
        assert.deepEqual(byVariant['wage-bonus'], { neither: y === 2006 ? 5 : 4, 'composed-only': y === 2006 ? 3 : 4 });
    });

test('phase 283 2004 absence domain', () => {
    const counts = {},
        byVariant = {};
    for (const gross of [100000, 600000, 1200000, 5062000, 5062001])
        for (const variant of [
            'normal',
            'wrong-count',
            'duplicate-ref',
            'absence-money',
            'mandate-overlap',
            'unexplained-deficit',
            'wage-bonus',
        ]) {
            const l = partialMandateCareer(gross),
                w = l.earnings.find((r) => r.start === '2004-01-01'),
                a = l.earnings.at(-2),
                m = l.earnings.at(-1);
            if (variant === 'wrong-count') a.unpaidDays--;
            if (variant === 'duplicate-ref') m.serial = a.serial;
            if (variant === 'absence-money') a.regular = 1;
            if (variant === 'mandate-overlap') m.start = '2004-02-01';
            if (variant === 'unexplained-deficit') {
                l.insurance.at(-1).recognisedDays--;
                resetComposedService(l);
            }
            if (variant === 'wage-bonus') w.bonus = 1;
            const outcome = mandateAuditOutcome(l, 2004);
            counts[outcome] = (counts[outcome] ?? 0) + 1;
            byVariant[variant] ??= {};
            byVariant[variant][outcome] = (byVariant[variant][outcome] ?? 0) + 1;
        }
    assert.deepEqual(counts, { neither: 30, both: 2, 'composed-only': 3 });
    assert.deepEqual(byVariant.normal, { neither: 3, both: 2 });
    for (const variant of ['wrong-count', 'duplicate-ref', 'absence-money', 'unexplained-deficit'])
        assert.deepEqual(byVariant[variant], { neither: 5 });
    assert.deepEqual(byVariant['mandate-overlap'], { neither: 3, 'composed-only': 2 });
    assert.deepEqual(byVariant['wage-bonus'], { neither: 4, 'composed-only': 1 });
});

test('phase 283 2010 bonus and unidentified deficit domain', () => {
    const counts = {},
        byVariant = {};
    for (const bonus of [0, 1, 100000])
        for (const extra of [0, 1, 4])
            for (const variant of [
                'normal',
                'transition',
                'missing-contribution',
                'contradictory-contribution',
                'duplicate-ref',
                'below-minimum',
                'mandate-reduced-cap',
            ]) {
                const l = mixed2010UnexplainedCareer(extra),
                    w = l.earnings.find((r) => r.start === '2010-01-01'),
                    m = l.earnings.at(-2),
                    e = l.earnings.at(-1);
                w.bonus = bonus;
                if (variant === 'transition') m.start = '2010-01-10';
                if (variant === 'missing-contribution') m.paidPensionContribution = null;
                if (variant === 'contradictory-contribution') m.paidPensionContribution = 1;
                if (variant === 'duplicate-ref') e.serial = m.serial;
                if (variant === 'below-minimum') w.regular = 100000;
                if (variant === 'mandate-reduced-cap') {
                    m.contributionBase = 4800000;
                    m.paidPensionContribution = 456000;
                }
                const outcome = mandateAuditOutcome(l, 2010);
                counts[outcome] = (counts[outcome] ?? 0) + 1;
                byVariant[variant] ??= {};
                byVariant[variant][outcome] = (byVariant[variant][outcome] ?? 0) + 1;
            }
    assert.deepEqual(counts, { both: 9, neither: 54 });
    assert.deepEqual(byVariant.normal, { both: 9 });
    assert.deepEqual(byVariant['contradictory-contribution'], { neither: 9 });
    for (const variant of [
        'transition',
        'missing-contribution',
        'duplicate-ref',
        'below-minimum',
        'mandate-reduced-cap',
    ])
        assert.deepEqual(byVariant[variant], { neither: 9 });
});

// Structural failure cannot be overridden by year-only acceptance, nor offered
// as an available conditional calculation by the blocked-year diagnostic.
for (const [y, fixture] of [
    [1997, () => concurrentMandateCareer(1997)],
    [1998, concurrentMandateCareer],
    [2004, partialMandateCareer],
    [2006, () => concurrentMandateCareer(2006)],
    [2010, mixed2010Career],
])
    test(`phase 283 malformed source cannot use legacy bypass ${y}`, () => {
        for (const mutate of [
            (l) => (l.earnings.at(-1).serial = l.earnings.at(-2).serial),
            (l) => (l.earnings.at(-1).serial = 0),
            (l) => (l.insurance.find((i) => i.start === `${y}-01-01`).tenHourWorkdays = -1),
            (l) => (l.insurance.find((i) => i.start === `${y}-01-01`).tenHourWorkdays = 1),
        ]) {
            const l = fixture();
            mutate(l);
            const r = get(l),
                copy = structuredClone(r),
                entry = year(r, y);
            assert.equal(frozenMandateObservation(r, entry), undefined);
            assert.equal(composedMandatePreparation(r, entry), undefined);
            for (const a of [[y], { confirmations: [], legacyYears: [y] }])
                assert.equal(year(prepareSimplifiedPdf(r, a), y).status, 'unavailable');
            const d = blockedYearProbe(r).years.find((e) => e.year === y);
            assert.equal(d.concurrentMandateScenarioAvailable, false);
            if (y === 2010) assert.equal(d.composedMandateCheck, 'unresolved');
            assert.deepEqual(r, copy);
        }
    });

// Phase 284: bonuses are monetary components, not new paid days or evidence
// for a minimum that regular wages alone cannot establish.
for (const family of ['ordinary', 'mandate', 'ekho', 'efo', 'mixed'])
    for (const [y, kind] of [
        [2012, 'leave'],
        [2018, 'sickness'],
        [2021, 'leave'],
    ])
        test(`phase 284 ${family} ${y} bonuses on anchors and extras`, () => {
            const l = sameWindowAbsenceCareer(y, kind, family),
                prepare = phase269Prepare[family],
                a = l.earnings.find((e) => e.start === `${y}-01-01`),
                b = l.earnings.find((e) => e.serial === 986),
                extra = l.earnings.find((e) => e.serial === 985);
            a.bonus = 10000;
            b.bonus = 20000;
            extra.bonus = 30000;
            const r = get(l),
                copy = structuredClone(r),
                entry = year(r, y),
                c = prepare(r, entry);
            assert.ok(c, JSON.stringify(entry.issues));
            assert.equal(c.row.bonus, 60000);
            assert.equal(c.trace.bonus, 60000);
            assert.equal(c.trace.salary ?? c.trace.regular, 3800001);
            assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`) - 10);
            assert.deepEqual(
                c.trace.monetaryCells
                    .filter((x) => x.role === 'bonus')
                    .map((x) => x.value)
                    .sort((a, b) => a - b),
                [10000, 20000, 30000],
            );
            assert.equal(c.trace.monetaryCells.length, entry.sources.length * monetaryFields.length);
            for (const scope of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                    'unavailable',
                    scope.rule,
                );
            const token = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, token),
                result = estimatePdfComparison(r, token);
            assert.equal(p.status, 'prepared');
            assert.deepEqual(year(p, y).row, c.row);
            assert.equal(p.input.serviceDays, r.recognisedDays);
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            assert.equal(result.status, 'calculated');
            assert.equal(result.result.detailed.status, 'conditional-calculated');
            assert.throws(() => privateMakFill(r, token));
            assert.deepEqual(r, copy);
            // Move only bonus money to the anchor in a separate reference history.
            a.bonus = 60000;
            b.bonus = 0;
            extra.bonus = 0;
            const q = get(l),
                d = prepare(q, year(q, y));
            assert.ok(d);
            assert.deepEqual(d.row, c.row);
            assert.equal(year(prepareSimplifiedPdf(q, token), y).status, 'unavailable');
            const reference = estimatePdfComparison(q, accepted(q, ...d.scopes));
            assert.equal(reference.status, 'calculated');
            assert.deepEqual(result.result.simplified, reference.result.simplified);
            assert.deepEqual(result.result.detailed.calculation, reference.result.detailed.calculation);
        });

for (const [label, fixture] of [
    ['partition', partitionWageCareer],
    ['cross-owner', crossOwnerWageCareer],
])
    for (const family of ['mandate', 'ekho', 'efo', 'mixed'])
        test(`phase 284 ${label} ${family} retains bonuses`, () => {
            const y = 2021,
                l = fixture(y, family),
                prepare = phase269Prepare[family];
            l.earnings.find((e) => e.start === `${y}-01-01`).bonus = 10000;
            l.earnings.find((e) => e.serial === 986).bonus = 20000;
            const r = get(l),
                c = prepare(r, year(r, y));
            assert.ok(c);
            assert.equal(c.row.bonus, 30000);
            assert.equal(c.trace.bonus, 30000);
            assert.equal(c.row.days, 365);
            assert.equal(c.trace.salary, 3600000);
            assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
        });

test('phase 284 annual cap includes money-only bonuses in ordinary and EFO paths', () => {
    for (const family of ['ordinary', 'efo']) {
        const y = 2012,
            l = family === 'ordinary' ? distinctWageCareer(y) : phase268Career(y, null, family),
            prepare = phase269Prepare[family],
            a = l.earnings.find((e) => e.start === '2012-01-01'),
            b = l.earnings.find((e) => e.serial === 985),
            cap = 366 * 21700;
        a.regular = cap - 300000 - 10000;
        b.bonus = 10000;
        let r = get(l),
            c = prepare(r, year(r, y));
        assert.ok(c);
        assert.equal(c.row.bonus, 10000);
        if (family === 'efo') assert.equal(c.trace.historicalCeiling.ordinaryGross, cap);
        else assert.equal(c.trace.annualLimit, cap);
        b.bonus++;
        r = get(l);
        assert.equal(prepare(r, year(r, y)), undefined);
    }
});

test('phase 284 historical cap includes bonus in each reporting window and exact paid owner', () => {
    const l = sameWindowAbsenceCareer(2012, 'leave', 'ordinary'),
        a = l.earnings.find((e) => e.start === '2012-01-01'),
        b = l.earnings.find((e) => e.serial === 986),
        cap = 356 * 21700;
    l.earnings = l.earnings.filter((e) => e.serial !== 985);
    a.regular = cap / 2 - 1;
    b.regular = cap - a.regular - 10000;
    b.bonus = 10000;
    let r = get(l);
    assert.ok(composedOverlappingWagePreparation(r, year(r, 2012)));
    b.bonus++;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
    const q = distinctWageCareer(2012),
        w = q.earnings.find((e) => e.serial === 985);
    w.bonus = 61 * 21700 - w.regular;
    r = get(q);
    assert.ok(composedOverlappingWagePreparation(r, year(r, 2012)));
    w.bonus++;
    r = get(q);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
});

test('phase 284 extra bonus spanning leave uses reduced payment window', () => {
    const l = sameWindowAbsenceCareer(2012, 'leave', 'ordinary'),
        w = l.earnings.find((e) => e.serial === 985);
    Object.assign(w, { start: '2012-09-20', end: '2012-10-10', regular: 228700, bonus: 10000 });
    let r = get(l),
        c = composedOverlappingWagePreparation(r, year(r, 2012));
    assert.ok(c);
    assert.equal(c.trace.wageAbsences.spanningPayments, 1);
    assert.equal(c.row.bonus, 10000);
    w.bonus++;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2012)), undefined);
});

test('phase 284 bonuses cannot cure deficient regular wage minimum or duplicate-looking regular payments', () => {
    const l = sameWindowAbsenceCareer(2018, 'leave', 'ordinary'),
        a = l.earnings.find((e) => e.start === '2018-01-01'),
        b = l.earnings.find((e) => e.serial === 986),
        minimum = 11 * 138000 + 21 * 4600;
    a.regular = 800000;
    b.regular = minimum - a.regular - 1;
    b.bonus = 100000;
    let r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2018)), undefined);
    b.regular++;
    r = get(l);
    assert.ok(composedOverlappingWagePreparation(r, year(r, 2018)));
    b.regular = a.regular = 1800000;
    r = get(l);
    assert.equal(composedOverlappingWagePreparation(r, year(r, 2018)), undefined);
});

for (const [label, mutate] of [
    ['negative', (w) => (w.bonus = -1)],
    ['fractional', (w) => (w.bonus = 0.5)],
    ['above bound', (w) => (w.bonus = 1e12 + 1)],
    [
        'bonus-only',
        (w) => {
            w.regular = 0;
            w.bonus = 10000;
        },
    ],
    ['profit share', (w) => (w.profitShare = 1)],
    ['exempt bonus', (w) => (w.exemptBonus = 1)],
])
    test(`phase 284 rejects ${label} payment`, () => {
        const l = distinctWageCareer(2018);
        mutate(l.earnings.find((e) => e.serial === 985));
        const r = get(l);
        assert.equal(composedOverlappingWagePreparation(r, year(r, 2018)), undefined);
    });

for (const y of [1997, 2013, 2020, 2024])
    test(`phase 284 ordinary bonus boundary ${y}`, () => {
        const l = y === 1997 ? concurrentMandateCareer(y) : distinctWageCareer(y);
        if (y === 1997) {
            l.earnings = l.earnings.filter((e) => e.category !== 'contractor');
            l.earnings.push(
                wage(y, {
                    serial: 985,
                    start: '1997-03-01',
                    end: '1997-04-30',
                    regular: 150000,
                    paidPensionContribution: 10500,
                }),
            );
        }
        l.earnings.find((e) => e.serial === 985).bonus = 10000;
        const r = get(l),
            c = composedOverlappingWagePreparation(r, year(r, y));
        assert.ok(c);
        assert.equal(c.row.bonus, 10000);
        assert.equal(c.row.days, days(`${y}-01-01`, `${y}-12-31`));
        assert.equal(c.trace.annualLimit !== null, y <= 2012);
        assert.equal(c.trace.assumedOrdinaryFloor, y >= 2020);
        assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
    });

test('phase 284 cross-owner and partition cap include bonus without counting spill days', () => {
    for (const [fixture, cap] of [
        [crossOwnerWageCareer, 184 * 21700],
        [partitionWageCareer, 184 * 21700],
    ]) {
        const l = fixture(2012, 'ekho'),
            b = l.earnings.find((e) => e.serial === 986);
        b.regular = cap - 10000;
        b.bonus = 10000;
        let r = get(l);
        assert.ok(composedEkhoPreparation(r, year(r, 2012)));
        b.bonus++;
        r = get(l);
        assert.equal(composedEkhoPreparation(r, year(r, 2012)), undefined);
    }
});

test('phase 284 ordinary UI discloses bonus separately after scoped confirmation', async () => {
    const l = distinctWageCareer(2018);
    l.earnings.find((e) => e.serial === 985).bonus = 10000;
    const r = get(l),
        view = await renderPreview(r),
        button = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2018: átfedő munkabérek – külön kifizetések',
        );
    assert.ok(button);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        button.click();
        assert.match(previewText(view.replacement), /10\s000 Ft jutalom/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 285: a known recognition deficit is not a dated absence. The
// conditional component is opt-in and currently used only by capped mandates.
function recognitionDeficitCareer(y, extra = 4) {
    const l = career();
    let w = l.earnings.find((e) => e.start === `${y}-01-01`);
    if (!w) {
        w = wage(y, { serial: 970 });
        l.earnings.push(w);
        l.insurance.push(insurance(w));
        l.serviceStatements[0].start = w.start;
    }
    Object.assign(w, {
        regular: y < 2000 ? 500000 : y < 2007 ? 1200000 : 1800000,
        bonus: 10000,
        paidPensionContribution: 100000,
    });
    const i = l.insurance.find((e) => e.start === w.start);
    i.recognisedDays -= 10 + extra;
    l.earnings.push(
        wage(y, {
            serial: 971,
            category: 'unpaid',
            start: `${y}-04-01`,
            end: `${y}-04-10`,
            regular: null,
            unpaidDays: 10,
            unpaidLeave: true,
        }),
        wage(y, {
            serial: 972,
            category: 'contractor',
            start: `${y}-02-01`,
            end: `${y}-08-31`,
            regular: null,
            contributionBase: 50000,
            paidPensionContribution: 5000,
        }),
        wage(y, {
            serial: 973,
            start: `${y}-06-01`,
            end: `${y}-06-30`,
            regular: 20000,
            bonus: 1000,
            paidPensionContribution: 2000,
        }),
    );
    resetComposedService(l);
    return l;
}

for (const y of [1997, 2004, 2006, 2008, 2010, 2012])
    for (const extra of [1, 4])
        test(`phase 285 capped mandate ${y} residual ${extra}`, () => {
            const l = recognitionDeficitCareer(y, extra),
                r = get(l),
                copy = structuredClone(r),
                c = composedMandatePreparation(r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            const expected = days(`${y}-01-01`, `${y}-12-31`) - 10 - extra;
            assert.equal(c.trace.unexplainedExcludedDays, extra);
            assert.equal(c.trace.wageAbsences.leaveDays, 10);
            assert.equal(c.row.days, expected);
            assert.equal(c.row.capDays, expected);
            assert.equal(c.trace.historicalCeiling, mixedDailyCeiling(y) * expected);
            assert.equal(c.row.bonus, 11000);
            assert.equal(c.trace.monetaryCells.length, 4 * monetaryFields.length);
            const scope = c.scopes.find((s) => s.rule === 'unexplained-recognition-deficit');
            assert.ok(scope);
            assert.deepEqual(scope.sources, annualSourceRefs(r, y));
            for (const s of c.scopes)
                assert.equal(
                    year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((t) => t !== s))), y).status,
                    'unavailable',
                    s.rule,
                );
            assert.equal(
                year(
                    prepareSimplifiedPdf(
                        r,
                        accepted(r, ...c.scopes.filter((t) => t !== scope), {
                            ...scope,
                            sources: scope.sources.slice(1),
                        }),
                    ),
                    y,
                ).status,
                'unavailable',
            );
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.deepEqual(year(p, y).row, c.row);
            assert.equal(p.input.serviceDays, r.recognisedDays);
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            assert.ok(p.assumptions.includes('confirmed-unexplained-recognition-deficit'));
            assert.equal(estimatePdfComparison(r, a).status, 'calculated');
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
            assert.equal(year(prepareSimplifiedPdf(get(l), a), y).status, 'unavailable');
            assert.deepEqual(r, copy);
        });

test('phase 285 residual reconciliation retains exact leave only', () => {
    const period = { start: '2008-01-01', end: '2008-12-31' },
        leave = { start: '2008-04-01', end: '2008-04-10', kind: 'leave', days: 10 };
    assert.equal(reconcileOrdinaryAbsences(period, 352, [leave]).reason, 'service-deficit');
    const d = reconcileOrdinaryAbsences(period, 352, [leave], true);
    assert.equal(d.status, 'reconciled');
    assert.equal(d.unexplainedExcludedDays, 4);
    assert.equal(d.divisorDays, 352);
    assert.deepEqual(d.exactLeave, [{ start: leave.start, end: leave.end }]);
    assert.deepEqual(d.exactSickness, []);
    for (const [recognised, absences] of [
        [357, [leave]],
        [352, []],
        [352, [{ ...period, kind: 'leave', days: 10 }]],
        [352, [{ ...leave, kind: 'sickness' }]],
        [352, [leave, { ...leave }]],
        [0, [leave]],
    ])
        assert.equal(reconcileOrdinaryAbsences(period, recognised, absences, true).status, 'unresolved');
});

for (const [name, mutate] of [
    [
        'no dated leave',
        (l) => {
            l.earnings = l.earnings.filter((e) => e.serial !== 971);
        },
    ],
    [
        'unidentified leave',
        (l) =>
            Object.assign(
                l.earnings.find((e) => e.serial === 971),
                { category: 'other', unpaidLeave: false },
            ),
    ],
    [
        'count-only leave',
        (l) =>
            Object.assign(
                l.earnings.find((e) => e.serial === 971),
                { start: '2012-01-01', end: '2012-12-31' },
            ),
    ],
    [
        'sickness',
        (l) =>
            Object.assign(
                l.earnings.find((e) => e.serial === 971),
                { unpaidLeave: false, sicknessBenefit: true },
            ),
    ],
    [
        'same-window wage',
        (l) =>
            Object.assign(
                l.earnings.find((e) => e.serial === 973),
                { start: '2012-01-01', end: '2012-12-31' },
            ),
    ],
    [
        'absence money',
        (l) => {
            l.earnings.find((e) => e.serial === 971).regular = 1;
        },
    ],
    [
        'low primary wage',
        (l) => {
            l.earnings.find((e) => e.start === '2012-01-01').regular = 100000;
        },
    ],
    [
        'duplicate reference',
        (l) => {
            l.earnings.find((e) => e.serial === 973).serial = 972;
        },
    ],
    [
        'mandate wholly inside possible absence',
        (l) =>
            Object.assign(
                l.earnings.find((e) => e.serial === 972),
                { start: '2012-06-01', end: '2012-06-04' },
            ),
    ],
    [
        'extra wholly inside possible absence',
        (l) =>
            Object.assign(
                l.earnings.find((e) => e.serial === 973),
                { start: '2012-06-01', end: '2012-06-04' },
            ),
    ],
    [
        'annual cap excess',
        (l) => {
            l.earnings.find((e) => e.start === '2012-01-01').regular = 21700 * 352 - 50000 - 20000 - 11000 + 1;
        },
    ],
    [
        'wrong career statement',
        (l) => {
            l.serviceStatements[0].days++;
        },
    ],
])
    test(`phase 285 rejects ${name}`, () => {
        const l = recognitionDeficitCareer(2012);
        mutate(l);
        const r = get(l);
        assert.equal(composedMandatePreparation(r, year(r, 2012)), undefined);
    });

for (const kind of ['mandate', 'extra'])
    test(`phase 285 worst-case ${kind} window inclusive cap`, () => {
        const l = recognitionDeficitCareer(2012),
            e = l.earnings.find((e) => e.serial === (kind === 'mandate' ? 972 : 973));
        Object.assign(e, { start: '2012-04-01', end: '2012-04-20' });
        // 20 days less ten documented and four potentially missing = six days.
        const limit = 6 * 21700;
        if (kind === 'mandate') e.contributionBase = limit;
        else e.regular = limit - e.bonus;
        let r = get(l),
            c = composedMandatePreparation(r, year(r, 2012));
        assert.ok(c, JSON.stringify(year(r, 2012).issues));
        if (kind === 'mandate') e.contributionBase++;
        else e.regular++;
        r = get(l);
        assert.equal(composedMandatePreparation(r, year(r, 2012)), undefined);
    });

test('phase 285 other callers and uncapped years do not opt in', () => {
    const l = recognitionDeficitCareer(2013),
        r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2013)), undefined);
    const ordinary = recognitionDeficitCareer(2012);
    ordinary.earnings = ordinary.earnings.filter((e) => e.serial !== 972);
    const q = get(ordinary);
    assert.equal(composedOverlappingWagePreparation(q, year(q, 2012)), undefined);
});

test('phase 285 scoped UI discloses count before and after acceptance', async () => {
    const view = await renderPreview(get(mixed2010UnexplainedCareer())),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2010: megbízás feltételes számítása',
        );
    assert.ok(action);
    const explanation =
        /4 további, nem elismert napot kereset nélkülinek feltételezünk; az ok és a dátumok ismeretlenek/;
    assert.match(previewText(view), explanation);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), explanation);
        assert.match(previewText(view.replacement), /351 osztónap/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 287: full-year contained mandate pooling, not a reconstruction of
// separate mandate insurance or a general low-pay wage policy.
for (const [y, minimum] of [
    [1997, 204000],
    [1998, 234000],
    [2000, 306000],
    [2004, 636000],
    [2006, 750000],
    [2008, 828000],
    [2010, 882000],
    [2012, 1116000],
])
    test(`phase 287 pooled annual minimum ${y}`, () => {
        const l = concurrentMandateCareer(y),
            w = l.earnings.find((e) => e.start === `${y}-01-01`);
        w.regular = minimum - 150000;
        resetComposedService(l);
        for (const delta of [-1, 0, 1]) {
            const m = l.earnings.at(-1);
            m.contributionBase = 90000 + delta;
            const r = get(l),
                entry = year(r, y),
                c = composedMandatePreparation(r, entry);
            // A one-forint deficit rounds upward to the whole year, but is still below the monetary threshold.
            assert.ok(c, JSON.stringify(entry.issues));
            const t = c.trace.pooledService;
            assert.deepEqual(t, {
                gross: minimum + delta,
                minimumWageTotal: minimum,
                months: 12,
                insuredDays: days(w.start, w.end),
                amountDays: days(w.start, w.end),
                salary: w.regular,
                mandateBase: 150000 + delta,
            });
            assert.equal(c.row.regular, t.gross);
            assert.equal(c.row.days, t.insuredDays);
            assert.equal(c.row.capDays, t.insuredDays);
            assert.equal(c.trace.monetaryCells.length, 3 * monetaryFields.length);
            const scope = c.scopes.find((s) => s.rule === 'composed-mandate-pooled-service');
            assert.ok(scope);
            assert.deepEqual(scope.sources, annualSourceRefs(r, y));
            const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
            assert.equal(p.status, 'prepared');
            assert.equal(year(p, y).status, 'composed-mandate-scenario');
            assert.equal(p.input.amountServiceDays, p.input.serviceDays);
            assert.ok(p.assumptions.includes('confirmed-mandate-pooled-service'));
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                'unavailable',
            );
            const legacy = prepareSimplifiedPdf(r, [y]);
            assert.notEqual(year(legacy, y).status, 'composed-mandate-scenario');
        }
    });

test('phase 288 rounded full days do not establish monetary threshold', () => {
    const l = concurrentMandateCareer(2006);
    l.earnings.at(-1).contributionBase--;
    assert.equal(proportionalPeriodService('2006-01-01', '2006-12-31', 749999).amountDays, 365);
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 2006));
    assert.ok(c);
    assert.ok(c.trace.pooledService.gross < c.trace.pooledService.minimumWageTotal);
    assert.equal(c.trace.pooledService.amountDays, 365);
});

for (const [label, mutate] of [
    ['bonus', (l, w) => (w.bonus = 1)],
    ['exempt bonus', (l, w) => (w.exemptBonus = 1)],
    ['explicit contribution base', (l, w) => (w.contributionBase = w.regular)],
    ['missing wage contribution', (l, w) => (w.paidPensionContribution = null)],
    ['missing mandate contribution', (l) => (l.earnings.at(-1).paidPensionContribution = null)],
    ['duplicate reference', (l) => (l.earnings.at(-1).serial = l.earnings.at(-2).serial)],
    [
        'duplicate same-window base',
        (l) =>
            Object.assign(l.earnings.at(-1), {
                start: l.earnings.at(-2).start,
                end: l.earnings.at(-2).end,
                contributionBase: l.earnings.at(-2).contributionBase,
            }),
    ],
    ['above window', (l) => Object.assign(l.earnings.at(-1), { start: '2006-05-01', end: '2006-05-01' })],
    ['unclassified mandate', (l) => (l.earnings.at(-1).category = 'other-work')],
    ['special regime', (l) => (l.earnings.at(-1).ekhoEvidence = true)],
    ['extra wage', (l, w) => l.earnings.push({ ...w, serial: 98, start: '2006-02-01', end: '2006-04-30', regular: 1 })],
    [
        'partial recognition',
        (l, w, i) => {
            i.recognisedDays--;
            resetComposedService(l);
        },
    ],
    [
        'partial wage period',
        (l, w, i) => {
            w.end = i.end = '2006-11-30';
            i.recognisedDays = days(i.start, i.end);
            resetComposedService(l);
        },
    ],
    [
        'independent insurance',
        (l) => {
            l.insurance.push(insurance(l.earnings.at(-1), { category: 'contractor' }));
            resetComposedService(l);
        },
    ],
    ['annual cap exceeded', (l) => (l.earnings.at(-1).contributionBase = 6325451)],
])
    test(`phase 287 pooled service rejects ${label}`, () => {
        const l = concurrentMandateCareer(2006),
            w = l.earnings.find((e) => e.start === '2006-01-01'),
            i = l.insurance.find((e) => e.start === w.start);
        mutate(l, w, i);
        const r = get(l);
        assert.equal(composedMandatePreparation(r, year(r, 2006)), undefined);
    });

test('phase 287 pooling does not alter independent ordinary or modern screens', () => {
    const l = concurrentMandateCareer(2006);
    l.earnings = l.earnings.filter((e) => e.category !== 'contractor');
    const r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2006)), undefined);
    assert.equal(ordinaryAbsencePreparation(r, year(r, 2006)).status !== 'prepared', true);
    for (const y of [2013, 2020, 2026]) {
        const x = concurrentMandateCareer(y),
            w = x.earnings.find((e) => e.start === `${y}-01-01`);
        w.regular = 600000;
        const q = get(x);
        assert.equal(composedMandatePreparation(q, year(q, y))?.trace.pooledService, undefined);
    }
});

test('phase 287 scope is separate and immutable review-bound', () => {
    const r = get(concurrentMandateCareer(2006)),
        c = composedMandatePreparation(r, year(r, 2006)),
        scope = c.scopes.find((s) => s.rule === 'composed-mandate-pooled-service');
    const others = c.scopes.filter((s) => s !== scope);
    for (const bad of [
        { ...scope, sources: scope.sources.slice(1) },
        { ...scope, rule: 'composed-mandate-eligibility' },
    ])
        assert.equal(year(prepareSimplifiedPdf(r, accepted(r, ...others, bad)), 2006).status, 'unavailable');
    const stale = confirmPreparationAssumption(get(concurrentMandateCareer(2006)), scope);
    assert.equal(
        year(prepareSimplifiedPdf(r, { confirmations: [...accepted(r, ...others).confirmations, stale] }), 2006).status,
        'unavailable',
    );
});

test('phase 287 UI discloses pooling before and after confirmation', async () => {
    const view = await renderPreview(get(concurrentMandateCareer(2006))),
        action = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === '2006: megbízás feltételes számítása',
        );
    assert.ok(action);
    const explanation =
        /az arányos szolgálati idő számításához teljes, beszámítható járulékalapnak feltételezzük, és összeadjuk/;
    assert.match(previewText(view), explanation);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), explanation);
        assert.match(previewText(view.replacement), /365 osztónap/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 288: compare the independently specified integer ratio, not the
// implementation's proportionalPeriodService() result, to the career input.
for (const [y, minimum] of [
    [1997, 204000],
    [1998, 234000],
    [2000, 306000],
    [2004, 636000],
    [2006, 750000],
    [2008, 828000],
    [2010, 882000],
    [2012, 1116000],
])
    test(`phase 288 pooled proportional service ${y}`, () => {
        const l = concurrentMandateCareer(y),
            w = l.earnings.find((e) => e.start === `${y}-01-01`),
            m = l.earnings.at(-1),
            d = days(w.start, w.end);
        resetComposedService(l);
        // Valid positive bases, with the original contained windows. Check the
        // exact last boundary between a lost day and rounded full service as well.
        const lastReduced = Math.floor((minimum * (d - 1)) / d);
        for (const gross of [
            Math.floor(minimum * 0.8),
            lastReduced,
            lastReduced + 1,
            minimum - 1,
            minimum,
            minimum + 1,
        ]) {
            w.regular = gross - 150000;
            assert.ok(w.regular > 0);
            m.contributionBase = 90000;
            const r = get(l),
                copy = structuredClone(r),
                c = composedMandatePreparation(r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            const expected = Math.min(d, Math.floor((gross * d + minimum - 1) / minimum)),
                t = c.trace.pooledService;
            assert.deepEqual(t, {
                gross,
                minimumWageTotal: minimum,
                months: 12,
                insuredDays: d,
                amountDays: expected,
                salary: w.regular,
                mandateBase: 150000,
            });
            assert.equal(c.row.regular, gross);
            assert.equal(c.row.days, d);
            assert.equal(c.row.capDays, d);
            assert.equal(c.trace.historicalCeiling, mixedDailyCeiling(y) * d);
            assert.equal(c.trace.monetaryCells.length, 3 * monetaryFields.length);
            const scope = c.scopes.find((s) => s.rule === 'composed-mandate-pooled-service');
            assert.ok(scope);
            assert.deepEqual(scope.sources, annualSourceRefs(r, y));
            const a = accepted(r, ...c.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, 'prepared');
            assert.equal(p.input.serviceDays, r.recognisedDays);
            assert.equal(p.input.amountServiceDays, r.recognisedDays - d + expected);
            assert.ok(p.assumptions.includes('confirmed-mandate-pooled-service'));
            assert.equal(p.assumptions.includes('assumed-proportional-service'), expected < d);
            assert.equal(p.assumptions.includes('amount-service-equals-entitlement'), expected === d);
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                'unavailable',
            );
            const result = estimatePdfComparison(r, a);
            assert.equal(result.status, 'calculated');
            assert.equal(result.result.detailed.status, 'conditional-calculated');
            assert.equal(result.result.simplified.serviceYears, Math.floor(p.input.amountServiceDays / 365));
            assert.equal(result.result.detailed.calculation.serviceYears, result.result.simplified.serviceYears);
            assert.throws(() => privateMakFill(r, a), /mandate scenario/i);
            assert.deepEqual(r, copy);
        }
    });

test('phase 288 reduced service changes multiplier, not earnings, divisor or entitlement', () => {
    const l = concurrentMandateCareer(2006),
        w = l.earnings.find((e) => e.start === '2006-01-01');
    w.regular = 550000;
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 2006)),
        a = accepted(r, ...c.scopes),
        legacy = accepted(r, legacyAuditScope(r, 2006, 'concurrent-mandate'));
    assert.equal(c.trace.pooledService.amountDays, 341);
    const next = prepareSimplifiedPdf(r, a);
    assert.equal(next.input.serviceDays, 7305);
    assert.equal(next.input.amountServiceDays, 7281);
    const after = estimatePdfComparison(r, a);
    assert.equal(after.status, 'calculated');
    for (const calc of [after.result.simplified, after.result.detailed.calculation]) {
        assert.equal(calc.serviceYears, 19);
        assert.equal(calc.percent, 51);
    }
    // Frozen Phase 288 legacy checkpoints (260870/260885) are deliberately
    // no longer obtainable through the old confirmation API.
    assert.deepEqual([after.result.simplified.final, after.result.detailed.calculation.final], [251030, 251040]);
    assert.equal(frozenMandateObservation(r, year(r, 2006)), undefined);
    for (const acceptance of [[], [2006], { confirmations: [], legacyYears: [2006] }, legacy]) {
        assert.equal(year(prepareSimplifiedPdf(r, acceptance), 2006).status, 'unavailable');
        assert.equal(estimatePdfComparison(r, acceptance).status, 'unavailable');
        assert.throws(() => privateMakFill(r, acceptance), /Preparation unavailable/);
    }
});

test('phase 288 pooled reductions sum once across distinct years, with separate scopes', () => {
    const l = concurrentMandateCareer(2006),
        extra = concurrentMandateCareer(2008);
    l.earnings.find((e) => e.start === '2006-01-01').regular = 550000;
    Object.assign(
        l.earnings.find((e) => e.start === '2008-01-01'),
        { regular: 600000, paidPensionContribution: 42000 },
    );
    l.earnings.push(
        ...extra.earnings.filter((e) => e.category === 'contractor').map((e) => ({ ...e, serial: e.serial + 100 })),
    );
    const r = get(l),
        a = composedMandatePreparation(r, year(r, 2006)),
        b = composedMandatePreparation(r, year(r, 2008));
    assert.ok(a);
    assert.ok(b);
    assert.equal(a.trace.pooledService.amountDays, 341);
    assert.equal(b.trace.pooledService.amountDays, 332);
    const p = prepareSimplifiedPdf(r, accepted(r, ...a.scopes, ...b.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7305 - 24 - 34);
    assert.equal(year(p, 2006).row.days, 365);
    assert.equal(year(p, 2008).row.days, 366);
    assert.equal(
        year(
            prepareSimplifiedPdf(
                r,
                accepted(r, ...a.scopes, ...b.scopes.filter((s) => s.rule !== 'composed-mandate-pooled-service')),
            ),
            2008,
        ).status,
        'unavailable',
    );
});

for (const [gross, amount, threshold] of [
    [700000, 341, false],
    [749999, 365, false],
    [750000, 365, true],
])
    test(`phase 288 pooled UI threshold ${gross}`, async () => {
        const l = concurrentMandateCareer(2006);
        l.earnings.find((e) => e.start === '2006-01-01').regular = gross - 150000;
        const view = await renderPreview(get(l)),
            action = previewFind(
                view,
                (n) => n.tag === 'button' && n.textContent === '2006: megbízás feltételes számítása',
            );
        assert.ok(action);
        const thresholdText = threshold
            ? /Az összeg eléri az éves minimálbért/
            : /Az összeg nem éri el az éves minimálbért/;
        const daysText = new RegExp(`felfelé kerekítve: ${amount} nap`);
        assert.match(previewText(view), thresholdText);
        assert.match(previewText(view), daysText);
        const legacy = previewFind(
            view,
            (n) => n.tag === 'button' && n.textContent === 'Megbízási jövedelem feltételes számítása',
        );
        assert.equal(!!legacy, false); // the legacy UI action is retired for every threshold
        const previous = globalThis.document;
        globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
        try {
            action.click();
            const text = previewText(view.replacement);
            assert.match(text, thresholdText);
            assert.match(text, daysText);
            assert.match(text, /365 osztónap/);
            assert.match(text, new RegExp(`Feltételezett arányos szolgálatiidő-csökkentés: ${365 - amount} nap`));
            assert.match(text, amount < 365 ? /szolgálati idő: 19 év 346 nap/ : /szolgálati idő: 20 év 5 nap/);
        } finally {
            if (previous === undefined) delete globalThis.document;
            else globalThis.document = previous;
        }
    });

// Phase 289: no speculative alternative regime from the broad source label.
// A private-fund rate, possible separate fee, rounding difference or tiny
// positive amount cannot bypass the shared standard-contribution screen.
for (const contribution of [1, 3000, 16000, 18999, 19001, 20000])
    for (const extra of [0, 4])
        test(`phase 289 other-work contribution ${contribution}, deficit ${extra} stays unresolved`, async () => {
            const l = mixed2010UnexplainedCareer(extra),
                m = l.earnings.at(-2);
            m.paidPensionContribution = contribution;
            const r = get(l),
                copy = structuredClone(r),
                entry = year(r, 2010);
            assert.equal(frozenMandateObservation(r, entry), undefined);
            assert.equal(composedMandatePreparation(r, entry), undefined);
            assert.equal(composedMixedRegimePreparation(r, entry), undefined);
            const d = year(blockedYearProbe(r), 2010);
            assert.equal(d.composedMandateCheck, 'mandate-contribution-unresolved');
            assert.equal(d.concurrentMandateScenarioAvailable, false);
            assert.ok(!('paidPensionContribution' in d));
            const scope = legacyAuditScope(r, 2010, 'concurrent-mandate');
            for (const a of [[2010], { confirmations: [], legacyYears: [2010] }, accepted(r, scope)]) {
                assert.equal(year(prepareSimplifiedPdf(r, a), 2010).status, 'unavailable');
                assert.equal(estimatePdfComparison(r, a).status, 'unavailable');
            }
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
            const view = await renderPreview(r);
            assert.equal(
                !!previewFind(
                    view,
                    (n) =>
                        n.tag === 'button' &&
                        ['Megbízási jövedelem feltételes számítása', '2010: megbízás feltételes számítása'].includes(
                            n.textContent,
                        ),
                ),
                false,
            );
            assert.deepEqual(r, copy);
        });

// An exact rounded rate remains a screen, not proof; neither path uses the
// observed contribution as a replacement for statutory notional deductions.
for (const [base, contribution, available] of [
    [200000, 19000, true],
    [200001, 19000, true],
    [200005, 19000, true],
    [200006, 19001, true],
    [200006, 19000, false],
])
    test(`phase 289 rounded other-work corroboration ${base}/${contribution}`, () => {
        const l = mixed2010Career(),
            m = l.earnings.at(-2);
        Object.assign(m, { contributionBase: base, paidPensionContribution: contribution });
        const r = get(l),
            entry = year(r, 2010),
            old = frozenMandateObservation(r, entry),
            next = composedMandatePreparation(r, entry);
        assert.equal(!!old, available);
        assert.equal(!!next, available);
        if (available) {
            const { capDays: _capDays, ...row } = next.row;
            assert.deepEqual(row, old.row);
            assert.equal(next.trace.mandateBase, base);
        }
    });

// Expanded retirement matrix: vary cardinality, exact/contained reporting
// windows, absence placement and larger unexplained deficits. The pre-change
// observations are frozen in LEGACY-RETIREMENT.md, not a second executable path.
test('phase 290 expanded concurrent mandate domain', () => {
    const counts = {},
        byYear = {};
    function check(l, y) {
        const r = get(l),
            entry = year(r, y),
            old = frozenMandateObservation(r, entry),
            next = composedMandatePreparation(r, entry);
        const outcome = old ? (next ? 'both' : 'legacy-only') : next ? 'composed-only' : 'neither';
        counts[outcome] = (counts[outcome] ?? 0) + 1;
        byYear[y] ??= {};
        byYear[y][outcome] = (byYear[y][outcome] ?? 0) + 1;
        if (old && next) {
            const { capDays, ...row } = next.row;
            assert.deepEqual(row, old.row);
            assert.equal(capDays, old.row.days);
            assert.equal(next.trace.historicalCeiling, old.trace.annualLimit);
            assert.equal(next.trace.mandateBase, old.trace.mandateBase);
            assert.equal(
                next.trace.monetaryCells.length,
                sourceRecordsForYear(r, y).earnings.length * monetaryFields.length,
            );
            assert.ok(
                !next.trace.pooledService ||
                    next.trace.pooledService.amountDays === next.trace.pooledService.insuredDays,
            );
        }
        assert.ok(!old || next, 'Every retained Phase 291 legacy observation has a composed equivalent');
    }
    for (const y of [1997, 1998, 2006])
        for (const gross of [1, 600000, 900000])
            for (const dates of [
                ['01-01', '12-31'],
                ['02-01', '02-01'],
                ['02-01', '04-30'],
                ['04-01', '06-30'],
            ])
                for (const base of [1, 60000, 90000, 150000])
                    for (const count of [1, 2, 3]) {
                        const l = concurrentMandateCareer(y),
                            w = l.earnings.find((e) => e.start === `${y}-01-01`);
                        w.regular = gross;
                        const m = l.earnings.at(-1);
                        Object.assign(m, {
                            start: `${y}-${dates[0]}`,
                            end: `${y}-${dates[1]}`,
                            contributionBase: base,
                        });
                        if (count === 1) l.earnings.splice(-2, 1);
                        if (count === 3) l.earnings.push({ ...m, serial: 83, contributionBase: base + 1 });
                        check(l, y);
                    }
    for (const gross of [600000, 1200000, 4000000])
        for (const absence of [
            ['01-01', '01-10'],
            ['02-01', '02-10'],
            ['12-22', '12-31'],
            ['02-01', '02-29'],
        ])
            for (const base of [1, 100000, 500000])
                for (const count of [1, 2, 3]) {
                    const l = partialMandateCareer(gross),
                        a = l.earnings.at(-2),
                        m = l.earnings.at(-1);
                    Object.assign(a, { start: `2004-${absence[0]}`, end: `2004-${absence[1]}` });
                    a.unpaidDays = days(a.start, a.end);
                    l.insurance.at(-1).recognisedDays = 366 - a.unpaidDays;
                    resetComposedService(l);
                    m.contributionBase = base;
                    for (let i = 1; i < count; i++)
                        l.earnings.push({ ...m, serial: 73 + i, contributionBase: base + i });
                    check(l, 2004);
                }
    for (const extra of [0, 1, 4, 30])
        for (const bonus of [0, 100000])
            for (const base of [1, 200000, 1000000])
                for (const count of [2, 3, 4])
                    for (const dates of [
                        ['01-11', '08-31'],
                        ['06-01', '06-30'],
                        ['01-11', '12-31'],
                    ]) {
                        const l = mixed2010UnexplainedCareer(extra),
                            w = l.earnings.find((e) => e.start === '2010-01-01'),
                            m = l.earnings.at(-2),
                            e = l.earnings.at(-1);
                        w.bonus = bonus;
                        Object.assign(m, {
                            start: `2010-${dates[0]}`,
                            end: `2010-${dates[1]}`,
                            contributionBase: base,
                            paidPensionContribution: Math.max(1, Math.round(base * 0.095)),
                        });
                        for (let i = 2; i < count; i++)
                            l.earnings.push({ ...e, serial: 83 + i, regular: e.regular + i });
                        check(l, 2010);
                    }
    assert.deepEqual(counts, { both: 236, 'composed-only': 281, neither: 239 });
    assert.deepEqual(byYear, {
        1997: { both: 46, 'composed-only': 72, neither: 26 },
        1998: { both: 44, 'composed-only': 79, neither: 21 },
        2004: { both: 27, 'composed-only': 36, neither: 45 },
        2006: { both: 29, 'composed-only': 88, neither: 27 },
        2010: { both: 90, 'composed-only': 6, neither: 120 },
    });
});

// A legacy confirmation must not grant an unreduced service result even when
// a same-window group requires a separately confirmed composed alternative.
for (const y of [1997, 1998, 2006])
    test(`phase 290 same-window low-pay legacy guard ${y}`, async () => {
        const l = concurrentMandateCareer(y),
            w = l.earnings.find((e) => e.start === `${y}-01-01`),
            a = l.earnings.at(-2),
            b = l.earnings.at(-1);
        Object.assign(b, { start: a.start, end: a.end });
        w.regular = 1;
        const r = get(l),
            entry = year(r, y),
            copy = structuredClone(r);
        const composed = composedMandatePreparation(r, entry);
        assert.ok(composed?.trace.pooledService);
        assert.ok(composed.trace.pooledService.amountDays < composed.trace.pooledService.insuredDays);
        assert.equal(frozenMandateObservation(r, entry), undefined);
        for (const acceptance of [
            [y],
            { confirmations: [], legacyYears: [y] },
            accepted(r, legacyAuditScope(r, y, 'concurrent-mandate')),
        ]) {
            assert.equal(year(prepareSimplifiedPdf(r, acceptance), y).status, 'unavailable');
            assert.equal(estimatePdfComparison(r, acceptance).status, 'unavailable');
        }
        assert.equal(year(blockedYearProbe(r), y).concurrentMandateScenarioAvailable, true);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.equal(estimatePdfComparison(r, accepted(r, ...composed.scopes)).status, 'calculated');
        const view = await renderPreview(r);
        assert.ok(
            previewFind(view, (n) => n.tag === 'button' && n.textContent === `${y}: megbízás feltételes számítása`),
        );
        assert.match(previewText(view), /Az azonos időszakra közölt, eltérő megbízási alapokat/);
        assert.deepEqual(r, copy);
        // Higher wages do not establish payment identity either.
        w.regular = 900000;
        const q = get(l);
        assert.equal(frozenMandateObservation(q, year(q, y)), undefined);
        assert.ok(composedMandatePreparation(q, year(q, y)));
    });

// Unknown dates could occupy all of the extra wage window. Its complete
// monetary amount, including bonus, must fit the conservative lower bound.
for (const [extra, regular, bonus, available] of [
    [22, 150000, 0, true],
    [23, 150000, 0, false],
    [29, 20420, 0, true],
    [29, 20419, 1, true],
    [29, 20420, 1, false],
    [30, 1, 0, false],
])
    test(`phase 290 residual wage cap ${extra}/${regular}/${bonus}`, async () => {
        const l = mixed2010UnexplainedCareer(extra),
            w = l.earnings.at(-1);
        Object.assign(w, { regular, bonus });
        resetComposedService(l);
        const r = get(l),
            entry = year(r, 2010),
            copy = structuredClone(r),
            next = composedMandatePreparation(r, entry);
        assert.equal(!!frozenMandateObservation(r, entry), available);
        assert.equal(!!next, available);
        const probe = year(blockedYearProbe(r), 2010);
        assert.equal(probe.composedMandateCheck, available ? 'available' : 'unresolved');
        assert.equal(probe.concurrentMandateScenarioAvailable, available);
        for (const acceptance of [
            [2010],
            { confirmations: [], legacyYears: [2010] },
            accepted(r, legacyAuditScope(r, 2010, 'concurrent-mandate')),
        ]) {
            assert.equal(year(prepareSimplifiedPdf(r, acceptance), 2010).status, 'unavailable');
        }
        assert.equal(coverageAudit(r).allExistingScenarios.status, available ? 'calculated' : 'unavailable');
        if (next) {
            assert.equal(estimatePdfComparison(r, accepted(r, ...next.scopes)).status, 'calculated');
            assert.throws(() => privateMakFill(r, accepted(r, ...next.scopes)), /mandate scenario/i);
        } else {
            const view = await renderPreview(r);
            assert.equal(
                !!previewFind(
                    view,
                    (n) =>
                        n.tag === 'button' &&
                        ['Megbízási jövedelem feltételes számítása', '2010: megbízás feltételes számítása'].includes(
                            n.textContent,
                        ),
                ),
                false,
            );
        }
        assert.deepEqual(r, copy);
    });

// Phase 291: identical reporting dates need their own distinctness assumption.
const sameMandateRule = 'distinct-mandate-same-window';

for (const y of [1997, 1998, 2006])
    test(`phase 291 exact-window mandate ${y} requires its own scope`, () => {
        const l = concurrentMandateCareer(y),
            [m, n] = l.earnings.slice(-2);
        Object.assign(n, { start: m.start, end: m.end });
        const r = get(l),
            copy = structuredClone(r),
            c = composedMandatePreparation(r, year(r, y));
        assert.ok(c);
        assert.equal(c.trace.sameWindowMandateGroups, 1);
        assert.equal(c.trace.mandateBase, 150000);
        assert.equal(c.row.days, 365);
        assert.equal(c.row.capDays, 365);
        assert.equal(c.trace.monetaryCells.length, sourceRecordsForYear(r, y).earnings.length * monetaryFields.length);
        const scope = c.scopes.find((s) => s.rule === sameMandateRule);
        assert.ok(scope);
        assert.deepEqual(scope.sources.map((s) => s.table).sort(), ['earnings', 'earnings', 'insurance']);
        assert.ok(!c.scopes.some((s) => s.rule === 'distinct-overlapping-mandate-payments'));
        for (const a of [
            [y],
            accepted(r, legacyAuditScope(r, y, 'concurrent-mandate')),
            accepted(r, ...c.scopes.filter((s) => s !== scope)),
            accepted(r, ...c.scopes.filter((s) => s !== scope), { ...scope, sources: scope.sources.slice(1) }),
        ])
            assert.equal(year(prepareSimplifiedPdf(r, a), y).status, 'unavailable');
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.ok(p.assumptions.includes('confirmed-distinct-mandate-same-window'));
        const result = estimatePdfComparison(r, a);
        assert.equal(result.status, 'calculated');
        assert.throws(() => privateMakFill(r, a));
        assert.deepEqual(r, copy);
        l.earnings.reverse();
        const q = get(l),
            d = composedMandatePreparation(q, year(q, y));
        assert.ok(d);
        assert.deepEqual(estimatePdfComparison(q, accepted(q, ...d.scopes)).result, result.result);
    });

for (const y of [2013, 2018, 2020, 2021, 2026])
    test(`phase 291 mixed same-window mandate ${y}`, () => {
        const l = mixedRegimeCareer(y, ['contractor', 'ekho']),
            m = l.earnings.find((e) => e.category === 'contractor');
        l.earnings.push({ ...m, serial: 98, contributionBase: 100000, paidPensionContribution: 10000 });
        const r = get(l),
            c = composedMixedRegimePreparation(r, year(r, y));
        assert.ok(c);
        assert.equal(c.trace.sameWindowMandateGroups, 1);
        assert.equal(c.trace.mandateBase, 350000);
        assert.equal(c.row.days, y === 2026 ? 273 : days(`${y}-01-01`, `${y}-12-31`));
        const a = accepted(r, ...c.scopes);
        assert.equal(estimatePdfComparison(r, a).status, 'calculated');
        assert.throws(() => privateMakFill(r, a));
        assert.equal(
            year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s.rule !== sameMandateRule))), y).status,
            'unavailable',
        );
        if (y === 2020) assert.equal(c.trace.oldLawBase, 350000);
    });

for (const family of ['mandate', 'mixed'])
    test(`phase 291 other-work ${family} same-window needs both assumptions`, () => {
        const l = otherWorkCareer(2012, family),
            m = l.earnings.find((e) => e.category === 'other-work');
        l.earnings.push({ ...m, serial: 998, contributionBase: 200000, paidPensionContribution: 20000 });
        const r = get(l),
            c = (family === 'mixed' ? composedMixedRegimePreparation : composedMandatePreparation)(r, year(r, 2012));
        assert.ok(c);
        assert.equal(c.trace.mandateBase, 450000);
        for (const rule of [sameMandateRule, otherWorkRule]) {
            assert.ok(c.scopes.some((s) => s.rule === rule));
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s.rule !== rule))), 2012).status,
                'unavailable',
            );
        }
        assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
    });

test('phase 291 shared window ceiling is not multiplied by payment count', () => {
    const l = concurrentMandateCareer(1998),
        [m, n] = l.earnings.slice(-2);
    Object.assign(m, { start: '1998-02-01', end: '1998-02-01', contributionBase: 2000 });
    Object.assign(n, { start: m.start, end: m.end, contributionBase: 2290 });
    let r = get(l),
        c = composedMandatePreparation(r, year(r, 1998));
    assert.ok(c);
    assert.equal(c.trace.mandateBase, 4290);
    assert.equal(c.trace.mandateWindowExcesses, undefined);
    n.contributionBase++;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 1998)), undefined);
    assert.equal(frozenMandateObservation(r, year(r, 1998)), undefined);
    n.contributionBase = 2000;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 1998)), undefined);
});

test('phase 291 partial recognition uses one reduced window and one annual cap', () => {
    const l = partialMandateCareer(),
        m = l.earnings.at(-1),
        a = l.earnings.at(-2);
    Object.assign(m, { start: a.start, end: '2004-02-11', contributionBase: 7000 });
    const n = { ...m, serial: 98, contributionBase: 7500 };
    l.earnings.push(n);
    let r = get(l),
        c = composedMandatePreparation(r, year(r, 2004));
    assert.ok(c);
    assert.equal(c.trace.mandateBase, 14500);
    assert.equal(c.row.days, 356);
    assert.equal(c.trace.historicalCeiling, 5162000);
    assert.ok(c.scopes.some((s) => s.rule === 'special-payment-absence-envelope'));
    n.contributionBase++;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2004)), undefined);
});

test('phase 291 same-window with a third overlapping payment requires both scopes', () => {
    const l = concurrentMandateCareer(1998),
        [m, _n] = l.earnings.slice(-2);
    l.earnings.push({ ...m, serial: 98, contributionBase: 20000 });
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 1998));
    assert.ok(c);
    assert.equal(c.trace.mandateBase, 170000);
    for (const rule of [sameMandateRule, 'distinct-overlapping-mandate-payments']) {
        assert.ok(c.scopes.some((s) => s.rule === rule));
        assert.equal(
            year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s.rule !== rule))), 1998).status,
            'unavailable',
        );
    }
});

test('phase 291 same-window UI discloses assumption before and after acceptance', async () => {
    const l = concurrentMandateCareer(1998),
        [m, n] = l.earnings.slice(-2);
    Object.assign(n, { start: m.start, end: m.end });
    const r = get(l),
        view = await renderPreview(r),
        text = /Az azonos időszakra közölt, eltérő megbízási alapokat/;
    assert.match(previewText(view), text);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '1998: megbízás feltételes számítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), text);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('phase 291 same-window group respects the residual unknown-day lower bound', () => {
    const l = mixed2010UnexplainedCareer(29),
        m = l.earnings.at(-2),
        w = l.earnings.at(-1);
    Object.assign(w, { regular: 1, paidPensionContribution: 1 });
    Object.assign(m, { start: w.start, end: w.end, contributionBase: 10000, paidPensionContribution: 950 });
    const n = { ...m, serial: 98, contributionBase: 10420, paidPensionContribution: 990 };
    l.earnings.push(n);
    let r = get(l),
        c = composedMandatePreparation(r, year(r, 2010));
    assert.ok(c);
    assert.equal(c.trace.mandateBase, 20420);
    assert.equal(c.row.days, 326);
    assert.equal(c.trace.unexplainedExcludedDays, 29);
    for (const rule of [sameMandateRule, otherWorkRule, 'unexplained-recognition-deficit']) {
        assert.ok(c.scopes.some((s) => s.rule === rule));
        assert.equal(
            year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s.rule !== rule))), 2010).status,
            'unavailable',
        );
    }
    n.contributionBase++;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2010)), undefined);
});

for (const y of [2006, 2012])
    test(`phase 291 capped mixed same-window group ${y} preserves annual ceiling`, () => {
        const l = historicalMixedCareer(y, ['contractor', 'ekho']),
            m = l.earnings.find((e) => e.category === 'contractor'),
            w = l.earnings.find((e) => e.start === `${y}-01-01`),
            e = l.earnings.find((e) => e.category === 'ekho');
        Object.assign(m, { contributionBase: 60000, paidPensionContribution: 6000 });
        l.earnings.push({ ...m, serial: 98, contributionBase: 90000, paidPensionContribution: 9000 });
        const cap = mixedDailyCeiling(y) * days(w.start, w.end);
        w.regular = cap - 150000 - (y <= 2007 ? e.contributionBase / 2 : e.contributionBase);
        let r = get(l),
            c = composedMixedRegimePreparation(r, year(r, y));
        assert.ok(c);
        assert.equal(c.trace.mandateBase, 150000);
        assert.equal(c.trace.historicalCeiling, cap);
        assert.equal(c.row.capDays, c.row.days);
        assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
        w.regular++;
        r = get(l);
        assert.equal(composedMixedRegimePreparation(r, year(r, y)), undefined);
    });
