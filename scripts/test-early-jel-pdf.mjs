// Optional PDF.js integration test for the generated --early-jel fixture only.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { positionRegistryPage } from '../dist/pdf/text-layer.js';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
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
    assert.equal(layout.insurance.length, 25);
    assert.equal(layout.earnings.length, 25);
    const start = '2026-12-01',
        review = reviewRegistry(layout, start);
    assert.equal(review.recognisedDays, 8766);
    assert.deepEqual(review.serviceIssues, []);
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    const historical = [
        { year: 1992, regular: 790000, days: 366 },
        { year: 1993, regular: 915000, days: 365 },
        { year: 1994, regular: 912500, days: 365 },
        { year: 1995, regular: 600000, days: 365 },
    ];
    for (const row of historical) {
        const entry = estimate.years.find((y) => y.year === row.year);
        assert.equal(entry.status, 'reported-base-baseline');
        assert.equal(entry.row.regular, row.regular);
        assert.equal(entry.row.days, row.days);
        assert.equal(entry.row.capAlreadyApplied, true);
        assert.ok(entry.trace.sources.every((s) => s.category === 'primary-company-member' && s.standardRate === null));
        assert.equal(review.years.find((y) => y.year === row.year).candidate, null);
        assert.equal(
            (entry.trace.earlyCeiling ?? entry.trace.ceiling).amount,
            row.year === 1995 ? 912500 : row.regular,
        );
    }
    assert.deepEqual(
        estimate.years.find((y) => y.year === 1992).trace.earlyCeiling.periods.map((p) => [p.amount, p.reportedBase]),
        [
            [40000, 40000],
            [750000, 750000],
        ],
    );
    const earnings = [
        ...historical.map((r) => ({ ...r, bonus: 0, exempt: 0, capAlreadyApplied: true })),
        ...Array.from({ length: 20 }, (_, i) => ({
            year: 2006 + i,
            regular: 3600000,
            bonus: 0,
            exempt: 0,
            days: (2006 + i) % 4 === 0 ? 366 : 365,
        })),
    ];
    const expected = calculatePension({
        start,
        earnings,
        historyConfirmed: true,
        serviceDays: 8766,
        amountServiceDays: 8766,
        pensionType: 'full',
        delayDays: 0,
    });
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(expected.days, 8766);
    assert.equal(expected.final, 356900);
    assert.equal(estimate.result.detailed.status, 'not-prepared');
    assert.ok(estimate.assumptions.includes('primary-jel-base'));
    console.log(`Synthetic JEL PDF: 50 records, 8766 days, automatic simplified pension ${expected.final} HUF. PASS`);
} catch {
    console.error('Synthetic JEL fixture failed. Use only the generated --early-jel PDF; no input records printed.');
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
