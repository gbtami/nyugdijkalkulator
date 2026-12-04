import { ordinaryAbsenceScope } from '../dist/pdf/ordinary-absence.js';
import { annualSourceRefs, monetaryFields } from '../dist/pdf/preparation-contracts.js';
import { sourceRecordsForYear } from '../dist/pdf/source-records.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import {
    accepted,
    get,
    historicalLeaveCareer,
    historicalLeaveConfirmation,
    leave2000Career,
    unidentifiedAbsenceCareer,
    wage,
    year,
} from './pdf-estimate-fixtures.mjs';

// Phase 272: observations captured from the legacy adapter BEFORE retirement.
// Local synthetic compatibility only; not independent legal validation.
const retiredLeaveFixtures = new Map([
    [2000, leave2000Career],
    [2007, unidentifiedAbsenceCareer],
    [2009, historicalLeaveCareer],
]);

const retiredLeaveSnapshots = [
    [
        2000,
        { year: 2000, regular: 600000, bonus: 25000, exempt: 0, days: 359, capAlreadyApplied: true },
        {
            calendarDays: 366,
            recognisedDays: 359,
            unpaidLeaveDays: 7,
            sicknessDays: 0,
            paidPeriodMinimum: 300050,
            historicalCeiling: 1981680,
        },
        7298,
        7298,
        213425,
        213425,
        {
            year: 2000,
            days: 359,
            actualDays: 359,
            minimumWageGross: 0,
            minimumWageDays: 0,
            supplementAfterContributions: 0,
            ceiling: 1981680,
            eligibleGross: 625000,
            contributionRate: 12.5,
            ordinaryInsuredContributions: [],
            regularAfterContributions: 525000,
            bonusAfterContributions: 21875,
            exemptAfterContributions: 0,
            annualised: 557112,
            supplement: 0,
            taxBase: 557112,
            taxBeforeCredit: 127134,
            credit: 47142,
            annualTax: 79992,
            tax: 78462,
            net: 468413,
            factorThousandths: 8700,
            valorised: 4075193,
            supplementDates: [],
        },
    ],
    [
        2007,
        { year: 2007, regular: 3600000, bonus: 0, exempt: 0, days: 345, capAlreadyApplied: true },
        {
            calendarDays: 365,
            recognisedDays: 345,
            unpaidLeaveDays: 20,
            sicknessDays: 0,
            paidPeriodMinimum: 737966.6666666666,
            historicalCeiling: 6379050,
            assumedUnidentifiedAbsenceDays: 5,
        },
        7285,
        7285,
        264580,
        264580,
        {
            year: 2007,
            days: 345,
            actualDays: 345,
            minimumWageGross: 0,
            minimumWageDays: 0,
            supplementAfterContributions: 0,
            ceiling: 6379050,
            eligibleGross: 3600000,
            contributionRate: 17,
            ordinaryInsuredContributions: [],
            regularAfterContributions: 2988000,
            bonusAfterContributions: 0,
            exemptAfterContributions: 0,
            annualised: 3161217,
            supplement: 0,
            taxBase: 3161217,
            taxBeforeCredit: 832038,
            credit: 108000,
            annualTax: 724038,
            tax: 684365,
            net: 2303635,
            factorThousandths: 4244,
            valorised: 9776627,
            supplementDates: [],
        },
    ],
    [
        2009,
        { year: 2009, regular: 3600000, bonus: 0, exempt: 0, days: 355, capAlreadyApplied: true },
        {
            calendarDays: 365,
            recognisedDays: 355,
            unpaidLeaveDays: 10,
            sicknessDays: 0,
            paidPeriodMinimum: 829400,
            historicalCeiling: 7242000,
        },
        7295,
        7295,
        264350,
        264350,
        {
            year: 2009,
            days: 355,
            actualDays: 355,
            minimumWageGross: 0,
            minimumWageDays: 0,
            supplementAfterContributions: 0,
            ceiling: 7242000,
            eligibleGross: 3600000,
            contributionRate: 17,
            ordinaryInsuredContributions: [],
            regularAfterContributions: 2988000,
            bonusAfterContributions: 0,
            exemptAfterContributions: 0,
            annualised: 3072169,
            supplement: 0,
            taxBase: 3072169,
            taxBeforeCredit: 763981,
            credit: 136080,
            annualTax: 627901,
            tax: 610698,
            net: 2377302,
            factorThousandths: 3898,
            valorised: 9266723,
            supplementDates: [],
        },
    ],
];

for (const [y, oldRow, oldTrace, service, amount, final, detailed, annual] of retiredLeaveSnapshots)
    test(`phase 272 frozen historical leave calculation ${y}`, () => {
        const r = get(retiredLeaveFixtures.get(y)()),
            scope = ordinaryAbsenceScope(r, year(r, y));
        assert.ok(scope);
        const a = accepted(r, scope),
            p = prepareSimplifiedPdf(r, a),
            q = estimatePdfComparison(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(q.status, 'calculated');
        const { capDays, ...row } = year(p, y).row;
        assert.deepEqual(row, oldRow);
        assert.equal(capDays, row.days);
        const { monetaryCells, ceilingDays, ...trace } = year(p, y).trace;
        assert.deepEqual(trace, oldTrace);
        assert.equal(ceilingDays, row.days);
        assert.equal(monetaryCells.length, sourceRecordsForYear(r, y).earnings.length * monetaryFields.length);
        assert.equal(p.input.serviceDays, service);
        assert.equal(p.input.amountServiceDays, amount);
        assert.equal(q.result.simplified.final, final);
        assert.equal(q.result.detailed.status, 'conditional-calculated');
        assert.equal(q.result.detailed.calculation.final, detailed);
        for (const calc of [q.result.simplified, q.result.detailed.calculation])
            assert.deepEqual(JSON.parse(JSON.stringify(year({ years: calc.annual }, y))), annual);
        const other = get(retiredLeaveFixtures.get(y)());
        for (const rejected of [
            [],
            [y],
            { confirmations: [], legacyYears: [y] },
            accepted(r, { year: y, rule: 'historical-unpaid-leave', sources: annualSourceRefs(r, y) }),
            accepted(r, { ...scope, sources: scope.sources.slice(1) }),
            accepted(other, ordinaryAbsenceScope(other, year(other, y))),
        ])
            assert.equal(year(prepareSimplifiedPdf(r, rejected), y).status, 'unavailable');
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        assert.throws(() => privateMakFill(r, a), /Historical unpaid leave scenario/);
    });

test('phase 272 general 2009 leave keeps bonus and sickness without restoring unpaid days', () => {
    const l = historicalLeaveCareer(),
        w = l.earnings.find((w) => w.start === '2009-01-01');
    w.bonus = 1;
    l.earnings.push(
        wage(2009, {
            serial: 52,
            category: 'unpaid',
            sicknessBenefit: true,
            start: '2009-03-01',
            end: '2009-03-05',
            regular: null,
            unpaidDays: 5,
        }),
    );
    const r = get(l),
        p = prepareSimplifiedPdf(r, historicalLeaveConfirmation(r, 2009)),
        e = year(p, 2009);
    assert.equal(p.status, 'prepared');
    assert.equal(e.row.bonus, 1);
    assert.equal(e.row.days, 350);
    assert.equal(e.row.capDays, 350);
    assert.equal(e.trace.recognisedDays, 355);
    assert.equal(e.trace.historicalCeiling, 20400 * 350);
    assert.equal(p.input.amountServiceDays, 7295);
});

// Freeze the observed general acceptance set of the 336-case pre-removal audit.
// Common exact cases: 2000 three gross values x two bonuses, 2007 three
// gross values x zero bonus, 2009 four gross values x zero bonus.
test('phase 272 historical leave compatibility matrix', () => {
    let count = 0;
    for (const [y, fixture] of retiredLeaveFixtures)
        for (const gross of [1, 100000, 600000, 1200000, 1900000, 3600000, 7242000])
            for (const bonus of [0, 25000])
                for (const variant of [
                    'normal',
                    'duplicate-ref',
                    'negative-workdays',
                    'missing-contribution',
                    'negative-bonus',
                    'absence-money',
                    'wrong-count',
                    'count-only',
                ]) {
                    const l = fixture(),
                        w = l.earnings.find((w) => w.start === `${y}-01-01`),
                        i = l.insurance.find((w) => w.start === `${y}-01-01`),
                        a = l.earnings.at(-1);
                    w.regular = gross;
                    w.bonus = bonus;
                    if (variant === 'duplicate-ref') {
                        a.page = w.page;
                        a.serial = w.serial;
                    }
                    if (variant === 'negative-workdays') i.tenHourWorkdays = -1;
                    if (variant === 'missing-contribution') w.paidPensionContribution = null;
                    if (variant === 'negative-bonus') w.bonus = -1;
                    if (variant === 'absence-money') a.regular = 1;
                    if (variant === 'wrong-count') a.unpaidDays--;
                    if (variant === 'count-only') {
                        a.start = w.start;
                        a.end = w.end;
                    }
                    const expected =
                        (variant === 'normal' || variant === 'count-only') &&
                        (y === 2000
                            ? [600000, 1200000, 1900000].includes(gross)
                            : y === 2007
                              ? variant === 'normal' && [1200000, 1900000, 3600000].includes(gross)
                              : [1200000, 1900000, 3600000].includes(gross) || (gross === 7242000 && bonus === 0));
                    const r = get(l),
                        entry = year(r, y),
                        scope = ordinaryAbsenceScope(r, entry);
                    assert.equal(!!scope, expected, `${y}/${gross}/${bonus}/${variant}`);
                    const p = prepareSimplifiedPdf(r, historicalLeaveConfirmation(r, y));
                    assert.equal(
                        year(p, y).status,
                        expected ? 'partial-insurance-baseline' : 'unavailable',
                        `${y}/${gross}/${bonus}/${variant}`,
                    );
                    assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
                    if (expected) {
                        count++;
                        assert.equal(year(p, y).row.regular, gross);
                        assert.equal(year(p, y).row.bonus, bonus);
                    }
                }
    assert.equal(count, 32);
});
