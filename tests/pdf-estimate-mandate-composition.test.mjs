import { composedMandatePreparation } from '../dist/pdf/mandate-composition.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareSimplifiedPdf, estimatePdfComparison, prepareDetailedPlan } from '../dist/pdf/simplified-estimate.js';
import { proportionalPeriodService } from '../dist/pdf/proportional-service.js';
import { netEarnings } from '../dist/net-earnings.js';
import {
    PreviewElement,
    accepted,
    cappedComposedCareer,
    career,
    composedOrdinaryCareer,
    dailyLimits229,
    days,
    get,
    insurance,
    modernComposedCareer,
    modernMonthlyComposition,
    previewFind,
    previewText,
    renderPreview,
    resetComposedService,
    wage,
    year,
} from './pdf-estimate-fixtures.mjs';

function composedMandateCareer(y) {
    const l = composedOrdinaryCareer(y, 'exact');
    l.earnings.push(
        wage(y, {
            serial: 999,
            category: 'contractor',
            start: `${y}-03-01`,
            end: `${y}-03-10`,
            regular: null,
            contributionBase: 250000,
            paidPensionContribution: 25000,
        }),
    );
    return l;
}

for (let y = 2013; y <= 2019; y++)
    test(`composed mandate with ordinary absences and bonuses ${y}`, () => {
        const l = composedMandateCareer(y),
            r = get(l),
            c = composedMandatePreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        assert.equal(year(prepareSimplifiedPdf(r), y).status, 'unavailable');
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes)),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'composed-mandate-scenario');
        assert.deepEqual(e.row, {
            year: y,
            regular: 5250000,
            bonus: 70000,
            exempt: 0,
            days: l.earnings.slice(0, 3).reduce((n, w) => n + days(w.start, w.end), 0) - 10,
        });
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        assert.equal(e.trace.monetaryCells.length, 42);
        assert.equal(
            e.trace.monetaryCells.find((c) => c.source.serial === 999 && c.source.field === 'paidPensionContribution')
                .role,
            'corroborating',
        );
        const result = estimatePdfComparison(r, accepted(r, ...c.scopes));
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        const detail = prepareDetailedPlan(p.years).find((x) => x.year === y);
        assert.equal(detail.row.assumedMandateBase, 250000);
        const n = netEarnings(detail.row);
        assert.equal(n.regularAfterContributions, 4282500);
        assert.equal(n.bonusAfterContributions, 57050);
        assert.equal(n.assumedMandateContribution.rate, 17);
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        l.earnings.reverse();
        l.insurance.reverse();
        const reversed = get(l),
            rc = composedMandatePreparation(reversed, year(reversed, y));
        assert.deepEqual(estimatePdfComparison(reversed, accepted(reversed, ...rc.scopes)).result, result.result);
    });

for (const [name, mutate] of [
    ['overlapping absence', (l) => Object.assign(l.earnings.at(-1), { start: '2018-02-05', end: '2018-02-06' })],
    ['outside paid employment', (l) => Object.assign(l.earnings.at(-1), { start: '2018-04-05', end: '2018-04-06' })],
    ['duplicate mandate', (l) => l.earnings.push({ ...l.earnings.at(-1), serial: 998 })],
    ['missing contribution', (l) => (l.earnings.at(-1).paidPensionContribution = null)],
    ['ambiguous gross and base', (l) => (l.earnings.at(-1).regular = 100)],
    ['unlocated absence', (l) => Object.assign(l.earnings[3], { start: '2018-01-01', end: '2018-03-31' })],
    [
        'additional EFO',
        (l) =>
            l.earnings.push(
                wage(2018, {
                    serial: 998,
                    category: 'casual-employment',
                    casualEmploymentEvidence: true,
                    start: '2018-03-01',
                    end: '2018-03-02',
                    regular: null,
                    contributionBase: 5480,
                    paidPensionContribution: 548,
                }),
            ),
    ],
])
    test(`composed mandate rejects ${name}`, () => {
        const l = composedMandateCareer(2018);
        mutate(l);
        const r = get(l);
        assert.equal(composedMandatePreparation(r, year(r, 2018)), undefined);
    });

test('composed mandate does not extrapolate across rate regime boundaries', () => {
    const r = get(composedMandateCareer(1996));
    assert.equal(composedMandatePreparation(r, year(r, 1996)), undefined);
});

test('composed mandate accepts separate nonoverlapping mandate components but not incomplete scope', () => {
    const l = composedMandateCareer(2018);
    l.earnings.push(
        wage(2018, {
            serial: 998,
            category: 'contractor',
            start: '2018-08-01',
            end: '2018-08-03',
            regular: null,
            contributionBase: 100000,
            paidPensionContribution: 10000,
        }),
    );
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 2018));
    assert.ok(c);
    for (const scope of [
        { ...c.scopes[0], sources: c.scopes[0].sources.slice(1) },
        { ...c.scopes[0], rule: 'composed-efo-netting' },
    ])
        assert.equal(prepareSimplifiedPdf(r, accepted(r, scope)).status, 'unavailable');
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(year(p, 2018).trace.mandateBase, 350000);
});

test('composed mandate UI accepts and resets scoped assumption', async () => {
    const r = get(composedMandateCareer(2018)),
        view = await renderPreview(r);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2018: megbízás feltételes számítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        const next = view.replacement;
        assert.ok(previewFind(next, (n) => n.className === 'pdf-estimate-comparison'));
        const reset = previewFind(
            next,
            (n) => n.tag === 'button' && n.textContent === 'Vissza az automatikus tesztszámításhoz',
        );
        assert.ok(reset);
        reset.click();
        assert.match(previewText(next.replacement), /Nem előkészíthető évek: 2018/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Modern mandate component: ordinary floor evidence remains relationship-specific.
function modernMandateCareer(y) {
    const l = modernComposedCareer(y, 'exact');
    l.earnings.push(
        wage(y, {
            serial: 999,
            category: 'contractor',
            start: `${y}-03-01`,
            end: `${y}-03-10`,
            regular: null,
            contributionBase: 250000,
            paidPensionContribution: 25000,
        }),
        wage(y, {
            serial: 998,
            category: 'contractor',
            start: `${y}-08-01`,
            end: `${y}-08-03`,
            regular: null,
            contributionBase: 100000,
            paidPensionContribution: 10000,
        }),
    );
    return l;
}

for (let y = 2020; y <= 2026; y++)
    test(`modern composed mandate annual calculation ${y}`, () => {
        const l = modernMandateCareer(y),
            r = get(l),
            c = composedMandatePreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        assert.equal(c.trace.mandateBase, 350000);
        assert.equal(c.trace.assumedOrdinaryFloor, true);
        assert.equal(c.trace.monetaryCells.length, 49);
        assert.equal(c.scopes.length, y === 2020 ? 3 : 2);
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
        for (const scope of c.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                'unavailable',
            );
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a),
            e = year(p, y);
        assert.equal(p.status, 'prepared');
        assert.equal(e.status, 'composed-mandate-scenario');
        assert.deepEqual(e.row, {
            year: y,
            regular: 5350000,
            bonus: 70000,
            exempt: 0,
            days: l.earnings.slice(0, 3).reduce((n, w) => n + days(w.start, w.end), 0) - 10,
        });
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        assert.ok(p.assumptions.includes('confirmed-mandate-ordinary-floor'));
        const plan = prepareDetailedPlan(p.years, true).find((x) => x.year === y);
        if (y === 2020) {
            assert.equal(c.trace.oldLawBase, 250000);
            assert.equal(plan.row.assumedMandateBase, 250000);
            assert.equal(plan.row.assumedMandatePeriod, '2020-H1-composed-standard');
            const n = netEarnings(plan.row);
            assert.equal(n.regularAfterContributions, 4364000);
            assert.equal(n.bonusAfterContributions, 57050);
            assert.equal(n.assumedMandateContribution.rate, 17);
            assert.ok(p.assumptions.includes('confirmed-mandate-2020-timing'));
        } else assert.equal(plan.status, 'simplified');
        const result = estimatePdfComparison(r, a);
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
        l.earnings.reverse();
        l.insurance.reverse();
        const reversed = get(l),
            rc = composedMandatePreparation(reversed, year(reversed, y));
        assert.deepEqual(estimatePdfComparison(reversed, accepted(reversed, ...rc.scopes)).result, result.result);
    });

test('2020 mandate crossing July 1 has no invented allocation', () => {
    const l = modernMandateCareer(2020);
    Object.assign(l.earnings.at(-1), { start: '2020-06-30', end: '2020-07-01' });
    const r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2020)), undefined);
});

test('2020 mandate exactly on July boundary uses unified netting', () => {
    const l = modernMandateCareer(2020);
    l.earnings.pop();
    Object.assign(l.earnings.at(-1), { start: '2020-07-01', end: '2020-07-01' });
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 2020));
    assert.ok(c);
    assert.equal(c.trace.oldLawBase, 0);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(prepareDetailedPlan(p.years, true).find((x) => x.year === 2020).status, 'simplified');
});

test('modern mandate income cannot cure ordinary low monthly wages', () => {
    const l = modernMandateCareer(2024);
    l.earnings[2].regular = 1000;
    l.earnings.at(-1).contributionBase = 10000000;
    const r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2024)), undefined);
});

test('explicit unsupported long-term mandate category is not an ordinary mandate', () => {
    const l = modernMandateCareer(2026);
    l.earnings.at(-1).category = 'other';
    const r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2026)), undefined);
});

test('modern mandate UI discloses timing and ordinary floor before acceptance', async () => {
    const r = get(modernMandateCareer(2020)),
        view = await renderPreview(r);
    assert.match(previewText(view), /július előtti külön alapra 17%/);
    assert.match(previewText(view), /többletalap hiánya külön feltételezés/);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2020: megbízás feltételes számítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        const next = view.replacement;
        assert.ok(previewFind(next, (n) => n.className === 'pdf-estimate-comparison'));
        assert.match(previewText(next), /járulékszabályhoz rendeljük feltételesen/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('2020 mandate June 30 uses the old-law subset; July 1 remains unified', () => {
    const l = modernMandateCareer(2020);
    Object.assign(l.earnings.at(-2), { start: '2020-06-30', end: '2020-06-30' });
    Object.assign(l.earnings.at(-1), { start: '2020-07-01', end: '2020-07-01' });
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 2020));
    assert.ok(c);
    assert.equal(c.trace.oldLawBase, 250000);
    assert.equal(c.trace.oldLawRateTenths, 170);
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

test('checked monthly ordinary floors do not need a mandate floor assumption', () => {
    const l = modernMonthlyComposition();
    l.earnings.push(
        wage(2020, {
            serial: 999,
            category: 'contractor',
            start: '2020-10-10',
            end: '2020-10-11',
            regular: null,
            contributionBase: 10000,
            paidPensionContribution: 1000,
        }),
    );
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 2020));
    assert.ok(c);
    assert.equal(c.trace.assumedOrdinaryFloor, false);
    assert.deepEqual(
        c.scopes.map((s) => s.rule),
        ['composed-mandate-eligibility', 'composed-mandate-2020-timing'],
    );
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
});

// Phase 243: historical standard mandates share one ordinary annual cap.
function historicalComposedMandateCareer(y) {
    const l = cappedComposedCareer(y, 'exact');
    l.earnings.push(
        wage(y, {
            serial: 999,
            category: 'contractor',
            start: `${y}-03-01`,
            end: `${y}-03-10`,
            regular: null,
            contributionBase: 10000,
            paidPensionContribution: 1000,
        }),
    );
    return l;
}

const historicalMandateRates = [100, 100, 110, 110, 110, 110, 115, 125, 125, 131, 155, 155, 155, 155, 160, 170];

for (let y = 1997; y <= 2012; y++)
    test(`historical composed mandate ${y}`, () => {
        const l = historicalComposedMandateCareer(y),
            r = get(l),
            c = composedMandatePreparation(r, year(r, y));
        assert.ok(c, JSON.stringify(year(r, y).issues));
        const regular = l.earnings.slice(0, 3).reduce((n, w) => n + w.regular, 0) + 10000;
        const d = l.earnings.slice(0, 3).reduce((n, w) => n + days(w.start, w.end), 0) - 10;
        assert.deepEqual(c.row, {
            year: y,
            regular,
            bonus: 5000,
            exempt: 0,
            days: d,
            capAlreadyApplied: true,
            capDays: d,
        });
        assert.equal(c.trace.historicalCeiling, d * dailyLimits229[y - 1994]);
        assert.equal(c.trace.rateTenths, historicalMandateRates[y - 1997]);
        assert.equal(c.trace.monetaryCells.length, 42);
        assert.equal(
            c.trace.monetaryCells.find((c) => c.source.serial === 999 && c.source.field === 'paidPensionContribution')
                .role,
            'corroborating',
        );
        assert.deepEqual(
            c.scopes.map((s) => s.rule),
            [
                'composed-mandate-eligibility',
                'composed-mandate-historical-ceiling',
                'composed-mandate-historical-standard',
            ],
        );
        for (const scope of c.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))), y).status,
                'unavailable',
            );
        const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        const detail = prepareDetailedPlan(p.years).find((x) => x.year === y);
        const n = netEarnings(detail.row);
        assert.equal(n.assumedMandateContribution.rate, historicalMandateRates[y - 1997] / 10);
        assert.equal(n.assumedMandateContribution.afterContributions, 10000 - 10 * historicalMandateRates[y - 1997]);
        const result = estimatePdfComparison(r, accepted(r, ...c.scopes));
        assert.equal(result.status, 'calculated');
        assert.equal(result.result.detailed.status, 'conditional-calculated');
        l.earnings.reverse();
        l.insurance.reverse();
        const reversed = get(l),
            rc = composedMandatePreparation(reversed, year(reversed, y));
        assert.deepEqual(estimatePdfComparison(reversed, accepted(reversed, ...rc.scopes)).result, result.result);
    });

test('historical composed mandate shared ceiling equality and one forint excess', () => {
    const l = historicalComposedMandateCareer(2004),
        r = get(l),
        c = composedMandatePreparation(r, year(r, 2004));
    assert.ok(c);
    l.earnings.at(-1).contributionBase += c.trace.historicalCeiling - c.row.regular - c.row.bonus;
    const eq = get(l),
        ec = composedMandatePreparation(eq, year(eq, 2004));
    assert.ok(ec);
    assert.equal(ec.row.regular + ec.row.bonus, ec.trace.historicalCeiling);
    assert.equal(estimatePdfComparison(eq, accepted(eq, ...ec.scopes)).status, 'calculated');
    l.earnings.at(-1).contributionBase++;
    const excess = get(l);
    assert.equal(composedMandatePreparation(excess, year(excess, 2004)), undefined);
});

test('historical mandate January 2010 timing boundary', () => {
    const l = historicalComposedMandateCareer(2010),
        m = l.earnings.at(-1);
    Object.assign(m, { start: '2010-01-10', end: '2010-01-12' });
    let r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2010)), undefined);
    m.start = '2010-01-11';
    r = get(l);
    assert.ok(composedMandatePreparation(r, year(r, 2010)));
});

test('historical composed mandate engine rejects inconsistent cap days and extra regimes', () => {
    const r = get(historicalComposedMandateCareer(2004)),
        c = composedMandatePreparation(r, year(r, 2004));
    assert.ok(c);
    const row = {
        ...c.row,
        assumedMandateBase: c.trace.mandateBase,
        assumedMandatePeriod: '1997-2012-composed-standard',
    };
    assert.throws(() => netEarnings({ ...row, capDays: row.days + 1 }));
    assert.throws(() => netEarnings({ ...row, capAlreadyApplied: false }));
    assert.throws(() => netEarnings({ ...row, assumedEfoOutsideCap: 2740 }));
});

test('historical mandate permits count-only absence owned by another relationship', () => {
    const l = historicalComposedMandateCareer(2008),
        r = get(l),
        c = composedMandatePreparation(r, year(r, 2008));
    assert.ok(c);
    Object.assign(l.earnings[4], { start: l.earnings[1].start, end: l.earnings[1].end });
    const count = get(l),
        cc = composedMandatePreparation(count, year(count, 2008));
    assert.ok(cc);
    assert.deepEqual(
        estimatePdfComparison(count, accepted(count, ...cc.scopes)).result,
        estimatePdfComparison(r, accepted(r, ...c.scopes)).result,
    );
    Object.assign(l.earnings[3], { start: l.earnings[0].start, end: l.earnings[0].end });
    const ambiguous = get(l);
    assert.equal(composedMandatePreparation(ambiguous, year(ambiguous, 2008)), undefined);
});

test('historical composed mandate review discloses standard rate, cap and exemption', async () => {
    const r = get(historicalComposedMandateCareer(2004)),
        view = await renderPreview(r);
    assert.match(previewText(view), /közös plafon/);
    assert.match(previewText(view), /heti 36 órás mentesség/);
    assert.match(previewText(view), /12,5%|12\.5%/);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2004: megbízás feltételes számítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(previewFind(view.replacement, (n) => n.className === 'pdf-estimate-comparison'));
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 244: independent recognised mandate periods supply actual earning days,
// never additional entitlement. A distinct low-pay mandate cannot be cured by wages.
function independentMandateCareer(y, only = false) {
    const l =
        y <= 2012 ? historicalComposedMandateCareer(y) : y >= 2020 ? modernMandateCareer(y) : composedMandateCareer(y);
    l.earnings = l.earnings.filter((r) => !r.start.startsWith(`${y}-`) || (!only && r.category !== 'contractor'));
    if (only) l.insurance = l.insurance.filter((r) => !r.start.startsWith(`${y}-`));
    const m = wage(y, {
        serial: 999,
        category: 'contractor',
        start: `${y}-04-01`,
        end: `${y}-04-30`,
        regular: null,
        contributionBase: 100000,
        paidPensionContribution: 10000,
    });
    // Use 1/2 of the independently established full-month reference.
    const minimum = proportionalPeriodService(m.start, m.end, 1).minimumWageTotal;
    m.contributionBase = Math.ceil(minimum / 2);
    m.paidPensionContribution = Math.round(m.contributionBase / 10);
    l.earnings.push(m);
    l.insurance.push(insurance(m, { category: 'contractor' }));
    resetComposedService(l);
    return l;
}

for (let y = 1997; y <= 2026; y++)
    for (const only of [false, true])
        test(`independent mandate ${y}, ${only ? 'only' : 'between jobs'}`, () => {
            const l = independentMandateCareer(y, only),
                r = get(l),
                c = composedMandatePreparation(r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            assert.equal(c.trace.independentService.length, 1);
            assert.equal(c.trace.independentService[0].insuredDays, 30);
            assert.equal(c.trace.independentService[0].amountDays, 15);
            assert.equal(
                c.row.days,
                30 +
                    (only
                        ? 0
                        : l.earnings
                              .filter((e) => e.category === 'employee' && e.start.startsWith(`${y}-`))
                              .reduce((n, e) => n + days(e.start, e.end), 0) - 10),
            );
            const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
            assert.equal(p.status, 'prepared');
            assert.equal(year(p, y).status, 'composed-mandate-scenario');
            assert.equal(
                p.input.serviceDays,
                l.insurance.reduce((n, i) => n + i.recognisedDays, 0),
            );
            assert.equal(p.input.amountServiceDays, p.input.serviceDays - 15);
            assert.ok(p.assumptions.includes('confirmed-mandate-independent-service'));
            const result = estimatePdfComparison(r, accepted(r, ...c.scopes));
            assert.equal(result.status, 'calculated');
            assert.equal(result.result.detailed.status, 'conditional-calculated');
            const detail = prepareDetailedPlan(p.years, true).find((x) => x.year === y);
            assert.equal(netEarnings(detail.row ?? c.row).eligibleGross, c.row.regular + c.row.bonus);
            if (y <= 2012) assert.equal(c.row.capDays, c.row.days);
            const partial = prepareSimplifiedPdf(
                r,
                accepted(r, ...c.scopes.filter((s) => s.rule !== 'composed-mandate-independent-service')),
            );
            assert.notEqual(year(partial, y).status, 'composed-mandate-scenario');
        });

for (const [name, mutate] of [
    [
        'missing recognition',
        (l) => {
            l.insurance.pop();
            resetComposedService(l);
        },
    ],
    [
        'partial recognition',
        (l) => {
            l.insurance.at(-1).recognisedDays--;
            resetComposedService(l);
        },
    ],
    [
        'mismatched dates',
        (l) => {
            l.insurance.at(-1).end = '2018-04-29';
            l.insurance.at(-1).recognisedDays--;
            resetComposedService(l);
        },
    ],
    ['low implausible base', (l) => (l.earnings.at(-1).contributionBase = 1)],
    [
        'unmatched extra recognition',
        (l) => {
            l.insurance.push({
                ...l.insurance.at(-1),
                serial: 1003,
                start: '2018-10-01',
                end: '2018-10-02',
                recognisedDays: 2,
            });
            resetComposedService(l);
        },
    ],
])
    test(`independent mandate rejects ${name}`, () => {
        const l = independentMandateCareer(2018);
        mutate(l);
        const r = get(l);
        assert.equal(composedMandatePreparation(r, year(r, 2018)), undefined);
    });

test('independent and concurrent mandate components compose with one low-pay period and an additional full-pay period', () => {
    const l = independentMandateCareer(2018),
        m = wage(2018, {
            serial: 1003,
            category: 'contractor',
            start: '2018-10-01',
            end: '2018-10-31',
            regular: null,
            contributionBase: 250000,
            paidPensionContribution: 25000,
        });
    l.earnings.push(
        m,
        wage(2018, {
            serial: 1004,
            category: 'contractor',
            start: '2018-03-01',
            end: '2018-03-10',
            regular: null,
            contributionBase: 100000,
            paidPensionContribution: 10000,
        }),
    );
    l.insurance.push(insurance(m, { category: 'contractor' }));
    resetComposedService(l);
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 2018));
    assert.ok(c);
    assert.equal(c.trace.independentService.length, 2);
    assert.deepEqual(
        c.trace.independentService.map((s) => s.amountDays),
        [15, 31],
    );
    assert.equal(c.trace.independentService[1].earnings.serial, 1003);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, p.input.serviceDays - 15);
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
    l.earnings.reverse();
    l.insurance.reverse();
    const reversed = get(l),
        rc = composedMandatePreparation(reversed, year(reversed, 2018));
    assert.deepEqual(
        estimatePdfComparison(reversed, accepted(reversed, ...rc.scopes)).result,
        estimatePdfComparison(r, accepted(r, ...c.scopes)).result,
    );
    m.contributionBase = 69000;
    const low = get(l);
    assert.equal(composedMandatePreparation(low, year(low, 2018)), undefined);
});

test('independent mandate historical ceiling adds only its own verified days', () => {
    const l = independentMandateCareer(2004, true),
        m = l.earnings.at(-1);
    m.contributionBase = 30 * 14500;
    let r = get(l),
        c = composedMandatePreparation(r, year(r, 2004));
    assert.ok(c);
    assert.equal(c.row.capDays, 30);
    assert.equal(c.trace.historicalCeiling, 435000);
    assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
    m.contributionBase++;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2004)), undefined);
});

test('independent mandate review exposes amount-specific service reduction', async () => {
    const r = get(independentMandateCareer(2018)),
        view = await renderPreview(r);
    assert.match(previewText(view), /minimálbér-arányos szolgálati idejét/);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2018: megbízás feltételes számítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /Feltételezett arányos szolgálatiidő-csökkentés: 15 nap/);
        assert.match(previewText(view.replacement), /Külön megbízás: 30 osztónap, az összeghez 15 szolgálati nap/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 245: pre-1997 disjoint main-occupation hypothesis, no proportional service.
function earlyIndependentMandateCareer(y, only = false) {
    const m = wage(y, {
        serial: 901,
        category: 'contractor',
        start: `${y}-04-01`,
        end: `${y}-04-30`,
        regular: null,
        contributionBase: 60000,
        paidPensionContribution: 3600,
    });
    const w = wage(y, {
        serial: 902,
        start: `${y}-08-01`,
        end: `${y}-08-31`,
        regular: 60000,
        bonus: 1000,
        paidPensionContribution: 3600,
    });
    const base = career();
    const l = career([m, ...(only ? [] : [w]), ...base.earnings], {
        insurance: [insurance(m, { category: 'contractor' }), ...(only ? [] : [insurance(w)]), ...base.insurance],
    });
    l.serviceStatements[0].start = `${y}-04-01`;
    return l;
}

for (let y = 1992; y <= 1996; y++)
    for (const only of [true, false])
        test(`pre-1997 independent mandate ${y}, ${only ? 'only' : 'disjoint wage'}`, () => {
            const l = earlyIndependentMandateCareer(y, only),
                r = get(l),
                c = composedMandatePreparation(r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            assert.equal(c.trace.pre1997Primary, true);
            assert.equal(c.trace.rateTenths, 100);
            assert.equal(c.trace.independentService[0].insuredDays, 30);
            assert.equal(c.trace.independentService[0].amountDays, 30);
            assert.equal(c.trace.independentService[0].minimumWageTotal, undefined);
            assert.equal(c.row.days, only ? 30 : 61);
            assert.equal(c.row.regular, only ? 60000 : 120000);
            assert.equal(c.row.bonus, only ? 0 : 1000);
            assert.equal(c.trace.monetaryCells.length, only ? 7 : 14);
            assert.equal(c.trace.historicalCeiling, only ? 75000 : y === 1992 ? 150000 : 152500);
            const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
            assert.equal(p.status, 'prepared');
            assert.equal(year(p, y).status, 'composed-mandate-scenario');
            assert.equal(p.input.amountServiceDays, p.input.serviceDays);
            assert.ok(p.assumptions.includes('confirmed-mandate-pre1997-primary'));
            const detail = prepareDetailedPlan(p.years, true).find((x) => x.year === y);
            assert.equal(detail.status, 'estimated');
            const n = netEarnings(detail.row);
            assert.equal(n.assumedMandateContribution.rate, 10);
            assert.equal(n.assumedMandateContribution.afterContributions, 54000);
            assert.equal(n.eligibleGross, c.row.regular + c.row.bonus);
            assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
            assert.notEqual(
                year(
                    prepareSimplifiedPdf(
                        r,
                        accepted(r, ...c.scopes.filter((s) => s.rule !== 'composed-mandate-pre1997-primary')),
                    ),
                    y,
                ).status,
                'composed-mandate-scenario',
            );
            assert.notEqual(year(prepareSimplifiedPdf(r, [y]), y).status, 'composed-mandate-scenario');
            l.earnings.reverse();
            l.insurance.reverse();
            const reversed = get(l),
                rc = composedMandatePreparation(reversed, year(reversed, y));
            assert.deepEqual(rc.row, c.row);
        });

test('pre-1997 mandate cap boundary and no transfer of headroom', () => {
    for (const y of [1992, 1993, 1994, 1995, 1996]) {
        const l = earlyIndependentMandateCareer(y);
        l.earnings[0].contributionBase = 75000;
        let r = get(l);
        assert.ok(composedMandatePreparation(r, year(r, y)));
        l.earnings[0].contributionBase++;
        r = get(l);
        assert.equal(composedMandatePreparation(r, year(r, y)), undefined);
    }
});

for (const [name, y, mutate] of [
    [
        'crossing March 1992 payment envelope',
        1992,
        (l) => {
            Object.assign(l.earnings[0], { start: '1992-02-01', end: '1992-03-31' });
            Object.assign(l.insurance[0], { start: '1992-02-01', end: '1992-03-31', recognisedDays: 60 });
            l.serviceStatements[0].start = '1992-02-01';
            resetComposedService(l);
        },
    ],
    [
        'partial capped month',
        1992,
        (l) => {
            l.earnings[0].end = l.insurance[0].end = '1992-04-29';
            l.insurance[0].recognisedDays = 29;
            resetComposedService(l);
        },
    ],
    [
        'competing primary occupation',
        1996,
        (l) => {
            l.earnings[1].start = l.insurance[1].start = '1996-04-01';
            l.insurance[1].recognisedDays = days(l.insurance[1].start, l.insurance[1].end);
            resetComposedService(l);
        },
    ],
    [
        'unmatched recognition',
        1996,
        (l) => {
            l.insurance.shift();
            resetComposedService(l);
        },
    ],
    [
        'partial recognition',
        1996,
        (l) => {
            l.insurance[0].recognisedDays--;
            resetComposedService(l);
        },
    ],
    [
        'missing reported contribution',
        1996,
        (l) => {
            l.earnings[0].paidPensionContribution = null;
        },
    ],
])
    test(`pre-1997 mandate rejects ${name}`, () => {
        const l = earlyIndependentMandateCareer(y);
        mutate(l);
        const r = get(l);
        assert.equal(composedMandatePreparation(r, year(r, y)), undefined);
    });

test('pre-1997 mandate February/March 1993 ceiling boundary', () => {
    const l = earlyIndependentMandateCareer(1993, true);
    const m = l.earnings[0],
        i = l.insurance[0];
    Object.assign(m, { start: '1993-02-01', end: '1993-02-28', contributionBase: 75000 });
    Object.assign(i, { start: m.start, end: m.end, recognisedDays: 28 });
    l.serviceStatements[0].start = m.start;
    resetComposedService(l);
    let r = get(l),
        c = composedMandatePreparation(r, year(r, 1993));
    assert.ok(c);
    assert.equal(c.trace.historicalCeiling, 75000);
    assert.equal(c.row.days, 28);
    Object.assign(m, { start: '1993-03-01', end: '1993-03-28' });
    Object.assign(i, { start: m.start, end: m.end });
    l.serviceStatements[0].start = m.start;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 1993)), undefined);
    m.contributionBase = 70000;
    r = get(l);
    c = composedMandatePreparation(r, year(r, 1993));
    assert.ok(c);
    assert.equal(c.trace.historicalCeiling, 70000);
});

// Phase 246: uncapped primary mandates, and the 1992 transition.
for (let y = 1988; y <= 1991; y++)
    for (const only of [true, false])
        test(`early uncapped mandate ${y}, ${only ? 'only' : 'disjoint wage'}`, () => {
            const l = earlyIndependentMandateCareer(y, only);
            l.earnings[0].contributionBase = 120000; // no general cap, even above later monthly limit
            const r = get(l),
                c = composedMandatePreparation(r, year(r, y));
            assert.ok(c, JSON.stringify(year(r, y).issues));
            assert.equal(c.trace.rateTenths, 100);
            assert.equal(c.trace.historicalCeiling, undefined);
            assert.equal(c.row.capAlreadyApplied, undefined);
            assert.equal(c.row.regular, only ? 120000 : 180000);
            assert.equal(c.row.days, only ? 30 : 61);
            assert.equal(c.trace.independentService[0].amountDays, 30);
            assert.ok(c.scopes.some((s) => s.rule === 'composed-mandate-historical-standard'));
            assert.ok(!c.scopes.some((s) => s.rule === 'composed-mandate-historical-ceiling'));
            const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
            assert.equal(p.status, 'prepared');
            assert.equal(year(p, y).status, 'composed-mandate-scenario');
            assert.ok(p.assumptions.includes('confirmed-mandate-historical-standard'));
            assert.equal(p.input.amountServiceDays, p.input.serviceDays);
            const d = prepareDetailedPlan(p.years, true).find((x) => x.year === y);
            assert.equal(d.status, 'estimated');
            const n = netEarnings(d.row);
            assert.equal(n.assumedMandateContribution.afterContributions, 108000);
            assert.equal(n.regularAfterContributions, 108000 + (only ? 0 : y === 1991 ? 53880 : 54000));
            assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
            assert.notEqual(
                year(
                    prepareSimplifiedPdf(
                        r,
                        accepted(r, ...c.scopes.filter((s) => s.rule !== 'composed-mandate-historical-standard')),
                    ),
                    y,
                ).status,
                'composed-mandate-scenario',
            );
        });

for (const only of [true, false])
    test(`February 1992 uncapped mandate, ${only ? 'only' : 'later wage'}`, () => {
        const l = earlyIndependentMandateCareer(1992, only),
            m = l.earnings[0],
            i = l.insurance[0];
        Object.assign(m, { start: '1992-02-01', end: '1992-02-29', contributionBase: 150000 });
        Object.assign(i, { start: m.start, end: m.end, recognisedDays: 29 });
        l.serviceStatements[0].start = m.start;
        resetComposedService(l);
        const r = get(l),
            c = composedMandatePreparation(r, year(r, 1992));
        assert.ok(c, JSON.stringify(year(r, 1992).issues));
        assert.equal(c.trace.historicalCeiling, only ? undefined : 75000);
        assert.equal(c.row.capAlreadyApplied, true);
        assert.equal(c.row.days, only ? 29 : 60);
        const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
        assert.equal(p.status, 'prepared');
        const d = prepareDetailedPlan(p.years, true).find((x) => x.year === 1992);
        assert.equal(d.status, 'estimated');
        assert.equal(netEarnings(d.row).assumedMandateContribution.afterContributions, 135000);
        assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
    });

test('1992 separately dated uncapped and capped mandates cannot share ceiling headroom', () => {
    const l = earlyIndependentMandateCareer(1992, true),
        m = l.earnings[0];
    const early = { ...m, serial: 903, start: '1992-01-15', end: '1992-02-29', contributionBase: 150000 };
    l.earnings.push(early);
    l.insurance.push(insurance(early, { category: 'contractor' }));
    l.serviceStatements[0].start = early.start;
    resetComposedService(l);
    m.contributionBase = 75000;
    let r = get(l),
        c = composedMandatePreparation(r, year(r, 1992));
    assert.ok(c);
    assert.equal(c.trace.historicalCeiling, 75000);
    assert.equal(c.trace.mandateBase, 225000);
    m.contributionBase++;
    r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 1992)), undefined);
});

test('early mandate composition refuses competing occupations and exempt wages', () => {
    for (const mutate of [
        (l) => {
            l.earnings[1].start = l.insurance[1].start = '1989-04-01';
            l.insurance[1].recognisedDays = days(l.insurance[1].start, l.insurance[1].end);
            resetComposedService(l);
        },
        (l) => {
            l.earnings[1].exemptRegular = 1000;
        },
        (l) => {
            l.earnings[0].paidPensionContribution = null;
        },
    ]) {
        const l = earlyIndependentMandateCareer(1989);
        mutate(l);
        const r = get(l);
        assert.equal(composedMandatePreparation(r, year(r, 1989)), undefined);
    }
});

// Phase 247: explicitly conditional exclusion of secondary mandates, not
// inference of historical work hours or an automatic wage-only fallback.
function historicalSecondaryMandateCareer(y, recognised = true) {
    const l = earlyIndependentMandateCareer(y),
        m = l.earnings[0],
        w = l.earnings[1];
    Object.assign(w, { start: m.start, end: m.end });
    l.insurance[1] = insurance(w);
    m.contributionBase = 100000; // excluded base must not consume the assumed wage ceiling
    if (!recognised) {
        l.insurance.shift();
        m.paidPensionContribution = 0;
    }
    resetComposedService(l);
    if (recognised) {
        const n = l.insurance.reduce((s, i) => s + i.recognisedDays, 0) - days(m.start, m.end);
        Object.assign(l.serviceStatements[0], { years: Math.floor(n / 365), days: n % 365 });
    }
    return l;
}

for (let y = 1988; y <= 1996; y++)
    for (const recognised of [true, false])
        test(`pre-1997 secondary mandate ${y}, ${recognised ? 'recognised overlap' : 'no separate insurance'}`, () => {
            const l = historicalSecondaryMandateCareer(y, recognised),
                r = get(l),
                before = structuredClone(r),
                c = composedMandatePreparation(r, year(r, y));
            assert.ok(c, JSON.stringify({ issues: year(r, y).issues, service: r.serviceIssues }));
            assert.equal(c.trace.excludedSecondaryBase, 100000);
            assert.equal(c.trace.mandateBase, 0);
            assert.equal(c.row.regular, 60000);
            assert.equal(c.row.bonus, 1000);
            assert.equal(c.row.days, 30);
            assert.equal(c.trace.monetaryCells.length, 14);
            assert.equal(
                c.trace.monetaryCells.find((t) => t.source.serial === 901 && t.source.field === 'contributionBase')
                    .role,
                'excluded',
            );
            if (y >= 1992) assert.equal(c.trace.historicalCeiling, 75000);
            else assert.equal(c.trace.historicalCeiling, undefined);
            const scope = c.scopes.find((s) => s.rule === 'composed-mandate-pre1997-secondary-exclusion');
            assert.ok(scope);
            assert.equal(scope.sources.length, recognised ? 4 : 3);
            assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
            assert.equal(prepareSimplifiedPdf(r, [y]).status, 'unavailable');
            assert.equal(
                prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((s) => s !== scope))).status,
                'unavailable',
            );
            const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
            assert.equal(p.status, 'prepared', JSON.stringify(p.blockers));
            assert.equal(p.input.serviceDays, 7335);
            assert.equal(p.input.amountServiceDays, 7335);
            assert.ok(p.assumptions.includes('confirmed-mandate-pre1997-secondary-exclusion'));
            const d = prepareDetailedPlan(p.years, true).find((t) => t.year === y);
            assert.equal(d.status, 'estimated');
            assert.equal(d.row.assumedMandateBase, undefined);
            assert.equal(netEarnings(d.row).eligibleGross, 61000);
            assert.equal(estimatePdfComparison(r, accepted(r, ...c.scopes)).status, 'calculated');
            assert.deepEqual(r, before);
            l.earnings.reverse();
            l.insurance.reverse();
            const reversed = get(l),
                rc = composedMandatePreparation(reversed, year(reversed, y));
            assert.deepEqual(rc.row, c.row);
        });

test('pre-1997 secondary exclusion composes with disjoint independent mandate', () => {
    const l = historicalSecondaryMandateCareer(1996, true),
        m = { ...l.earnings[0], serial: 903, start: '1996-08-01', end: '1996-08-31', contributionBase: 60000 };
    l.earnings.push(m);
    l.insurance.push(insurance(m, { category: 'contractor' }));
    const n = l.insurance.reduce((s, i) => s + i.recognisedDays, 0) - 30;
    Object.assign(l.serviceStatements[0], { years: Math.floor(n / 365), days: n % 365 });
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 1996));
    assert.ok(c);
    assert.equal(c.trace.excludedSecondaryBase, 100000);
    assert.equal(c.trace.mandateBase, 60000);
    assert.equal(c.row.days, 61);
    assert.equal(c.row.regular, 120000);
    assert.equal(c.row.capDays, 61);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, 7366);
    assert.equal(p.input.amountServiceDays, 7366);
    const d = prepareDetailedPlan(p.years, true).find((t) => t.year === 1996);
    assert.equal(netEarnings(d.row).assumedMandateContribution.gross, 60000);
});

test('secondary exclusion ends in 1996; 1997 covered mandate is not excluded', () => {
    const r = get(historicalSecondaryMandateCareer(1997, false));
    const c = composedMandatePreparation(r, year(r, 1997));
    // The new exclusion must never be available in the later all-relationship regime.
    assert.equal(c?.trace.excludedSecondaryBase, undefined);
    const l = historicalSecondaryMandateCareer(1997, false);
    l.earnings[0].contributionBase = 10000;
    l.earnings[0].paidPensionContribution = 1000;
    const next = get(l),
        nc = composedMandatePreparation(next, year(next, 1997));
    assert.ok(nc);
    assert.equal(nc.trace.mandateBase, 10000);
    assert.equal(nc.row.regular, 70000);
});

for (const [name, mutate] of [
    [
        'partial overlap',
        (l) => {
            l.earnings[0].end = l.insurance[0].end = '1996-05-01';
            l.insurance[0].recognisedDays++;
            l.serviceStatements[0].days++;
        },
    ],
    ['double-counted service', (l) => resetComposedService(l)],
    [
        'unmatched overlapping insurance',
        (l) => {
            l.insurance[0].start = '1996-04-02';
            l.insurance[0].recognisedDays--;
        },
    ],
    [
        'partially recognised mandate',
        (l) => {
            l.insurance[0].recognisedDays--;
        },
    ],
    [
        'unexplained bonus in mandate',
        (l) => {
            l.earnings[0].bonus = 1;
        },
    ],
    [
        'unverified wage above ceiling',
        (l) => {
            l.earnings[1].regular = 75000;
        },
    ],
    [
        'missing mandate base',
        (l) => {
            l.earnings[0].contributionBase = null;
        },
    ],
])
    test(`historical secondary mandate blocks ${name}`, () => {
        const l = historicalSecondaryMandateCareer(1996, true);
        mutate(l);
        const r = get(l);
        assert.equal(composedMandatePreparation(r, year(r, 1996)), undefined);
        assert.equal(prepareSimplifiedPdf(r).status, 'unavailable');
    });

test('historical secondary mandate review displays explicit exclusion', async () => {
    const r = get(historicalSecondaryMandateCareer(1996, true)),
        view = await renderPreview(r);
    assert.match(previewText(view), /teljes törvényes munkaidős főfoglalkozásnak feltételezzük/);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '1996: megbízás feltételes számítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(view.replacement), /Kizárt mellékfoglalkozás/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 248: separately registered long-term mandates, reported statutory base only.
function longTermCareer({ base = 96840, from = '2026-02-01', to = '2026-02-28', concurrent = false } = {}) {
    const l = career(),
        m = wage(2026, {
            serial: 901,
            category: 'long-term-mandate',
            start: from,
            end: to,
            regular: null,
            contributionBase: base,
            paidPensionContribution: Math.round(base * 0.185),
        });
    l.earnings.push(m);
    l.insurance.push(insurance(m, { category: m.category }));
    if (concurrent) {
        const w = wage(2026, { serial: 902, start: '2026-01-01', end: '2026-03-31', regular: 1200000 });
        l.earnings.push(w);
        l.insurance.push(insurance(w));
    }
    l.serviceStatements[0].end = concurrent ? '2026-03-31' : to;
    resetComposedService(l);
    if (concurrent) {
        const s = l.serviceStatements[0],
            n = s.years * 365 + s.days - days(from, to);
        Object.assign(s, { years: Math.floor(n / 365), days: n % 365 });
    }
    return l;
}

for (const [from, to, base, floor] of [
    ['2026-01-01', '2026-01-31', 96840, 96840],
    ['2026-02-01', '2026-02-28', 96840, 96840],
    ['2026-02-11', '2026-02-25', 48420, 48420],
    ['2026-01-01', '2026-03-31', 290520, 290520],
    ['2026-06-30', '2026-07-01', 6456, 6456],
    ['2026-11-30', '2026-11-30', 3228, 3228],
    ['2026-02-01', '2026-02-28', 120000, 96840],
])
    test(`long-term mandate full service and reported floor ${from} ${to} ${base}`, () => {
        const l = longTermCareer({ from, to, base }),
            r = get(l),
            c = composedMandatePreparation(r, year(r, 2026));
        assert.ok(c, JSON.stringify(year(r, 2026).issues));
        assert.equal(c.trace.longTerm[0].floor, floor);
        assert.equal(c.trace.longTerm[0].additionalDays, days(from, to));
        assert.deepEqual(c.row, { year: 2026, regular: base, bonus: 0, exempt: 0, days: days(from, to) });
        assert.equal(c.trace.independentService, undefined);
        assert.equal(c.trace.monetaryCells.length, 7);
        assert.equal(year(prepareSimplifiedPdf(r, [2026]), 2026).status, 'unavailable');
        for (const s of c.scopes)
            assert.equal(
                year(prepareSimplifiedPdf(r, accepted(r, ...c.scopes.filter((x) => x !== s))), 2026).status,
                'unavailable',
            );
        const a = accepted(r, ...c.scopes),
            p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.amountServiceDays, p.input.serviceDays);
        assert.ok(p.assumptions.includes('confirmed-mandate-long-term-reported-base'));
        assert.equal(prepareDetailedPlan(p.years, true).find((x) => x.year === 2026).status, 'simplified');
        assert.equal(estimatePdfComparison(r, a).status, 'calculated');
        assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
    });

test('long-term mandate alongside fully recognised wage: unique days and combined money', () => {
    const r = get(longTermCareer({ concurrent: true })),
        c = composedMandatePreparation(r, year(r, 2026));
    assert.ok(c, JSON.stringify(year(r, 2026).issues));
    assert.equal(c.trace.longTerm[0].additionalDays, 0);
    assert.equal(c.row.days, 90);
    assert.equal(c.row.regular, 1296840);
    assert.equal(c.trace.monetaryCells.length, 14);
    const a = accepted(r, ...c.scopes),
        p = prepareSimplifiedPdf(r, a);
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.serviceDays, p.input.amountServiceDays);
    assert.equal(estimatePdfComparison(r, a).status, 'calculated');
    assert.equal(coverageAudit(r).allExistingScenarios.status, 'calculated');
});

test('long-term and ordinary mandate compose without applying ordinary reduction to long-term days', () => {
    const l = longTermCareer(),
        m = wage(2026, {
            serial: 903,
            category: 'contractor',
            start: '2026-04-01',
            end: '2026-04-30',
            regular: null,
            contributionBase: 161400,
            paidPensionContribution: 29859,
        });
    l.earnings.push(m);
    l.insurance.push(insurance(m, { category: m.category }));
    l.serviceStatements[0].end = m.end;
    resetComposedService(l);
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 2026));
    assert.ok(c);
    assert.equal(c.row.days, 58);
    assert.equal(c.trace.independentService[0].amountDays, 15);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, p.input.serviceDays - 15);
});

for (const [name, mutate] of [
    ['below monthly floor', (l) => (l.earnings.at(-1).contributionBase = 96839)],
    ['missing contribution', (l) => (l.earnings.at(-1).paidPensionContribution = null)],
    ['zero base', (l) => (l.earnings.at(-1).contributionBase = 0)],
    ['fee plus base', (l) => (l.earnings.at(-1).regular = 10000)],
    ['unmatched insurance category', (l) => (l.insurance.at(-1).category = 'contractor')],
    [
        'unmatched insurance dates',
        (l) => {
            l.insurance.at(-1).start = '2026-02-02';
            l.insurance.at(-1).recognisedDays--;
            resetComposedService(l);
        },
    ],
    [
        'partly recognised',
        (l) => {
            l.insurance.at(-1).recognisedDays--;
            resetComposedService(l);
        },
    ],
    ['absence', (l) => (l.earnings.at(-1).sicknessBenefit = true)],
    ['benefit', (l) => (l.earnings.at(-1).benefitKind = 'historicalUnemploymentBenefit')],
    [
        'pre-2026',
        (l) => {
            for (const r of [l.insurance.at(-1), l.earnings.at(-1)]) {
                r.start = '2025-02-01';
                r.end = '2025-02-28';
            }
            l.serviceStatements[0].end = '2025-12-31';
        },
    ],
])
    test(`long-term mandate rejects ${name}`, () => {
        const l = longTermCareer();
        mutate(l);
        const r = get(l);
        const y = name === 'pre-2026' ? 2025 : 2026;
        assert.equal(composedMandatePreparation(r, year(r, y)), undefined);
        assert.equal(year(prepareSimplifiedPdf(r, [y]), y).status, 'unavailable');
    });

test('long-term mandate UI describes full base and no proportional reduction', async () => {
    const r = get(longTermCareer()),
        view = await renderPreview(r);
    assert.match(previewText(view), /tartós megbízás közölt alapját teljes nyugdíjalapnak/);
    assert.match(previewText(view), /elismert kereseti napjait nem arányosítjuk/);
    const action = previewFind(
        view,
        (n) => n.tag === 'button' && n.textContent === '2026: megbízás feltételes számítása',
    );
    assert.ok(action);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.ok(previewFind(view.replacement, (n) => n.className === 'pdf-estimate-comparison'));
        assert.match(previewText(view.replacement), /Tartós megbízás:/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('long-term mandate with partially overlapping wage periods uses the unique paid-day union', () => {
    const l = longTermCareer({ concurrent: true, from: '2026-02-01', to: '2026-02-28' }),
        w = l.earnings.at(-1),
        i = l.insurance.at(-1);
    Object.assign(w, { start: '2026-02-15', end: '2026-03-31', regular: 700000 });
    Object.assign(i, { start: w.start, end: w.end, recognisedDays: 45 });
    resetComposedService(l);
    const s = l.serviceStatements[0],
        n = s.years * 365 + s.days - 14;
    Object.assign(s, { years: Math.floor(n / 365), days: n % 365 });
    const r = get(l),
        c = composedMandatePreparation(r, year(r, 2026));
    assert.ok(c);
    assert.equal(c.row.days, 59);
    assert.equal(c.trace.longTerm[0].additionalDays, 14);
    const p = prepareSimplifiedPdf(r, accepted(r, ...c.scopes));
    assert.equal(p.status, 'prepared');
    assert.equal(p.input.amountServiceDays, p.input.serviceDays);
});

test('long-term mandates do not silently accept contradictory concurrent service totals', () => {
    const l = longTermCareer({ concurrent: true });
    resetComposedService(l);
    const r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2026)), undefined);
});

test('long-term mandate rejects a second overlapping mandate envelope', () => {
    const l = longTermCareer(),
        m = { ...l.earnings.at(-1), serial: 903 };
    l.earnings.push(m);
    l.insurance.push(insurance(m, { category: m.category }));
    const r = get(l);
    assert.equal(composedMandatePreparation(r, year(r, 2026)), undefined);
});

test('long-term mandate netting uses the included reported base once', () => {
    const r = get(longTermCareer({ base: 120000 })),
        c = composedMandatePreparation(r, year(r, 2026)),
        result = estimatePdfComparison(r, accepted(r, ...c.scopes));
    assert.equal(result.status, 'calculated');
    for (const a of [result.result.simplified, result.result.detailed.calculation]) {
        const n = a.annual.find((x) => x.year === 2026);
        assert.equal(n.eligibleGross, 120000);
        assert.equal(n.regularAfterContributions, 97800);
    }
});
