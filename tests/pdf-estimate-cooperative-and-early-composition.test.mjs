import { composedCooperativePreparation } from '../dist/pdf/cooperative-scenario.js';
import { composedOverlappingWagePreparation } from '../dist/pdf/overlapping-wage-composition.js';
import { composedEfoPreparation } from '../dist/pdf/efo-composition.js';
import {
    annualSourceRefs,
    missingPreparationAssumptions,
    accountMonetaryCells,
    monetaryFields,
} from '../dist/pdf/preparation-contracts.js';
import { sourceRecordsForYear } from '../dist/pdf/source-records.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import {
    accepted,
    career,
    concurrentEfoFixture,
    cooperativeCareer,
    days,
    efoConfirmation,
    get,
    gyesCareer,
    historicalLeaveConfirmation,
    insurance,
    leave2000Career,
    missingWageHistory,
    nested2019Career,
    normal,
    scope,
    wage,
    wageConfirmation,
    withheld,
    year,
} from './pdf-estimate-fixtures.mjs';

for (const y of [1994, 1995, 1996])
    test(`conditional cooperative ordinary baseline ${y}`, () => {
        const r = get(cooperativeCareer(y)),
            before = structuredClone(r),
            a = accepted(r, ...composedCooperativePreparation(r, year(r, y)).scopes),
            p = prepareSimplifiedPdf(r, a);
        withheld(r, 'unresolved-years');
        assert.equal(year(blockedYearProbe(r), y).cooperativeScenarioAvailable, true);
        assert.equal(p.status, 'prepared');
        assert.equal(year(p, y).status, 'cooperative-scenario');
        assert.deepEqual(year(p, y).row, {
            year: y,
            regular: 240000,
            bonus: 0,
            exempt: 0,
            days: days(`${y}-01-01`, `${y}-12-31`),
            capAlreadyApplied: true,
        });
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
        assert.ok(p.assumptions.includes('confirmed-cooperative-scenario'));
        const result = estimatePdfComparison(r, a);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        assert.equal(year({ years: result.result.detailed.years }, y).status, 'simplified');
        const audit = privateModeComparison(r, a);
        assert.deepEqual(audit.makForm.unverifiedScenarioYears, [y]);
        assert.equal(audit.makForm.status, 'not-supported-by-private-helper');
        assert.throws(() => privateMakFill(r, a), /Cooperative scenario not independently verified/);
        assert.deepEqual(r, before);
    });

test('cooperative scenario partial interval and exact daily ceiling', () => {
    const from = '1996-02-01',
        to = '1996-02-29',
        base = 72500;
    const r = get(
        cooperativeCareer(1996, {
            start: from,
            end: to,
            regular: base,
            contributionBase: base,
            paidPensionContribution: 4350,
        }),
    );
    const p = prepareSimplifiedPdf(r, accepted(r, ...composedCooperativePreparation(r, year(r, 1996)).scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 1996).row.days, 29);
    assert.equal(year(p, 1996).trace.ceiling, base);
    const over = get(
        cooperativeCareer(1996, {
            start: from,
            end: to,
            regular: base + 1,
            contributionBase: base + 1,
            paidPensionContribution: 4350,
        }),
    );
    assert.equal(prepareSimplifiedPdf(over, [1996]).status, 'unavailable');
});

for (const [y, e, i] of [
    [1993, {}, {}],
    [1997, {}, {}],
    [1996, { contributionBase: 239999 }, {}],
    [1996, { paidPensionContribution: null }, {}],
    [1996, { paidPensionContribution: 14399 }, {}],
    [1996, { bonus: 100 }, {}],
    [1996, { profitShare: 100 }, {}],
    [1996, { regular: null }, {}],
    [1996, { unpaidDays: 1 }, {}],
    [1996, { paidSickLeaveEvidence: true }, {}],
    [1996, {}, { tenHourWorkdays: 100 }],
    [1996, {}, { recognisedDays: 365 }],
    [1996, {}, { category: 'employee', agriculturalCooperativeEvidence: true }],
    [1996, {}, { start: '1996-01-02', recognisedDays: 365 }],
])
    test(`cooperative scenario rejects ${y} ${JSON.stringify(e)} ${JSON.stringify(i)}`, () => {
        const r = get(cooperativeCareer(y, e, i));
        assert.equal(prepareSimplifiedPdf(r, [y]).status, 'unavailable');
        assert.equal(year(blockedYearProbe(r), y).cooperativeScenarioAvailable, false);
    });

test('cooperative scenario rejects a second relationship even if disjoint', () => {
    const l = cooperativeCareer(1996, { start: '1996-01-01', end: '1996-06-30' });
    const w = wage(1996, { serial: 91, start: '1996-07-01', regular: 90000 });
    l.earnings.push(w);
    l.insurance.push(insurance(w));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    const r = get(l);
    assert.equal(prepareSimplifiedPdf(r, [1996]).status, 'unavailable');
    assert.equal(year(blockedYearProbe(r), 1996).cooperativeScenarioAvailable, false);
});

// Phase 211: generic cooperative evidence cannot be used as ordinary salary
// even when a competing layout hint says employee.
for (const table of ['insurance', 'earnings'])
    for (const subtype of ['employment', 'enterprise-like', undefined])
        test(`generic cooperative evidence blocks ${table} ${subtype}`, () => {
            const l = career();
            Object.assign(l[table][0], {
                cooperativeEvidence: true,
                ...(subtype ? { cooperativeSubtype: subtype } : {}),
            });
            const r = get(l),
                entry = year(r, 2006);
            assert.ok(entry.issues.includes('agricultural-cooperative-unresolved'));
            assert.equal(entry.candidate, null);
            assert.equal(entry.partialCandidate, undefined);
            assert.equal(r.sourceRecords[table][0].cooperativeEvidence, true);
            assert.equal(r.sourceRecords[table][0].cooperativeSubtype, subtype);
            const probe = year(blockedYearProbe(r), 2006);
            assert.equal(probe[table][0].cooperativeSubtype, subtype);
            assert.ok(probe[table][0].flags.includes('cooperativeEvidence'));
            assert.equal(probe.cooperativeScenarioAvailable, false);
            withheld(r, 'unresolved-years');
            assert.equal(prepareSimplifiedPdf(r, [2006]).status, 'unavailable');
        });

test('unmatched payment in the same year cannot create earning days or bypass scenario guards', () => {
    for (const [regular, bonus] of [
        [40000, 0],
        [0, 40000],
    ]) {
        const wages = career().earnings;
        wages[10] = { ...wages[10], end: '2016-09-30' };
        const layout = career(wages);
        layout.earnings.push(wage(2016, { serial: 80, start: '2016-11-01', end: '2016-11-01', regular, bonus }));
        const r = get(layout),
            before = structuredClone(r);
        assert.ok(year(r, 2016).issues.includes('insurance-coverage'));
        assert.equal(year(r, 2016).candidate, null);
        for (const selected of [[], [2016]]) {
            const p = prepareSimplifiedPdf(r, selected);
            assert.equal(p.status, 'unavailable');
            assert.equal(year(p, 2016).status, 'unavailable');
            assert.ok(!('row' in year(p, 2016)));
        }
        assert.deepEqual(blockedYearProbe(r).years.find((y) => y.year === 2016).earningsInsuranceCalendarCoverage, [
            'full',
            'none',
        ]);
        assert.deepEqual(r, before);
    }
});

test('payment-only later year is not treated as an empty year or a new insurance period', () => {
    const layout = career();
    layout.earnings = layout.earnings.filter((w) => !w.start.startsWith('2017'));
    layout.insurance = layout.insurance.filter((i) => !i.start.startsWith('2017'));
    const total = layout.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(layout.serviceStatements[0], { years: Math.floor(total / 365), days: total % 365 });
    layout.earnings.push(wage(2017, { serial: 81, start: '2017-02-01', end: '2017-02-01', regular: 0, bonus: 60000 }));
    const r = get(layout),
        before = structuredClone(r);
    assert.equal(r.recognisedDays, total);
    assert.equal(year(r, 2017).candidate, null);
    assert.equal(blockedYearProbe(r).preparedRowsMeetHalfCoverage, true);
    for (const selected of [[], [2017]]) {
        const p = prepareSimplifiedPdf(r, selected);
        assert.equal(p.status, 'unavailable');
        assert.equal(year(p, 2017).status, 'unavailable');
        assert.ok(!('row' in year(p, 2017)));
    }
    assert.deepEqual(r, before);
});

// A source-shape match is not an entitlement to merge two payments.
function lateBonusCareer() {
    const wages = career().earnings;
    wages.at(-1).end = '2025-06-30';
    const l = career(wages);
    l.earnings.push(wage(2025, { serial: 80, start: '2025-08-01', end: '2025-08-01', regular: 0, bonus: 600000 }));
    return l;
}

test('isolated later bonus shape is diagnostic only and never adds service or divisor days', () => {
    const r = get(lateBonusCareer()),
        before = structuredClone(r);
    const probe = blockedYearProbe(r),
        entry = year(probe, 2025);
    assert.equal(entry.lateBonusSourceShape, 'isolated-later-bonus-shape-unverified');
    assert.deepEqual(entry.earningsInsuranceCalendarCoverage, ['full', 'none']);
    for (const selected of [[], [2025]]) assert.equal(prepareSimplifiedPdf(r, selected).status, 'unavailable');
    assert.deepEqual(r, before);
    for (const value of ['600000', '2025-08-01', '"serial"', '"page"'])
        assert.ok(!JSON.stringify(entry).includes(value));
});

for (const [label, mutate] of [
    [
        'regular payment',
        (l) => {
            l.earnings.at(-1).regular = 1;
        },
    ],
    [
        'overlap',
        (l) => {
            l.earnings.at(-1).start = '2025-06-30';
        },
    ],
    [
        'cross year',
        (l) => {
            l.earnings.at(-1).end = '2026-01-01';
        },
    ],
    [
        'other regime',
        (l) => {
            l.earnings.at(-1).category = 'contractor';
        },
    ],
    [
        'competing base',
        (l) => {
            l.earnings.at(-1).contributionBase = 600000;
        },
    ],
    [
        'extra row',
        (l) => {
            l.earnings.push({ ...l.earnings.at(-1), serial: 81 });
        },
    ],
    [
        'special evidence',
        (l) => {
            l.earnings.at(-1).ekhoEvidence = true;
        },
    ],
])
    test(`later bonus diagnostic excludes ${label}`, () => {
        const l = lateBonusCareer();
        mutate(l);
        const r = get(l);
        assert.equal(year(blockedYearProbe(r), 2025)?.lateBonusSourceShape, undefined);
    });

// Phase 219: compare the actual calculation gates, not raw annual issues.
test('coverage audit distinguishes normal and conditional calculations without changing input', () => {
    const clean = coverageAudit(normal());
    assert.equal(clean.automatic.status, 'calculated');
    assert.deepEqual(clean.automatic, clean.allExistingScenarios);
    assert.equal(clean.newlyPreparedYearCount, 0);
    const r = get(missingWageHistory()),
        before = structuredClone(r),
        audit = coverageAudit(r);
    assert.equal(audit.automatic.status, 'unavailable');
    assert.equal(audit.automatic.blockedYearCount, 2);
    assert.equal(audit.allExistingScenarios.status, 'calculated');
    assert.equal(audit.allExistingScenarios.missingWageScenarioCount, 2);
    assert.equal(audit.allExistingScenarios.detailedStatus, 'conditional-calculated');
    assert.equal(audit.newlyPreparedYearCount, 2);
    assert.deepEqual(r, before);
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
    const json = JSON.stringify(audit);
    for (const forbidden of ['1994', '1995', '1994-04-15', '3600000', '7305', '"year"', '"final"', '"serial"', '"row"'])
        assert.ok(!json.includes(forbidden), forbidden);
});

test('coverage audit retains remaining blockers after existing scenarios are tried', () => {
    const l = missingWageHistory();
    l.earnings.find((w) => w.start.startsWith('2016')).regular = null;
    const audit = coverageAudit(get(l));
    assert.equal(audit.automatic.blockedYearCount, 3);
    assert.equal(audit.newlyPreparedYearCount, 2);
    assert.equal(audit.allExistingScenarios.status, 'unavailable');
    assert.equal(audit.allExistingScenarios.blockedYearCount, 1);
    assert.equal(audit.allExistingScenarios.blockedYearIssueCounts['missing-regular'], 1);
    assert.equal(audit.allExistingScenarios.detailedStatus, 'not-reached');
});

test('coverage audit distinguishes completed and deferred favourable comparisons', () => {
    const l = gyesCareer();
    const one = coverageAudit(get(l));
    assert.equal(one.automatic.detailedStatus, 'favourable-calculated');
    assert.equal(one.automatic.benefitYearCount, 1);
    assert.equal(one.automatic.deferredBenefitCount, null);
    const other = gyesCareer(2023);
    l.earnings[17] = other.earnings[17];
    l.insurance[17] = other.insurance[17];
    const two = coverageAudit(get(l));
    assert.equal(two.automatic.status, 'calculated');
    assert.equal(two.automatic.blockedYearCount, 0);
    assert.equal(two.automatic.detailedStatus, 'favourable-unavailable');
    assert.equal(two.automatic.deferredBenefitCount, 2);
});

test('coverage audit retains service blockers rather than treating zero blocked years as success', () => {
    const l = career();
    l.serviceStatements = [];
    const audit = coverageAudit(get(l));
    assert.equal(audit.automatic.status, 'unavailable');
    assert.ok(audit.automatic.blockers.includes('service-unavailable'));
    assert.equal(audit.allExistingScenarios.status, 'unavailable');
});

test('2000 exact unpaid leave opt-in preserves separate bonus, recognised service and reduced cap', () => {
    const r = get(leave2000Career()),
        copy = structuredClone(r);
    assert.equal(year(prepareSimplifiedPdf(r), 2000).status, 'unavailable');
    assert.equal(blockedYearProbe(r).years.find((y) => y.year === 2000).historicalUnpaidLeaveScenarioAvailable, true);
    const p = prepareSimplifiedPdf(r, historicalLeaveConfirmation(r, 2000)),
        e = year(p, 2000);
    assert.equal(p.status, 'prepared');
    assert.deepEqual(e.row, {
        year: 2000,
        regular: 600000,
        bonus: 25000,
        exempt: 0,
        days: 359,
        capAlreadyApplied: true,
        capDays: 359,
    });
    assert.equal(e.trace.historicalCeiling, 1981680);
    assert.equal(e.trace.recognisedDays, 359);
    assert.equal(p.input.serviceDays, 7298);
    assert.equal(p.input.amountServiceDays, 7298);
    assert.ok(p.assumptions.includes('confirmed-capped-ordinary-absence'));
    const result = estimatePdfComparison(r, historicalLeaveConfirmation(r, 2000));
    assert.equal(result.status, 'calculated');
    assert.equal(result.result.detailed.status, 'conditional-calculated');
    assert.throws(() => privateMakFill(r, historicalLeaveConfirmation(r, 2000)), /Historical unpaid leave scenario/);
    assert.deepEqual(r, copy);
});

test('2000 unpaid leave checks combined cap and minimum using regular wage alone', () => {
    for (const [regular, bonus, accepted] of [
        [1900000, 81680, true],
        [1900000, 81681, false],
        [100000, 500000, false],
        [600000, -1, false],
        [600000, 0, true],
    ]) {
        const r = get(leave2000Career(regular, bonus));
        assert.equal(
            year(prepareSimplifiedPdf(r, historicalLeaveConfirmation(r, 2000)), 2000).status,
            accepted ? 'partial-insurance-baseline' : 'unavailable',
        );
    }
});

test('2000 unpaid leave rejects inconsistent absences or other monetary components', () => {
    for (const modify of [
        (l) => l.earnings.at(-1).unpaidDays--,
        (l) => (l.earnings.at(-1).bonus = 1),
        (l) => Object.assign(l.earnings.at(-1), { unpaidLeave: false, paidSickLeaveEvidence: true }),
        (l) => (l.earnings[0].profitShare = 1),
        (l) => (l.earnings[0].contributionBase = 1),
        (l) => (l.earnings[0].paidPensionContribution = null),
        (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 51 }),
        (l) => l.serviceStatements[0].days--,
    ]) {
        const l = leave2000Career();
        modify(l);
        const r = get(l);
        assert.equal(year(prepareSimplifiedPdf(r, historicalLeaveConfirmation(r, 2000)), 2000).status, 'unavailable');
    }
});

for (const y of [2017, 2021, 2022])
    test(`EFO pension base and ordinary wage use the same calendar days in ${y} only by explicit confirmation`, () => {
        const { layout } = concurrentEfoFixture(y),
            r = get(layout);
        assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
        assert.equal(blockedYearProbe(r).years.find((e) => e.year === y).concurrentEfoScenarioAvailable, true);
        const acceptance = efoConfirmation(r, y),
            p = prepareSimplifiedPdf(r, acceptance),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'concurrent-efo-scenario');
        assert.deepEqual(e.row, { year: y, regular: 3605480, bonus: 40000, exempt: 0, days: 365 });
        assert.equal(e.trace.efoBase, 5480);
        assert.equal(e.trace.efoDays, 2);
        assert.equal(p.input.serviceDays, 7305);
        assert.equal(p.input.amountServiceDays, 7305);
        assert.ok(p.assumptions.includes('confirmed-concurrent-efo-scenario'));
        const estimate = estimatePdfComparison(r, acceptance);
        assert.equal(estimate.status, 'calculated');
        assert.equal(estimate.result.detailed.status, 'conditional-calculated');
        assert.equal(estimate.result.detailed.years.find((e) => e.year === y).status, 'simplified');
        assert.throws(() => privateMakFill(r, acceptance), /EFO scenario/);
    });

test('EFO accepts the 1370 daily base and checks inclusive dates separately from contributions', () => {
    const { layout, efo } = concurrentEfoFixture(2022);
    Object.assign(efo, {
        start: '2022-06-29',
        end: '2022-06-30',
        contributionBase: 2740,
        paidPensionContribution: 274,
    });
    const r = get(layout),
        e = year(prepareSimplifiedPdf(r, efoConfirmation(r, 2022)), 2022);
    assert.equal(e.status, 'concurrent-efo-scenario');
    assert.equal(e.trace.efoBase, 2740);
    assert.equal(e.trace.efoDays, 2);
});

for (const [name, mutate] of [
    ['July transition', ({ efo }) => Object.assign(efo, { start: '2022-06-30', end: '2022-07-01' })],
    ['nonstatutory base', ({ efo }) => Object.assign(efo, { contributionBase: 5000, paidPensionContribution: 500 })],
    ['unreconciled contribution', ({ efo }) => (efo.paidPensionContribution = 549)],
    ['extra remuneration', ({ efo }) => (efo.regular = 1000)],
    ['ambiguous label', ({ efo }) => (efo.category = 'ambiguous')],
    ['duplicate EFO row', ({ layout, efo }) => layout.earnings.push({ ...efo, serial: 71 })],
    [
        'uncovered EFO days',
        ({ layout }) => {
            layout.insurance.find((i) => i.start === '2022-01-01').start = '2022-04-01';
        },
    ],
    ['low ordinary wage', ({ layout }) => (layout.earnings.find((w) => w.start === '2022-01-01').regular = 1000000)],
])
    test(`EFO conditional scenario rejects ${name}`, () => {
        const f = concurrentEfoFixture(2022);
        mutate(f);
        const r = get(f.layout);
        assert.equal(composedEfoPreparation(r, year(r, 2022)), undefined);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'unavailable');
        assert.equal(year(prepareSimplifiedPdf(r, [2022]), 2022).status, 'unavailable');
    });

test('2020 full-year EFO requires scoped confirmation, never a year-only permission', () => {
    const { layout } = concurrentEfoFixture(2020),
        r = get(layout);
    assert.equal(year(prepareSimplifiedPdf(r, [2020]), 2020).status, 'unavailable');
    assert.equal(prepareSimplifiedPdf(r, efoConfirmation(r, 2020)).status, 'prepared');
});

test('previously legacy-rejected nonoverlapping exact sickness is handled by the existing EFO composition', () => {
    const { layout } = concurrentEfoFixture(2022);
    layout.earnings.push(
        wage(2022, {
            serial: 72,
            category: 'unpaid',
            sicknessBenefit: true,
            start: '2022-04-01',
            end: '2022-04-01',
            regular: null,
            unpaidDays: 1,
        }),
    );
    const r = get(layout),
        p = prepareSimplifiedPdf(r, efoConfirmation(r, 2022));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2022).row.days, 364);
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(year(prepareSimplifiedPdf(r, [2022]), 2022).status, 'unavailable');
});

test('2019 nested wage is conditional only, uncapped and has no additional divisor or service days', () => {
    const r = get(nested2019Career()),
        original = structuredClone(r);
    assert.deepEqual(year(r, 2019).issues, ['overlapping-earnings']);
    assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
    assert.equal(blockedYearProbe(r).years.find((e) => e.year === 2019).overlappingWageScenarioAvailable, true);
    const a = wageConfirmation(r, 2019),
        p = prepareSimplifiedPdf(r, a);
    assert.equal(p.status, 'prepared');
    const e = year(p, 2019);
    assert.equal(e.status, 'overlapping-wage-scenario');
    assert.deepEqual(e.row, { year: 2019, regular: 3600000, bonus: 0, exempt: 0, days: 365 });
    assert.deepEqual(
        { ...e.trace, monetaryCells: undefined },
        {
            regular: 3600000,
            bonus: 0,
            records: 3,
            days: 365,
            overlapDays: 59,
            dailyLimit: null,
            annualLimit: null,
            assumedOrdinaryFloor: false,
            monetaryCells: undefined,
        },
    );
    assert.equal(e.trace.monetaryCells.length, 21);
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7305);
    assert.equal(estimatePdfComparison(r, a).result.detailed.status, 'conditional-calculated');
    assert.throws(() => privateMakFill(r, a), /Overlapping wage scenario/);
    assert.deepEqual(r, original);
});

test('2019 composed wages retain monetary and insurance evidence guards', () => {
    for (const modify of [
        (l) => {
            l.earnings.at(-3).regular = 500000;
        },
        (l) => {
            l.earnings.at(-1).bonus = -100;
        },
        (l) => {
            l.earnings.at(-1).paidPensionContribution = null;
        },
        (l) => {
            l.insurance.at(-1).start = '2019-05-02';
        },
    ]) {
        const l = nested2019Career();
        modify(l);
        const r = get(l);
        assert.equal(composedOverlappingWagePreparation(r, year(r, 2019)), undefined);
    }
});

test('2019 composed wages allow previously excluded distinct payment geometries', () => {
    for (const modify of [
        (l) => {
            l.earnings.at(-1).end = '2019-05-01';
        },
        (l) => {
            l.earnings.at(-1).end = '2019-04-30';
        },
        (l) => {
            l.earnings.push({ ...l.earnings.at(-1), serial: 83, regular: 12345 });
        },
        (l) => {
            l.earnings.at(-3).end = l.insurance.at(-2).end = '2019-04-29';
            l.earnings.at(-2).start = l.insurance.at(-1).start = '2019-04-30';
            l.insurance.at(-2).recognisedDays--;
            l.insurance.at(-1).recognisedDays++;
        },
    ]) {
        const l = nested2019Career();
        modify(l);
        const r = get(l),
            c = composedOverlappingWagePreparation(r, year(r, 2019));
        assert.ok(c);
        assert.equal(c.row.days, 365);
        assert.equal(prepareSimplifiedPdf(r, wageConfirmation(r, 2019)).status, 'prepared');
    }
});

test('scoped EFO and composed overlapping-wage confirmations are independently enforced through the annual preparer', () => {
    const a = concurrentEfoFixture(2021).layout,
        b = nested2019Career();
    a.earnings = a.earnings
        .filter((r) => !r.start.startsWith('2019'))
        .concat(b.earnings.filter((r) => r.start.startsWith('2019')));
    a.insurance = a.insurance
        .filter((r) => !r.start.startsWith('2019'))
        .concat(b.insurance.filter((r) => r.start.startsWith('2019')));
    const r = get(a),
        efo = composedEfoPreparation(r, year(r, 2021)).scopes,
        overlap = composedOverlappingWagePreparation(r, year(r, 2019)).scopes;
    const onlyEfo = prepareSimplifiedPdf(r, accepted(r, ...efo)),
        onlyOverlap = prepareSimplifiedPdf(r, accepted(r, ...overlap));
    assert.equal(onlyEfo.status, 'unavailable');
    assert.equal(year(onlyEfo, 2021).status, 'concurrent-efo-scenario');
    assert.equal(year(onlyEfo, 2019).status, 'unavailable');
    assert.equal(onlyOverlap.status, 'unavailable');
    assert.equal(year(onlyOverlap, 2021).status, 'unavailable');
    assert.equal(year(onlyOverlap, 2019).status, 'overlapping-wage-scenario');
    const combined = accepted(r, ...efo, ...overlap);
    assert.equal(prepareSimplifiedPdf(r, combined).status, 'prepared');
    assert.equal(prepareSimplifiedPdf(r, { ...accepted(r, ...efo), legacyYears: [2019] }).status, 'unavailable');
    assert.equal(estimatePdfComparison(r, combined).status, 'calculated');
    assert.equal(prepareSimplifiedPdf(r, [2019, 2021]).status, 'unavailable');
});

test('same-year unrelated assumption does not unlock EFO or overlapping wages', () => {
    const r = get(concurrentEfoFixture(2021).layout),
        efo = composedEfoPreparation(r, year(r, 2021)).scopes,
        overlap = scope(r, 2021, 'overlapping-wages');
    const acceptance = accepted(r, overlap);
    assert.equal(prepareSimplifiedPdf(r, acceptance).status, 'unavailable');
    assert.deepEqual(missingPreparationAssumptions(r, [...efo, overlap], acceptance), efo);
    assert.deepEqual(missingPreparationAssumptions(r, [...efo, overlap], accepted(r, ...efo)), [overlap]);
    assert.deepEqual(missingPreparationAssumptions(r, [...efo, overlap], accepted(r, ...efo, overlap)), []);
    const both = get({
        ...concurrentEfoFixture(2021).layout,
        earnings: [
            ...concurrentEfoFixture(2021).layout.earnings,
            wage(2021, {
                serial: 81,
                start: '2021-01-01',
                end: '2021-02-28',
                regular: 240000,
                paidPensionContribution: 24000,
            }),
        ],
    });
    const refs = annualSourceRefs(both, 2021),
        hypothetical = efo.map((s) => scope(both, 2021, s.rule, refs));
    const combined = composedEfoPreparation(both, year(both, 2021));
    assert.ok(combined);
    assert.equal(prepareSimplifiedPdf(both, accepted(both, ...combined.scopes)).status, 'prepared');
    assert.equal(prepareSimplifiedPdf(both, accepted(both, ...hypothetical)).status, 'unavailable');
    assert.equal(
        prepareSimplifiedPdf(both, accepted(both, scope(both, 2021, 'overlapping-wages'))).status,
        'unavailable',
    );
    assert.equal(
        prepareSimplifiedPdf(both, accepted(both, ...hypothetical, scope(both, 2021, 'overlapping-wages'))).status,
        'unavailable',
    );
});

test('scope includes the exact table-specific source set and belongs to one review session', () => {
    const r = get(concurrentEfoFixture(2021).layout),
        [full, floor] = composedEfoPreparation(r, year(r, 2021)).scopes;
    const partial = { ...full, sources: full.sources.filter((s) => s.table === 'earnings') };
    assert.equal(prepareSimplifiedPdf(r, accepted(r, partial, floor)).status, 'unavailable');
    const a = accepted(r, { ...full, sources: [...full.sources].reverse() }, floor);
    assert.equal(prepareSimplifiedPdf(r, a).status, 'prepared');
    assert.equal(prepareSimplifiedPdf(structuredClone(r), a).status, 'unavailable');
    assert.equal(prepareSimplifiedPdf(r, structuredClone(a)).status, 'unavailable');
    assert.throws(
        () => accepted(r, { ...full, sources: [...full.sources, full.sources[0]] }),
        /Invalid preparation assumption scope/,
    );
    assert.throws(
        () => accepted(r, { ...full, sources: [{ table: 'insurance', page: 999, serial: 1 }] }),
        /Invalid preparation assumption scope/,
    );
    assert.throws(() => accepted(r, { ...full, sources: [] }), /Invalid preparation assumption scope/);
});

function efoAccountingFixture() {
    const r = get(concurrentEfoFixture(2021).layout),
        rows = sourceRecordsForYear(r, 2021).earnings;
    const decisions = rows.flatMap((row) =>
        monetaryFields.map((field) => ({
            source: { table: 'earnings', page: row.page, serial: row.serial, field },
            role:
                row[field] === null
                    ? 'absent'
                    : row[field] === 0
                      ? 'zero'
                      : field === 'paidPensionContribution'
                        ? 'corroborating'
                        : field === 'bonus'
                          ? 'bonus'
                          : 'regular',
            reason: 'Invented EFO fallback accounting example',
        })),
    );
    return { r, rows, decisions };
}

test('field ledger accounts for wages, bonus, statutory base and theoretical contribution separately', () => {
    const { r, rows, decisions } = efoAccountingFixture(),
        ledger = accountMonetaryCells(rows, decisions);
    assert.equal(ledger.status, 'complete');
    assert.equal(ledger.cells.length, 14);
    assert.deepEqual(ledger.totals, { regular: 3605480, bonus: 40000, exempt: 0, deduction: 0 });
    const p = prepareSimplifiedPdf(r, efoConfirmation(r, 2021)),
        row = year(p, 2021).row;
    assert.deepEqual(row, {
        year: 2021,
        regular: ledger.totals.regular,
        bonus: ledger.totals.bonus,
        exempt: ledger.totals.exempt,
        days: 365,
    });
    assert.equal(p.input.serviceDays, 7305);
    assert.equal(p.input.amountServiceDays, 7305);
    assert.deepEqual(accountMonetaryCells([...rows].reverse(), [...decisions].reverse()).totals, ledger.totals);
});

test('field ledger rejects duplicate, omitted, foreign, malformed and misclassified monetary cells', () => {
    const { rows, decisions } = efoAccountingFixture();
    assert.deepEqual(accountMonetaryCells(rows, [...decisions, decisions[0]]), {
        status: 'invalid',
        reason: 'duplicate-cell',
    });
    assert.deepEqual(accountMonetaryCells(rows, decisions.slice(1)), { status: 'invalid', reason: 'missing-decision' });
    assert.deepEqual(
        accountMonetaryCells(rows, [...decisions, { ...decisions[0], source: { ...decisions[0].source, page: 999 } }]),
        { status: 'invalid', reason: 'invalid-cell' },
    );
    assert.deepEqual(accountMonetaryCells([...rows, rows[0]], decisions), {
        status: 'invalid',
        reason: 'duplicate-cell',
    });
    assert.deepEqual(accountMonetaryCells([{ ...rows[0], regular: NaN }, rows[1]], decisions), {
        status: 'invalid',
        reason: 'invalid-cell',
    });
    assert.deepEqual(
        accountMonetaryCells(
            rows,
            decisions.map((d) => (d.source.field === 'paidPensionContribution' ? { ...d, role: 'regular' } : d)),
        ),
        { status: 'invalid', reason: 'invalid-decision' },
    );
    assert.deepEqual(
        accountMonetaryCells(
            rows,
            decisions.map((d) => (d.role === 'absent' ? { ...d, role: 'zero' } : d)),
        ),
        { status: 'invalid', reason: 'invalid-decision' },
    );
    assert.deepEqual(
        accountMonetaryCells(
            rows,
            decisions.map((d) => (d.role === 'regular' ? { ...d, reason: '' } : d)),
        ),
        { status: 'invalid', reason: 'invalid-decision' },
    );
});

test('unresolved monetary source blocks complete totals; alternatives are accounted independently', () => {
    const { rows, decisions } = efoAccountingFixture();
    const unknown = accountMonetaryCells(
        rows,
        decisions.map((d) =>
            d.source.field === 'contributionBase' && d.role === 'regular' ? { ...d, role: 'unresolved' } : d,
        ),
    );
    assert.equal(unknown.status, 'unresolved');
    assert.ok(!('totals' in unknown));
    const other = accountMonetaryCells(
        rows,
        decisions.map((d) =>
            d.source.field === 'contributionBase' && d.role === 'regular'
                ? { ...d, role: 'excluded', reason: 'Invented alternative for accounting test, not legal eligibility' }
                : d,
        ),
    );
    assert.equal(other.status, 'complete');
    assert.equal(other.totals.regular, 3600000);
    assert.equal(accountMonetaryCells(rows, decisions).totals.regular, 3605480);
});

test('two instances of one rule in one year require distinct record scopes', () => {
    const r = get(concurrentEfoFixture(2021).layout),
        refs = annualSourceRefs(r, 2021).filter((s) => s.table === 'earnings');
    const a = scope(r, 2021, 'hypothetical-payment-identity', [refs[0]]),
        b = scope(r, 2021, 'hypothetical-payment-identity', [refs[1]]);
    assert.deepEqual(missingPreparationAssumptions(r, [a, b], accepted(r, a)), [b]);
    assert.deepEqual(missingPreparationAssumptions(r, [a, b], accepted(r, b)), [a]);
    assert.deepEqual(missingPreparationAssumptions(r, [a, b], accepted(r, a, b)), []);
});

test('field ledger distinguishes absent, explicit zero, reported deduction and unresolved cells', () => {
    const row = wage(2016, { regular: 500000, bonus: 0, paidPensionContribution: 50000 });
    const decisions = monetaryFields.map((field) => ({
        source: { table: 'earnings', page: row.page, serial: row.serial, field },
        role:
            row[field] === null
                ? 'absent'
                : row[field] === 0
                  ? 'zero'
                  : field === 'paidPensionContribution'
                    ? 'deduction'
                    : 'regular',
        reason: 'Invented field role',
    }));
    const result = accountMonetaryCells([row], decisions);
    assert.equal(result.status, 'complete');
    assert.deepEqual(result.totals, { regular: 500000, bonus: 0, exempt: 0, deduction: 50000 });
    assert.equal(result.cells.find((c) => c.source.field === 'bonus').value, 0);
    assert.equal(result.cells.find((c) => c.source.field === 'exemptRegular').value, null);
    const missing = accountMonetaryCells(
        [row],
        decisions.map((d) => (d.source.field === 'exemptRegular' ? { ...d, role: 'unresolved' } : d)),
    );
    assert.equal(missing.status, 'unresolved');
    assert.ok(!('totals' in missing));
});
