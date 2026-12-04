// Optional integration test for the generated --concurrent fixture only.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { positionRegistryPage } from '../dist/pdf/text-layer.js';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { estimateSimplifiedPdf } from '../dist/pdf/simplified-estimate.js';
import { divisorDraft, planDivisorDraft } from '../dist/pdf/divisor-draft.js';
import { emptyRows } from '../dist/form-data.js';
let task;
try {
    assert.equal(process.argv.length, 3);
    const data = new Uint8Array(await readFile(process.argv[2]));
    assert.ok(data.length < 1024 * 1024);
    task = pdfjs.getDocument({
        data,
        verbosity: 0,
        disableFontFace: true,
        useSystemFonts: false,
        useWorkerFetch: false,
        useWasm: false,
        enableXfa: false,
        stopAtErrors: true,
    });
    const pdf = await task.promise;
    assert.equal(pdf.numPages, 3);
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        pages.push(await positionRegistryPage(page, i, pdfjs, (await page.getTextContent()).items));
        page.cleanup();
    }
    const layout = extractRegistryLayout(pages);
    assert.equal(layout.issues.length, 0);
    assert.equal(layout.insurance.length, 2);
    assert.equal(layout.earnings.length, 3);
    const start = '2026-12-01',
        review = reviewRegistry(layout, start);
    assert.equal(review.years.find((y) => y.year === 2019).candidate, null);
    const automatic = estimateSimplifiedPdf(review);
    assert.equal(automatic.status, 'unavailable');
    assert.ok(automatic.blockers.includes('unresolved-years'));
    assert.deepEqual(divisorDraft(review, 2019), { days: 360, insuredDays: 365, concurrentDays: 183, excludedDays: 5 });
    assert.equal(
        planDivisorDraft(
            review,
            start,
            emptyRows().find((r) => r.year === 2019),
        ).days,
        '360',
    );
    console.log(
        'Synthetic concurrent PDF: five source records, 360 unconfirmed divisor days; automatic baseline withheld. PASS',
    );
} catch {
    console.error(
        'Synthetic concurrent fixture failed. Use only the generated --concurrent PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
