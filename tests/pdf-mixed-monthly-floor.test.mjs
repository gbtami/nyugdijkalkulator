import test from 'node:test';
import assert from 'node:assert/strict';
import { minimumWage } from '../dist/historical.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { monthlyFloorComponent } from '../dist/pdf/ordinary-money.js';
import { monthlyFloorPreparation } from '../dist/pdf/monthly-floor.js';
import { composedEkhoPreparation } from '../dist/pdf/ekho-composition.js';
import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { composedEfoPreparation } from '../dist/pdf/efo-composition.js';
import { composedMixedRegimePreparation } from '../dist/pdf/mixed-regime-composition.js';
import { efoIntervalBaseCandidates } from '../dist/pdf/casual-employment-reference.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { confirmPreparationAssumption, annualSourceRefs, monetaryFields } from '../dist/pdf/preparation-contracts.js';
import { netEarnings } from '../dist/net-earnings.js';
import { privateMakFill } from '../scripts/pdf-mak-fill.mjs';
import { privateModeComparison } from '../scripts/pdf-mode-comparison.mjs';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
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
const monthEnd = (y, m) => new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
function fixture(y, families, delta = 0, mode = 'uplift') {
    const base = Array.from({ length: 20 }, (_, i) => wage(2006 + i, i + 1)).filter(
        (w) => !w.start.startsWith(`${y}-`),
    );
    const m = y === 2020 ? 8 : 1,
        first = `${y}-${String(m).padStart(2, '0')}-01`,
        second = `${y}-${String(m + 1).padStart(2, '0')}-01`,
        end = monthEnd(y, m + 1);
    const min = minimumWage(first) + minimumWage(second),
        floor = monthlyFloorComponent({ start: second, end }, 1).floor;
    const a = mode === 'no-uplift' ? minimumWage(first) : min - floor + delta,
        b = mode === 'no-uplift' ? minimumWage(second) : floor - 8300;
    const monthly = [wage(y, 100, first, monthEnd(y, m), a), wage(y, 101, second, end, b)];
    for (const w of monthly) w.paidPensionContribution = Math.round(w.regular * 0.185);
    const insurance = [...base.map(insured), insured({ ...monthly[0], end })];
    const specials = families.map((f, k) => {
        const s = wage(y, 110 + k, second, second, null),
            c = f === 'ekho' ? 1000000 : f === 'contractor' ? 100000 : efoIntervalBaseCandidates(second, second).at(-1);
        return {
            ...s,
            category: f,
            contributionBase: c,
            paidPensionContribution: f === 'ekho' ? 39000 : f === 'contractor' ? 18500 : c / 10,
            ...(f === 'ekho'
                ? { ekhoEvidence: true }
                : f === 'casual-employment'
                  ? { casualEmploymentEvidence: true }
                  : {}),
        };
    });
    const l = {
        insurance,
        earnings: [...base, ...monthly, ...specials],
        issues: [],
        requiresReview: true,
        serviceStatements: [{ start: '2006-01-01', end: y === 2026 ? end : '2025-12-31', years: 0, days: 0 }],
    };
    resetService(l);
    return {
        l,
        min,
        floor,
        reported: a + b,
        adjustment: mode === 'no-uplift' ? 0 : 8300,
        ordinaryDays: days(first, end),
    };
}
function resetService(l) {
    const n = l.insurance.reduce((a, b) => a + b.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { years: Math.floor(n / 365), days: n % 365 });
}
const review = (l) => reviewRegistry(l, '2026-12-01');
const entry = (r, y) => r.years.find((e) => e.year === y);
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
for (const y of [2020, 2021, 2024, 2026])
    for (const fs of combinations)
        test(`phase 310 ${y} ${fs.join('+')} monthly adjustment and full service`, () => {
            const { l, min, reported, adjustment, ordinaryDays } = fixture(y, fs),
                r = review(l),
                before = structuredClone(r),
                p = prepFor(fs)(r, entry(r, y));
            assert.ok(p, JSON.stringify(entry(r, y).issues));
            const t = p.trace.monthlyFloor;
            assert.ok(t);
            assert.equal(t.reportedWage, reported);
            assert.equal(t.adjustment, adjustment);
            assert.equal(t.pensionBase, min);
            assert.equal(t.service.minimumWageTotal, min);
            assert.equal(t.service.amountDays, ordinaryDays);
            assert.equal(p.trace.salary, reported);
            assert.equal(p.row.days, ordinaryDays);
            assert.equal(p.row.bonus, 0);
            assert.equal(p.row.exempt, 0);
            const efo = l.earnings.find((e) => e.category === 'casual-employment')?.contributionBase ?? 0,
                mandate = fs.includes('contractor') ? 100000 : 0,
                ekho = fs.includes('ekho') ? 610000 : 0;
            assert.equal(p.row.regular, min + efo + mandate + ekho);
            assert.equal(p.trace.monetaryCells.length, (2 + fs.length) * monetaryFields.length);
            assert.equal(
                p.trace.monetaryCells.filter((c) => c.role === 'regular').reduce((n, c) => n + c.value, 0),
                reported + efo + mandate + (ekho ? 1000000 : 0),
            );
            assert.equal(p.trace.assumedOrdinaryFloor, false);
            const scope = p.scopes.find((s) => s.rule === 'ordinary-monthly-contribution-floor');
            assert.ok(scope);
            assert.deepEqual(scope.sources, annualSourceRefs(r, y));
            assert.ok(
                !p.scopes.some(
                    (s) => s.rule.endsWith('-ordinary-floor') || s.rule === 'distinct-wage-partition-coverage',
                ),
            );
            for (const a of [
                [],
                [y],
                { legacyYears: [y], confirmations: [] },
                accepted(
                    r,
                    p.scopes.filter((s) => s !== scope),
                ),
                accepted(r, [...p.scopes.filter((s) => s !== scope), { ...scope, sources: scope.sources.slice(1) }]),
            ])
                assert.equal(entry(prepareSimplifiedPdf(r, a), y).status, 'unavailable');
            const a = accepted(r, p.scopes),
                prepared = prepareSimplifiedPdf(r, a);
            assert.equal(prepared.status, 'prepared');
            assert.deepEqual(entry(prepared, y).row, p.row);
            assert.deepEqual(entry(prepared, y).monthlyContributionFloor, t);
            assert.equal(entry(prepared, y).contributionFloorUnresolved, undefined);
            assert.equal(prepared.input.amountServiceDays, prepared.input.serviceDays);
            assert.equal(prepared.input.serviceDays, r.recognisedDays);
            assert.ok(prepared.assumptions.includes('confirmed-monthly-contribution-floor'));
            const result = estimatePdfComparison(r, a);
            assert.equal(result.status, 'calculated');
            assert.equal(result.result.detailed.status, 'conditional-calculated');
            assert.equal(result.result.simplified.annual.find((x) => x.year === y).net, netEarnings(p.row).net);
            assert.equal(
                result.result.detailed.calculation.annual.find((x) => x.year === y).net,
                netEarnings(p.row).net,
            );
            assert.throws(() => privateMakFill(r, a), /Monthly contribution floor/);
            if (fs.length > 1 || fs.includes('ekho')) {
                const report = privateModeComparison(r, a);
                assert.equal(report.makForm.status, 'not-supported-by-private-helper');
                assert.equal(report.simplified.final, result.result.simplified.final);
                assert.equal(report.detailed.final, result.result.detailed.calculation.final);
            } else assert.throws(() => privateModeComparison(r, a), /Unmatched confirmation/);
            assert.deepEqual(r, before);
        });
for (const fs of combinations)
    test(`phase 310 ${fs.join('+')} rejects one-forint sub-minimum ordinary adjusted base`, () => {
        const { l } = fixture(2021, fs, -1),
            r = review(l),
            p = prepFor(fs)(r, entry(r, 2021));
        assert.equal(p, undefined);
        assert.equal(entry(prepareSimplifiedPdf(r, [2021]), 2021).status, 'unavailable');
    });
test('phase 310 exact monthly no-uplift proposal does not add money', () => {
    const { l, min } = fixture(2021, ['ekho', 'contractor'], 0, 'no-uplift'),
        r = review(l),
        p = composedMixedRegimePreparation(r, entry(r, 2021));
    assert.ok(p);
    assert.equal(p.trace.monthlyFloor.adjustment, 0);
    assert.equal(p.row.regular, min + 710000);
});
for (const [label, mutate] of [
    ['gap', (l) => (l.earnings.find((w) => w.serial === 101).start = '2021-02-02')],
    ['overlap', (l) => (l.earnings.find((w) => w.serial === 101).start = '2021-01-31')],
    ['duplicate source', (l) => (l.earnings.find((w) => w.serial === 101).serial = 100)],
    ['bonus', (l) => (l.earnings.find((w) => w.serial === 101).bonus = 1)],
    ['preexisting contribution base', (l) => (l.earnings.find((w) => w.serial === 101).contributionBase = 40000)],
    [
        'missing ordinary contribution corroboration',
        (l) => (l.earnings.find((w) => w.serial === 101).paidPensionContribution = null),
    ],
    ['unpaid day', (l) => (l.earnings.find((w) => w.serial === 101).unpaidDays = 1)],
    [
        'unrecognised day',
        (l) => {
            l.insurance.find((w) => w.serial === 100).recognisedDays--;
            resetService(l);
        },
    ],
    [
        'separate special owner',
        (l) => {
            const s = l.earnings.find((w) => w.category === 'ekho');
            l.insurance.push({ ...insured(s), category: 'ekho', ekhoEvidence: true });
            resetService(l);
        },
    ],
    ['uncovered special payment', (l) => (l.earnings.find((w) => w.category === 'ekho').end = '2021-03-01')],
    ['contradictory EKHO ratio', (l) => (l.earnings.find((w) => w.category === 'ekho').paidPensionContribution = 1)],
])
    test(`phase 310 rejects ${label} for monthly mixed preparation`, () => {
        const { l } = fixture(2021, ['ekho', 'contractor']);
        mutate(l);
        const r = review(l);
        assert.equal(composedMixedRegimePreparation(r, entry(r, 2021))?.trace.monthlyFloor, undefined);
    });
test('phase 310 monthly mixed audit and review-bound confirmation', () => {
    const { l } = fixture(2021, ['ekho', 'contractor', 'casual-employment']),
        r = review(l),
        p = composedMixedRegimePreparation(r, entry(r, 2021));
    assert.ok(p);
    const a = accepted(r, p.scopes),
        fresh = review(l);
    assert.equal(entry(prepareSimplifiedPdf(fresh, a), 2021).status, 'unavailable');
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
});

test('phase 310 partial first and last employment months use their own prorated floor', () => {
    const { l } = fixture(2021, ['ekho', 'contractor']),
        w1 = l.earnings.find((w) => w.serial === 100),
        w2 = l.earnings.find((w) => w.serial === 101),
        owner = l.insurance.find((w) => w.serial === 100);
    Object.assign(w1, { start: '2021-01-20', regular: 110000, paidPensionContribution: 20350 });
    Object.assign(w2, { end: '2021-02-11', regular: 10000, paidPensionContribution: 1850 });
    Object.assign(owner, { start: w1.start, end: w2.end, recognisedDays: 23 });
    resetService(l);
    const r = review(l),
        p = composedMixedRegimePreparation(r, entry(r, 2021));
    assert.ok(p, JSON.stringify(entry(r, 2021).issues));
    assert.equal(p.trace.monthlyFloor.months[0].floor, 19320);
    assert.equal(p.trace.monthlyFloor.months[1].floor, 18414);
    assert.equal(p.trace.monthlyFloor.adjustment, 8414);
    assert.equal(p.row.days, 23);
    assert.equal(p.trace.monthlyFloor.service.amountDays, 23);
});
test('phase 310 retains the separate 2020 H1 mandate timing and deduction', () => {
    const { l } = fixture(2020, ['ekho', 'contractor']),
        _w = l.earnings.find((w) => w.serial === 100),
        owner = l.insurance.find((w) => w.serial === 100),
        m = l.earnings.find((w) => w.category === 'contractor');
    Object.assign(owner, { start: '2020-06-01', recognisedDays: 122 });
    l.earnings.push(
        wage(2020, 102, '2020-06-01', '2020-06-30', 161000),
        wage(2020, 103, '2020-07-01', '2020-07-31', 161000),
    );
    for (const s of l.earnings.filter((w) => w.serial === 102 || w.serial === 103)) s.paidPensionContribution = 30000;
    Object.assign(m, { start: '2020-06-01', end: '2020-06-30', paidPensionContribution: 17000 });
    resetService(l);
    const r = review(l),
        p = composedMixedRegimePreparation(r, entry(r, 2020));
    assert.ok(p, JSON.stringify(entry(r, 2020).issues));
    assert.equal(p.trace.oldLawBase, 100000);
    assert.equal(p.trace.monthlyFloor.adjustment, 8300);
    assert.equal(p.row.days, 122);
    assert.ok(p.scopes.some((s) => s.rule === 'mixed-regime-2020-timing'));
    const c = estimatePdfComparison(r, accepted(r, p.scopes));
    assert.equal(c.status, 'calculated');
    assert.equal(
        c.result.detailed.calculation.annual.find((x) => x.year === 2020).net,
        netEarnings({ ...p.row, assumedMandateBase: 100000, assumedMandatePeriod: '2020-H1-composed-standard' }).net,
    );
});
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
test('phase 310 UI discloses monthly mixed full-service basis before and after acceptance', async () => {
    const { renderBaseline } = await import('../dist/pdf/review-ui.js'),
        { l } = fixture(2021, ['ekho', 'contractor']),
        r = review(l),
        before = structuredClone(r),
        previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new Element(tag) };
    try {
        const view = renderBaseline(r),
            action = find(
                view,
                (n) => n.tag === 'button' && n.textContent === '2021: vegyes keresetek feltételes számítása',
            );
        assert.ok(action);
        assert.match(text(view), /Az alsóhatárral korrigált munkabér önmagában eléri/);
        action.click();
        assert.match(text(view.replacement), /Feltételes vegyes keresetek/);
        assert.match(text(view.replacement), /többletalap 8\s*300 Ft/);
        assert.match(text(view.replacement), /figyelembe vett alap 328\s*400 Ft/);
        assert.deepEqual(r, before);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 313: an independently supported overlap in another year must not
// suppress a month-resolved proposal. The career gate still requires the
// overlap's own confirmation, and the reported unique-day total must agree.
function withEkhoOverlap(l, y = 2018) {
    const w = l.earnings.find((w) => w.start === `${y}-01-01`),
        i = l.insurance.find((i) => i.start === w.start);
    Object.assign(w, { end: `${y}-06-30`, regular: 2400000, paidPensionContribution: 240000 });
    Object.assign(i, { end: w.end, recognisedDays: days(i.start, w.end) });
    const e = {
        ...wage(y, 200, `${y}-06-01`, `${y}-08-31`, null),
        category: 'ekho',
        ekhoEvidence: true,
        contributionBase: 1000000,
        paidPensionContribution: 150000,
    };
    l.earnings.push(e);
    l.insurance.push({ ...insured(e), category: 'ekho', ekhoEvidence: true });
    const union = new Set();
    for (const i of l.insurance) for (let d = Date.parse(i.start); d <= Date.parse(i.end); d += 86400000) union.add(d);
    Object.assign(l.serviceStatements[0], { years: Math.floor(union.size / 365), days: union.size % 365 });
    return l;
}
for (const fs of [[], ...combinations])
    test(`phase 313 ${fs.join('+') || 'ordinary'} monthly floor coexists with reconciled EKHO overlap`, () => {
        const { l } = fixture(2021, fs),
            prepare = fs.length ? prepFor(fs) : monthlyFloorPreparation;
        const standalone = review(l),
            monthly = prepare(standalone, entry(standalone, 2021));
        assert.ok(monthly);
        const control = structuredClone(l),
            w = wage(2021, 16);
        control.insurance = control.insurance.filter((i) => !i.start.startsWith('2021'));
        control.insurance.push(insured(w));
        control.earnings = control.earnings.filter((e) => !e.start.startsWith('2021'));
        control.earnings.push(w);
        const overlapOnly = review(withEkhoOverlap(control)),
            originalEkho = composedEkhoPreparation(overlapOnly, entry(overlapOnly, 2018));
        assert.ok(originalEkho);
        const r = review(withEkhoOverlap(l)),
            before = structuredClone(r);
        assert.deepEqual(r.concurrentService.overlapYears, [2018]);
        assert.equal(r.concurrentService.uniqueDays, r.recognisedDays);
        const e = composedEkhoPreparation(r, entry(r, 2018)),
            m = prepare(r, entry(r, 2021));
        assert.ok(e);
        assert.ok(m);
        assert.deepEqual(m, monthly);
        assert.deepEqual(e, originalEkho);
        const scopes = m.scopes ?? [m.scope],
            all = [...e.scopes, ...scopes],
            a = accepted(r, all);
        const p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared', JSON.stringify(p.blockers));
        assert.deepEqual(entry(p, 2018).row, e.row);
        assert.deepEqual(entry(p, 2021).row, monthly.row);
        assert.equal(entry(p, 2021).monthlyContributionFloor.adjustment, 8300);
        assert.equal(p.input.serviceDays, r.recognisedDays);
        assert.equal(p.input.amountServiceDays, r.recognisedDays);
        assert.equal(estimatePdfComparison(r, a).status, 'calculated');
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        const withoutOverlap = accepted(
            r,
            all.filter((s) => s.rule !== 'composed-ekho-overlap-paid'),
        );
        assert.equal(estimatePdfComparison(r, withoutOverlap).status, 'unavailable');
        const wrong = structuredClone(l);
        wrong.serviceStatements[0].days++;
        const bad = review(wrong);
        assert.equal(prepare(bad, entry(bad, 2021)), undefined);
        assert.equal(estimatePdfComparison(bad, accepted(bad, all)).status, 'unavailable');
        assert.equal(coverageAudit(bad).allExistingScenarios.status, 'unavailable');
        assert.deepEqual(r, before);
    });

test('phase 313 ordinary monthly reduced service coexists with reconciled EKHO overlap', () => {
    const { l } = fixture(2021, []),
        jan = l.earnings.find((w) => w.serial === 100);
    jan.regular = 40000;
    jan.paidPensionContribution = 7400;
    const control = review(l),
        monthly = monthlyFloorPreparation(control, entry(control, 2021));
    assert.ok(monthly);
    assert.ok(monthly.trace.service.amountDays < monthly.trace.service.insuredDays);
    const r = review(withEkhoOverlap(l)),
        e = composedEkhoPreparation(r, entry(r, 2018)),
        m = monthlyFloorPreparation(r, entry(r, 2021));
    assert.ok(e);
    assert.deepEqual(m, monthly);
    const a = accepted(r, [...e.scopes, m.scope]),
        p = prepareSimplifiedPdf(r, a);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, r.recognisedDays);
    assert.equal(
        p.input.amountServiceDays,
        r.recognisedDays - m.trace.service.insuredDays + m.trace.service.amountDays,
    );
    assert.deepEqual(entry(p, 2021).row, monthly.row);
    assert.equal(estimatePdfComparison(r, a).status, 'calculated');
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
    // Ordinary-only preparation retains the existing no-uplift fallback.
    assert.equal(entry(prepareSimplifiedPdf(r, accepted(r, e.scopes)), 2021).monthlyContributionFloor, undefined);
});
