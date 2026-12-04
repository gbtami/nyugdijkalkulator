import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PreviewElement, previewText } from './pdf-estimate-fixtures.mjs';

// Only the synthetic test matrices invoke this optional cross-build comparator.
// A separately compiled v0.2.0 checkout supplies the actual old implementation.
export async function releaseParity(baseline) {
    if (!baseline) return undefined;
    const root = resolve(baseline);
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    assert.equal(pkg.name, 'nyugdijkalkulator');
    assert.equal(pkg.version, '0.2.0');
    const load = (file) => import(pathToFileURL(join(root, file)).href);
    const old = {
        review: (await load('dist/pdf/annual-review.js')).reviewRegistry,
        estimates: await load('dist/pdf/simplified-estimate.js'),
        confirm: (await load('dist/pdf/preparation-contracts.js')).confirmPreparationAssumption,
        render: (await load('dist/pdf/review-ui.js')).renderPdfResult,
        observe: (await load('tests/pdf-proposal-discovery-audit-fixtures.mjs')).observeDiscovery,
    };
    const current = {
        review: (await import('../dist/pdf/annual-review.js')).reviewRegistry,
        estimates: await import('../dist/pdf/simplified-estimate.js'),
        confirm: (await import('../dist/pdf/preparation-contracts.js')).confirmPreparationAssumption,
        render: (await import('../dist/pdf/review-ui.js')).renderPdfResult,
    };
    const preview = (engine, review) => {
        const document = globalThis.document,
            window = globalThis.window;
        globalThis.document = { createElement: (tag) => new PreviewElement(tag) };
        globalThis.window = { confirm: () => true };
        try {
            const tree = engine.render(review);
            const structure = (node) => [
                node.tag,
                node.className,
                !!node.open,
                !!node.hidden,
                !!node.disabled,
                node.textContent,
                node.children.map(structure),
            ];
            return { text: previewText(tree), structure: structure(tree) };
        } finally {
            if (document === undefined) delete globalThis.document;
            else globalThis.document = document;
            if (window === undefined) delete globalThis.window;
            else globalThis.window = window;
        }
    };
    const compare = (layout, scopes = [], { start = '2026-12-01', ui = false } = {}) => {
        const a = old.review(structuredClone(layout), start),
            b = current.review(structuredClone(layout), start);
        assert.deepEqual(b, a, 'registry review parity');
        for (const selected of scopes.length ? [[], scopes] : [[]]) {
            // Confirm against each implementation's own review identity.
            const accept = (engine, review) => ({
                confirmations: selected.map((scope) => engine.confirm(review, scope)),
            });
            const oldAcceptance = accept(old, a),
                newAcceptance = accept(current, b);
            assert.deepEqual(
                current.estimates.prepareSimplifiedPdf(b, newAcceptance),
                old.estimates.prepareSimplifiedPdf(a, oldAcceptance),
                'full preparation parity',
            );
            assert.deepEqual(
                current.estimates.estimatePdfComparison(b, newAcceptance),
                old.estimates.estimatePdfComparison(a, oldAcceptance),
                'full result, qualifications and disclosure-order parity',
            );
        }
        if (ui) assert.deepEqual(preview(current, b), preview(old, a), 'result-first simulated DOM parity');
        return a;
    };
    return { compare, observe: old.observe };
}
