import test from 'node:test';
import assert from 'node:assert/strict';
import {
    prepareSimplifiedPdf,
    estimatePdfComparison,
    estimateSupplementedPdf,
} from '../dist/pdf/simplified-estimate.js';
import { recentEmploymentWindow, prepareRecentEmployment } from '../dist/pdf/recent-employment.js';
import { calculateEstimates } from '../dist/estimates.js';
import { netEarnings } from '../dist/net-earnings.js';
import {
    PreviewElement,
    career,
    get,
    gyesCareer,
    insurance,
    missingWageHistory,
    mixed1998History,
    mixed1998Confirmation,
    normal,
    previewFind,
    previewText,
    renderPreview,
    sequentialHistory,
    wage,
} from './pdf-estimate-fixtures.mjs';

test('PDF overview keeps ordinary result visible and annual details closed', async () => {
    const view = await renderPreview(normal());
    const comparison = view.children.find((n) => n.className === 'pdf-estimate-comparison');
    assert.ok(comparison);
    assert.match(previewText(comparison), /274\s490 Ft/);
    const optional = previewFind(comparison, (n) => n.className === 'pdf-amount-details');
    assert.equal(optional.open, false);
    assert.equal(comparison.children.filter((n) => n.tag === 'div').length, 1);
    assert.ok(view.children.some((n) => n.className === 'notice'));
    const details = view.children.find((n) => n.className === 'pdf-calculation-details');
    assert.equal(details.open, false);
    assert.ok(view.children.indexOf(comparison) < view.children.indexOf(details));
    assert.ok(previewFind(details, (n) => n.tag === 'table'));
    assert.equal(
        view.children.some((n) => n.className === 'pdf-expert-details'),
        false,
    );
});

test('blocked PDF shows blockers before optional closed conditional controls', async () => {
    const view = await renderPreview(get(missingWageHistory()));
    assert.equal(
        view.children.some((n) => n.className === 'pdf-estimate-comparison'),
        false,
    );
    assert.ok(view.children.some((n) => n.tag === 'p' && n.textContent.includes('Nem előkészíthető évek: 1994, 1995')));
    const scenarios = view.children.find((n) => n.className === 'pdf-scenario-tools');
    assert.equal(scenarios.open, false);
    assert.match(previewText(scenarios), /1994: igazolhatatlan kereset/);
    assert.match(previewText(scenarios), /1995: igazolhatatlan kereset/);
});

test('conditional result keeps selected years, reset and deferred benefits visible, research separate', async () => {
    const r = get(mixed1998History()),
        view = await renderPreview(r, mixed1998Confirmation(r).confirmations);
    assert.ok(view.children.some((n) => n.className === 'notice' && n.textContent.includes('1998')));
    assert.ok(view.children.some((n) => n.tag === 'button' && n.textContent.includes('Vissza')));
    const comparison = view.children.find((n) => n.className === 'pdf-estimate-comparison');
    assert.match(previewText(comparison), /az ellátások kedvezőbb beszámítása még nem teljes/);
    assert.match(
        previewText(view.children.find((n) => n.className === 'pdf-calculation-details')),
        /Kedvezőbb ellátásszámítás még nem készült: 1998/,
    );
    const expert = view.children.find((n) => n.className === 'pdf-expert-details');
    assert.equal(expert.open, false);
    assert.match(previewText(expert), /matematikai felső korlát/);
    assert.match(previewText(expert), /Történeti GYES/);
});

// Phase 155: grouped consent uses the same narrow per-year scenarios and
// existing calculation gates. Synthetic fixtures only.
test('blocked overview offers all supported scenarios together with one-click consent', async () => {
    const l = sequentialHistory(),
        mix = mixed1998History();
    l.earnings.push(...mix.earnings.slice(-4));
    l.insurance.push(mix.insurance.at(-1), insurance(wage(1994, { serial: 99 })));
    const total = l.insurance.reduce((n, r) => n + r.recognisedDays, 0);
    Object.assign(l.serviceStatements[0], { start: '1994-01-01', years: Math.floor(total / 365), days: total % 365 });
    const r = get(l),
        before = structuredClone(r),
        view = await renderPreview(r);
    const offer = view.children.find((n) => n.className === 'pdf-scenario-offer');
    assert.ok(offer);
    assert.match(previewText(offer), /1994:.*1996:.*1998:/);
    assert.ok(view.children.some((n) => n.className === 'pdf-blocked-heading'));
    assert.ok(!view.children.some((n) => n.className === 'pdf-estimate-comparison'));
    const action = previewFind(offer, (n) => n.tag === 'button'),
        previousDocument = globalThis.document,
        previousWindow = globalThis.window;
    assert.match(previewText(offer), /A hiányzó kereset nem tekinthető nullának/);
    assert.match(previewText(offer), /A gombra kattintva elfogadja a felsorolt feltételezéseket/);
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    globalThis.window = { confirm: () => assert.fail('Grouped action must not prompt again') };
    try {
        action.click();
        const next = view.replacement;
        assert.ok(next);
        assert.ok(next.children.some((n) => n.className === 'pdf-estimate-comparison'));
        assert.match(previewText(next), /Feltételes számítás: 1994, 1996, 1998/);
        assert.ok(next.children.some((n) => n.className === 'pdf-favourable-notice'));
        assert.ok(
            next.children.some((n) => n.className === 'notice' && n.textContent.includes('Számítási bizonytalanság')),
        );
        next.children.find((n) => n.tag === 'button' && n.textContent.includes('Vissza')).click();
        assert.ok(next.replacement.children.some((n) => n.className === 'pdf-scenario-offer'));
    } finally {
        if (previousDocument === undefined) delete globalThis.document;
        else globalThis.document = previousDocument;
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
    }
    assert.deepEqual(r, before);
});

test('grouped offer cannot bypass unsupported years or structural problems', async () => {
    for (const modify of [
        (l) => (l.earnings.at(-1).regular = null),
        (l) => l.issues.push({ page: 1, code: 'invalid-row' }),
    ]) {
        const l = missingWageHistory();
        modify(l);
        const view = await renderPreview(get(l));
        assert.ok(!view.children.some((n) => n.className === 'pdf-scenario-offer'));
        assert.ok(!view.children.some((n) => n.className === 'pdf-estimate-comparison'));
    }
});

test('overview distinguishes reported service and uncovered tail before any result', async () => {
    const view = await renderPreview(get(missingWageHistory()));
    assert.match(previewText(view), /A dokumentumban elismert szolgálati idő:/);
    const full = await renderPreview(normal());
    assert.ok(full.children.some((n) => n.tag === 'p' && n.textContent.includes('A PDF-alapösszeg a')));
});

// Phase 156: independently invented records; the PDF-only path stays immutable.
const recentPeriod = (from, to, monthlyGross = 420000, dailyHours = 8) => ({ from, to, monthlyGross, dailyHours });

function careerThrough2024() {
    const l = career(Array.from({ length: 20 }, (_, i) => wage(2005 + i)));
    Object.assign(l.serviceStatements[0], { start: '2005-01-01', end: '2024-12-31' });
    return get(l);
}

test('recent employment: annual aggregation across a wage/hour change, separate service and divisor', () => {
    const r = careerThrough2024(),
        copy = structuredClone(r),
        p = prepareSimplifiedPdf(r),
        before = estimatePdfComparison(r);
    const periods = [
        recentPeriod('2025-01', '2025-12'),
        recentPeriod('2026-01', '2026-09', 390000),
        recentPeriod('2026-10', '2026-11', 195000, 4),
    ];
    const { supplement: s, result } = estimateSupplementedPdf(r, periods);
    assert.deepEqual(
        s.annual.map((a) => [a.row.year, a.row.regular, a.row.days, a.service.amountDays]),
        [
            [2025, 5040000, 365, 365],
            [2026, 3900000, 334, 334],
        ],
    );
    assert.equal(s.addedServiceDays, 699);
    assert.equal(s.addedAmountDays, 699);
    assert.equal(s.uncoveredDays, 0);
    const expected = {
        ...p.input,
        serviceDays: p.input.serviceDays + 699,
        amountServiceDays: p.input.amountServiceDays + 699,
        earnings: [
            ...p.input.earnings,
            { year: 2025, regular: 5040000, bonus: 0, exempt: 0, days: 365 },
            { year: 2026, regular: 3900000, bonus: 0, exempt: 0, days: 334 },
        ],
    };
    assert.deepEqual(result.simplified, calculateEstimates(expected).simplified);
    assert.deepEqual(estimatePdfComparison(r), before);
    assert.deepEqual(r, copy);
});

test('recent employment: below-minimum ordinary part-time base reduces amount days only', () => {
    const r = normal(),
        p = prepareSimplifiedPdf(r),
        { supplement: s, result } = estimateSupplementedPdf(r, [recentPeriod('2026-01', '2026-11', 161400, 4)]);
    assert.equal(s.addedServiceDays, 334);
    assert.equal(s.addedAmountDays, 167);
    assert.equal(s.input.serviceDays, p.input.serviceDays + 334);
    assert.equal(s.input.amountServiceDays, p.input.amountServiceDays + 167);
    assert.equal(result.simplified.annual.at(-1).days, 334);
});

test('recent employment: gap is disclosed, no fabricated earnings or service', () => {
    const { supplement: s } = estimateSupplementedPdf(normal(), [recentPeriod('2026-02', '2026-04')]);
    assert.equal(s.addedServiceDays, 89);
    assert.equal(s.uncoveredDays, 245);
});

test('recent employment: supported conditional detail still reruns using new annual rows', () => {
    const r = get(mixed1998History()),
        p = prepareSimplifiedPdf(r, mixed1998Confirmation(r));
    assert.equal(p.status, 'prepared');
    const before = estimatePdfComparison(r, mixed1998Confirmation(r));
    assert.equal(before.result.detailed.status, 'conditional-calculated');
    const { supplement: s, result } = estimateSupplementedPdf(
        r,
        [recentPeriod('2026-01', '2026-11')],
        mixed1998Confirmation(r),
    );
    assert.equal(result.detailed.status, 'conditional-calculated');
    assert.equal(result.detailed.calculation.days, before.result.detailed.calculation.days + s.addedServiceDays);
    assert.ok(result.detailed.deferredBenefitYears.includes(1998));
    assert.deepEqual(result.detailed.calculation.annual.at(-1), result.simplified.annual.at(-1));
    assert.throws(() => estimateSupplementedPdf(r, [recentPeriod('2026-01', '2026-11')]), /Előbb/);
});

test('recent employment: award boundary, same-year coverage, malformed and unsupported inputs fail closed', () => {
    assert.deepEqual(recentEmploymentWindow('2024-12-31', '2026-12-01'), { from: '2025-01', to: '2026-11' });
    assert.deepEqual(recentEmploymentWindow('2025-03-31', '2026-12-15'), { from: '2026-01', to: '2026-11' });
    assert.equal(recentEmploymentWindow('2026-01-31', '2026-12-01'), undefined);
    assert.equal(recentEmploymentWindow('2024-12-31', '2027-06-22'), undefined);
    const p = prepareSimplifiedPdf(normal()).input;
    for (const periods of [
        [],
        [recentPeriod('2025-12', '2026-01')],
        [recentPeriod('2026-11', '2026-12')],
        [recentPeriod('2026-02', '2026-01')],
        [recentPeriod('2026-02-01', '2026-02')],
        [recentPeriod('2026-01', '2026-01', 0)],
        [recentPeriod('2026-01', '2026-01', 96839, 1)],
        [recentPeriod('2026-01', '2026-01', 161400, 8)],
        [recentPeriod('2026-01', '2026-01', 420000, 9)],
        [recentPeriod('2026-01', '2026-03'), recentPeriod('2026-03', '2026-05')],
        [recentPeriod('2026-01', '2026-03'), recentPeriod('2026-05', '2026-06')],
    ])
        assert.throws(() => prepareRecentEmployment(p, '2025-12-31', periods), RangeError);
    assert.throws(
        () => prepareRecentEmployment(p, '2024-12-31', [recentPeriod('2025-01', '2025-12')]),
        /azonos kereseti év/,
    );
});

test('recent employment UI: visible only after a valid baseline, no stale result after input edit', async () => {
    const view = await renderPreview(normal()),
        panel = view.children.find((n) => n.className === 'pdf-recent-employment');
    assert.ok(panel);
    assert.equal(
        (await renderPreview(get(missingWageHistory()))).children.some((n) => n.className === 'pdf-recent-employment'),
        false,
    );
    const row = previewFind(panel, (n) => n.className === 'pdf-recent-row'),
        inputs = row.children.filter((n) => n.tag === 'label').map((n) => n.children[0]);
    assert.deepEqual(
        inputs.map((i) => i.value),
        ['2026-01', '2026-11', '', '8'],
    );
    inputs[2].value = '420000';
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        previewFind(panel, (n) => n.tag === 'button' && n.textContent === 'Kiegészített tesztszámítás').click();
        assert.match(previewText(panel), /További szolgálati idő: 334 nap/);
        assert.match(previewText(panel), /Kiegészített egyszerűsített teszt/);
        inputs[2].value = '';
        inputs[2].oninput();
        assert.doesNotMatch(previewText(panel), /Kiegészített egyszerűsített teszt/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('recent employment: supported favourable comparison recomputes both alternatives', () => {
    const r = get(gyesCareer()),
        before = estimatePdfComparison(r),
        { supplement: s, result } = estimateSupplementedPdf(r, [recentPeriod('2026-01', '2026-11')]);
    assert.equal(result.detailed.status, 'favourable-calculated');
    const c = result.detailed.comparison;
    assert.equal(c.included.days, before.result.detailed.comparison.included.days + s.addedServiceDays);
    assert.equal(c.excluded.days, before.result.detailed.comparison.excluded.days + s.addedServiceDays);
    assert.equal(c.excluded.final, result.simplified.final);
    assert.equal(c.included.serviceYears, c.excluded.serviceYears);
    assert.deepEqual(
        c.commonAnnual.find((a) => a.year === 2026),
        result.simplified.annual.find((a) => a.year === 2026),
    );
});

test('recent employment: split rate changes do not create separate proportional-service rounding', () => {
    const r = normal(),
        periods = [recentPeriod('2026-01', '2026-02', 161400, 4), recentPeriod('2026-03', '2026-03', 161400, 4)];
    const { supplement: s } = estimateSupplementedPdf(r, periods);
    assert.equal(s.addedServiceDays, 90);
    assert.equal(s.addedAmountDays, 45);
});

// Hypothetical 2027 scenario: independently invented records only.
test('forecast through December uses annual 2026 service and scales through 2025 only', async () => {
    const { forecastPdf2027 } = await import('../dist/pdf/simplified-estimate.js');
    const r = careerThrough2024(),
        before = structuredClone(r);
    const periods = [
        recentPeriod('2025-01', '2025-12'),
        recentPeriod('2026-01', '2026-09', 390000),
        recentPeriod('2026-10', '2026-12', 195000, 4),
    ];
    const scenario = { start: '2027-07-01', growthTenths: 100, extraServiceDays: 90 };
    const f = forecastPdf2027(r, periods, scenario),
        zero = forecastPdf2027(r, periods, { ...scenario, growthTenths: 0, extraServiceDays: 0 });
    assert.equal(f.supplement.addedServiceDays, 730);
    assert.equal(f.supplement.addedAmountDays, 730);
    assert.equal(f.supplement.uncoveredDays, 0);
    assert.equal(f.simplified.serviceDays, zero.simplified.serviceDays + 90);
    assert.equal(f.simplified.days, zero.simplified.days);
    assert.equal(f.simplified.annual.find((a) => a.year === 2025).forecastFactorThousandths, 1100);
    assert.equal(f.simplified.annual.find((a) => a.year === 2026).forecastFactorThousandths, 1000);
    assert.equal(
        f.simplified.annual.find((a) => a.year === 2026).valorised,
        zero.simplified.annual.find((a) => a.year === 2026).valorised,
    );
    assert.ok(f.simplified.final > zero.simplified.final);
    assert.deepEqual(r, before);
    assert.throws(() => estimateSupplementedPdf(r, periods), /teljes hónapokra/);
    for (const change of [
        { start: '2026-12-31' },
        { start: '2027-02-29' },
        { extraServiceDays: 182 },
        { growthTenths: 100.1 },
    ])
        assert.throws(() => forecastPdf2027(r, periods, { ...scenario, ...change }), RangeError);
});

test('forecast UI shares wage rows and clears stale forecast on edits', async () => {
    const view = await renderPreview(normal()),
        panel = view.children.find((n) => n.className === 'pdf-recent-employment');
    const forecast = previewFind(panel, (n) => n.className === 'pdf-retirement-forecast');
    assert.ok(forecast);
    const row = previewFind(panel, (n) => n.className === 'pdf-recent-row'),
        inputs = row.children.filter((n) => n.tag === 'label').map((n) => n.children[0]);
    inputs[1].value = '2026-12';
    inputs[2].value = '420000';
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        previewFind(forecast, (n) => n.tag === 'button' && n.textContent === '2027. évi előrejelzés').click();
        assert.match(previewText(forecast), /Egyszerűsített előrejelzés/);
        assert.match(previewText(forecast), /Ez előrejelzés, nem hivatalos nyugdíjszámítás/);
        inputs[2].oninput();
        assert.doesNotMatch(previewText(forecast), /Egyszerűsített előrejelzés/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('forecast re-evaluates both supported favourable branches instead of carrying the old selection', async () => {
    const { forecastPdf2027 } = await import('../dist/pdf/simplified-estimate.js');
    const { forecast2027 } = await import('../dist/pdf/retirement-forecast.js');
    const r = get(gyesCareer()),
        before = estimatePdfComparison(r);
    assert.equal(before.result.detailed.status, 'favourable-calculated');
    const scenario = { start: '2027-07-01', growthTenths: 120, extraServiceDays: 60 };
    const f = forecastPdf2027(r, [recentPeriod('2026-01', '2026-12')], scenario);
    const c = before.result.detailed.comparison,
        extra = f.supplement.annual.map((a) => netEarnings(a.row));
    const branch = (k) =>
        forecast2027(
            [...c.commonAnnual, ...c[k].annual, ...extra],
            f.supplement.serviceDays,
            f.supplement.amountServiceDays,
            scenario,
        );
    assert.equal(f.detailed.final, Math.max(branch('included').final, branch('excluded').final));
});

test('forecast rejects insufficient coverage and does not invent wage supplementation', async () => {
    const { forecast2027 } = await import('../dist/pdf/retirement-forecast.js');
    assert.throws(
        () =>
            forecast2027([{ year: 2026, net: 250000, days: 30, factorThousandths: 1000 }], 20 * 365, 20 * 365, {
                start: '2027-07-01',
                growthTenths: 100,
                extraServiceDays: 0,
            }),
        /lefedettség/,
    );
});

// Phase 159: illustrative parameter sensitivity, no personal fixtures.
test('forecast sensitivity preserves central result and exactly reconciles simplified attribution', async () => {
    const { forecastPdf2027, forecastPdf2027Sensitivity } = await import('../dist/pdf/simplified-estimate.js');
    const { pensionAmount } = await import('../dist/pension.js');
    const r = careerThrough2024(),
        snapshot = structuredClone(r),
        periods = [recentPeriod('2025-01', '2026-11')];
    const scenario = { start: '2027-07-01', growthTenths: 100, extraServiceDays: 90 };
    const s = forecastPdf2027Sensitivity(r, periods, scenario),
        p = prepareSimplifiedPdf(r).input;
    assert.deepEqual(s.rates, { lower: 80, central: 100, upper: 120 });
    for (const k of ['lower', 'central', 'upper'])
        assert.deepEqual(s[k], forecastPdf2027(r, periods, { ...scenario, growthTenths: s.rates[k] }));
    assert.ok(
        s.lower.simplified.final < s.central.simplified.final && s.central.simplified.final < s.upper.simplified.final,
    );
    const zero = forecastPdf2027(r, periods, { ...scenario, growthTenths: 0 }),
        b = s.breakdown;
    assert.equal(b.baseline, estimatePdfComparison(r).result.simplified.final);
    assert.equal(
        b.baseline + b.earnings,
        pensionAmount(zero.simplified.total, zero.simplified.days, p.amountServiceDays, p.pensionType, 0, p.serviceDays)
            .final,
    );
    assert.equal(b.baseline + b.earnings + b.service, zero.simplified.final);
    assert.equal(b.baseline + b.earnings + b.service + b.valorisation, b.final);
    assert.equal(b.final, s.central.simplified.final);
    assert.equal(s.central.supplement.uncoveredDays, 31);
    assert.deepEqual(r, snapshot);
});

test('forecast sensitivity clips rates at bounds and handles zero or negative growth', async () => {
    const { forecastSensitivityRates } = await import('../dist/pdf/retirement-forecast.js');
    const { forecastPdf2027Sensitivity } = await import('../dist/pdf/simplified-estimate.js');
    assert.deepEqual(forecastSensitivityRates(-500), { lower: -500, central: -500, upper: -480 });
    assert.deepEqual(forecastSensitivityRates(1000), { lower: 980, central: 1000, upper: 1000 });
    for (const invalid of [-501, 1001, 10.5, NaN]) assert.throws(() => forecastSensitivityRates(invalid), RangeError);
    const r = normal(),
        periods = [recentPeriod('2026-01', '2026-12')],
        scenario = { start: '2027-01-01', extraServiceDays: 0 };
    const zero = forecastPdf2027Sensitivity(r, periods, { ...scenario, growthTenths: 0 });
    assert.equal(zero.breakdown.valorisation, 0);
    const negative = forecastPdf2027Sensitivity(r, periods, { ...scenario, growthTenths: -100 });
    assert.ok(negative.breakdown.valorisation < 0);
});

test('forecast sensitivity reassesses supported benefit alternatives at each rate', async () => {
    const { forecastPdf2027, forecastPdf2027Sensitivity } = await import('../dist/pdf/simplified-estimate.js');
    const r = get(gyesCareer()),
        periods = [recentPeriod('2026-01', '2026-12')],
        scenario = { start: '2027-07-01', growthTenths: 100, extraServiceDays: 60 };
    const s = forecastPdf2027Sensitivity(r, periods, scenario);
    for (const k of ['lower', 'central', 'upper'])
        assert.deepEqual(
            s[k].detailed,
            forecastPdf2027(r, periods, { ...scenario, growthTenths: s.rates[k] }).detailed,
        );
});

test('forecast UI displays uncovered days before central result and three scenarios with separate uncertainty', async () => {
    const view = await renderPreview(normal()),
        panel = view.children.find((n) => n.className === 'pdf-recent-employment'),
        forecast = previewFind(panel, (n) => n.className === 'pdf-retirement-forecast');
    const row = previewFind(panel, (n) => n.className === 'pdf-recent-row'),
        inputs = row.children.filter((n) => n.tag === 'label').map((n) => n.children[0]);
    inputs[1].value = '2026-11';
    inputs[2].value = '420000';
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        previewFind(forecast, (n) => n.tag === 'button' && n.textContent === '2027. évi előrejelzés').click();
        const cards = previewFind(forecast, (n) => n.className === 'pdf-estimate-comparison'),
            parent = previewFind(forecast, (n) => n.children.includes(cards));
        const gap = parent.children.find(
            (n) => n.className === 'notice' && n.textContent.includes('31 nap nincs lefedve'),
        );
        assert.ok(gap);
        assert.ok(parent.children.indexOf(gap) < parent.children.indexOf(cards));
        assert.equal(cards.children.length, 1);
        assert.match(previewText(cards), /8–12% bérnövekedéssel/);
        assert.doesNotMatch(previewText(cards), /Részletes előrejelzés/);
        const { forecastPdf2027Sensitivity } = await import('../dist/pdf/simplified-estimate.js');
        const expected = forecastPdf2027Sensitivity(normal(), [recentPeriod('2026-01', '2026-11')], {
            start: '2027-01-01',
            growthTenths: 100,
            extraServiceDays: 0,
        });
        const format = (n) => new Intl.NumberFormat('hu-HU').format(n);
        assert.equal(
            previewFind(cards, (n) => n.className === 'amount').textContent,
            `${format(expected.central.simplified.final)} Ft/hó`,
        );
        assert.ok(
            parent.children.some(
                (n) => n.className === 'notice' && n.textContent.includes('A jogosultságot nem vizsgáljuk.'),
            ),
        );
        const sensitivity = previewFind(forecast, (n) => n.className === 'pdf-forecast-sensitivity');
        assert.match(previewText(sensitivity), /8%.*10%.*12%/);
        assert.ok(
            previewText(sensitivity).includes(
                `Részletes előrejelzés: ${expected.central.detailed ? format(expected.central.detailed.final) + '/hó' : 'nem érhető el'}`,
            ),
        );
        assert.equal(sensitivity.open, false);
        assert.match(previewText(sensitivity), /Csak a bérnövekedés változik/);
        assert.doesNotMatch(previewText(forecast), /nem valószínűségi tartomány/);
        const breakdown = previewFind(forecast, (n) => n.className === 'pdf-forecast-breakdown');
        assert.equal(breakdown.open, false);
        assert.match(previewText(breakdown), /További szolgálati idő hatása/);
        inputs[2].oninput();
        assert.equal(
            previewFind(forecast, (n) => n.className === 'pdf-forecast-sensitivity'),
            undefined,
        );
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('planning UI prioritises forecast, keeps scope visible and prevents the 2026 cutoff error', async () => {
    const view = await renderPreview(normal()),
        panel = view.children.find((n) => n.className === 'pdf-recent-employment');
    const forecast = previewFind(panel, (n) => n.className === 'pdf-retirement-forecast'),
        optional = previewFind(panel, (n) => n.className === 'pdf-recent-test');
    assert.ok(panel.children.indexOf(forecast) < panel.children.indexOf(optional));
    assert.equal(optional.open, false);
    const row = previewFind(panel, (n) => n.className === 'pdf-recent-row'),
        inputs = row.children.filter((n) => n.tag === 'label').map((n) => n.children[0]);
    const compare = previewFind(optional, (n) => n.tag === 'button'),
        action = previewFind(forecast, (n) => n.tag === 'button');
    assert.equal(action.className, 'primary');
    assert.equal(compare.disabled, false);
    inputs[1].value = '2026-12';
    inputs[1].oninput();
    assert.equal(compare.disabled, true);
    assert.match(previewText(optional), /csak 2026-11-ig/);
    inputs[2].value = '420000';
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(forecast), /Egyszerűsített előrejelzés/);
        assert.match(previewText(forecast), /8–12% bérnövekedéssel/);
        compare.click();
        assert.doesNotMatch(previewText(optional), /Kiegészített egyszerűsített teszt/);
        assert.match(previewText(forecast), /Egyszerűsített előrejelzés/);
        inputs[1].value = '2026-11';
        inputs[1].oninput();
        assert.equal(compare.disabled, false);
        assert.doesNotMatch(previewText(forecast), /Egyszerűsített előrejelzés/);
        compare.click();
        assert.match(previewText(optional), /Kiegészített egyszerűsített teszt/);
        const fields = previewFind(forecast, (n) => n.className === 'pdf-forecast-fields');
        fields.children[1].children[0].oninput();
        assert.match(previewText(optional), /Kiegészített egyszerűsített teszt/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 388: result-first upload flow. Previewing a conditional amount must
// not create consent for further calculations, or waive structural blockers.
test('result-first ordinary PDF shows available amounts without expanding a panel', async () => {
    const { renderResultFirst, visiblePreviewNodes } = await import('./pdf-estimate-fixtures.mjs');
    const r = get(gyesCareer()),
        view = await renderResultFirst(r),
        visible = visiblePreviewNodes(view);
    assert.equal(visible.filter((n) => n.className === 'amount').length, 2);
    const plain = visiblePreviewNodes(await renderResultFirst(normal()));
    assert.equal(plain.filter((n) => n.className === 'amount').length, 1);
    assert.match(plain.map((n) => n.textContent).join(' '), /nincs alkalmazható részletes finomítás/);
    assert.ok(visible.some((n) => n.className === 'pdf-result-qualifications'));
    assert.ok(!visible.some((n) => n.className === 'pdf-blocked-heading'));
    assert.ok(!visible.some((n) => n.className === 'pdf-preview-assumptions'));
});
test('result-first grouped preview preserves both accepted amounts but not consent', async () => {
    const { renderResultFirst, visiblePreviewNodes } = await import('./pdf-estimate-fixtures.mjs');
    const r = get(mixed1998History()),
        before = structuredClone(r),
        view = await renderResultFirst(r),
        visible = visiblePreviewNodes(view);
    const expected = estimatePdfComparison(r, mixed1998Confirmation(r));
    const amounts = visible
        .filter((n) => n.className === 'amount')
        .map((n) => Number(n.textContent.replace(/\s|Ft/g, '')));
    assert.deepEqual(amounts, [expected.result.simplified.final, expected.result.detailed.calculation.final]);
    assert.match(visible.map((n) => n.textContent).join(' '), /nem tekintjük elfogadottnak vagy igazoltnak/);
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
    assert.ok(!visible.some((n) => n.tag === 'button'));
    assert.ok(!previewFind(view, (n) => n.className === 'pdf-recent-employment'));
    const details = previewFind(view, (n) => n.className === 'pdf-preview-assumptions');
    assert.ok(details);
    assert.equal(details.open, false);
    assert.match(previewText(details), /1998:/);
    const continuation = previewFind(view, (n) => n.className === 'pdf-preview-continuation');
    assert.ok(continuation);
    assert.equal(continuation.open, false);
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        previewFind(continuation, (n) => n.tag === 'button').click();
        assert.ok(previewFind(view.replacement, (n) => n.className === 'pdf-recent-employment'));
        assert.deepEqual(
            visiblePreviewNodes(view.replacement)
                .filter((n) => n.className === 'amount')
                .map((n) => n.textContent),
            visible.filter((n) => n.className === 'amount').map((n) => n.textContent),
        );
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
    assert.deepEqual(r, before);
    assert.equal(estimatePdfComparison(r).status, 'unavailable');
    assert.ok(!previewFind(await renderResultFirst(r), (n) => n.className === 'pdf-recent-employment'));
});
test('result-first upload withholds genuinely unsupported and structurally invalid PDFs', async () => {
    const { renderResultFirst, visiblePreviewNodes } = await import('./pdf-estimate-fixtures.mjs');
    for (const modify of [
        (l) => (l.earnings.at(-1).regular = null),
        (l) => l.issues.push({ page: 1, code: 'invalid-row' }),
    ]) {
        const l = missingWageHistory();
        modify(l);
        const view = await renderResultFirst(get(l)),
            visible = visiblePreviewNodes(view);
        assert.ok(visible.some((n) => n.className === 'pdf-blocked-heading'));
        assert.ok(!visible.some((n) => n.className === 'amount'));
        assert.ok(!previewFind(view, (n) => n.className === 'pdf-preview-continuation'));
    }
});

// Phase 389: exercise the exact public-facing continuation after consent.
test('accepted conditional preview shows a visible 2026 calculation action after the wage rows', async () => {
    const { renderResultFirst, visiblePreviewNodes } = await import('./pdf-estimate-fixtures.mjs');
    const r = get(mixed1998History()),
        view = await renderResultFirst(r);
    const continuation = previewFind(view, (n) => n.className === 'pdf-preview-continuation');
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        previewFind(continuation, (n) => n.tag === 'button').click();
        const panel = previewFind(view.replacement, (n) => n.className === 'pdf-recent-employment');
        const visible = visiblePreviewNodes(panel),
            action = visible.find(
                (n) => n.tag === 'button' && n.textContent === 'Újraszámítás a megadott bérekkel (2026)',
            );
        const row = previewFind(panel, (n) => n.className === 'pdf-recent-row'),
            inputs = row.children.filter((n) => n.tag === 'label').map((n) => n.children[0]);
        assert.ok(action);
        assert.ok(visible.indexOf(action) > visible.indexOf(row));
        assert.equal(action.disabled, false);
        inputs[2].value = '420000';
        inputs[2].oninput();
        action.click();
        const expected = estimateSupplementedPdf(
            r,
            [recentPeriod(inputs[0].value, inputs[1].value)],
            mixed1998Confirmation(r),
        );
        const result = previewFind(panel, (n) => n.className === 'pdf-recent-test');
        assert.equal(
            visiblePreviewNodes(result).find((n) => n.className === 'amount').textContent,
            `${new Intl.NumberFormat('hu-HU').format(expected.result.simplified.final)} Ft`,
        );
        inputs[2].oninput();
        assert.ok(!visiblePreviewNodes(result).some((n) => n.className === 'amount'));
        assert.equal(estimatePdfComparison(r).status, 'unavailable');
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

test('result-first planning keeps both actions visible, with 2026 first and the existing cutoff', async () => {
    const { renderResultFirst, visiblePreviewNodes } = await import('./pdf-estimate-fixtures.mjs');
    const view = await renderResultFirst(normal()),
        panel = previewFind(view, (n) => n.className === 'pdf-recent-employment');
    const testSection = previewFind(panel, (n) => n.className === 'pdf-recent-test'),
        forecast = previewFind(panel, (n) => n.className === 'pdf-retirement-forecast');
    const compare = previewFind(testSection, (n) => n.tag === 'button'),
        action = previewFind(forecast, (n) => n.tag === 'button');
    assert.equal(testSection.tag, 'section');
    assert.ok(panel.children.indexOf(testSection) < panel.children.indexOf(forecast));
    assert.equal(compare.className, 'primary');
    assert.ok(visiblePreviewNodes(panel).includes(compare));
    assert.ok(visiblePreviewNodes(panel).includes(action));
    const row = previewFind(panel, (n) => n.className === 'pdf-recent-row'),
        inputs = row.children.filter((n) => n.tag === 'label').map((n) => n.children[0]);
    assert.equal(compare.disabled, false);
    inputs[1].value = '2026-12';
    inputs[1].oninput();
    assert.equal(compare.disabled, true);
    assert.match(previewText(testSection), /csak 2026-11-ig/);
    assert.notEqual(action.disabled, true);
    inputs[2].value = '420000';
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        action.click();
        assert.match(previewText(forecast), /Egyszerűsített előrejelzés/);
        compare.click();
        assert.ok(!visiblePreviewNodes(testSection).some((n) => n.className === 'amount'));
        inputs[1].value = '2026-11';
        inputs[1].oninput();
        assert.equal(compare.disabled, false);
        assert.doesNotMatch(previewText(forecast), /Egyszerűsített előrejelzés/);
        compare.click();
        assert.ok(visiblePreviewNodes(testSection).some((n) => n.className === 'amount'));
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

// Phase 390: a wage plausibility warning is distinct from a missing contribution base.
test('part-time wage below hours-adjusted minimum remains a qualified pension scenario', async () => {
    const r = normal(),
        periods = [recentPeriod('2026-01', '2026-11', 150000, 4)];
    const { supplement: s, result, qualifications: q } = estimateSupplementedPdf(r, periods);
    assert.equal(s.addedServiceDays, 334);
    assert.equal(s.addedAmountDays, 156);
    assert.equal(s.annual[0].row.regular, 1650000);
    assert.equal(result.simplified.annual.at(-1).days, 334);
    assert.equal(q.partTimeBelowMinimumMonths.length, 11);
    assert.deepEqual(q.partTimeBelowMinimumMonths, s.partTimeBelowMinimumMonths);
    assert.ok(q.simplified.includes('conditional-assumptions'));
    const { forecastPdf2027 } = await import('../dist/pdf/simplified-estimate.js');
    const f = forecastPdf2027(r, periods, { start: '2027-01-01', growthTenths: 100, extraServiceDays: 0 });
    assert.deepEqual(f.qualifications.partTimeBelowMinimumMonths, q.partTimeBelowMinimumMonths);
    assert.equal(f.supplement.addedAmountDays, 156);
});
test('recent wage guards: monthly floor and full-time minimum remain blocking; warning boundaries are exact', () => {
    const r = careerThrough2024(),
        p = prepareSimplifiedPdf(r).input;
    for (const [year, floor, half] of [
        [2025, 87240, 145400],
        [2026, 96840, 161400],
    ]) {
        const month = `${year}-01`,
            prepare = (gross, hours = 4) =>
                prepareRecentEmployment(p, '2024-12-31', [recentPeriod(month, month, gross, hours)]);
        assert.throws(() => prepare(floor - 1), /minimális járulékalap/);
        assert.deepEqual(prepare(floor).partTimeBelowMinimumMonths, [month]);
        assert.deepEqual(prepare(half - 1).partTimeBelowMinimumMonths, [month]);
        assert.equal(prepare(half).partTimeBelowMinimumMonths, undefined);
        assert.throws(() => prepare(half, 8), /teljes munkaidős/);
        assert.equal(prepare(half * 2, 8).partTimeBelowMinimumMonths, undefined);
    }
    assert.throws(
        () => prepareRecentEmployment(p, '2024-12-31', [recentPeriod('2025-12', '2026-01', 90000, 1)]),
        /minimális járulékalap/,
    );
});
test('result-first later earnings displays the low part-time wage qualification for both calculation paths', async () => {
    const { renderResultFirst, visiblePreviewNodes } = await import('./pdf-estimate-fixtures.mjs');
    const view = await renderResultFirst(normal()),
        panel = previewFind(view, (n) => n.className === 'pdf-recent-employment');
    const row = previewFind(panel, (n) => n.className === 'pdf-recent-row'),
        inputs = row.children.filter((n) => n.tag === 'label').map((n) => n.children[0]);
    const section = previewFind(panel, (n) => n.className === 'pdf-recent-test'),
        forecast = previewFind(panel, (n) => n.className === 'pdf-retirement-forecast');
    const calc = previewFind(section, (n) => n.tag === 'button'),
        project = previewFind(forecast, (n) => n.tag === 'button');
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        inputs[2].value = '150000';
        inputs[3].value = '4';
        inputs[3].oninput();
        for (const [action, target] of [
            [calc, section],
            [project, forecast],
        ]) {
            action.click();
            assert.ok(visiblePreviewNodes(target).some((n) => n.className === 'amount'));
            assert.ok(
                visiblePreviewNodes(target).some((n) =>
                    n.textContent.includes('a munkaidővel arányos minimálbér alatt van'),
                ),
            );
        }
        inputs[2].value = '96839';
        inputs[2].oninput();
        calc.click();
        assert.ok(!visiblePreviewNodes(section).some((n) => n.className === 'amount'));
        assert.match(previewText(section), /minimális járulékalap/);
        assert.ok(!visiblePreviewNodes(forecast).some((n) => n.className === 'amount'));
        inputs[2].value = '161400';
        inputs[2].oninput();
        calc.click();
        assert.ok(visiblePreviewNodes(section).some((n) => n.className === 'amount'));
        assert.doesNotMatch(previewText(section), /a munkaidővel arányos minimálbér alatt van/);
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});
