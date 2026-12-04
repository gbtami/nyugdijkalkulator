import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateEstimates } from '../dist/estimates.js';
import { calculatePension } from '../dist/pension.js';
import { cases } from './oracle/cases.mjs';

const baseline = cases.find((c) => c.id === 'service-40').input;
const fallback = (input) =>
    input.earnings.map(({ year }) => ({ year, status: 'simplified', reason: 'No additional usable information' }));
const refine = (input, year, decision) => fallback(input).map((p) => (p.year === year ? { ...p, ...decision } : p));

for (const c of cases)
    test(`estimate baseline preserves ${c.id}`, () => {
        const result = calculateEstimates(c.input);
        assert.deepEqual(result.simplified, calculatePension(c.input));
        assert.deepEqual(result.detailed, { status: 'not-prepared' });
    });
test('explicit fallback preserves all earnings and documents each decision', () => {
    const result = calculateEstimates(baseline, fallback(baseline).reverse());
    assert.equal(result.detailed.status, 'calculated');
    assert.deepEqual(result.detailed.calculation, result.simplified);
    assert.equal(result.detailed.difference, 0);
    assert.deepEqual(result.detailed.years, fallback(baseline));
});
test('PDF refinement and estimated input rerun shared pipeline without changing baseline', () => {
    const before = structuredClone(baseline);
    const row = baseline.earnings.find((r) => r.year === 2024);
    const replacement = { ...row, days: 360 };
    for (const status of ['pdf-data', 'estimated']) {
        const result = calculateEstimates(
            baseline,
            refine(baseline, 2024, { status, row: replacement, reason: 'Synthetic divisor adjustment' }),
        );
        const expected = calculatePension({
            ...baseline,
            earnings: baseline.earnings.map((r) => (r.year === 2024 ? replacement : r)),
        });
        assert.equal(result.detailed.status, 'calculated');
        assert.deepEqual(result.detailed.calculation, expected);
        assert.equal(result.detailed.difference, expected.final - result.simplified.final);
        assert.equal(expected.days, result.simplified.days - 6);
        assert.notEqual(expected.final, result.simplified.final);
        assert.equal(result.detailed.years.find((y) => y.year === 2024).status, status);
    }
    assert.deepEqual(baseline, before);
});
test('unavailable detailed year retains baseline but never produces a detailed amount', () => {
    const result = calculateEstimates(
        baseline,
        refine(baseline, 2024, { status: 'unavailable', reason: 'No defensible fallback' }),
    );
    assert.equal(result.simplified.final, 414320);
    assert.equal(result.detailed.status, 'unavailable');
    assert.equal('calculation' in result.detailed, false);
});
test('incomplete, duplicate, extraneous or unexplained decisions rejected', () => {
    const plan = fallback(baseline);
    for (const invalid of [
        plan.slice(1),
        [...plan, plan[0]],
        [...plan, { year: 1988, status: 'simplified', reason: 'test' }],
        refine(baseline, 2024, { reason: ' ' }),
        refine(baseline, 2024, { status: 'unknown' }),
    ]) {
        assert.throws(() => calculateEstimates(baseline, invalid), RangeError);
    }
});
test('replacement must match year and pass engine checks', () => {
    const row = baseline.earnings.find((r) => r.year === 2024);
    for (const replacement of [undefined, { ...row, year: 2023 }, { ...row, days: 367 }, { ...row, regular: 0 }]) {
        assert.throws(
            () => calculateEstimates(baseline, refine(baseline, 2024, { status: 'pdf-data', row: replacement })),
            RangeError,
        );
    }
    assert.throws(() => calculateEstimates(baseline, refine(baseline, 2024, { row })), RangeError);
});
test('baseline cannot be relabelled from detailed income or invalid history', () => {
    const row = baseline.earnings[0];
    for (const replacement of [
        { ...row, ordinaryInsuredIncome: {} },
        { ...row, capDays: 1 },
    ]) {
        assert.throws(
            () => calculateEstimates({ ...baseline, earnings: [replacement, ...baseline.earnings.slice(1)] }),
            RangeError,
        );
    }
    assert.throws(() => calculateEstimates({ ...baseline, historyConfirmed: false }), RangeError);
});

test('assumed mandate inputs cannot be used in the simplified baseline', () => {
    const row = baseline.earnings.find((r) => r.year === 2019);
    assert.throws(
        () =>
            calculateEstimates({
                ...baseline,
                earnings: baseline.earnings.map((r) => (r === row ? { ...row, assumedMandateBase: 100 } : r)),
            }),
        RangeError,
    );
});
