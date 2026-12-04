import test from 'node:test';
import assert from 'node:assert/strict';
import { monthlyFloorComponent } from '../dist/pdf/ordinary-money.js';
import { monthlyFloorPreparation } from '../dist/pdf/monthly-floor.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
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
function layout(year, periods) {
    const base = Array.from({ length: 20 }, (_, i) => wage(2006 + i, i + 1)).filter(
        (w) => !w.start.startsWith(`${year}-`),
    );
    const monthly = periods.map(([start, end, regular], i) => wage(year, 100 + i, start, end, regular));
    const owner = insured({ ...monthly[0], end: monthly.at(-1).end });
    const insurance = [...base.map(insured), owner],
        earnings = [...base, ...monthly];
    const n = insurance.reduce((a, b) => a + b.recognisedDays, 0);
    return {
        insurance,
        earnings,
        issues: [],
        requiresReview: true,
        serviceStatements: [{ start: '2006-01-01', end: '2025-12-31', years: Math.floor(n / 365), days: n % 365 }],
    };
}
const review = (l) => reviewRegistry(l, '2026-12-01');
const entry = (r, y) => r.years.find((e) => e.year === y);
const proposal = (r, y) => monthlyFloorPreparation(r, entry(r, y));
const accept = (r, p) => ({ confirmations: [confirmPreparationAssumption(r, p.scope)] });
for (const [start, end, wage, floor, base] of [
    ['2020-07-01', '2020-07-31', 10000, 0, 10000],
    ['2020-08-01', '2020-08-31', 10000, 0, 10000],
    ['2020-09-01', '2020-09-30', 48299, 48300, 48300],
    ['2020-09-01', '2020-09-30', 48300, 48300, 48300],
    ['2020-09-01', '2020-09-30', 48301, 48300, 48301],
    ['2020-09-20', '2020-09-30', 10000, 17710, 17710],
    ['2021-01-01', '2021-01-31', 10000, 48300, 48300],
    ['2021-02-01', '2021-02-28', 10000, 50220, 50220],
    ['2024-02-01', '2024-02-29', 10000, 80040, 80040],
    ['2024-02-19', '2024-02-29', 10000, 29348, 29348],
    ['2026-11-01', '2026-11-30', 100000, 96840, 100000],
])
    test(`phase 309 monthly floor ${start} ${end} ${wage}`, () => {
        const t = monthlyFloorComponent({ start, end }, wage);
        assert.equal(t.floor, floor);
        assert.equal(t.pensionBase, base);
        assert.equal(t.adjustment, base - wage);
        assert.equal(t.days, days(start, end));
    });
const augSepOct = [
    ['2020-08-01', '2020-08-31', 20000],
    ['2020-09-01', '2020-09-30', 40000],
    ['2020-10-01', '2020-10-11', 20000],
];
const janFeb = [
    ['2021-01-01', '2021-01-31', 40000],
    ['2021-02-01', '2021-02-28', 50220],
];
for (const [y, periods, reported, adjustment, amountDays] of [
    [2020, augSepOct, 80000, 8300, 17],
    [2021, janFeb, 90220, 8300, 18],
])
    test(`phase 309 ${y} scoped monthly composition, one service rounding`, () => {
        const r = review(layout(y, periods)),
            copy = structuredClone(r),
            p = proposal(r, y);
        assert.ok(p, JSON.stringify(entry(r, y).issues));
        assert.equal(p.trace.reportedWage, reported);
        assert.equal(p.trace.adjustment, adjustment);
        assert.equal(p.row.regular, reported + adjustment);
        assert.equal(p.row.days, p.trace.service.insuredDays);
        assert.equal(p.trace.service.amountDays, amountDays);
        assert.equal(p.trace.monetaryCells.length, periods.length * 7);
        assert.equal(
            p.trace.monetaryCells.filter((c) => c.role === 'regular').reduce((n, c) => n + c.value, 0),
            reported,
        );
        for (const a of [
            [],
            [y],
            { confirmations: [], legacyYears: [y] },
            { confirmations: [{ ...p.scope }] },
            { confirmations: [confirmPreparationAssumption(r, { ...p.scope, sources: p.scope.sources.slice(1) })] },
        ])
            assert.equal(entry(prepareSimplifiedPdf(r, a), y).monthlyContributionFloor, undefined);
        const a = accept(r, p),
            prep = prepareSimplifiedPdf(r, a);
        assert.equal(prep.status, 'prepared');
        assert.deepEqual(entry(prep, y).row, p.row);
        assert.deepEqual(entry(prep, y).monthlyContributionFloor, p.trace);
        assert.equal(prep.input.serviceDays, r.recognisedDays);
        assert.equal(prep.input.amountServiceDays, r.recognisedDays - p.row.days + amountDays);
        assert.ok(prep.assumptions.includes('confirmed-monthly-contribution-floor'));
        assert.equal(entry(prep, y).contributionFloorUnresolved, undefined);
        assert.equal(estimatePdfComparison(r, a).status, 'calculated');
        assert.throws(() => privateMakFill(r, a), /Monthly contribution floor/);
        assert.throws(() => privateModeComparison(r, a), /Unmatched confirmation/);
        const other = review(layout(y, periods));
        assert.equal(entry(prepareSimplifiedPdf(other, a), y).monthlyContributionFloor, undefined);
        assert.deepEqual(r, copy);
    });
test('phase 309 monthly no uplift and full service', () => {
    const r = review(
            layout(2021, [
                ['2021-01-01', '2021-01-31', 161000],
                ['2021-02-01', '2021-02-28', 167400],
            ]),
        ),
        p = proposal(r, 2021);
    assert.ok(p);
    assert.equal(p.trace.adjustment, 0);
    assert.equal(p.trace.service.amountDays, 59);
    assert.equal(p.row.regular, 328400);
    const prep = prepareSimplifiedPdf(r, accept(r, p));
    assert.equal(prep.status, 'prepared');
    assert.equal(prep.input.amountServiceDays, prep.input.serviceDays);
});
for (const [name, mutate] of [
    ['gap', (l) => (l.earnings.at(-1).start = '2021-02-02')],
    ['overlap', (l) => (l.earnings.at(-1).start = '2021-01-31')],
    ['duplicate reference', (l) => (l.earnings.at(-1).serial = l.earnings.at(-2).serial)],
    ['bonus', (l) => (l.earnings.at(-1).bonus = 1)],
    ['zero regular', (l) => (l.earnings.at(-1).regular = 0)],
    ['reported base', (l) => (l.earnings.at(-1).contributionBase = 50220)],
    ['unpaid day', (l) => (l.earnings.at(-1).unpaidDays = 1)],
    ['special category', (l) => (l.earnings.at(-1).ekhoEvidence = true)],
    [
        'aggregate spans months',
        (l) => {
            l.earnings.at(-2).end = '2021-02-28';
            l.earnings.pop();
        },
    ],
    ['second insurance owner', (l) => l.insurance.push({ ...l.insurance.at(-1), serial: 999 })],
])
    test(`phase 309 rejects ${name}`, () => {
        const l = layout(2021, janFeb);
        mutate(l);
        const r = review(l);
        assert.equal(proposal(r, 2021), undefined);
    });

// Match the existing renderer's lightweight element double; no browser/layout
// validation implied. Exercise the actual scoped click on an existing baseline.
class Element {
    constructor(tag) {
        this.tag = tag;
        this.children = [];
        this.textContent = '';
        this.className = '';
        this.open = false;
    }
    append(...children) {
        this.children.push(...children);
    }
    get childElementCount() {
        return this.children.length;
    }
    addEventListener(event, action) {
        if (event === 'click') this.click = action;
        else if (event === 'input') this.oninput = action;
    }
    setAttribute() {}
    replaceChildren(...children) {
        this.children = children;
    }
    replaceWith(next) {
        this.replacement = next;
    }
    querySelector(tag) {
        return find(this, (n) => n.tag === tag);
    }
    focus() {}
}
const text = (node) => [node.textContent, ...node.children.map(text)].join(' ');
const find = (node, predicate) => (predicate(node) ? node : node.children.map((n) => find(n, predicate)).find(Boolean));
test('phase 309 UI offers monthly alternative and discloses adjustment after scoped acceptance', async () => {
    const { renderBaseline } = await import('../dist/pdf/review-ui.js');
    const r = review(layout(2021, janFeb)),
        before = structuredClone(r),
        previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new Element(tag) };
    try {
        const view = renderBaseline(r),
            action = find(
                view,
                (n) => n.tag === 'button' && n.textContent === '2021: havi járulékalap – feltételes számítás',
            );
        assert.ok(action);
        assert.match(text(view), /Tny\. 39\. § szerinti kivételek hiányát/);
        action.click();
        assert.match(text(view.replacement), /Feltételes számítás: 2021/);
        assert.match(text(view.replacement), /többletalap 8\s*300 Ft/);
        assert.match(text(view.replacement), /figyelembe vett alap 98\s520 Ft/);
        assert.ok(
            !find(
                view.replacement,
                (n) => n.tag === 'button' && n.textContent === '2021: havi járulékalap – feltételes számítás',
            ),
        );
        assert.deepEqual(r, before);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});
