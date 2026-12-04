// Phase 323: replay the immutable Phase 322 sequential JENYI/JEL observations.
// All inputs are invented; these are software observations, not award evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { composedSequential1996Preparation } from '../dist/pdf/sequential-1996.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import {
    preparationScopeValid,
    monetaryFields,
    confirmPreparationAssumption,
} from '../dist/pdf/preparation-contracts.js';
import { composedOverlappingWagePreparation } from '../dist/pdf/overlapping-wage-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedEfoPreparation } from '../dist/pdf/efo-composition.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import { composedCooperativePreparation } from '../dist/pdf/cooperative-scenario.js';
import { ordinaryAbsencePreparation } from '../dist/pdf/ordinary-absence.js';
import { earlyBaseline } from '../dist/pdf/early-baseline.js';
import { dailyBaseline } from '../dist/pdf/daily-baseline.js';
import { reportedBaseBaseline } from '../dist/pdf/reported-base-baseline.js';
import { jenyiBaseline } from '../dist/pdf/jenyi-baseline.js';
import {
    accepted,
    concurrentCareer,
    days,
    get,
    scope,
    sequentialConfirmation,
    sequentialHistory,
    year,
} from './pdf-estimate-fixtures.mjs';

import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';

const preparers = [
    composedOverlappingWagePreparation,
    composedMandatePreparation,
    composedEkhoPreparation,
    composedEfoPreparation,
    composedMixedRegimePreparation,
    composedCooperativePreparation,
    earlyBaseline,
    dailyBaseline,
    reportedBaseBaseline,
    jenyiBaseline,
];
const salary = (l) => l.earnings.at(-2),
    base = (l) => l.earnings.at(-1),
    employee = (l) => l.insurance.at(-2),
    company = (l) => l.insurance.at(-1);
function reconcile(l) {
    const n = l.insurance.reduce((s, i) => s + i.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], {
        start: l.insurance.map((i) => i.start).sort()[0],
        years: Math.floor(n / 365),
        days: n % 365,
    });
}
function interval(r, start, end) {
    Object.assign(r, { start, end });
    if ('recognisedDays' in r) r.recognisedDays = days(start, end);
}
function geometry(l, dates) {
    const [a, b, c, d, e, f] = dates.map((d) => `1996-${d}`);
    interval(salary(l), a, b);
    interval(employee(l), a, b);
    interval(base(l), c, d);
    interval(company(l), e, f);
    reconcile(l);
}
export function sequentialAuditCases() {
    const cases = [];
    const add = (label, mutate = () => {}, y = 1996) => {
        const l = sequentialHistory();
        mutate(l);
        cases.push({ label, l, y });
    };
    // Original geometry, exact adjacent coverage, reversed occupation order,
    // and a one-day leap-day salary with one-day JEL surrounded by service.
    const geometries = [
        ['02-01', '03-31', '08-01', '10-31', '07-01', '11-30'],
        ['01-01', '06-30', '07-01', '12-31', '07-01', '12-31'],
        ['09-01', '12-31', '02-01', '02-29', '01-01', '04-30'],
        ['02-29', '02-29', '05-01', '05-01', '04-01', '06-30'],
    ];
    for (const [g, dates] of geometries.entries())
        for (const s of ['zero', 'one', 'below', 'exact', 'above'])
            for (const b of ['zero', 'one', 'below', 'exact', 'above']) {
                add(`geometry/${g}/salary-${s}/base-${b}`, (l) => {
                    geometry(l, dates);
                    const limit = (r, k) =>
                        ({
                            zero: 0,
                            one: 1,
                            below: 2500 * days(r.start, r.end) - 1,
                            exact: 2500 * days(r.start, r.end),
                            above: 2500 * days(r.start, r.end) + 1,
                        })[k];
                    salary(l).regular = limit(salary(l), s);
                    salary(l).bonus = null;
                    base(l).contributionBase = limit(base(l), b);
                });
            }
    add('original');
    for (const v of [null, 0, 1, 59999, 60000, 60001, -1, 0.5]) add(`bonus/${v}`, (l) => (salary(l).bonus = v));
    for (const [name, select] of [
        ['salary', salary],
        ['base', base],
    ]) {
        for (const v of [null, 0, 1, 5400, 10800, 999999, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])
            add(`${name}/paid/${v}`, (l) => (select(l).paidPensionContribution = v));
        for (const field of [
            'profitShare',
            'exemptRegular',
            'exemptBonus',
            'unpaidDays',
            name === 'salary' ? 'contributionBase' : 'regular',
            ...(name === 'base' ? ['bonus'] : []),
        ]) {
            for (const value of [0, 1]) add(`${name}/${field}/${value}`, (l) => (select(l)[field] = value));
        }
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
        add(`${name}/cooperative-subtype`, (l) => (select(l).cooperativeSubtype = 'employment'));
        add(`${name}/benefit`, (l) => (select(l).benefitKind = 'gyes'));
    }
    for (const [label, mutate] of [
        ['employee-label', (l) => (employee(l).category = 'employee')],
        ['primary-company-label', (l) => (company(l).category = 'primary-company-member')],
        [
            'both-insurance-labels',
            (l) => {
                employee(l).category = 'employee';
                company(l).category = 'primary-company-member';
            },
        ],
        ['salary-employee-label', (l) => (salary(l).category = 'employee')],
        ['base-company-label', (l) => (base(l).category = 'company-member')],
        [
            'company-left-gap-only',
            (l) => {
                interval(company(l), '1996-07-01', '1996-10-31');
                reconcile(l);
            },
        ],
        [
            'company-right-gap-only',
            (l) => {
                interval(company(l), '1996-08-01', '1996-11-30');
                reconcile(l);
            },
        ],
        [
            'company-exact',
            (l) => {
                interval(company(l), base(l).start, base(l).end);
                reconcile(l);
            },
        ],
        [
            'salary-uncovered-service',
            (l) => {
                interval(employee(l), '1996-01-01', '1996-03-31');
                reconcile(l);
            },
        ],
        ['salary-shorter-than-insurance', (l) => (salary(l).start = '1996-02-02')],
        ['base-outside-insurance', (l) => (base(l).end = '1996-12-01')],
        [
            'overlap-insurance',
            (l) => {
                interval(company(l), '1996-03-01', '1996-11-30');
                reconcile(l);
            },
        ],
        ['overlap-earnings', (l) => (base(l).start = '1996-03-15')],
        [
            'recognition-deficit',
            (l) => {
                company(l).recognisedDays--;
                reconcile(l);
            },
        ],
        ['workday-count', (l) => (company(l).tenHourWorkdays = 42)],
        ['workday-count-zero', (l) => (company(l).tenHourWorkdays = 0)],
        ['insurance-cooperative-subtype', (l) => (company(l).cooperativeSubtype = 'enterprise-like')],
        ['insurance-special-flag', (l) => (employee(l).ekhoEvidence = true)],
        ['insurance-benefit', (l) => (company(l).benefitKind = 'gyes')],
        ['duplicate-earnings', (l) => l.earnings.push({ ...base(l) })],
        [
            'duplicate-insurance',
            (l) => {
                l.insurance.push({ ...company(l) });
                reconcile(l);
            },
        ],
        ['extra-earnings', (l) => l.earnings.push({ ...base(l), serial: 91 })],
        ['structural-error', (l) => l.issues.push({ page: 1, code: 'invalid-row' })],
        ['other-year-unresolved', (l) => (l.earnings[0].regular = null)],
        ['statement-mismatch', (l) => l.serviceStatements[0].days--],
        [
            'reverse-source-order',
            (l) => {
                l.earnings.reverse();
                l.insurance.reverse();
            },
        ],
    ])
        add(label, mutate);
    for (const [name, select] of [
        ['salary', salary],
        ['base', base],
        ['employee', employee],
        ['company', company],
    ])
        for (const [field, value] of [
            ['page', 0],
            ['page', -1],
            ['page', 1.5],
            ['serial', 0],
            ['serial', -1],
            ['serial', 1.5],
        ])
            add(`reference/${name}/${field}/${value}`, (l) => (select(l)[field] = value));
    for (const y of [1993, 1994, 1995, 1997, 1998])
        add(
            `year/${y}`,
            (l) => {
                for (const r of [salary(l), base(l), employee(l), company(l)])
                    interval(r, r.start.replace('1996', String(y)), r.end.replace('1996', String(y)));
                reconcile(l);
            },
            y,
        );
    return cases;
}
const cases = sequentialAuditCases();
const frozen = JSON.parse(
    readFileSync(new URL('./fixtures/phase-322-sequential-observations.json', import.meta.url), 'utf8'),
);
const rejected = (c, old) =>
    !!old.proposal &&
    (!old.validScope || c.label.endsWith('cooperative-subtype') || /\/paid\/(-1|1\.5|9007199254740992)$/.test(c.label));
for (const c of cases)
    test(`Phase 323 sequential migration ${c.label}`, () => {
        const { l, y } = c,
            r = get(l),
            before = structuredClone(r),
            entry = year(r, y),
            old = frozen[c.label];
        const oldScope = scope(r, y, 'sequential-1996'),
            valid = preparationScopeValid(r, oldScope);
        assert.equal(valid, old.validScope);
        const next = composedSequential1996Preparation(r, entry);
        const automatic = prepareSimplifiedPdf(r),
            legacy = prepareSimplifiedPdf(r, [y]);
        assert.equal(year(automatic, y).status, old.automatic);
        assert.equal(year(legacy, y).status, old.proposal ? 'unavailable' : old.legacy);
        assert.equal(
            year(prepareSimplifiedPdf(r, { confirmations: [], legacyYears: [y] }), y).status,
            year(legacy, y).status,
        );
        if (valid) assert.equal(year(prepareSimplifiedPdf(r, accepted(r, oldScope)), y).status, year(legacy, y).status);
        const alternatives = preparers.filter((p) => p(r, entry)).map((p) => p.name);
        if (ordinaryAbsencePreparation(r, entry).status === 'prepared') alternatives.push('ordinaryAbsencePreparation');
        assert.deepEqual(alternatives, old.alternatives);
        if (!old.proposal || rejected(c, old)) {
            assert.equal(next, undefined);
            if (valid)
                assert.equal(
                    year(
                        prepareSimplifiedPdf(r, accepted(r, { ...oldScope, rule: 'composed-sequential-1996-netting' })),
                        y,
                    ).status,
                    year(automatic, y).status,
                );
        } else {
            assert.ok(next);
            assert.deepEqual(next.row, old.proposal.row);
            const { monetaryCells, salaryCeiling, baseCeiling, ...trace } = next.trace;
            assert.deepEqual(trace, old.proposal.trace);
            assert.equal(salaryCeiling, trace.salaryDays * trace.dailyLimit);
            assert.equal(baseCeiling, trace.baseDays * trace.dailyLimit);
            assert.equal(trace.recognisedDays, next.row.days + trace.uncoveredDays);
            assert.equal(next.row.days, trace.salaryDays + trace.baseDays);
            assert.ok(trace.salary + trace.bonus <= salaryCeiling);
            assert.ok(trace.reportedBase <= baseCeiling);
            assert.deepEqual(next.scopes, [{ ...oldScope, rule: 'composed-sequential-1996-netting' }]);
            assert.equal(next.scopes[0].sources.length, 4);
            assert.equal(monetaryCells.length, 14);
            for (const e of r.sourceRecords.earnings.filter((e) => e.start.startsWith('1996-')))
                for (const field of monetaryFields) {
                    const cells = monetaryCells.filter(
                        (c) => c.source.page === e.page && c.source.serial === e.serial && c.source.field === field,
                    );
                    assert.equal(cells.length, 1);
                    const [cell] = cells;
                    assert.equal(cell.value, e[field]);
                    const expected =
                        e[field] === null
                            ? 'absent'
                            : e[field] === 0
                              ? 'zero'
                              : field === 'paidPensionContribution'
                                ? 'corroborating'
                                : field === 'bonus'
                                  ? 'bonus'
                                  : 'regular';
                    assert.equal(cell.role, expected);
                }
            const a = accepted(r, ...next.scopes),
                p = prepareSimplifiedPdf(r, a);
            assert.equal(p.status, old.career);
            assert.equal(year(p, y).status, 'sequential-1996-scenario');
            if (p.status === 'prepared') assert.equal(p.input.serviceDays, r.recognisedDays);
        }
        assert.deepEqual(r, before);
    });
test('Phase 323 frozen observation labels and migration classes', () => {
    assert.deepEqual(cases.map((c) => c.label).sort(), Object.keys(frozen).sort());
    assert.equal(cases.filter((c) => frozen[c.label].proposal && !rejected(c, frozen[c.label])).length, 74);
    assert.equal(cases.filter((c) => rejected(c, frozen[c.label])).length, 33);
    assert.equal(cases.filter((c) => !frozen[c.label].proposal).length, 125);
});

test('Phase 323 frozen simplified and detailed pension checkpoints', () => {
    const r = get(sequentialHistory()),
        p = prepareSimplifiedPdf(r, sequentialConfirmation(r)),
        e = estimatePdfComparison(r, sequentialConfirmation(r));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7518);
    assert.equal(p.input.amountServiceDays, 7518);
    assert.equal(e.status, 'calculated');
    assert.equal(e.result.detailed.status, 'conditional-calculated');
    const expected = [
        [238950, 8850, 77476, 170324, 2733530, 274480],
        [241650, 8850, 78665, 171835, 2757780, 274520],
    ];
    for (const [i, result] of [e.result.simplified, e.result.detailed.calculation].entries()) {
        const a = year({ years: result.annual }, 1996);
        assert.deepEqual([a.days, a.ceiling, a.eligibleGross, result.days], [152, 380000, 280000, 7457]);
        assert.deepEqual(
            [a.regularAfterContributions, a.bonusAfterContributions, a.tax, a.net, a.valorised, result.final],
            expected[i],
        );
    }
});

// Freeze the existing private-only route separately; it is not legal validation.
test('Phase 323 scoped private comparison and official-form export', () => {
    const r = get(sequentialHistory()),
        a = sequentialConfirmation(r),
        comparison = privateModeComparison(r, a);
    assert.equal(comparison.makForm.status, 'existing-private-helper-available');
    assert.equal(comparison.simplified.final, 274480);
    assert.equal(comparison.detailed.final, 274520);
    assert.deepEqual(comparison.changedYears, [1996]);
    const fill = privateMakFill(r, a);
    assert.equal(fill.days, 7457);
    assert.equal(fill.final, 274480);
    assert.throws(() => privateMakFill(r), /Preparation unavailable/);
    const audit = coverageAudit(r);
    assert.equal(audit.automatic.status, 'unavailable');
    assert.equal(audit.allExistingScenarios.status, 'calculated');
});

test('Phase 323 disjoint JENYI/JEL coexists with an independently reconciled overlap', () => {
    const l = sequentialHistory(),
        overlap = concurrentCareer(2019);
    l.earnings.push(overlap.earnings.at(-1));
    l.insurance.push(overlap.insurance.at(-1));
    // The added insurance interval is wholly covered by the existing wage;
    // authority-recognised service must not increase.
    const r = get(l),
        reference = get(sequentialHistory()),
        p = prepareSimplifiedPdf(r, sequentialConfirmation(r));
    assert.deepEqual(r.concurrentService, { uniqueDays: 7518, overlapYears: [2019] });
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7518);
    assert.deepEqual(year(p, 1996), year(prepareSimplifiedPdf(reference, sequentialConfirmation(reference)), 1996));
    assert.equal(year(prepareSimplifiedPdf(r), 1996).status, 'unavailable');
    assert.equal(estimatePdfComparison(r, sequentialConfirmation(r)).status, 'calculated');
});

test('Phase 323 requires the exact issued scope and rejects stale, forged and partial consent', () => {
    const r = get(sequentialHistory()),
        other = get(sequentialHistory()),
        c = composedSequential1996Preparation(r, year(r, 1996)),
        s = c.scopes[0];
    const a = accepted(r, s);
    for (const bad of [
        [],
        [1996],
        { confirmations: [], legacyYears: [1996] },
        accepted(r, { ...s, rule: 'sequential-1996' }),
        accepted(r, { ...s, sources: s.sources.slice(1) }),
        accepted(other, s),
        { confirmations: [{ ...a.confirmations[0] }] },
    ]) {
        assert.equal(prepareSimplifiedPdf(r, bad).status, 'unavailable');
        assert.throws(() => privateMakFill(r, bad), /Preparation unavailable/);
        assert.throws(() => privateModeComparison(r, bad), /Comparison unavailable/);
    }
    for (const bad of [
        { confirmations: [...a.confirmations, ...a.confirmations] },
        { ...a, legacyYears: [1996] },
        { confirmations: [...a.confirmations, confirmPreparationAssumption(r, { ...s, rule: 'sequential-1996' })] },
    ]) {
        assert.throws(() => privateMakFill(r, bad), /Unmatched confirmation/);
        assert.throws(() => privateModeComparison(r, bad), /Unmatched confirmation/);
    }
    assert.equal(privateMakFill(r, a).final, 274480);
});

test('Phase 323 validates the shared money bound without inferring a contribution ratio', () => {
    const l = sequentialHistory();
    salary(l).paidPensionContribution = 1e12;
    base(l).paidPensionContribution = 1;
    const r = get(l),
        next = composedSequential1996Preparation(r, year(r, 1996));
    assert.ok(next);
    assert.equal(estimatePdfComparison(r, accepted(r, ...next.scopes)).result.simplified.final, 274480);
    salary(l).paidPensionContribution = 1e12 + 1;
    const invalid = get(l);
    assert.equal(composedSequential1996Preparation(invalid, year(invalid, 1996)), undefined);
});
