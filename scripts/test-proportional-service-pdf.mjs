// Optional PDF.js integration test for the generated --proportional-service fixture only.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { positionRegistryPage } from '../dist/pdf/text-layer.js';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { prepareSimplifiedPdf, estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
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
    assert.equal(layout.insurance.length, 20);
    assert.equal(layout.earnings.length, 20);
    const start = '2026-12-01',
        review = reviewRegistry(layout, start);
    assert.equal(review.recognisedDays, 7305);
    assert.deepEqual(review.serviceIssues, []);
    const prepared = prepareSimplifiedPdf(review);
    assert.equal(prepared.status, 'prepared');
    assert.equal(prepared.input.amountServiceDays, 7239);
    assert.equal(prepared.input.serviceDays, 7305);
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    const trace = estimate.years.find((y) => y.year === 2017).proportionalService;
    assert.deepEqual(trace, {
        gross: 1250000,
        minimumWageTotal: 1530000,
        months: 12,
        insuredDays: 365,
        amountDays: 299,
    });
    const earnings = Array.from({ length: 20 }, (_, i) => ({
        year: 2006 + i,
        regular: i === 11 ? 1250000 : 3600000,
        bonus: 0,
        exempt: 0,
        days: (2006 + i) % 4 === 0 ? 366 : 365,
    }));
    const common = { start, earnings, historyConfirmed: true, serviceDays: 7305, pensionType: 'full', delayDays: 0 };
    const expected = calculatePension({ ...common, amountServiceDays: 7239 });
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(expected.days, 7305);
    assert.equal(expected.serviceYears, 19);
    assert.equal(expected.final, 257355);
    assert.equal(calculatePension({ ...common, amountServiceDays: 7305 }).final, 267445);
    assert.equal(estimate.result.detailed.status, 'not-prepared');
    assert.ok(estimate.assumptions.includes('assumed-proportional-service'));
    console.log(
        'Synthetic proportional-service PDF: 7305 entitlement and divisor days, 7239 amount days, pension 257355 HUF. PASS',
    );
} catch {
    console.error(
        'Synthetic proportional-service fixture failed. Use only the generated --proportional-service PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
