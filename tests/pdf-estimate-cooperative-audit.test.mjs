// Phase 321: replay the Phase 320 compatibility matrix against the component.
// These are software checkpoints, not independently validated award amounts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { composedCooperativePreparation } from '../dist/pdf/cooperative-scenario.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import {
    annualSourceRefs,
    preparationScopeValid,
    monetaryFields,
    accountMonetaryCells,
} from '../dist/pdf/preparation-contracts.js';
import { composedOverlappingWagePreparation } from '../dist/pdf/overlapping-wage-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedEfoPreparation } from '../dist/pdf/efo-composition.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import { ordinaryAbsencePreparation } from '../dist/pdf/ordinary-absence.js';
import { earlyBaseline } from '../dist/pdf/early-baseline.js';
import { dailyBaseline } from '../dist/pdf/daily-baseline.js';
import { reportedBaseBaseline } from '../dist/pdf/reported-base-baseline.js';
import { jenyiBaseline } from '../dist/pdf/jenyi-baseline.js';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { accepted, cooperativeCareer, days, get, insurance, scope, wage, year } from './pdf-estimate-fixtures.mjs';

const pensionContribution = (base) => Math.floor((base * 6 + 50) / 100);
const matched = (base) => ({
    regular: base,
    contributionBase: base,
    paidPensionContribution: pensionContribution(base),
});
const composed = [
    composedOverlappingWagePreparation,
    composedMandatePreparation,
    composedEkhoPreparation,
    composedEfoPreparation,
    composedMixedRegimePreparation,
    earlyBaseline,
    dailyBaseline,
    reportedBaseBaseline,
    jenyiBaseline,
];
function noReplacement(r, y) {
    const entry = year(r, y);
    assert.equal(entry.candidate, null);
    assert.equal(entry.documentCandidate, undefined);
    assert.equal(entry.partialCandidate, undefined);
    for (const prepare of composed) assert.equal(prepare(r, entry), undefined, prepare.name);
    assert.notEqual(ordinaryAbsencePreparation(r, entry).status, 'prepared');
    assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
}
function observe(r, y, available, validScope = true) {
    const entry = year(r, y),
        before = structuredClone(r),
        s = scope(r, y, 'composed-cooperative-netting');
    const c = composedCooperativePreparation(r, entry);
    assert.equal(!!c, available);
    assert.equal(preparationScopeValid(r, s), validScope);
    noReplacement(r, y);
    assert.equal(year(blockedYearProbe(r), y).cooperativeScenarioAvailable, available);
    for (const a of [[y], { confirmations: [], legacyYears: [y] }, { confirmations: [] }])
        assert.equal(prepareSimplifiedPdf(r, a).status, 'unavailable');
    if (validScope) {
        assert.equal(prepareSimplifiedPdf(r, accepted(r, scope(r, y, 'cooperative'))).status, 'unavailable');
        const p = prepareSimplifiedPdf(r, accepted(r, s));
        assert.equal(p.status, available ? 'prepared' : 'unavailable');
        if (c) {
            assert.deepEqual(c.scopes, [s]);
            assert.equal(year(p, y).status, 'cooperative-scenario');
            assert.deepEqual(year(p, y).row, c.row);
            assert.deepEqual(year(p, y).trace, c.trace);
            assert.equal(p.input.serviceDays, r.recognisedDays);
            assert.equal(p.input.amountServiceDays, r.recognisedDays);
            const cells = c.trace.monetaryCells;
            const e = r.sourceRecords.earnings.find((e) => e.start.startsWith(`${y}-`));
            assert.deepEqual(
                cells.map((cell) => cell.source.field),
                monetaryFields,
            );
            for (const cell of cells) {
                const field = cell.source.field;
                assert.deepEqual(cell.source, { table: 'earnings', page: e.page, serial: e.serial, field });
                assert.equal(cell.value, e[field]);
                assert.equal(
                    cell.role,
                    field === 'regular'
                        ? 'regular'
                        : field === 'contributionBase' || field === 'paidPensionContribution'
                          ? 'corroborating'
                          : e[field] === null
                            ? 'absent'
                            : 'zero',
                );
                assert.ok(cell.reason);
            }
            const ledger = accountMonetaryCells([e], cells);
            assert.equal(ledger.status, 'complete');
            assert.deepEqual(ledger.totals, { regular: e.regular, bonus: 0, exempt: 0, deduction: 0 });
        }
    } else {
        assert.throws(() => accepted(r, s), /Invalid preparation assumption scope/);
        assert.equal(prepareSimplifiedPdf(r, { confirmations: [] }).status, 'unavailable');
    }
    assert.deepEqual(r, before);
    return c;
}

// Four date geometries × eight independently chosen base boundaries × three
// supported years. The 2,500 HUF daily limit and 6% aggregate rounding are
// the existing conditional screens, not a reconstruction of payment dates.
for (const y of [1994, 1995, 1996])
    test(`Phase 320 cooperative monetary and period matrix ${y}`, () => {
        const intervals = [
            [`${y}-01-01`, `${y}-12-31`],
            [`${y}-02-01`, `${y}-02-${y === 1996 ? 29 : 28}`],
            [`${y}-03-15`, `${y}-03-15`],
            [`${y}-04-20`, `${y}-06-10`],
        ];
        for (const [start, end] of intervals) {
            const n = days(start, end),
                ceiling = n * 2500;
            for (const [base, available] of [
                [0, false],
                [1, false],
                [8, false],
                [9, true],
                [100, true],
                [ceiling - 1, true],
                [ceiling, true],
                [ceiling + 1, false],
            ]) {
                const r = get(cooperativeCareer(y, { start, end, ...matched(base) }));
                const c = observe(r, y, available);
                if (c) {
                    assert.deepEqual(c.row, {
                        year: y,
                        regular: base,
                        bonus: 0,
                        exempt: 0,
                        days: n,
                        capAlreadyApplied: true,
                    });
                    const { monetaryCells: _monetaryCells, ...trace } = c.trace;
                    assert.deepEqual(trace, { reportedBase: base, dailyLimit: 2500, ceiling, rate: 11.5 });
                }
            }
        }
    });

// The original labels carry agricultural evidence; generic cooperative or
// subtype hints alone do not establish this specific conditional scenario.
for (const y of [1994, 1995, 1996])
    test(`Phase 320 cooperative evidence matrix ${y}`, () => {
        const cases = [
            ['original', {}, {}, true],
            [
                'explicit agricultural flags',
                { agriculturalCooperativeEvidence: true },
                { agriculturalCooperativeEvidence: true },
                true,
            ],
            [
                'explicit zeros',
                { bonus: 0, profitShare: 0, exemptRegular: 0, exemptBonus: 0, unpaidDays: 0 },
                { tenHourWorkdays: 0 },
                true,
            ],
            ['blank workday field', {}, { tenHourWorkdays: null }, true],
            ['lower contribution', { paidPensionContribution: 14399 }, {}, false],
            ['higher contribution', { paidPensionContribution: 14401 }, {}, false],
            ['missing contribution', { paidPensionContribution: null }, {}, false],
            ['zero contribution', { paidPensionContribution: 0 }, {}, false],
            ['missing base', { contributionBase: null }, {}, false],
            ['different base', { contributionBase: 239999 }, {}, false],
            ['base only', { regular: null }, {}, false],
            ['salary only', { contributionBase: 0 }, {}, false],
            [
                'bonus included in matching base',
                { bonus: 100, contributionBase: 240100, paidPensionContribution: 14406 },
                {},
                false,
            ],
            ['bonus with regular-base corroboration', { bonus: 100 }, {}, false],
            ['profit share', { profitShare: 100 }, {}, false],
            ['exempt regular', { exemptRegular: 100 }, {}, false],
            ['exempt bonus', { exemptBonus: 100 }, {}, false],
            ['count-only leave', { unpaidDays: 1 }, {}, false],
            ['leave flag', { unpaidLeave: true }, {}, false],
            ['sickness flag', { sicknessBenefit: true }, {}, false],
            ['paid sick leave flag', { paidSickLeaveEvidence: true }, {}, false],
            ['workday units', {}, { tenHourWorkdays: 100 }, false],
            ['negative workday units', {}, { tenHourWorkdays: -1 }, false],
            ['recognition deficit', {}, { recognisedDays: days(`${y}-01-01`, `${y}-12-31`) - 1 }, false],
            [
                'insurance interval mismatch',
                {},
                { start: `${y}-01-02`, recognisedDays: days(`${y}-01-02`, `${y}-12-31`) },
                false,
            ],
            ['generic earnings marker', { cooperativeEvidence: true }, {}, false],
            ['generic insurance marker', {}, { cooperativeEvidence: true }, false],
            ['employment subtype', { cooperativeSubtype: 'employment' }, {}, false],
            ['enterprise subtype', {}, { cooperativeSubtype: 'enterprise-like' }, false],
            ['ambiguous earnings category', { category: 'other', agriculturalCooperativeEvidence: true }, {}, false],
            ['ambiguous insurance category', {}, { category: 'other', agriculturalCooperativeEvidence: true }, false],
            ['ordinary earnings hint', { category: 'employee', agriculturalCooperativeEvidence: true }, {}, false],
            ['ordinary insurance hint', {}, { category: 'employee', agriculturalCooperativeEvidence: true }, false],
            ['EKHO evidence', { ekhoEvidence: true }, {}, false],
            ['producer evidence', {}, { agriculturalProducerEvidence: true }, false],
        ];
        for (const [label, e, i, available] of cases) {
            try {
                observe(get(cooperativeCareer(y, e, i)), y, available);
            } catch (err) {
                throw new Error(label, { cause: err });
            }
        }
    });

for (const y of [1992, 1993, 1997, 1998])
    test(`Phase 320 cooperative historical boundary remains unresolved ${y}`, () => {
        observe(get(cooperativeCareer(y)), y, false);
    });

function reconcileStatement(l) {
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
}
for (const y of [1994, 1995, 1996])
    test(`Phase 320 cooperative multiple source records remain unresolved ${y}`, () => {
        const l = cooperativeCareer(y, { start: `${y}-01-01`, end: `${y}-06-30`, ...matched(120000) });
        const w = wage(y, {
            serial: 91,
            start: `${y}-07-01`,
            end: `${y}-12-31`,
            category: 'agricultural-cooperative',
            ...matched(120000),
        });
        l.earnings.push(w);
        l.insurance.push(insurance(w, { category: w.category }));
        reconcileStatement(l);
        observe(get(l), y, false);
        const mixed = structuredClone(l);
        mixed.earnings.at(-1).category = mixed.insurance.at(-1).category = 'employee';
        Object.assign(mixed.earnings.at(-1), { contributionBase: null });
        observe(get(mixed), y, false);
        const split = cooperativeCareer(
            y,
            { end: `${y}-06-30`, ...matched(120000) },
            { end: `${y}-12-31`, recognisedDays: days(`${y}-01-01`, `${y}-12-31`) },
        );
        split.earnings.push(w);
        reconcileStatement(split);
        observe(get(split), y, false);
        const duplicate = cooperativeCareer(y);
        duplicate.earnings.push({ ...duplicate.earnings[0] });
        observe(get(duplicate), y, false, false);
    });

// All 18 previously accepted malformed references must now be rejected.
for (const y of [1994, 1995, 1996])
    test(`Phase 320 malformed cooperative source references ${y}`, () => {
        for (const [e, i] of [
            [{ page: 0 }, {}],
            [{ serial: 0 }, {}],
            [{ serial: 1.5 }, {}],
            [{}, { page: -1 }],
            [{}, { serial: -1 }],
            [{}, { page: 1.5 }],
        ]) {
            const r = get(cooperativeCareer(y, e, i));
            observe(r, y, false, false);
            assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
        }
    });

// Numeric checkpoints captured from the unchanged phase 319 implementation.
for (const [y, n, cap, net, valorised, service, final] of [
    [1994, 365, 912500, 194110, 4119014, 7670, 280555],
    [1995, 365, 912500, 194110, 3657615, 7670, 279750],
    [1996, 366, 915000, 166800, 2676973, 7671, 278010],
])
    test(`Phase 320 frozen cooperative pension checkpoint ${y}`, () => {
        const r = get(cooperativeCareer(y)),
            c = observe(r, y, true);
        assert.deepEqual(c.row, { year: y, regular: 240000, bonus: 0, exempt: 0, days: n, capAlreadyApplied: true });
        assert.equal(c.trace.ceiling, cap);
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.input.serviceDays, service);
        assert.equal(p.input.amountServiceDays, service);
        const e = estimatePdfComparison(r, a);
        assert.equal(e.status, 'calculated');
        assert.equal(e.result.detailed.status, 'conditional-calculated');
        for (const result of [e.result.simplified, e.result.detailed.calculation]) {
            const a = result.annual.find((a) => a.year === y);
            assert.deepEqual(
                [
                    a.eligibleGross,
                    a.days,
                    a.ceiling,
                    a.contributionRate,
                    a.regularAfterContributions,
                    a.net,
                    a.valorised,
                    result.final,
                ],
                [240000, n, cap, 11.5, 212400, net, valorised, final],
            );
        }
        const audit = coverageAudit(r);
        assert.equal(audit.automatic.status, 'unavailable');
        assert.equal(audit.allExistingScenarios.status, 'calculated');
        const comparison = privateModeComparison(r, a);
        assert.equal(comparison.makForm.status, 'not-supported-by-private-helper');
        assert.throws(() => privateMakFill(r, a), /Cooperative scenario not independently verified/);
        assert.equal(
            prepareSimplifiedPdf(
                r,
                accepted(r, scope(r, y, 'composed-cooperative-netting', annualSourceRefs(r, y).slice(0, 1))),
            ).status,
            'unavailable',
        );
        assert.equal(prepareSimplifiedPdf(r, accepted(r, scope(r, y, 'other-assumption'))).status, 'unavailable');
    });

// A dedicated issued token must cover both tables and the exact review.
test('Phase 321 cooperative scope identity and private comparison strictness', () => {
    const y = 1995,
        r = get(cooperativeCareer(y)),
        s = composedCooperativePreparation(r, year(r, y)).scopes[0],
        a = accepted(r, s);
    assert.equal(s.sources.length, 2);
    for (const ref of s.sources)
        assert.equal(prepareSimplifiedPdf(r, accepted(r, { ...s, sources: [ref] })).status, 'unavailable');
    assert.equal(
        prepareSimplifiedPdf(r, { confirmations: [structuredClone(a.confirmations[0])] }).status,
        'unavailable',
    );
    assert.equal(prepareSimplifiedPdf(get(cooperativeCareer(y)), a).status, 'unavailable');
    assert.equal(prepareSimplifiedPdf(r, accepted(r, { ...s, sources: [...s.sources].reverse() })).status, 'prepared');
    assert.throws(() => privateModeComparison(r, [y]), /Comparison unavailable/);
    assert.throws(
        () => privateModeComparison(r, { confirmations: [...a.confirmations, ...a.confirmations] }),
        /Unmatched confirmation/,
    );
    assert.throws(() => privateModeComparison(r, { ...a, legacyYears: [y] }), /Unmatched confirmation/);
});

// Separate supported years must not share an acceptance or a monetary cell.
test('Phase 321 three cooperative income years require independent scopes', () => {
    const l = cooperativeCareer(1994);
    for (const [y, serial, base] of [
        [1995, 91, 180000],
        [1996, 92, 300000],
    ]) {
        const w = wage(y, { serial, category: 'agricultural-cooperative', ...matched(base) });
        l.earnings.push(w);
        l.insurance.push(insurance(w, { category: w.category }));
    }
    reconcileStatement(l);
    const r = get(l),
        ys = [1994, 1995, 1996],
        scopes = ys.flatMap((y) => composedCooperativePreparation(r, year(r, y)).scopes);
    for (const omitted of ys) {
        const p = prepareSimplifiedPdf(r, {
            ...accepted(r, ...scopes.filter((s) => s.year !== omitted)),
            legacyYears: [omitted],
        });
        assert.equal(p.status, 'unavailable');
        assert.deepEqual(
            p.years.filter((e) => e.status === 'unavailable').map((e) => e.year),
            [omitted],
        );
    }
    const a = accepted(r, ...scopes),
        p = prepareSimplifiedPdf(r, a);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, r.recognisedDays);
    assert.equal(p.input.amountServiceDays, r.recognisedDays);
    assert.deepEqual(
        ys.map((y) => year(p, y).row.regular),
        [240000, 180000, 300000],
    );
    assert.equal(estimatePdfComparison(r, a).status, 'calculated');
    assert.deepEqual(privateModeComparison(r, a).makForm.unverifiedScenarioYears, ys);
});
