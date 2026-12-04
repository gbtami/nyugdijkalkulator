import assert from 'node:assert/strict';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { positionRegistryPage } from '../dist/pdf/text-layer.js';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import {
    estimatePdfComparison,
    estimateSimplifiedPdf,
    prepareSimplifiedPdf,
    estimateSupplementedPdf,
} from '../dist/pdf/simplified-estimate.js';
import { annualProposalInventory } from '../dist/pdf/preparation-proposals.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import { coverageAudit } from '../scripts/pdf-coverage-audit.mjs';
import { renderPreview } from './pdf-estimate-fixtures.mjs';
import {
    monetaryExtractionPdf,
    monetaryFields,
    printedFinancialCells,
    printedFinancialLines,
    observedFinancialLines,
} from './pdf-monetary-extraction-fixtures.mjs';

const flatten = (node) => [node, ...node.children.flatMap(flatten)];
const result = (estimate) =>
    estimate.status === 'calculated'
        ? {
              status: estimate.status,
              final: estimate.result.simplified.final,
              detailed: estimate.result.detailed.status,
          }
        : { status: estimate.status, blockers: estimate.blockers };
export async function observeMonetaryExtraction(fixture) {
    // Same local PDF.js positioning/geometry pipeline as the application, using
    // the existing Node legacy build convention. Never reads an authentic PDF.
    const task = pdfjs.getDocument({
        data: monetaryExtractionPdf(fixture),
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
        const pdf = await task.promise,
            pages = [];
        assert.equal(pdf.numPages, 3);
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            pages.push(await positionRegistryPage(page, i, pdfjs, (await page.getTextContent()).items));
            page.cleanup();
        }
        // Prove the missing fragment is present in PDF.js output, before layout
        // extraction. This compares the entire financial body to drawing intent.
        assert.deepEqual(
            observedFinancialLines(pages[2]),
            printedFinancialLines(fixture),
            'raw positioned financial tokens',
        );
        const layout = extractRegistryLayout(pages),
            review = reviewRegistry(layout, '2026-12-01');
        const before = structuredClone(review);
        assert.equal(layout.insurance.length, 20);
        assert.equal(layout.earnings.length, 20);
        assert.equal(review.recognisedDays, 7305);
        const cells = printedFinancialCells(fixture),
            differences = [];
        for (const [i, row] of layout.earnings.entries()) {
            assert.equal(row.serial, i + 1);
            assert.equal(row.start, `${2006 + i}-01-01`);
            for (const field of monetaryFields)
                if (row[field] !== cells[i][field])
                    differences.push({ year: 2006 + i, field, printed: cells[i][field], extracted: row[field] });
        }
        const simple = estimateSimplifiedPdf(review),
            comparison = estimatePdfComparison(review);
        const prep = prepareSimplifiedPdf(review);
        const confirmations = review.years.flatMap((entry) =>
            annualProposalInventory(review, entry)
                .all()
                .flatMap((p) => p.scopes.map((s) => confirmPreparationAssumption(review, s))),
        );
        const accepted = estimatePdfComparison(review, { confirmations });
        const coverage = coverageAudit(review);
        const view = await renderPreview(review),
            amounts = flatten(view)
                .filter((n) => n.className === 'amount')
                .map((n) => n.textContent);
        const acceptedView = await renderPreview(review, confirmations),
            acceptedAmounts = flatten(acceptedView)
                .filter((n) => n.className === 'amount')
                .map((n) => n.textContent);
        assert.deepEqual(review, before, 'no evidence mutation');
        assert.deepEqual(review.layoutIssues, layout.issues);
        if (layout.issues.length) {
            assert.ok(review.serviceIssues.includes('layout-issues'));
            assert.ok(review.years.every((y) => y.issues.includes('layout-issues')));
            assert.equal(prep.status, 'unavailable');
            for (const estimate of [simple, comparison, accepted]) {
                assert.equal(estimate.status, 'unavailable');
                assert.ok(estimate.blockers.includes('service-unavailable'));
                assert.ok(!('qualifications' in estimate), 'structural failure has no amount qualifications');
                for (const field of ['result', 'serviceDays', 'amountServiceDays']) assert.ok(!(field in estimate));
            }
            assert.equal(coverage.automatic.status, 'unavailable');
            assert.equal(coverage.allExistingScenarios.status, 'unavailable');
            assert.deepEqual(amounts, []);
            assert.deepEqual(acceptedAmounts, []);
            for (const root of [view, acceptedView])
                assert.ok(
                    !flatten(root).some((n) =>
                        ['pdf-result-qualifications', 'pdf-scenario-offer'].includes(n.className),
                    ),
                );
            // A genuine extraction fault cannot be repaired by consenting to
            // assumptions or adding otherwise valid later earnings.
            for (const acceptance of [{ confirmations: [] }, { confirmations }])
                assert.throws(
                    () =>
                        estimateSupplementedPdf(
                            review,
                            [{ from: '2026-01', to: '2026-11', monthlyGross: 420000, dailyHours: 8 }],
                            acceptance,
                        ),
                    RangeError,
                );
        }
        return {
            borderedRows: layout.borderedRows,
            columnRuledRows: layout.columnRuledRows,
            layoutIssues: layout.issues,
            serviceIssues: review.serviceIssues,
            differences,
            classification: layout.issues.length
                ? 'structural-blocker'
                : differences.length
                  ? 'unflagged-loss'
                  : 'complete',
            preparation: prep.status,
            simplified: result(simple),
            comparison: result(comparison),
            accepted: result(accepted),
            confirmationCount: confirmations.length,
            coverage: [coverage.automatic.status, coverage.allExistingScenarios.status],
            amounts,
            acceptedAmounts,
        };
    } finally {
        await task.destroy();
    }
}
