import { missingEarningsConfirmation } from './pdf-estimate-fixtures.mjs';
// Phase 326: immutable synthetic observations of the legacy sickness adapter.
// These are software observations, not historical payroll or award evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { jenyiBaseline, composedJenyiSicknessPreparation } from '../dist/pdf/jenyi-baseline.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { preparationScopeValid, monetaryFields, annualSourceRefs } from '../dist/pdf/preparation-contracts.js';
import { sourceRecordsForYear } from '../dist/pdf/source-records.js';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import {
    accepted,
    concurrentCareer,
    days,
    get,
    jenyiSickness1993Career,
    jenyiSicknessConfirmation,
    insurance,
    scope,
    wage,
    year,
} from './pdf-estimate-fixtures.mjs';

const salary = (l) => l.earnings.at(-3),
    first = (l) => l.earnings.at(-2),
    last = (l) => l.earnings.at(-1),
    insured = (l) => l.insurance.at(-1);
const roles = [
    ['salary', salary],
    ['first-sickness', first],
    ['last-sickness', last],
];
function reconcile(l) {
    const n = l.insurance.reduce((s, i) => s + i.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], {
        start: l.insurance.map((i) => i.start).sort()[0],
        years: Math.floor(n / 365),
        days: n % 365,
    });
}
function absence(r, start, end) {
    Object.assign(r, { start: `1993-${start}`, end: `1993-${end}` });
    r.unpaidDays = days(r.start, r.end);
}
// Independently specified geometry and expected aggregate screen. In particular,
// February's monthly ceiling is not simply 2,500 times the calendar length.
const geometries = [
    ['daily', ['04-01', '04-05', '10-01', '10-03'], 357, 895000],
    ['monthly', ['01-01', '01-05', '02-01', '02-03'], 357, 890000],
    ['full-months', ['01-01', '01-31', '02-01', '02-28'], 306, 765000],
    ['transition', ['02-27', '03-02', '12-31', '12-31'], 360, 897500],
    ['only-february', ['01-01', '01-31', '03-01', '12-31'], 28, 75000],
    ['only-january', ['02-01', '02-28', '03-01', '12-31'], 31, 75000],
    ['one-paid-day', ['01-01', '06-30', '07-02', '12-31'], 1, 2500],
    ['no-paid-days', ['01-01', '06-30', '07-01', '12-31'], 0, 0],
    ['partial-february', ['02-01', '02-27', '12-31', '12-31'], 337, 840000],
    ['partial-january', ['01-01', '01-30', '12-31', '12-31'], 334, 837500],
];
function geometry(l, dates) {
    absence(first(l), dates[0], dates[1]);
    absence(last(l), dates[2], dates[3]);
}
export function jenyiSicknessAuditCases() {
    const cases = [];
    const add = (label, mutate = () => {}, y = 1993) => {
        const l = jenyiSickness1993Career();
        mutate(l);
        cases.push({ label, l, y });
    };
    add('original');
    for (const [name, dates, , cap] of geometries)
        for (const mode of ['one', 'below', 'exact', 'above'])
            for (const split of ['salary-only', 'bonus'])
                add(`geometry/${name}/${mode}/${split}`, (l) => {
                    geometry(l, dates);
                    const gross = { one: 1, below: Math.max(1, cap - 1), exact: cap, above: cap + 1 }[mode];
                    const bonus = split === 'bonus' ? Math.floor(gross / 4) : 0;
                    Object.assign(salary(l), { regular: gross - bonus, bonus: split === 'bonus' ? bonus : null });
                });
    for (const [name, select] of roles) {
        for (const field of monetaryFields)
            for (const v of [null, 0, 1, -1, 1.5, 1e12, 1e12 + 1])
                add(`${name}/${field}/${v}`, (l) => (select(l)[field] = v));
        for (const v of [null, 0, 1, -1, 1.5, 366]) add(`${name}/unpaidDays/${v}`, (l) => (select(l).unpaidDays = v));
        for (const flag of [
            'sicknessBenefit',
            'accidentSicknessBenefit',
            'childCareSicknessBenefit',
            'passiveSicknessBenefit',
            'unpaidLeave',
            'ekhoEvidence',
            'kataEvidence',
            'agriculturalProducerEvidence',
            'agriculturalCooperativeEvidence',
            'cooperativeEvidence',
            'casualEmploymentEvidence',
            'paidSickLeaveEvidence',
        ])
            add(`${name}/${flag}`, (l) => (select(l)[flag] = true));
        add(`${name}/benefit-kind`, (l) => (select(l).benefitKind = 'gyes'));
        add(`${name}/cooperative-subtype`, (l) => (select(l).cooperativeSubtype = 'employment'));
    }
    for (const [label, mutate] of [
        ['one-absence', (l) => l.earnings.pop()],
        ['no-absence', (l) => l.earnings.splice(-2)],
        [
            'third-absence',
            (l) =>
                l.earnings.push(
                    wage(1993, {
                        serial: 53,
                        category: 'unpaid',
                        sicknessBenefit: true,
                        start: '1993-07-01',
                        end: '1993-07-01',
                        regular: null,
                        unpaidDays: 1,
                    }),
                ),
        ],
        ['overlap', (l) => absence(last(l), '04-05', '04-07')],
        ['adjacent', (l) => absence(last(l), '04-06', '04-08')],
        ['missing-sickness-kind', (l) => delete last(l).sicknessBenefit],
        ['invalid-date', (l) => (first(l).start = '1993-02-30')],
        ['reversed-dates', (l) => (last(l).end = '1993-09-30')],
        ['wage-short', (l) => (salary(l).start = '1993-01-02')],
        ['wage-category', (l) => (salary(l).category = 'employee')],
        ['absence-category', (l) => (last(l).category = 'unknown')],
        [
            'recognition-deficit',
            (l) => {
                insured(l).recognisedDays--;
                reconcile(l);
            },
        ],
        [
            'insurance-short',
            (l) => {
                insured(l).start = '1993-01-02';
                insured(l).recognisedDays--;
                reconcile(l);
            },
        ],
        ['insurance-category', (l) => (insured(l).category = 'contractor')],
        ['insurance-benefit', (l) => (insured(l).benefitKind = 'gyes')],
        ['insurance-special', (l) => (insured(l).ekhoEvidence = true)],
        ['insurance-cooperative-subtype', (l) => (insured(l).cooperativeSubtype = 'enterprise-like')],
        ['insurance-workdays', (l) => (insured(l).tenHourWorkdays = 42)],
        ['insurance-workdays-zero', (l) => (insured(l).tenHourWorkdays = 0)],
        [
            'cross-year-insurance',
            (l) => {
                Object.assign(insured(l), { end: '1994-12-31', recognisedDays: 730 });
                l.earnings.push(wage(1994, { category: 'mixed-insured', serial: 53, regular: 650000 }));
                reconcile(l);
            },
        ],
        ['duplicate-absence', (l) => l.earnings.push({ ...last(l) })],
        [
            'duplicate-insurance',
            (l) => {
                l.insurance.push({ ...insured(l) });
                reconcile(l);
            },
        ],
        ['extra-wage', (l) => l.earnings.push({ ...salary(l), serial: 99 })],
        ['structural-error', (l) => l.issues.push({ page: 1, code: 'invalid-row' })],
        ['statement-mismatch', (l) => l.serviceStatements[0].days--],
        ['other-year-unresolved', (l) => (l.earnings[0].regular = null)],
        [
            'reverse-source-order',
            (l) => {
                l.earnings.reverse();
                l.insurance.reverse();
            },
        ],
    ])
        add(label, mutate);
    for (const [name, select] of [...roles, ['insurance', insured]])
        for (const [field, value] of [
            ['page', 0],
            ['page', -1],
            ['page', 1.5],
            ['serial', 0],
            ['serial', -1],
            ['serial', 1.5],
        ])
            add(`reference/${name}/${field}/${value}`, (l) => (select(l)[field] = value));
    for (const y of [1992, 1994, 1996])
        add(
            `year/${y}`,
            (l) => {
                for (const r of [salary(l), first(l), last(l), insured(l)]) {
                    r.start = r.start.replace('1993', String(y));
                    r.end = r.end.replace('1993', String(y));
                }
                insured(l).recognisedDays = days(insured(l).start, insured(l).end);
                reconcile(l);
            },
            y,
        );
    return cases;
}
const amounts = (result, y) =>
    JSON.parse(
        JSON.stringify({
            final: result.final,
            careerDays: result.days,
            annual: year({ years: result.annual }, y) ?? null,
        }),
    );
const legacyTrace = ({ monetaryCells: _monetaryCells, recognisedDays: _recognisedDays, ...trace }) => trace;
const cases = jenyiSicknessAuditCases();
const frozen = JSON.parse(
    readFileSync(new URL('./fixtures/phase-326-jenyi-sickness-observations.json', import.meta.url), 'utf8'),
);
const rejected = (c, obs) => !!obs.proposal && (!obs.validScope || c.label.endsWith('cooperative-subtype'));
for (const c of cases)
    test(`Phase 327 JENYI sickness migration ${c.label}`, () => {
        const { l, y } = c,
            r = get(l),
            before = structuredClone(r),
            entry = year(r, y),
            old = frozen[c.label];
        assert.ok(old);
        const priorScope = scope(r, y, 'jenyi-sickness');
        assert.equal(preparationScopeValid(r, priorScope), old.validScope);
        assert.deepEqual(jenyiBaseline(r, entry) ?? null, old.ordinary);
        const auto = prepareSimplifiedPdf(r);
        assert.equal(year(auto, y).status, old.automatic);
        const p = composedJenyiSicknessPreparation(r, entry),
            supported = !!old.proposal && !rejected(c, old);
        assert.equal(!!p, supported);
        for (const a of [
            [y],
            { confirmations: [], legacyYears: [y] },
            ...(old.validScope ? [accepted(r, priorScope)] : []),
        ])
            assert.equal(year(prepareSimplifiedPdf(r, a), y).status, old.automatic);
        if (p) {
            const { row, trace: t } = p,
                { earnings } = sourceRecordsForYear(r, y);
            assert.deepEqual({ row, trace: legacyTrace(t) }, old.proposal);
            assert.deepEqual(p.scopes, [
                { year: y, rule: 'composed-jenyi-sickness-netting', sources: annualSourceRefs(r, y) },
            ]);
            const w = earnings.find((e) => e.category === 'mixed-insured'),
                absences = earnings.filter((e) => e.category === 'unpaid');
            assert.equal(
                t.assumedSicknessDays,
                absences.reduce((n, a) => n + a.unpaidDays, 0),
            );
            assert.equal(row.days + t.assumedSicknessDays, t.recognisedDays);
            assert.equal(t.recognisedDays, 365);
            assert.equal(row.regular, w.regular);
            assert.equal(row.bonus, w.bonus ?? 0);
            assert.equal(row.exempt, 0);
            assert.equal(row.capAlreadyApplied, true);
            assert.ok(row.regular + row.bonus <= t.ceiling);
            assert.equal(t.rate, 12);
            assert.equal(
                t.ceiling,
                75000 * t.earlyLimit.cappedPeriodMonths +
                    (t.earlyLimit.partialMonthCeiling ?? 0) +
                    2500 * t.earlyLimit.dailyPeriodDays,
            );
            assert.equal(t.monetaryCells.length, earnings.length * monetaryFields.length);
            for (const e of earnings)
                for (const field of monetaryFields) {
                    const cells = t.monetaryCells.filter(
                        (c) =>
                            c.source.page === e.page &&
                            c.source.serial === e.serial &&
                            c.source.table === 'earnings' &&
                            c.source.field === field,
                    );
                    assert.equal(cells.length, 1);
                    const cell = cells[0];
                    assert.equal(cell.value, e[field]);
                    assert.equal(
                        cell.role,
                        e[field] === null
                            ? 'absent'
                            : e[field] === 0
                              ? 'zero'
                              : field === 'paidPensionContribution'
                                ? 'corroborating'
                                : field,
                    );
                    assert.ok(cell.reason);
                }
            const a = accepted(r, ...p.scopes),
                prepared = prepareSimplifiedPdf(r, a);
            assert.equal(prepared.status, old.career);
            assert.equal(year(prepared, y).status, old.legacy);
            assert.deepEqual(year(prepared, y).row, row);
            assert.deepEqual(year(prepared, y).trace, t);
            if (prepared.status === 'prepared') {
                assert.deepEqual([prepared.input.serviceDays, prepared.input.amountServiceDays], old.service);
                const result = estimatePdfComparison(r, a);
                assert.equal(result.status, old.calculation);
                const { simplified, detailed } = result.result;
                assert.deepEqual(amounts(simplified, y), old.simplified);
                assert.deepEqual(
                    {
                        status: detailed.status,
                        decision: year(detailed, y)?.status,
                        ...amounts(detailed.calculation, y),
                    },
                    old.detailed,
                );
            }
        } else {
            assert.equal(year(prepareSimplifiedPdf(r, { confirmations: [] }), y).status, old.automatic);
        }
        assert.deepEqual(r, before);
    });
test('Phase 326 frozen observation labels and proposed migration classes', () => {
    assert.equal(new Set(cases.map((c) => c.label)).size, cases.length);
    assert.deepEqual(cases.map((c) => c.label).sort(), Object.keys(frozen).sort());
    assert.equal(cases.filter((c) => frozen[c.label].proposal && !rejected(c, frozen[c.label])).length, 108);
    assert.equal(cases.filter((c) => frozen[c.label].proposal && !frozen[c.label].validScope).length, 24);
    assert.equal(cases.filter((c) => frozen[c.label].proposal && c.label.endsWith('cooperative-subtype')).length, 4);
    assert.equal(cases.filter((c) => rejected(c, frozen[c.label])).length, 28);
    assert.equal(cases.filter((c) => !frozen[c.label].proposal).length, 206);
    assert.equal(
        cases.filter(
            (c) => frozen[c.label].proposal && !rejected(c, frozen[c.label]) && frozen[c.label].career === 'prepared',
        ).length,
        107,
    );
    assert.deepEqual(
        cases.filter((c) => frozen[c.label].ordinary).map((c) => c.label),
        ['no-absence'],
    );
});
test('Phase 326 independent monthly/daily geometry and exact ceiling boundaries', () => {
    for (const [name, dates, paid, cap] of geometries)
        for (const mode of ['below', 'exact', 'above']) {
            const l = jenyiSickness1993Career();
            geometry(l, dates);
            Object.assign(salary(l), {
                regular: Math.max(1, cap + { below: -1, exact: 0, above: 1 }[mode]),
                bonus: null,
            });
            const r = get(l);
            let failure;
            const p = composedJenyiSicknessPreparation(r, year(r, 1993), (reason) => {
                failure = reason;
            });
            if (!paid || mode === 'above') {
                assert.equal(p, undefined, name);
                assert.equal(failure, paid ? 'aggregate-ceiling' : 'no-paid-days', name);
                continue;
            }
            assert.equal(p.row.days, paid, name);
            assert.equal(p.trace.ceiling, cap, name);
            assert.equal(p.row.regular, salary(l).regular, name);
        }
});
test('Phase 326 frozen numerical checkpoints, unchanged service and explicit detailed fallback', () => {
    for (const [label, cap, paid, expected] of [
        ['original', 895000, 357, [650000, 528000, 44000, 157601, 414399, 11193746, 293160]],
        ['geometry/daily/exact/salary-only', 895000, 357, [895000, 787600, 0, 244227, 543373, 14677591, 299245]],
        ['geometry/monthly/exact/salary-only', 890000, 357, [890000, 783200, 0, 242467, 540733, 14606280, 299120]],
        ['geometry/monthly/exact/bonus', 890000, 357, [890000, 587400, 195800, 240750, 542450, 14652659, 299200]],
        ['geometry/transition/exact/salary-only', 897500, 360, [897500, 789800, 0, 244512, 545288, 14729319, 299235]],
    ]) {
        const { l } = cases.find((c) => c.label === label),
            r = get(l),
            p = prepareSimplifiedPdf(r, jenyiSicknessConfirmation(r));
        assert.equal(p.status, 'prepared');
        assert.deepEqual([p.input.serviceDays, p.input.amountServiceDays], [7670, 7670]);
        assert.equal(year(p, 1993).trace.ceiling, cap);
        const e = estimatePdfComparison(r, jenyiSicknessConfirmation(r));
        assert.equal(e.status, 'calculated');
        const { simplified, detailed } = e.result;
        assert.equal(detailed.status, 'conditional-calculated');
        assert.equal(year(detailed, 1993).status, 'simplified');
        for (const result of [simplified, detailed.calculation]) {
            const a = year({ years: result.annual }, 1993);
            assert.equal(a.days, paid);
            assert.equal(result.days, 7305 + paid);
            assert.deepEqual(
                [
                    a.eligibleGross,
                    a.regularAfterContributions,
                    a.bonusAfterContributions,
                    a.tax,
                    a.net,
                    a.valorised,
                    result.final,
                ],
                expected,
            );
        }
    }
});
test('Phase 327 exact issued scope, private comparison and official export refusal', () => {
    const r = get(jenyiSickness1993Career()),
        p = composedJenyiSicknessPreparation(r, year(r, 1993)),
        s = p.scopes[0],
        a = accepted(r, s);
    assert.equal(s.sources.length, 4);
    assert.equal(prepareSimplifiedPdf(r, a).status, 'prepared');
    for (const bad of [
        [],
        [1993],
        { confirmations: [], legacyYears: [1993] },
        accepted(r, { ...s, rule: 'jenyi-sickness' }),
        accepted(r, { ...s, sources: s.sources.slice(1) }),
        accepted(get(jenyiSickness1993Career()), s),
        { confirmations: [{ ...a.confirmations[0] }] },
    ]) {
        assert.equal(prepareSimplifiedPdf(r, bad).status, 'unavailable');
        assert.throws(() => privateModeComparison(r, bad), /Comparison unavailable/);
        assert.throws(() => privateMakFill(r, bad), /Preparation unavailable/);
    }
    assert.throws(() => privateMakFill(r, a), /1993 JENYI/);
    const report = privateModeComparison(r, a);
    assert.equal(report.makForm.status, 'not-supported-by-private-helper');
    assert.deepEqual(report.makForm.unverifiedScenarioYears, [1993]);
    assert.deepEqual(report.confirmedYears, [1993]);
    assert.equal(report.simplified.final, 293160);
    assert.equal(report.detailed.final, 293160);
    assert.throws(
        () => privateModeComparison(r, { confirmations: [...a.confirmations, ...a.confirmations] }),
        /Unmatched confirmation/,
    );
    assert.throws(() => privateModeComparison(r, { ...a, legacyYears: [1993] }), /Unmatched confirmation/);
});
test('Phase 326 unrelated concurrent year and ordinary JENYI remain independent', () => {
    const l = jenyiSickness1993Career(),
        overlap = concurrentCareer(2019);
    l.earnings.push(overlap.earnings.at(-1));
    l.insurance.push(overlap.insurance.at(-1));
    const r = get(l),
        p = prepareSimplifiedPdf(r, jenyiSicknessConfirmation(r));
    assert.equal(p.status, 'prepared');
    assert.deepEqual(year(p, 1993).row, frozen.original.proposal.row);
    assert.deepEqual(legacyTrace(year(p, 1993).trace), frozen.original.proposal.trace);
    assert.equal(year(p, 2019).status, 'concurrent-baseline');
    assert.equal(p.input.serviceDays, 7670);
    const ordinary = jenyiSickness1993Career();
    ordinary.earnings.splice(-2);
    const o = get(ordinary),
        auto = prepareSimplifiedPdf(o);
    assert.equal(auto.status, 'prepared');
    assert.equal(year(auto, 1993).trace.assumedSicknessDays, undefined);
    assert.equal(year(auto, 1993).row.days, 365);
    assert.equal(composedJenyiSicknessPreparation(o, year(o, 1993)), undefined);
});

// Preserve the previously year-confirmed private combination with independent
// issued scopes for JENYI sickness and missing earnings.
test('Phase 327 private comparison with independent missing earnings', () => {
    const l = jenyiSickness1993Career();
    l.insurance.push(insurance(wage(1994, { serial: 101 })));
    reconcile(l);
    const r = get(l),
        a = {
            confirmations: [
                ...jenyiSicknessConfirmation(r).confirmations,
                ...missingEarningsConfirmation(r, [1994]).confirmations,
            ],
        };
    const p = prepareSimplifiedPdf(r, a);
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1994).status, 'missing-earnings-scenario');
    assert.equal(year(p, 1993).status, 'jenyi-baseline');
    const report = privateModeComparison(r, a);
    assert.deepEqual(report.confirmedYears, [1993, 1994]);
    assert.equal(report.makForm.status, 'not-supported-by-private-helper');
    assert.throws(() => privateMakFill(r, a), /1993 JENYI/);
    assert.throws(() => privateModeComparison(r, [1993, 1994]), /Comparison unavailable/);
    assert.equal(prepareSimplifiedPdf(r, jenyiSicknessConfirmation(r)).status, 'unavailable');
});
