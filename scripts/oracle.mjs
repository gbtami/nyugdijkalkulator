// Developer-only, offline comparison tooling. No network access or real data.
import { readFileSync, writeFileSync } from 'node:fs';
import { cases, formRows, periodEnd, officialMinimumDays, serviceYears } from '../tests/oracle/cases.mjs';
import { fillOfficialForm } from './official-form.mjs';
import { calculatePension } from '../dist/pension.js';
const file = new URL('../tests/oracle/observations.json', import.meta.url);
const ledger = JSON.parse(readFileSync(file, 'utf8'));
const [command = 'list', id, value, observedOn] = process.argv.slice(2);
const get = (id) => {
    const c = cases.find((c) => c.id === id);
    if (!c) throw new Error(`Unknown synthetic case: ${id}`);
    return c;
};
const years = serviceYears;
const requireOfficial = (c) => {
    if (c.localOnly) throw Error(`Local-only case: ${c.localOnly}`);
};
const officialCases = cases.filter((c) => !c.localOnly);
const result = (c) => calculatePension(c.input);
function inspectPage() {
    if (location.origin !== 'https://kalkulator.onyf.hu') throw Error('Open the official calculator first');
    // Only structural evidence. Do not return field values, cookies or view-state tokens.
    return {
        scripts: [...document.scripts]
            .filter((s) => s.src)
            .map((s) => {
                const u = new URL(s.src);
                return u.origin + u.pathname;
            }),
        forms: [...document.forms].map((f) => ({
            method: f.method,
            action: new URL(f.action).pathname,
            facesViewState: !!f.querySelector(
                'input[name="javax.faces.ViewState"],input[name="jakarta.faces.ViewState"]',
            ),
        })),
        primeFaces: typeof window.PrimeFaces !== 'undefined',
        currentYearRows: [...document.querySelectorAll('tr')]
            .filter((tr) => (tr.cells[0]?.textContent.trim() ?? '').startsWith('2026.'))
            .map((tr) => ({
                period: tr.cells[0].textContent.trim(),
                inputs: [...tr.querySelectorAll('input')].map((e) => ({
                    type: e.type,
                    disabled: e.disabled,
                    readOnly: e.readOnly,
                    visible: !!e.getClientRects().length,
                })),
            })),
        buttons: [...document.querySelectorAll('button,input[type="submit"]')]
            .filter((b) => /számol/i.test(b.textContent || b.value || ''))
            .map((b) => ({
                type: b.type,
                handler: (b.getAttribute('onclick') || '').includes('PrimeFaces')
                    ? 'PrimeFaces'
                    : b.getAttribute('onclick')
                      ? 'other'
                      : 'none',
            })),
    };
}
switch (command) {
    case 'list':
        console.table(
            cases.map((c) => ({
                id: c.id,
                years: years(c),
                purpose: c.purpose,
                official: c.localOnly ? 'local only' : (ledger.observations[c.id]?.amount ?? 'pending'),
            })),
        );
        break;
    case 'show': {
        const c = get(id);
        console.log(
            `${c.id}: ${c.purpose}\nPension start: ${c.input.start}; official period end: ${periodEnd(c).replaceAll('-', '.')}; service years: ${years(c)}; omitted rows blank (no earnings).\nDivisor days: ${result(c).actualDays}; official coverage minimum: ${officialMinimumDays(c)}.${c.localOnly ? `\nLOCAL ONLY: ${c.localOnly}` : ''}`,
        );
        console.table(formRows(c));
        break;
    }
    case 'fill': {
        const c = get(id);
        requireOfficial(c);
        console.log(
            `(${fillOfficialForm.toString()})(${JSON.stringify(formRows(c))}, ${JSON.stringify(periodEnd(c))}, ${years(c)})`,
        );
        break;
    }
    case 'inspect':
        console.log(`(${inspectPage.toString()})()`);
        break;
    case 'record': {
        const c = get(id);
        requireOfficial(c);
        const amount = Number(value);
        if (!/^\d+$/.test(value ?? '') || !Number.isSafeInteger(amount) || amount <= 0)
            throw Error('Enter the observed monthly HUF amount as digits only');
        if (
            !/^2026-\d\d-\d\d$/.test(observedOn ?? '') ||
            !Number.isFinite(Date.parse(observedOn)) ||
            new Date(observedOn).toISOString().slice(0, 10) !== observedOn
        )
            throw Error('Provide actual observation date (YYYY-MM-DD, 2026)');
        if (ledger.observations[id])
            throw Error(
                'Observation already exists; preserve evidence and edit the ledger explicitly if correcting an error',
            );
        ledger.observations[id] = {
            amount,
            observedOn,
            start: c.input.start,
            serviceYears: years(c),
            rows: formRows(c),
        };
        writeFileSync(file, JSON.stringify(ledger, null, 2) + '\n');
        console.log(`Recorded ${id}: ${amount} HUF (user-observed, not automatically verified)`);
        break;
    }
    case 'compare': {
        const comparison = officialCases.map((c) => {
            const r = result(c),
                o = ledger.observations[c.id];
            if (
                o &&
                (o.start !== c.input.start ||
                    o.serviceYears !== years(c) ||
                    JSON.stringify(o.rows) !== JSON.stringify(formRows(c)))
            )
                throw Error(`Stale observation for ${c.id}; review input changes`);
            return {
                id: c.id,
                monthly: r.monthly,
                local: r.final,
                official: o?.amount ?? 'pending',
                delta: o ? r.final - o.amount : '—',
                status: o ? (r.final === o.amount ? 'MATCH' : 'DIFF') : 'PENDING',
            };
        });
        console.table(comparison);
        const matched = comparison.filter((x) => x.status === 'MATCH').length,
            diff = comparison.filter((x) => x.status === 'DIFF').length;
        console.log(
            `${matched} matched; ${diff} differed; ${comparison.length - matched - diff} pending; ${cases.length - comparison.length} local only. Pending is not a pass.`,
        );
        if (diff) process.exitCode = 1;
        else if (matched !== comparison.length) process.exitCode = 2;
        break;
    }
    default:
        throw Error('Use list, show ID, fill ID, inspect, record ID HUF YYYY-MM-DD, or compare');
}
