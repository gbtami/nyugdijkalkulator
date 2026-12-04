import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePension } from '../dist/pension.js';
import {
    estimatePdfComparison,
    estimateSimplifiedPdf,
    estimateSupplementedPdf,
    prepareSimplifiedPdf,
} from '../dist/pdf/simplified-estimate.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { inputs as officialInputs } from './official-inputs.mjs';
import {
    accepted,
    get,
    year,
    independentMixedCareer,
    historicalGyesCareer,
    missingWageHistory,
    resetComposedService,
    renderPreview,
    previewText,
} from './pdf-estimate-fixtures.mjs';

// Phase 341 cross-cutting engineering checkpoint. Independently invented
// histories, not an authentic record or a new statutory oracle.
function combinedHistory() {
    const layout = independentMixedCareer(2021);
    const missing = missingWageHistory().insurance.find((i) => i.start === '1994-04-15');
    layout.insurance.push({ ...missing, serial: 501 });
    const gyes = historicalGyesCareer();
    for (const [i, row] of gyes.insurance.filter((r) => r.start.startsWith('2000')).entries())
        layout.insurance.push({ ...row, serial: 502 + i });
    for (const [i, row] of gyes.earnings.filter((r) => r.start.startsWith('2000')).entries())
        layout.earnings.push({ ...row, serial: 502 + i });
    layout.serviceStatements[0].start = '1994-04-15';
    resetComposedService(layout);
    return layout;
}
const flags = ['conditional-assumptions', 'known-earnings-only', 'deferred-favourable-calculation'];
const flatten = (n) => [n, ...n.children.flatMap(flatten)];

test('phase 341 conditional reductions, service-only periods and result qualifications coexist', async () => {
    const r = get(combinedHistory()),
        before = structuredClone(r);
    const scopes = [
        [1994, 'missing'],
        [1995, 'missing'],
        [2021, 'mixed'],
    ].flatMap(([y, kind]) => {
        const proposal = annualProposalInventory(r, year(r, y)).get(kind);
        assert.ok(proposal);
        return proposal.scopes;
    });
    const a = accepted(r, ...scopes);
    const p = prepareSimplifiedPdf(r, a);
    assert.equal(p.status, 'prepared');
    // 7184 recognised and 7170 amount-days in the review counterexample,
    // plus 302 missing-earnings service days and the complete 2000 leap year.
    assert.equal(p.input.serviceDays, 7852);
    assert.equal(p.input.amountServiceDays, 7838);
    assert.ok(p.input.earnings.every((row) => ![1994, 1995].includes(row.year)));
    const result = calculatePension(p.input);
    assert.ok(result.actualDays < 7852);
    assert.equal(result.days, result.actualDays);
    for (const fn of [estimateSimplifiedPdf, estimatePdfComparison]) {
        const e = fn(r, a);
        assert.equal(e.status, 'calculated');
        assert.equal(e.serviceDays, 7852);
        assert.equal(e.amountServiceDays, 7838);
        assert.deepEqual(e.result.simplified, result);
        assert.deepEqual(e.qualifications.missingEarningsYears, [1994, 1995]);
        assert.deepEqual(e.qualifications.benefitYears, [2000]);
        assert.deepEqual(e.qualifications.simplified, flags);
        assert.equal(e.qualifications.uncoveredAfterStatementDays, 334);
        const incomplete = fn(r, accepted(r, ...scopes.filter((s) => s.year !== 1995)));
        assert.equal(incomplete.status, 'unavailable');
        assert.ok(!('qualifications' in incomplete));
    }
    const e = estimatePdfComparison(r, a);
    assert.deepEqual(e.qualifications.detailed, flags);
    const view = await renderPreview(r, a.confirmations),
        nodes = flatten(view);
    assert.ok(nodes.some((n) => n.textContent === 'A nyugdíj összegéhez számított szolgálati idő: 21 év 173 nap.'));
    const panels = nodes.filter((n) => n.className === 'pdf-result-qualifications');
    assert.equal(panels.length, 2);
    for (const panel of panels) {
        const text = previewText(panel);
        assert.match(text, /Hiányos kereseti adatok \(1994, 1995\)/);
        assert.match(text, /Kedvezőbb ellátásszámítás ebben a változatban nem történt \(2000\)/);
        assert.match(text, /334 nap nincs lefedve/);
        assert.doesNotMatch(text, /Becslés a támogatott szabályok/);
    }
    const s = estimateSupplementedPdf(r, [{ from: '2026-02', to: '2026-04', monthlyGross: 420000, dailyHours: 8 }], a);
    assert.equal(s.supplement.input.serviceDays, 7941);
    assert.equal(s.supplement.input.amountServiceDays, 7927);
    assert.deepEqual(s.qualifications, {
        ...e.qualifications,
        history: 'reported-history-with-supplement',
        uncoveredAfterStatementDays: 245,
    });
    assert.deepEqual(estimatePdfComparison(r, a), e);
    assert.deepEqual(r, before);
});

test('phase 341 ordinary publication checkpoints remain unchanged after P0 engineering fixes', () => {
    // Expected finals and divisor/valorised totals are also stated in the
    // independent review; this reruns the existing published-input fixtures,
    // not a fresh transcription from the publication or new legal validation.
    const expected = [
        [13325, 322603949, 655055],
        [4481, 90006885, 346525],
        [4481, 89868912, 346065],
    ];
    for (const [i, input] of officialInputs.entries()) {
        const r = calculatePension(input);
        assert.deepEqual([r.days, r.total, r.final], expected[i]);
        assert.ok(r.actualDays <= input.serviceDays);
        if (i > 0) assert.equal(r.actualDays, 4443);
    }
});
