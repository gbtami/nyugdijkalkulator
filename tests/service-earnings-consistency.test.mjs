import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateForm, demoFields, FormError, toPensionInput } from '../dist/form-data.js';
import { calculatePension } from '../dist/pension.js';
import { calculateEstimates } from '../dist/estimates.js';
import { inputs as officialInputs } from './official-inputs.mjs';

const form = (days, extra = {}) => ({
    ...demoFields(),
    years: String(Math.floor(days / 365)),
    days: String(days % 365),
    confirmed: true,
    ...extra,
});
const original = toPensionInput(form(14600));
const direct = (days, extra = {}) => ({
    ...original,
    serviceDays: days,
    amountServiceDays: days,
    pensionType: days >= 7300 ? 'full' : 'partial',
    ...extra,
});
const engineError = { name: 'RangeError', message: 'Actual earning days exceed recognised service days' };
const formError = (actual, service) => (e) =>
    e instanceof FormError &&
    e.field === 'years' &&
    e.message.includes(String(actual)) &&
    e.message.includes(String(service));

test('phase 339 Codex counterexample is rejected at both input boundaries', () => {
    assert.equal(
        original.earnings.reduce((n, r) => n + r.days, 0),
        7305,
    );
    for (const f of [toPensionInput, calculateForm]) assert.throws(() => f(form(5475)), formError(7305, 5475));
    assert.throws(() => calculatePension(direct(5475)), engineError);
    assert.throws(() => calculateEstimates(direct(5475)), engineError);
});

for (const service of [7304, 7305, 7306])
    test(`phase 339 actual insured days versus ${service} unscaled days`, () => {
        if (service < 7305) {
            assert.throws(() => calculateForm(form(service)), formError(7305, service));
            assert.throws(() => calculatePension(direct(service)), engineError);
        } else {
            const result = calculateForm(form(service));
            assert.deepEqual(result, calculatePension(direct(service)));
            assert.equal(result.actualDays, 7305);
            assert.equal(result.days, 7305);
            assert.equal(result.percent, 53);
        }
    });

test('phase 339 reduced amount-service can be shorter than actual insured earnings', () => {
    const result = calculateForm(form(7305, { reduced: true, amountYears: '14', amountDays: '364' }));
    assert.equal(result.actualDays, 7305);
    assert.equal(result.days, 7305);
    assert.equal(result.requiredDays, 3653);
    assert.equal(result.serviceYears, 14);
    assert.equal(result.percent, 41);
    assert.deepEqual(result, calculatePension(direct(7305, { amountServiceDays: 5474 })));
});

test('phase 339 early period aggregates participate in actual day consistency', () => {
    const fields = form(7336);
    fields.rows = fields.rows.map((r) =>
        r.year === 1992 ? { ...r, earlyPeriods: [{ period: 1, regular: '35000', bonus: '0', days: '31' }] } : r,
    );
    const input = toPensionInput(fields);
    assert.equal(input.earnings.find((r) => r.year === 1992).days, 31);
    assert.equal(calculateForm(fields).actualDays, 7336);
    assert.throws(() => calculateForm({ ...fields, days: '35' }), formError(7336, 7335));
    assert.throws(() => calculatePension({ ...input, serviceDays: 7335, amountServiceDays: 7335 }), engineError);
});

test('phase 339 distinct nonemployee income shares annual days rather than adding payment periods', () => {
    const f = form(7305);
    f.rows = f.rows.map((r) =>
        r.year === 2019
            ? {
                  ...r,
                  regular: '500000',
                  ordinaryIncome: {
                      kind: 'standard-entrepreneur',
                      gross: '1000000',
                      paymentFrom: '2019-01-01',
                      paymentTo: '2019-06-30',
                      capDays: '',
                      confirmed: true,
                  },
                  additionalOrdinaryIncome: {
                      kind: 'standard-insured-mandate',
                      gross: '500000',
                      paymentFrom: '2019-07-01',
                      paymentTo: '2019-09-30',
                      capDays: '',
                      confirmed: true,
                  },
              }
            : r,
    );
    assert.equal(calculateForm(f).actualDays, 7305);
    assert.throws(() => calculateForm({ ...f, days: '4' }), formError(7305, 7304));
    assert.throws(
        () => calculatePension({ ...toPensionInput(f), serviceDays: 7304, amountServiceDays: 7304 }),
        engineError,
    );
});

test('phase 339 both statutory supplementation routes remain separate from actual days', () => {
    for (const [input, final] of [
        [officialInputs[1], 346525],
        [officialInputs[2], 346065],
    ]) {
        const result = calculatePension(input);
        assert.equal(result.actualDays, 4443);
        assert.equal(result.days, 4481);
        assert.equal(result.final, final);
        const reduced = calculatePension({ ...input, amountServiceDays: 365 });
        assert.equal(reduced.actualDays, 4443);
        assert.equal(reduced.days, 4481);
        assert.equal(reduced.percent, 15);
    }
});

test('phase 339 detailed replacement cannot introduce excess actual days', () => {
    const baseline = direct(7305, {
        earnings: original.earnings.map((r) => (r.year === 2025 ? { ...r, days: 364 } : r)),
        serviceDays: 7304,
        amountServiceDays: 7304,
    });
    const result = calculatePension(baseline);
    assert.equal(result.actualDays, 7304);
    const plan = baseline.earnings.map((r) =>
        r.year === 2025
            ? { year: r.year, status: 'pdf-data', reason: 'Synthetic excess day', row: { ...r, days: 365 } }
            : { year: r.year, status: 'simplified', reason: 'Unchanged' },
    );
    assert.throws(() => calculateEstimates(baseline, plan), engineError);
});
