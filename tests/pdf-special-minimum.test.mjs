import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { proportionalPeriodService } from '../dist/pdf/proportional-service.js';
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { composedEfoPreparation } from '../dist/pdf/efo-composition.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import { efoIntervalBaseCandidates } from '../dist/pdf/casual-employment-reference.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';

const y = 2018,
    date = '2018-03-01',
    minimum = 4600;
const days = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000 + 1;
const wage = (year, serial, start = `${year}-01-01`, end = `${year}-12-31`, regular = 3600000) => ({
    page: 2,
    serial,
    start,
    end,
    category: 'employee',
    regular,
    bonus: null,
    profitShare: null,
    exemptRegular: null,
    exemptBonus: null,
    contributionBase: null,
    paidPensionContribution: null,
    unpaidDays: null,
});
const insured = (w) => ({
    page: 1,
    serial: w.serial,
    start: w.start,
    end: w.end,
    category: 'employee',
    recognisedDays: days(w.start, w.end),
});
function fixture(families, regular, bonus = null, contribution = Math.round((regular + (bonus ?? 0)) / 10)) {
    const ordinary = Array.from({ length: 20 }, (_, i) => wage(2006 + i, i + 1)).filter(
        (w) => !w.start.startsWith(`${y}-`),
    );
    ordinary.push({ ...wage(y, 100, date, date, regular), bonus, paidPensionContribution: contribution });
    const insurance = ordinary.map(insured),
        recognised = insurance.reduce((n, i) => n + i.recognisedDays, 0);
    const specials = families.map((f, k) => {
        const base =
            f === 'ekho' ? 1000000 : f === 'contractor' ? 100000 : efoIntervalBaseCandidates(date, date).at(-1);
        return {
            ...wage(y, 110 + k, date, date, null),
            category: f,
            contributionBase: base,
            paidPensionContribution: f === 'ekho' ? 39000 : f === 'contractor' ? 10000 : base / 10,
            ...(f === 'ekho'
                ? { ekhoEvidence: true }
                : f === 'casual-employment'
                  ? { casualEmploymentEvidence: true }
                  : {}),
        };
    });
    return reviewRegistry(
        {
            insurance,
            earnings: [...ordinary, ...specials],
            issues: [],
            requiresReview: true,
            serviceStatements: [
                { start: '2006-01-01', end: '2025-12-31', years: Math.floor(recognised / 365), days: recognised % 365 },
            ],
        },
        '2026-12-01',
    );
}
const entry = (r) => r.years.find((e) => e.year === y);
const prepFor = (fs) =>
    fs.length > 1
        ? composedMixedRegimePreparation
        : {
              ekho: composedEkhoPreparation,
              contractor: composedMandatePreparation,
              'casual-employment': composedEfoPreparation,
          }[fs[0]];
const accepted = (r, scopes) => ({ confirmations: scopes.map((s) => confirmPreparationAssumption(r, s)) });
const combinations = [
    ['ekho'],
    ['contractor'],
    ['casual-employment'],
    ['ekho', 'contractor'],
    ['ekho', 'casual-employment'],
    ['contractor', 'casual-employment'],
    ['ekho', 'contractor', 'casual-employment'],
];
for (const fs of combinations)
    test(`phase 314 ${fs.join('+')} distinguishes monetary minimum from rounded service`, () => {
        for (const regular of [10, minimum - 1, minimum, minimum + 1]) {
            const r = fixture(fs, regular),
                trace = proportionalPeriodService(date, date, regular);
            assert.equal(trace.minimumWageTotal, minimum);
            assert.equal(trace.amountDays, 1);
            assert.equal(trace.insuredDays, 1);
            const p = prepFor(fs)(r, entry(r));
            if (regular < minimum) {
                assert.equal(p, undefined, `below minimum: ${regular}`);
                assert.equal(entry(prepareSimplifiedPdf(r, [y])).status, 'unavailable');
                assert.equal(estimatePdfComparison(r, [y]).status, 'unavailable');
            } else {
                assert.ok(p, JSON.stringify(entry(r).issues));
                assert.equal(p.row.days, 1);
                assert.equal(p.trace.salary, regular);
                const a = accepted(r, p.scopes),
                    prepared = prepareSimplifiedPdf(r, a);
                assert.equal(prepared.status, 'prepared');
                assert.deepEqual(entry(prepared).row, p.row);
                assert.equal(prepared.input.amountServiceDays, prepared.input.serviceDays);
                assert.equal(estimatePdfComparison(r, a).status, 'calculated');
            }
        }
        const r = fixture(fs, 10, 1);
        assert.equal(prepFor(fs)(r, entry(r)), undefined);
    });
test('phase 314 exact one-day corroborated bonus threshold retains the scoped EKHO path', () => {
    const r = fixture(['ekho'], 4500, 100),
        p = composedEkhoPreparation(r, entry(r));
    assert.ok(p, JSON.stringify(entry(r).issues));
    assert.equal(p.trace.bonusService.gross, 4600);
    assert.equal(p.row.bonus, 100);
    const scope = p.scopes.find((s) => s.rule === 'ordinary-bonus-full-service');
    assert.ok(scope);
    assert.equal(
        entry(
            prepareSimplifiedPdf(
                r,
                accepted(
                    r,
                    p.scopes.filter((s) => s !== scope),
                ),
            ),
        ).status,
        'unavailable',
    );
    assert.equal(estimatePdfComparison(r, accepted(r, p.scopes)).status, 'calculated');
    for (const q of [fixture(['ekho'], 4500, 99), fixture(['ekho'], 4500, 100, 450)])
        assert.equal(composedEkhoPreparation(q, entry(q)), undefined);
});
test('phase 314 ordinary-only proportional arithmetic still rounds days upward below the monetary minimum', () => {
    const r = fixture([], 10),
        p = prepareSimplifiedPdf(r);
    assert.equal(proportionalPeriodService(date, date, 10).amountDays, 1);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, p.input.serviceDays);
});
