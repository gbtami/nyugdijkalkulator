import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { monetaryExtractionCases, monetaryFields } from './pdf-monetary-extraction-fixtures.mjs';
import { observeMonetaryExtraction } from './pdf-monetary-extraction-audit-observer.mjs';

// Preserve the frozen pre-fix observations as independent evidence. Clean
// controls and existing structural blockers retain exact parity; the formerly
// unflagged losses must now be blocked throughout the pipeline.
const observations = JSON.parse(
    readFileSync(new URL('./fixtures/phase-336-monetary-extraction-observations.json', import.meta.url), 'utf8'),
);
for (const fixture of monetaryExtractionCases)
    test(`phase 337 monetary ownership: ${fixture.name}`, async () => {
        const before = observations[fixture.name];
        const after = await observeMonetaryExtraction(fixture);
        if (before.classification !== 'unflagged-loss') {
            assert.deepEqual(after, before);
            return;
        }
        assert.equal(after.classification, 'structural-blocker');
        assert.deepEqual(after.layoutIssues, [{ page: 3, code: 'unanchored-cell' }]);
        // This phase does not guess values or attempt to recover displaced cells.
        assert.deepEqual(after.differences, before.differences);
        assert.equal(after.preparation, 'unavailable');
        assert.equal(after.simplified.status, 'unavailable');
        assert.equal(after.comparison.status, 'unavailable');
        assert.equal(after.accepted.status, 'unavailable');
        assert.deepEqual(after.coverage, ['unavailable', 'unavailable']);
        assert.deepEqual(after.amounts, []);
        assert.deepEqual(after.acceptedAmounts, []);
    });
test('phase 336 audit classification and financial column coverage', () => {
    assert.deepEqual(
        Object.keys(observations),
        monetaryExtractionCases.map((f) => f.name),
    );
    const all = Object.values(observations);
    assert.equal(all.length, 38);
    assert.equal(all.filter((o) => o.classification === 'complete').length, 17);
    assert.equal(all.filter((o) => o.classification === 'unflagged-loss').length, 15);
    assert.equal(all.filter((o) => o.classification === 'structural-blocker').length, 6);
    assert.equal(
        all.filter((o) => o.classification === 'unflagged-loss' && o.comparison.status === 'calculated').length,
        14,
    );
    assert.deepEqual(
        [...new Set(all.flatMap((o) => o.differences.map((d) => d.field)))].sort(),
        [...monetaryFields].sort(),
    );
});
test('phase 336 independently reproduces the legal review counterexample and partial fragment loss', () => {
    const aligned = observations['unruled-aligned'],
        shifted = observations['unruled-plus-5'],
        split = observations['unruled-split-shifted'];
    assert.equal(aligned.simplified.final, 275100);
    assert.equal(shifted.simplified.final, 274490);
    assert.equal(aligned.simplified.final - shifted.simplified.final, 610);
    assert.deepEqual(shifted.differences, [{ year: 2025, field: 'bonus', printed: 500000, extracted: null }]);
    assert.deepEqual(split.differences, [{ year: 2025, field: 'bonus', printed: 500000, extracted: 500 }]);
    assert.deepEqual(shifted.layoutIssues, []);
    assert.deepEqual(split.layoutIssues, []);
    assert.equal(observations['ruled-shifted'].comparison.status, 'unavailable');
    assert.equal(observations['ruled-split-shifted'].comparison.status, 'unavailable');
});

// A numeric group can start with punctuation, and a detached sign contains
// no digit at all. These are additional independent PDF fixtures, not a
// rewrite of the Phase 336 printed-data or observed-data oracles.
for (const { name, value, parts } of [
    {
        name: 'detached thousands separator',
        value: 500000,
        parts: [
            { text: '500', dx: -9, dy: 0 },
            { text: '.000', dx: 9, dy: 5 },
        ],
    },
    {
        name: 'detached negative sign',
        value: -500000,
        parts: [
            { text: '-', dx: -16, dy: 5 },
            { text: '500000', dx: 0, dy: 0 },
        ],
    },
])
    test(`phase 337 blocks ${name} in an unruled financial cell`, async () => {
        const after = await observeMonetaryExtraction({
            name,
            grid: 'none',
            extra: [{ field: 'bonus', row: 19, value, parts }],
        });
        assert.deepEqual(after.layoutIssues, [{ page: 3, code: 'unanchored-cell' }]);
        assert.equal(after.classification, 'structural-blocker');
        assert.equal(after.comparison.status, 'unavailable');
        assert.deepEqual(after.amounts, []);
    });

// December review F1: one PDF text drawing containing a grouped amount
// crosses an inferred financial column boundary. Unlike a missing token,
// every digit has a row owner. Validate the real PDF.js positioned run and
// end-to-end blocked calculation; do not rely on the token-centre oracle.
test('phase 385 rejects a grouped amount divided across inferred monetary columns', async () => {
    const { monetaryExtractionPdf } = await import('./pdf-monetary-extraction-fixtures.mjs');
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const { positionRegistryPage } = await import('../dist/pdf/text-layer.js');
    const { extractRegistryLayout } = await import('../dist/pdf/registry-layout.js');
    const { reviewRegistry } = await import('../dist/pdf/annual-review.js');
    const { estimatePdfComparison } = await import('../dist/pdf/simplified-estimate.js');
    const { renderPreview } = await import('./pdf-estimate-fixtures.mjs');
    const flatten = (n) => [n, ...n.children.flatMap(flatten)];
    for (const dx of [0, 6, 8, 10, 12, 14, 16, 18]) {
        const task = pdfjs.getDocument({
            data: monetaryExtractionPdf({
                grid: 'none',
                extra: [{ field: 'regular', row: 19, value: 3600000, parts: [{ text: '3 600 000', dx, dy: 0 }] }],
            }),
            verbosity: 0,
            disableFontFace: true,
            useSystemFonts: false,
            useWorkerFetch: false,
            useWasm: false,
            enableXfa: false,
            stopAtErrors: true,
            isOffscreenCanvasSupported: false,
            isImageDecoderSupported: false,
        });
        try {
            const doc = await task.promise,
                pages = [];
            for (let i = 1; i <= doc.numPages; i++) {
                const page = await doc.getPage(i);
                pages.push(await positionRegistryPage(page, i, pdfjs, (await page.getTextContent()).items));
                page.cleanup();
            }
            assert.ok(pages[2].runs.some((r) => r.text === '3 600 000'));
            const layout = extractRegistryLayout(pages),
                review = reviewRegistry(layout, '2026-12-01');
            const result = estimatePdfComparison(review),
                view = await renderPreview(review);
            if (dx <= 8) {
                assert.deepEqual(layout.issues, []);
                assert.equal(layout.earnings.at(-1).regular, 3600000);
                assert.equal(result.status, 'calculated');
                assert.equal(result.result.simplified.final, 274490);
            } else {
                assert.ok(layout.issues.some((i) => i.code === 'column-boundary'));
                assert.equal(result.status, 'unavailable');
                assert.ok(!flatten(view).some((n) => n.className === 'amount'));
            }
        } finally {
            await task.destroy();
        }
    }
});
