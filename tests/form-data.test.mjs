import test from 'node:test';
import assert from 'node:assert/strict';
import {
    availableDays,
    calculateForm,
    demoFields,
    emptyRows,
    FormError,
    parseInteger,
    toPensionInput,
} from '../dist/form-data.js';
import { calculatePension } from '../dist/pension.js';
import { cases } from './oracle/cases.mjs';

const demo = () => ({ ...demoFields(), confirmed: true });
function fromCase(c) {
    const x = c.input;
    return {
        start: x.start,
        years: String(Math.floor(x.serviceDays / 365)),
        days: String(x.serviceDays % 365),
        reduced: false,
        amountYears: '',
        amountDays: '',
        confirmed: true,
        rows: emptyRows().map((r) => {
            const e = x.earnings.find((e) => e.year === r.year);
            return e
                ? {
                      year: r.year,
                      regular: String(e.regular),
                      bonus: String(e.bonus),
                      exempt: String(e.exempt),
                      days: String(e.days),
                      capConfirmed: e.capAlreadyApplied === true,
                  }
                : r;
        }),
    };
}
const change = (fields, year, values) => ({
    ...fields,
    rows: fields.rows.map((r) => (r.year === year ? { ...r, ...values } : r)),
});
function rejects(fields, id) {
    assert.throws(
        () => calculateForm(fields),
        (e) => e instanceof FormError && e.field === id,
    );
}
test('demo matches verified service-40 amount, with no automatic confirmation', () => {
    assert.equal(demoFields().confirmed, false);
    assert.equal(calculateForm(demo()).final, 414320);
});
for (const c of cases)
    test(`form preserves ${c.id} input and result`, () => {
        assert.deepEqual(toPensionInput(fromCase(c)), c.input);
        assert.equal(calculateForm(fromCase(c)).final, calculatePension(c.input).final);
    });
test('calendar day limits use the commencement date exclusively', () => {
    assert.equal(availableDays(2024, '2026-12-01'), 366);
    assert.equal(availableDays(2026, '2026-01-01'), 0);
    assert.equal(availableDays(2026, '2026-12-01'), 334);
    assert.equal(availableDays(2026, '2026-02-29'), 0);
    rejects({ ...demo(), start: '2027-01-01' }, 'start');
});
test('integer parsing allows grouped HUF, rejects decimal and exponent formats', () => {
    for (const s of ['3600000', '3 600 000', '3\u00a0600\u00a0000', '3\u202f600\u202f000'])
        assert.equal(parseInteger(s, '', 'x', 0, 1e12), 3600000);
    for (const s of ['-1', '1.5', '1,5', '1e3', '1 00', 'Infinity', '<script>', ''])
        assert.throws(() => parseInteger(s, '', 'x', 0, 1e12), FormError);
    assert.equal(parseInteger('', '', 'x', 0, 1e12, true), 0);
});
test('confirmation, empty data and half-coverage are explicitly required', () => {
    rejects({ ...demo(), confirmed: false }, 'confirmed');
    rejects({ ...demo(), rows: emptyRows() }, 'regular-1988');
    rejects({ ...demo(), rows: demo().rows.filter((r) => r.year === 2025) }, 'earnings');
});
test('rejects earnings without days, days without earnings and unavailable days', () => {
    rejects(change(demo(), 2006, { days: '' }), 'days-2006');
    rejects(change(demo(), 2006, { regular: '' }), 'regular-2006');
    rejects(change(demo(), 2026, { regular: '100000', days: '335' }), 'days-2026');
    rejects(change(demo(), 2024, { days: '367' }), 'days-2024');
    rejects(change(demo(), 2006, { exempt: '1' }), 'exempt-2006');
});
test('early cap inputs require verified annual amounts', () => {
    rejects(change(demo(), 1992, { regular: '420000', days: '366' }), 'mode-1992');
    assert.equal(
        toPensionInput(change(demo(), 1992, { regular: '420000', days: '366', capConfirmed: true })).earnings[0]
            .capAlreadyApplied,
        true,
    );
});
test('separate amount-time must be valid and no longer than service time', () => {
    const f = { ...demo(), reduced: true, amountYears: '19', amountDays: '364' };
    assert.equal(toPensionInput(f).amountServiceDays, 19 * 365 + 364);
    assert.equal(calculateForm(f).minimumEligible, false);
    rejects({ ...f, amountYears: '41' }, 'amount-years');
    assert.equal(toPensionInput({ ...f, amountYears: '14' }).amountServiceDays, 14 * 365 + 364);
    assert.equal(calculateForm({ ...f, amountYears: '14' }).percent, 41);
    assert.equal(toPensionInput({ ...f, amountYears: '0', amountDays: '1' }).amountServiceDays, 1);
    rejects({ ...f, amountYears: '0', amountDays: '0' }, 'amount-years');
    rejects({ ...f, amountYears: '' }, 'amount-years');
    rejects({ ...demo(), days: '365' }, 'days');
});

const period = (period, regular, days, bonus = 0) => ({
    period,
    regular: String(regular),
    bonus: String(bonus),
    days: String(days),
});
test('period entry reconstructs the live verified split-1992 scenario without a manual cap assertion', () => {
    const c = cases.find((c) => c.id === 'split-1992');
    const periods = [period(1, 35000, 31), period(2, 35000, 29)];
    for (let m = 3; m <= 12; m++) periods.push(period(m, 35000, new Date(Date.UTC(1992, m, 0)).getUTCDate(), 2000));
    const fields = change(fromCase(c), 1992, {
        regular: '',
        bonus: '',
        exempt: '',
        days: '',
        capConfirmed: false,
        earlyPeriods: periods,
    });
    assert.deepEqual(toPensionInput(fields), c.input);
    assert.equal(calculateForm(fields).final, 248475);
});
test('period entry applies 1992 and 1993 caps before annual aggregation, allows uncapped partial months', () => {
    let f = change(demo(), 1992, {
        earlyPeriods: [period(1, 90000, 20), period(3, 100000, 31), period(4, 50000, 30, 20000)],
    });
    f = change(f, 1993, {
        earlyPeriods: [period(1, 90000, 31), period(2, 80000, 28), period('march-december', 400000, 100)],
    });
    const annual = toPensionInput(f).earnings;
    assert.deepEqual(annual[0], {
        year: 1992,
        days: 81,
        regular: 215000,
        bonus: 20000,
        exempt: 0,
        capAlreadyApplied: true,
    });
    assert.deepEqual(annual[1], {
        year: 1993,
        days: 159,
        regular: 400000,
        bonus: 0,
        exempt: 0,
        capAlreadyApplied: true,
    });
    assert.equal(calculateForm(f).final, calculatePension(toPensionInput(f)).final);
});
test('early period entry rejects incomplete capped months, mixed over-cap income, and invalid days', () => {
    rejects(change(demo(), 1992, { earlyPeriods: [period(3, 50000, 15)] }), 'days-1992-3');
    rejects(change(demo(), 1992, { earlyPeriods: [period(3, 70000, 31, 10000)] }), 'bonus-1992-3');
    rejects(
        change(demo(), 1993, { earlyPeriods: [period('march-december', 250000, 100, 1)] }),
        'bonus-1993-march-december',
    );
    rejects(change(demo(), 1992, { earlyPeriods: [period(2, 50000, 30)] }), 'days-1992-2');
    rejects(change(demo(), 1993, { earlyPeriods: [period('march-december', 50000, 307)] }), 'days-1993-march-december');
    rejects(change(demo(), 1992, { earlyPeriods: [period(1, 100, 0)] }), 'days-1992-1');
    rejects(change(demo(), 1992, { earlyPeriods: [period(1, 0, 31)] }), 'regular-1992-1');
});
test('early period entry rejects duplicate, inapplicable and mixed input modes', () => {
    rejects(change(demo(), 1992, { earlyPeriods: [period(1, 50000, 31), period(1, 50000, 31)] }), 'mode-1992');
    rejects(change(demo(), 1992, { earlyPeriods: [period('march-december', 50000, 31)] }), 'mode-1992');
    rejects(change(demo(), 1993, { earlyPeriods: [period(3, 50000, 31)] }), 'mode-1993');
    rejects(change(demo(), 1992, { regular: '50000', earlyPeriods: [period(1, 50000, 31)] }), 'mode-1992');
    rejects(change(demo(), 1992, { capConfirmed: true, earlyPeriods: [] }), 'mode-1992');
    rejects(change(demo(), 1994, { earlyPeriods: [] }), 'mode-1994');
});
test('blank detailed rows do not generate income or days', () => {
    const f = change(demo(), 1992, { earlyPeriods: [{ period: 1, regular: '', bonus: '0', days: '' }] });
    assert.deepEqual(toPensionInput(f), toPensionInput(demo()));
});
