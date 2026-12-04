import test from 'node:test';
import assert from 'node:assert/strict';
import {
    prepareSimplifiedPdf,
    estimateSimplifiedPdf,
    estimatePdfComparison,
    calculatePreparedOrdinaryPdf,
} from '../dist/pdf/simplified-estimate.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { renderBaseline } from '../dist/pdf/review-ui.js';
import {
    accepted,
    career,
    get,
    gyesCareer,
    historicalGyesCareer,
    independentMixedCareer,
    insurance,
    previewFind,
    PreviewElement,
    renderPreview,
    resetComposedService,
    wage,
    year,
} from './pdf-estimate-fixtures.mjs';

// Independently stipulated day totals, not a reconstruction of annual traces.
const amountLabel = 'A nyugdíj összegéhez számított szolgálati idő:';
const reductionLabel = 'Feltételezett arányos szolgálatiidő-csökkentés:';
function assertService(estimate, serviceDays, amountServiceDays) {
    assert.equal(estimate.status, 'calculated');
    assert.equal(estimate.serviceDays, serviceDays);
    assert.equal(estimate.amountServiceDays, amountServiceDays);
    assert.equal(estimate.result.simplified.serviceYears, Math.floor(amountServiceDays / 365));
    const detail = estimate.result.detailed;
    if (detail.status === 'calculated' || detail.status === 'conditional-calculated')
        assert.equal(detail.calculation.serviceYears, Math.floor(amountServiceDays / 365));
}
function assertDisplay(view, serviceDays, amountServiceDays) {
    assert.equal(
        previewFind(view, (n) => n.textContent.startsWith(amountLabel))?.textContent,
        `${amountLabel} ${Math.floor(amountServiceDays / 365)} év ${amountServiceDays % 365} nap.`,
    );
    assert.equal(
        previewFind(view, (n) => n.textContent.startsWith(reductionLabel))?.textContent,
        `${reductionLabel} ${new Intl.NumberFormat('hu-HU').format(serviceDays - amountServiceDays)} nap.`,
    );
}
function mixedReview(extra = 0, ordinaryReduction = false) {
    const l = independentMixedCareer(2021);
    if (extra) {
        const w = wage(2026, { serial: 101, end: new Date(Date.UTC(2026, 0, extra)).toISOString().slice(0, 10) });
        l.earnings.push(w);
        l.insurance.push(insurance(w));
        l.serviceStatements[0].end = w.end;
        resetComposedService(l);
    }
    if (ordinaryReduction) l.earnings.find((e) => e.start === '2006-01-01').regular = 375000;
    const r = get(l),
        proposal = annualProposalInventory(r, year(r, 2021)).get('mixed');
    assert.ok(proposal);
    return { r, a: accepted(r, ...proposal.scopes) };
}

for (const [name, extra, ordinaryReduction, unscaled, scaled, percent, minimum] of [
    ['Codex counterexample', 0, false, 7184, 7170, 51, false],
    ['one day below 20 amount-years', 129, false, 7313, 7299, 51, false],
    ['exactly 20 amount-years', 130, false, 7314, 7300, 53, true],
    ['mixed and ordinary reductions in different years', 0, true, 7184, 6988, 51, false],
])
    test(`phase 338 ${name}: exact result and rendered service totals`, async () => {
        const { r, a } = mixedReview(extra, ordinaryReduction),
            before = structuredClone(r);
        const p = prepareSimplifiedPdf(r, a);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, unscaled);
        assert.equal(p.input.amountServiceDays, scaled);
        for (const estimate of [estimateSimplifiedPdf(r, a), estimatePdfComparison(r, a)]) {
            assertService(estimate, unscaled, scaled);
            assert.equal(estimate.result.simplified.percent, percent);
            assert.equal(estimate.result.simplified.minimumEligible, minimum);
            if (estimate.result.detailed.status === 'conditional-calculated') {
                assert.equal(estimate.result.detailed.calculation.percent, percent);
                assert.equal(estimate.result.detailed.calculation.minimumEligible, minimum);
            }
        }
        const view = await renderPreview(r, a.confirmations);
        assertDisplay(view, unscaled, scaled);
        assert.deepEqual(r, before);
    });

test('phase 338 individual confirmation and reset never display stale amount-service', () => {
    const { r } = mixedReview();
    const previous = globalThis.document;
    globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
    try {
        const initial = renderBaseline(r);
        assert.ok(!previewFind(initial, (n) => n.textContent.startsWith(amountLabel)));
        const action = previewFind(
            initial,
            (n) => n.tag === 'button' && n.textContent === '2021: vegyes keresetek feltételes számítása',
        );
        assert.ok(action);
        action.click();
        const confirmed = initial.replacement;
        assert.ok(confirmed);
        assertDisplay(confirmed, 7184, 7170);
        const reset = previewFind(
            confirmed,
            (n) => n.tag === 'button' && n.textContent === 'Vissza az automatikus tesztszámításhoz',
        );
        assert.ok(reset);
        reset.click();
        assert.ok(confirmed.replacement);
        assert.ok(!previewFind(confirmed.replacement, (n) => n.textContent.startsWith(amountLabel)));
        const blocked = estimatePdfComparison(r);
        assert.equal(blocked.status, 'unavailable');
        assert.ok(!('serviceDays' in blocked));
        assert.ok(!('amountServiceDays' in blocked));
    } finally {
        if (previous === undefined) delete globalThis.document;
        else globalThis.document = previous;
    }
});

for (const [name, make, service, amount, detail] of [
    ['ordinary', career, 7305, 7305, 'not-prepared'],
    [
        'ordinary proportional',
        () => {
            const l = career();
            l.earnings[0].regular = 375000;
            return l;
        },
        7305,
        7123,
        'not-prepared',
    ],
    ['favourable benefit', gyesCareer, 7305, 7305, 'favourable-calculated'],
    ['deferred historical benefit', historicalGyesCareer, 7671, 7671, 'favourable-unavailable'],
])
    test(`phase 338 ${name} retains exact service on all successful branches`, async () => {
        const r = get(make()),
            p = prepareSimplifiedPdf(r);
        assert.equal(p.status, 'prepared');
        assert.equal(p.input.serviceDays, service);
        assert.equal(p.input.amountServiceDays, amount);
        assertService(estimateSimplifiedPdf(r), service, amount);
        const e = estimatePdfComparison(r);
        assertService(e, service, amount);
        assert.equal(e.result.detailed.status, detail);
        assertDisplay(await renderPreview(r), service, amount);
    });

test('phase 338 failed detailed refinement returns baseline service; failed baseline does not', () => {
    const { r, a } = mixedReview(),
        p = prepareSimplifiedPdf(r, a);
    assert.equal(p.status, 'prepared');
    const baseline = estimateSimplifiedPdf(r, a),
        fallback = calculatePreparedOrdinaryPdf(p, []);
    assertService(fallback, 7184, 7170);
    assert.equal(fallback.result.detailed.status, 'unavailable');
    assert.deepEqual(fallback.result.simplified, baseline.result.simplified);
    const failed = calculatePreparedOrdinaryPdf({ ...p, input: { ...p.input, amountServiceDays: 0 } });
    assert.equal(failed.status, 'unavailable');
    assert.deepEqual(failed.blockers, ['engine-rejected']);
    assert.ok(!('serviceDays' in failed));
    assert.ok(!('amountServiceDays' in failed));
});
