import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { fillOfficialForm } from '../scripts/official-form.mjs';
import { cases, formRows, periodEnd, officialMinimumDays, serviceYears } from './oracle/cases.mjs';
import { calculatePension, pensionAmount } from '../dist/pension.js';
import { dailyCeiling } from '../dist/historical.js';
const byId = (id) => cases.find((c) => c.id === id);
const run = (id) => calculatePension(byId(id).input);
const ledger = JSON.parse(readFileSync(new URL('./oracle/observations.json', import.meta.url), 'utf8'));

test('unique, form-representable synthetic cases and no silent supplementation', () => {
    assert.equal(new Set(cases.map((c) => c.id)).size, cases.length);
    for (const c of cases) {
        const r = calculatePension(c.input),
            rows = formRows(c);
        assert.ok(r.actualDays >= r.requiredDays, c.id);
        assert.equal(r.actualDays, r.days, c.id);
        for (const row of c.input.earnings) {
            const cap = dailyCeiling(row.year);
            if (cap !== null && row.year >= 1994)
                assert.ok(
                    row.regular + row.bonus + row.exempt <= cap * row.days,
                    `${c.id}: ${row.year} above eligible cap`,
                );
        }
        assert.ok(r.actualDays <= c.input.serviceDays, c.id);
        assert.equal(r.actualDays >= officialMinimumDays(c), !c.localOnly, c.id);
        assert.equal(periodEnd(c), '2026-11-30', c.id);
        assert.equal(r.final % 5, 0, c.id);
        assert.equal(c.input.amountServiceDays, c.input.serviceDays, c.id);
        assert.equal(c.input.delayDays, 0, c.id);
        assert.equal(new Set(rows.map((r) => r.period)).size, rows.length, c.id);
        for (const field of ['days', 'regular', 'bonus', 'exempt'])
            assert.equal(
                rows.reduce((sum, r) => sum + r[field], 0),
                c.input.earnings.reduce((sum, r) => sum + r[field], 0),
                `${c.id}: ${field}`,
            );
    }
});
test('service multiplier scenarios isolate the multiplier within each cohort', () => {
    assert.equal(run('service-15').percent, 43);
    for (const [ids, percentages] of [
        [
            [19, 20, 25, 26],
            [51, 53, 63, 64],
        ],
        [
            [36, 37, 40, 41, 49, 50],
            [74, 75.5, 80, 82, 98, 100],
        ],
    ]) {
        const results = ids.map((y) => run(`service-${y}`));
        assert.deepEqual(
            results.map((r) => r.percent),
            percentages,
        );
        assert.equal(new Set(results.map((r) => r.total)).size, 1);
        assert.equal(new Set(results.map((r) => r.days)).size, 1);
    }
});
test('low earnings scenarios exercise distinct minimum branches', () => {
    assert.equal(run('minimum-partial').minimumEligible, false);
    assert.equal(run('minimum-full').base, 28500);
    assert.equal(run('below-minimum').base, run('below-minimum').degressed);
    assert.ok(run('below-minimum').base < 28500);
});
test('degression cases actually span all three bands', () => {
    const a = run('degression-low'),
        b = run('degression-mid'),
        c = run('degression-high');
    assert.ok(a.monthly < 372000);
    assert.ok(b.monthly > 372000 && b.monthly < 421000);
    assert.ok(c.monthly > 421000);
});
test('rounding probe discriminates the known 8 HUF annual total difference', () => {
    const c = byId('rounding-2001'),
        r = calculatePension(c.input);
    const alternative = pensionAmount(
        r.total + 8,
        r.days,
        c.input.amountServiceDays,
        c.input.pensionType,
        0,
        c.input.serviceDays,
    );
    assert.equal(r.final, 250150);
    assert.equal(alternative.final, 250155);
});
test('recorded observations are tied to the exact immutable synthetic input', () => {
    for (const [id, o] of Object.entries(ledger.observations)) {
        const c = byId(id);
        assert.ok(c, id);
        assert.equal(o.start, c.input.start);
        assert.equal(o.serviceYears, serviceYears(c));
        assert.ok(!c.localOnly);
        assert.deepEqual(o.rows, formRows(c));
        assert.ok(Number.isSafeInteger(o.amount) && o.amount > 0);
        assert.match(o.observedOn, /^2026-\d\d-\d\d$/);
    }
});
test('offline comparison reports every pending observation and never passes incomplete evidence', () => {
    const p = spawnSync(process.execPath, ['scripts/oracle.mjs', 'compare'], { encoding: 'utf8' });
    const observations = Object.entries(ledger.observations);
    const eligible = cases.filter((c) => !c.localOnly);
    const differences = observations.filter(([id, o]) => run(id).final !== o.amount).length;
    assert.equal(p.status, differences ? 1 : observations.length < eligible.length ? 2 : 0, p.stderr);
    assert.match(p.stdout, new RegExp(`${differences} differed; ${eligible.length - observations.length} pending`));
});
function browser(id) {
    const p = spawnSync(process.execPath, ['scripts/oracle.mjs', 'fill', id], { encoding: 'utf8' });
    assert.equal(p.status, 0, p.stderr);
    const input = (value = '') => ({ type: 'text', value, getClientRects: () => [{}] });
    const cell = (inputs = [], textContent = '') => ({ textContent, querySelectorAll: () => inputs });
    const trs = [];
    for (let y = 1988; y <= 2026; y++)
        for (const m of y === 1992 ? ['01', '03'] : ['01']) {
            const cells = [
                cell(y === 2026 ? [input()] : [], `${y}.${m}.01 -`),
                cell([input()]),
                cell([input()]),
                cell(y <= 1990 ? [input()] : []),
                cell([input('0')]),
                cell(),
            ];
            trs.push({ cells });
        }
    const messages = [];
    const menus = [];
    const ctx = {
        location: { origin: 'https://kalkulator.onyf.hu', pathname: '/kalkulacio.xhtml' },
        document: { querySelectorAll: (selector) => (selector === 'tr' ? trs : menus) },
        window: { PrimeFaces: { widgets: {} } },
        confirm: () => true,
        console: {
            info(message) {
                messages.push(message);
            },
        },
    };
    const values = (tr) =>
        tr.cells
            .slice(1, 5)
            .flatMap((cell) => cell.querySelectorAll())
            .map((e) => e.value);
    return { trs, ctx, values, menus, messages, run: () => vm.runInNewContext(p.stdout, ctx) };
}
test('browser helper fills only a fresh matching form, retains a selected end date, and does not submit', () => {
    const { trs, run, values } = browser('split-1992');
    const date = trs.at(-1).cells[0].querySelectorAll()[0];
    date.value = '2026.11.30';
    run();
    assert.deepEqual(values(trs[4]), ['70000', '0', '60']);
    assert.deepEqual(values(trs[5]), ['350000', '20000', '306']);
    assert.equal(date.value, '2026.11.30');
    assert.throws(run, /fresh, empty form/);
});
test('browser helper tolerates inactive omitted award-year fields but rejects nonempty earnings', () => {
    const { trs, run, values } = browser('service-20');
    const last = trs.at(-1);
    const inputs = last.cells.slice(1, 5).flatMap((cell) => cell.querySelectorAll());
    inputs.forEach((e) => (e.disabled = true));
    inputs[0].value = '123';
    assert.throws(run, /fresh, empty form/);
    inputs[0].value = '';
    run();
    assert.deepEqual(values(last), ['', '', '0']);
    assert.deepEqual(values(trs.at(-2)), ['3600000', '0', '365']);
});
test('browser helper fills actual award-year earnings without touching the separate date field', () => {
    const { trs, run, values } = browser('partial-2026');
    const last = trs.at(-1),
        date = last.cells[0].querySelectorAll()[0];
    date.value = '2026.11.25';
    assert.throws(run, /period end date/);
    assert.deepEqual(values(last), ['', '', '0']);
    date.value = '2026.11.30';
    run();
    assert.equal(date.value, '2026.11.30');
    assert.deepEqual(values(last), ['1800000', '250000', '180']);
});
test('browser helper cancellation leaves all fields unchanged', () => {
    const { trs, ctx, run, values } = browser('service-40');
    ctx.confirm = () => false;
    const before = trs.map(values);
    run();
    assert.deepEqual(trs.map(values), before);
});
test('local-only service boundary cannot be submitted or recorded via helper', () => {
    for (const args of [
        ['fill', 'service-15'],
        ['record', 'service-15', '12345', '2026-11-25'],
    ]) {
        const p = spawnSync(process.execPath, ['scripts/oracle.mjs', ...args], { encoding: 'utf8' });
        assert.notEqual(p.status, 0);
        assert.match(p.stderr, /Local-only case/);
    }
});
test('first independent official service-40 observation remains an exact match', () => {
    assert.equal(ledger.observations['service-40'].amount, 414320);
    assert.equal(run('service-40').final, 414320);
});

test('independent official rounding-2001 observation supports the current rounding policy', () => {
    assert.equal(ledger.observations['rounding-2001'].amount, 250150);
    assert.equal(run('rounding-2001').final, ledger.observations['rounding-2001'].amount);
});

test('independent partial-2026 observation matches the current engine', () => {
    assert.equal(ledger.observations['partial-2026'].amount, 235435);
    assert.equal(run('partial-2026').final, 235435);
});
function serviceWidget(browserState) {
    const label = { textContent: '15' };
    const root = { id: 'form:service', querySelector: () => label };
    const options = Array.from({ length: 36 }, (_, i) => ({ value: `option-${15 + i}`, textContent: String(15 + i) }));
    options.at(-1).textContent = '50 vagy több';
    const menu = { options, value: options[0].value, closest: () => root, getAttribute: () => null };
    browserState.menus.push(menu);
    const widget = {
        id: root.id,
        input: [menu],
        cfg: {},
        selectValue(value) {
            menu.value = value;
            label.textContent = options.find((o) => o.value === value).textContent;
        },
    };
    browserState.ctx.window.PrimeFaces.widgets.service = widget;
    return { menu, label, widget };
}
test('browser helper selects service years through the unique PrimeFaces widget', () => {
    for (const [id, year] of [
        ['partial-2026', 25],
        ['service-50', 50],
    ]) {
        const b = browser(id),
            { menu, label } = serviceWidget(b);
        b.run();
        assert.equal(menu.value, `option-${year}`);
        assert.match(label.textContent, new RegExp(`^${year}`));
        assert.match(b.messages.at(-1), new RegExp(`Service years selected: ${year}`));
    }
});
test('browser helper leaves an ambiguous, missing, or AJAX service widget manual', () => {
    for (const mode of ['ambiguous', 'missing', 'ajax', 'cancel']) {
        const b = browser('partial-2026'),
            { menu, widget } = serviceWidget(b);
        if (mode === 'ambiguous') b.menus.push(menu);
        if (mode === 'missing') b.ctx.window.PrimeFaces.widgets = {};
        if (mode === 'ajax')
            widget.cfg.behaviors = {
                change() {
                    throw Error('must not invoke');
                },
            };
        if (mode === 'cancel') b.ctx.confirm = () => false;
        b.run();
        assert.equal(menu.value, 'option-15');
        if (mode !== 'cancel') assert.match(b.messages.at(-1), /Set service years manually to 25/);
    }
});

test('independent supergross-2012 observation matches the current engine', () => {
    assert.equal(ledger.observations['supergross-2012'].amount, 202230);
    assert.equal(run('supergross-2012').final, 202230);
});
test('browser helper leaves blank dates manual after live JSF converter rejection', () => {
    for (const type of ['text', 'date']) {
        const b = browser('supergross-2012');
        const date = b.trs.at(-1).cells[0].querySelectorAll()[0];
        date.type = type;
        b.run();
        assert.equal(date.value, '');
        assert.match(b.messages.at(-1), /Set the 2026 period end date manually to 2026\.11\.30/);
    }
});
test('browser helper preserves a manually selected date including a trailing dot', () => {
    for (const value of ['2026.11.30', '2026.11.30.', '2026-11-30']) {
        const b = browser('minimum-full');
        const date = b.trs.at(-1).cells[0].querySelectorAll()[0];
        date.value = value;
        b.run();
        assert.equal(date.value, value);
        assert.match(b.messages.at(-1), /Period end date already selected/);
    }
});
test('browser helper leaves read-only or disabled date fields manual', () => {
    for (const attr of ['readOnly', 'disabled']) {
        const b = browser('supergross-2012');
        const date = b.trs.at(-1).cells[0].querySelectorAll()[0];
        date[attr] = true;
        b.run();
        assert.equal(date.value, '');
        assert.match(b.messages.at(-1), /Set the 2026 period end date manually/);
    }
});
test('browser helper does not fill the date when confirmation is cancelled', () => {
    const b = browser('supergross-2012');
    b.ctx.confirm = () => false;
    const date = b.trs.at(-1).cells[0].querySelectorAll()[0];
    b.run();
    assert.equal(date.value, '');
});

// Preserve the observed discrepancy, not a false parity assertion. Tny 20(3–4)
// and Vhr 11 require the floor given the explicitly assumed full-pension status.
test('minimum-full observation equals unadjusted pension, not statutory minimum', () => {
    const r = run('minimum-full');
    assert.equal(ledger.observations['minimum-full'].amount, 25035);
    assert.equal(r.monthly, 47228);
    assert.equal(r.percent, 53);
    assert.equal(Math.ceil(Math.round(r.scaled) / 5) * 5, 25035);
    assert.equal(r.minimumEligible, true);
    assert.equal(r.final, 28500);
    assert.equal(r.final - ledger.observations['minimum-full'].amount, 3465);
});

// Tny 20(4), 2026: a qualifying full pension with an earnings basis
// below the minimum equals the basis, not the service-scaled amount.
test('below-minimum observation equals unadjusted pension, not statutory low-basis exception', () => {
    const r = run('below-minimum');
    assert.equal(ledger.observations['below-minimum'].amount, 10730);
    assert.equal(r.monthly, 20241);
    assert.equal(r.percent, 53);
    assert.equal(Math.ceil(Math.round(r.scaled) / 5) * 5, 10730);
    assert.equal(r.minimumEligible, true);
    assert.equal(r.base, 20241);
    assert.equal(r.final, 20245);
    assert.equal(r.final - ledger.observations['below-minimum'].amount, 9515);
});

test('independent split-1992 observation matches combined annual taxation below the cap', () => {
    assert.equal(ledger.observations['split-1992'].amount, 248475);
    assert.equal(run('split-1992').final, 248475);
});

test('independent bonus-1988 observation matches the historical mixed-income calculation', () => {
    assert.equal(ledger.observations['bonus-1988'].amount, 241805);
    assert.equal(run('bonus-1988').final, 241805);
});

for (const [id, amount] of [
    ['bonus-2001', 244830],
    ['ceiling-1999', 252850],
    ['ceiling-2012', 223400],
    ['uncapped-2013', 239085],
    ['degression-mid', 213235],
]) {
    test(`independent ${id} observation matches the current engine`, () => {
        assert.equal(ledger.observations[id].amount, amount);
        assert.equal(run(id).final, amount);
    });
}

for (const [id, amount] of [
    ['minimum-partial', 15180],
    ['degression-low', 184620],
    ['degression-high', 418025],
    ['supergross-2010', 198855],
    ['supergross-2011', 201380],
]) {
    test(`independent ${id} observation matches the current engine`, () => {
        assert.equal(ledger.observations[id].amount, amount);
        assert.equal(run(id).final, amount);
    });
}

for (const [years, amount] of [
    [19, 261175],
    [20, 271420],
    [25, 322630],
    [26, 327750],
    [36, 383250],
    [37, 391015],
    [41, 424680],
    [49, 507545],
    [50, 517900],
]) {
    const id = `service-${years}`;
    test(`independent ${id} observation matches the current engine`, () => {
        assert.equal(ledger.observations[id].amount, amount);
        assert.equal(run(id).final, amount);
    });
}

test('completed 2026 differential cohort retains all observations; only explicitly registered new probes may be pending', () => {
    const pendingAllowed = new Set(['kata-baseline-2015', 'kata-baseline-2019-higher', 'kata-baseline-2025']);
    const missing = cases.filter((c) => !c.localOnly && !ledger.observations[c.id]).map((c) => c.id);
    assert.ok(
        missing.every((id) => pendingAllowed.has(id)),
        missing.join(', '),
    );
    for (const id of Object.keys(ledger.observations))
        assert.ok(
            cases.some((c) => !c.localOnly && c.id === id),
            id,
        );
    assert.deepEqual(
        Object.entries(ledger.observations)
            .filter(([id, o]) => run(id).final !== o.amount)
            .map(([id]) => id)
            .sort(),
        ['below-minimum', 'minimum-full'],
    );
});

test('KATA baseline oracle probes use statutory gross and unreduced divisor with fixed service', () => {
    for (const [id, year, gross] of [
        ['kata-baseline-2015', 2015, 975600],
        ['kata-baseline-2019-higher', 2019, 1934400],
        ['kata-baseline-2025', 2025, 1296000],
    ]) {
        const c = byId(id),
            r = formRows(c).find((row) => row.period === `${year}-01-01`);
        assert.deepEqual(r, { period: `${year}-01-01`, days: 365, regular: gross, bonus: 0, exempt: 0 });
        assert.equal(serviceYears(c), 25);
        assert.equal(c.input.serviceDays, c.input.amountServiceDays);
    }
});

test('private form helper warns, fills only after consent, and leaves service and date manual', () => {
    const b = browser('partial-2026'),
        { menu } = serviceWidget(b),
        c = byId('partial-2026');
    const snippet = `(${fillOfficialForm.toString()})(${JSON.stringify(formRows(c))}, "2026-11-30", 25, true)`;
    const before = b.trs.map(b.values);
    let prompt;
    b.ctx.confirm = (message) => {
        prompt = message;
        return false;
    };
    vm.runInNewContext(snippet, b.ctx);
    assert.match(prompt, /private earnings.*external site/);
    assert.deepEqual(b.trs.map(b.values), before);
    b.ctx.confirm = () => true;
    vm.runInNewContext(snippet, b.ctx);
    assert.deepEqual(b.values(b.trs.at(-1)), ['1800000', '250000', '180']);
    assert.equal(menu.value, 'option-15');
    assert.equal(b.trs.at(-1).cells[0].querySelectorAll()[0].value, '');
    assert.match(b.messages.at(-1), /Set service years manually to 25/);
});

test('synthetic mixed-history ordinary control has fixed annual inputs and no special deductions', () => {
    const c = byId('mixed-history-ordinary-control'),
        r = run(c.id);
    assert.equal(ledger.observations[c.id].amount, 283820);
    assert.equal(r.final, ledger.observations[c.id].amount);
    assert.equal(r.days, 7596);
    assert.equal(r.serviceYears, 25);
    assert.ok(c.input.earnings.every((a) => a.assumedEkhoBase === undefined && a.assumedMandateBase === undefined));
    const b = browser(c.id);
    b.run();
    assert.deepEqual(b.values(b.trs.find((tr) => tr.cells[0].textContent.startsWith('2011.'))), [
        '4100000',
        '100000',
        '340',
    ]);
});
