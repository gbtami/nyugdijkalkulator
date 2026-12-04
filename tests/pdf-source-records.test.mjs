import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { sourceRecordsForYear, sourceNumber } from '../dist/pdf/source-records.js';
import { PrefillSession } from '../dist/pdf/prefill.js';
import { demoFields, emptyRows } from '../dist/form-data.js';

const start = '2026-12-01';
const interval = { page: 2, serial: 1, start: '2022-01-01', end: '2022-12-31', category: 'employee' };
const wage = (overrides = {}) => ({
    ...interval,
    unpaidDays: null,
    regular: 4800000,
    bonus: 0,
    profitShare: null,
    exemptRegular: 0,
    exemptBonus: null,
    contributionBase: null,
    paidPensionContribution: 480000,
    ...overrides,
});
const insurance = (overrides = {}) => ({ ...interval, recognisedDays: 365, ...overrides });
const layout = (earnings = [wage()], insured = [insurance()]) => ({
    earnings,
    insurance: insured,
    issues: [],
    serviceStatements: [{ start: '2021-01-01', end: '2023-12-31', years: 1, days: 0 }],
    requiresReview: true,
});

test('source inspection preserves each table, including shared page and serial numbers', () => {
    const review = reviewRegistry(layout(), start);
    assert.deepEqual(sourceRecordsForYear(review, 2022), { insurance: [insurance()], earnings: [wage()] });
    assert.deepEqual(review.years.find((y) => y.year === 2022).candidate, {
        regular: 4800000,
        bonus: 0,
        exempt: 0,
        days: 365,
    });
    assert.deepEqual(sourceRecordsForYear(review, 2023), { insurance: [], earnings: [] });
    assert.throws(() => sourceRecordsForYear(review, 1900));
});
test('source snapshot has only allowed fields and does not alias the original record', () => {
    const input = layout(
        [wage({ employer: 'FICTIONAL EMPLOYER', rawText: 'FICTIONAL PRIVATE TEXT' })],
        [insurance({ claimant: 'FICTIONAL PERSON' })],
    );
    const review = reviewRegistry(input, start);
    input.earnings[0].regular = 1;
    assert.deepEqual(sourceRecordsForYear(review, 2022), { insurance: [insurance()], earnings: [wage()] });
    assert.ok(!JSON.stringify(review).includes('FICTIONAL'));
});
test('cross-year record is stored once and displayed in every referencing year without splitting its amounts', () => {
    const row = wage({ start: '2022-12-01', end: '2023-01-31' });
    const review = reviewRegistry(layout([row]), start);
    assert.equal(review.sourceRecords.earnings.length, 1);
    for (const year of [2022, 2023]) {
        assert.deepEqual(sourceRecordsForYear(review, year).earnings, [row]);
        assert.equal(review.years.find((y) => y.year === year).candidate, null);
    }
});
test('source inspection exposes both wage and absence rows without altering divisor-day computation', () => {
    const absence = wage({
        serial: 2,
        category: 'unpaid',
        sicknessBenefit: true,
        start: '2022-03-01',
        end: '2022-03-05',
        unpaidDays: 5,
        regular: null,
        bonus: null,
        profitShare: null,
        exemptRegular: null,
        exemptBonus: null,
        contributionBase: null,
        paidPensionContribution: null,
    });
    const review = reviewRegistry(layout([wage(), absence]), start);
    assert.deepEqual(sourceRecordsForYear(review, 2022).earnings, [wage(), absence]);
    assert.equal(review.years.find((y) => y.year === 2022).candidate.days, 360);
});
test('source details remain available for blocked benefit years without allowing prefill', () => {
    const benefit = wage({ serial: 2, category: 'conditional-benefit' });
    const review = reviewRegistry(layout([wage(), benefit]), start);
    assert.deepEqual(sourceRecordsForYear(review, 2022).earnings, [wage(), benefit]);
    const fields = { ...demoFields(), rows: emptyRows() };
    const session = new PrefillSession(review);
    assert.equal(session.status(fields, 2022), 'unsupported');
    assert.throws(() => session.planTransfer(fields, [2022]));
    assert.throws(() => session.resolveManually(fields, 2022, 'no-earnings'));
});
test('null is explicitly different from zero in every numeric source field', () => {
    assert.equal(sourceNumber(null, 'Ft'), '— (üres mező)');
    assert.equal(sourceNumber(0, 'Ft'), '0 Ft');
    assert.equal(sourceNumber(0, 'nap'), '0 nap');
    assert.equal(sourceNumber(4800000, 'Ft').replace(/\s+/g, ' '), '4 800 000 Ft');
});
