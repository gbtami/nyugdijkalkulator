// Optional PDF.js integration test for the generated --transition-bases fixture only.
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
    assert.equal(review.recognisedDays, 7305);
    assert.deepEqual(review.serviceIssues, []);
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    const entry = estimate.years.find((y) => y.year === 2020);
    assert.equal(entry.status, 'reported-base-baseline');
    assert.equal(entry.row.regular, 6000000);
    assert.equal(entry.row.days, 366);
    assert.deepEqual(
        entry.trace.sources.map((s) => [s.start, s.end, s.base, s.standardRate]),
        [
            ['2020-01-01', '2020-06-30', 2100000, 17],
            ['2020-07-01', '2020-12-31', 3900000, 18.5],
        ],
    );
    assert.ok(estimate.assumptions.includes('transition-reported-base'));
    const earnings = Array.from({ length: 20 }, (_, i) => ({
        year: 2006 + i,
        regular: i === 14 ? 6000000 : 3600000,
        bonus: 0,
        exempt: 0,
        days: (2006 + i) % 4 === 0 ? 366 : 365,
    }));
    const expected = calculatePension({
        start,
        earnings,
        historyConfirmed: true,
        serviceDays: 7305,
        amountServiceDays: 7305,
        pensionType: 'full',
        delayDays: 0,
    });
    assert.equal(expected.final, 279775);
    assert.deepEqual(estimate.result.simplified, expected);
    const d = estimate.result.detailed;
    assert.equal(d.status, 'calculated');
    assert.equal(d.calculation.days, 7305);
    assert.equal(d.years.find((y) => y.year === 2020).row.assumedMandateBase, 2100000);
    assert.equal(d.years.find((y) => y.year === 2020).row.assumedMandatePeriod, '2020-H1');
    const a = d.calculation.annual.find((a) => a.year === 2020);
    // Independently calculated split standard deductions and notional tax.
    assert.equal(a.regularAfterContributions, 2100000 * 0.83 + 3900000 * 0.815);
    assert.equal(a.tax, 738225);
    assert.equal(a.net, 4183275);
    assert.equal(expected.annual.find((a) => a.year === 2020).net, 4156500);
    assert.equal(d.calculation.final, 279860);
    assert.equal(d.difference, 85);
    assert.equal(d.difference, d.calculation.final - expected.final);
    console.log(
        `Synthetic 2020 transition PDF: 42 records, 7305 days, simplified ${expected.final} HUF, detailed ${d.calculation.final} HUF, difference ${d.difference} HUF. PASS`,
    );
} catch {
    console.error(
        'Synthetic 2020 transition fixture failed. Use only the generated --transition-bases PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
