// Optional PDF.js integration test for the generated --daily-ceilings fixture only.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { positionRegistryPage } from '../dist/pdf/text-layer.js';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { estimateSimplifiedPdf } from '../dist/pdf/simplified-estimate.js';
import { calculatePension } from '../dist/pension.js';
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
    assert.equal(pdf.numPages, 7);
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        pages.push(await positionRegistryPage(page, i, pdfjs, (await page.getTextContent()).items));
        page.cleanup();
    }
    const layout = extractRegistryLayout(pages);
    assert.equal(layout.issues.length, 0);
    assert.equal(layout.insurance.length, 23);
    assert.equal(layout.earnings.length, 23);
    const start = '2026-12-01',
        review = reviewRegistry(layout, start);
    assert.equal(review.recognisedDays, 8220);
    assert.deepEqual(review.serviceIssues, []);
    const estimate = estimateSimplifiedPdf(review);
    assert.equal(estimate.status, 'calculated');
    for (const [year, regular, days] of [
        [1994, 912500, 365],
        [1996, 915000, 366],
        [1999, 934720, 184],
        [2012, 7942200, 366],
    ]) {
        const entry = estimate.years.find((y) => y.year === year);
        assert.equal(entry.status, 'daily-ceiling-baseline');
        assert.equal(entry.row.regular, regular);
        assert.equal(entry.row.days, days);
        assert.equal(entry.trace.ceiling, regular);
        assert.ok(entry.trace.reportedRegular > regular);
        assert.equal(review.years.find((y) => y.year === year).candidate, null);
    }
    assert.equal(estimate.years.find((y) => y.year === 2013).row.regular, 9000000);
    assert.equal(estimate.years.find((y) => y.year === 2013).status, 'reported');
    const earnings = [
        { year: 1994, regular: 912500, bonus: 0, exempt: 0, days: 365, capAlreadyApplied: true },
        { year: 1996, regular: 915000, bonus: 0, exempt: 0, days: 366, capAlreadyApplied: true },
        { year: 1999, regular: 934720, bonus: 0, exempt: 0, days: 184, capAlreadyApplied: true },
        ...Array.from({ length: 20 }, (_, i) => ({
            year: 2006 + i,
            regular: i === 6 ? 7942200 : i === 7 ? 9000000 : 3600000,
            bonus: 0,
            exempt: 0,
            days: (2006 + i) % 4 === 0 ? 366 : 365,
            ...(i === 6 ? { capAlreadyApplied: true } : {}),
        })),
    ];
    const expected = calculatePension({
        start,
        earnings,
        historyConfirmed: true,
        serviceDays: 8220,
        amountServiceDays: 8220,
        pensionType: 'full',
        delayDays: 0,
    });
    assert.equal(expected.final, 348045);
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(estimate.result.detailed.status, 'not-prepared');
    console.log(
        `Synthetic daily-ceiling PDF: 46 records, 8220 days, automatic simplified pension ${expected.final} HUF. PASS`,
    );
} catch {
    console.error(
        'Synthetic daily-ceiling fixture failed. Use only the generated --daily-ceilings PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
