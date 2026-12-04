// Optional PDF.js integration test for the generated --jenyi-career fixture only.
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
    assert.equal(pdf.numPages, 5);
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        pages.push(await positionRegistryPage(page, i, pdfjs, (await page.getTextContent()).items));
        page.cleanup();
    }
    const layout = extractRegistryLayout(pages);
    assert.equal(layout.issues.length, 0);
    assert.equal(layout.insurance.length, 21);
    assert.equal(layout.earnings.length, 21);
    const start = '2026-12-01',
        review = reviewRegistry(layout, start);
    assert.equal(review.recognisedDays, 7670);
    assert.deepEqual(review.serviceIssues, []);
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    const entry = estimate.years.find((y) => y.year === 1995);
    assert.equal(entry.status, 'jenyi-baseline');
    assert.equal(entry.row.regular, 600000);
    assert.equal(entry.row.bonus, 50000);
    assert.equal(entry.row.days, 365);
    assert.equal(entry.trace.ceiling, 912500);
    assert.equal(entry.trace.dailyLimit, 2500);
    assert.equal(layout.earnings.find((r) => r.start === '1995-01-01').category, 'mixed-insured');
    assert.equal(layout.insurance.find((r) => r.start === '1995-01-01').category, 'employee');
    assert.equal(entry.trace.sources[0].bonus, 50000);
    assert.equal(layout.earnings.find((r) => r.start === '1995-01-01').paidPensionContribution, 0);
    assert.equal(entry.trace.rate, 11.5);
    assert.equal(entry.row.capAlreadyApplied, true);
    assert.equal(review.years.find((y) => y.year === 1995).candidate, null);
    const earnings = [
        { year: 1995, regular: 600000, bonus: 50000, exempt: 0, days: 365, capAlreadyApplied: true },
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
        serviceDays: 7670,
        amountServiceDays: 7670,
        pensionType: 'full',
        delayDays: 0,
    });
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(expected.days, 7670);
    assert.equal(expected.final, 287475);
    assert.equal(estimate.result.detailed.status, 'not-prepared');
    assert.ok(estimate.assumptions.includes('jenyi-salary'));
    console.log(`Synthetic JENYI PDF: 42 records, 7670 days, automatic simplified pension ${expected.final} HUF. PASS`);
} catch {
    console.error(
        'Synthetic JENYI fixture failed. Use only the generated --jenyi-career PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
