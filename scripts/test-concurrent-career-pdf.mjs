// Optional PDF.js integration test for the generated --concurrent-career fixture only.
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
    assert.equal(layout.earnings.length, 22);
    const start = '2026-12-01',
        review = reviewRegistry(layout, start);
    assert.equal(review.recognisedDays, 7305);
    assert.equal(review.insuranceDaySum, 7488);
    assert.deepEqual(review.concurrentService, { uniqueDays: 7305, overlapYears: [2019] });
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    assert.ok(estimate.assumptions.includes('unresolved-concurrent-proportional-service'));
    const entry = estimate.years.find((y) => y.year === 2019);
    assert.equal(entry.status, 'concurrent-baseline');
    assert.equal(entry.row.regular, 6000000);
    assert.equal(entry.row.days, 360);
    assert.deepEqual(entry.trace, {
        reportedRegular: 3600000,
        reportedBase: 2400000,
        mandateBase: 2400000,
        rate: 18.5,
        insuredDays: 365,
        concurrentDays: 183,
        excludedDays: 5,
    });
    const earnings = Array.from({ length: 20 }, (_, i) => ({
        year: 2006 + i,
        regular: i === 13 ? 6000000 : 3600000,
        bonus: 0,
        exempt: 0,
        days: i === 13 ? 360 : (2006 + i) % 4 === 0 ? 366 : 365,
    }));
    const input = {
        start,
        earnings,
        historyConfirmed: true,
        serviceDays: 7305,
        amountServiceDays: 7305,
        pensionType: 'full',
        delayDays: 0,
    };
    const expected = calculatePension(input);
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(expected.days, 7300);
    assert.equal(expected.final, 280455);
    const d = estimate.result.detailed;
    assert.equal(d.status, 'calculated');
    const independentlyReviewed = calculatePension({
        ...input,
        earnings: earnings.map((row) =>
            row.year === 2019
                ? {
                      ...row,
                      regular: 3600000,
                      capAlreadyApplied: true,
                      ordinaryInsuredIncome: {
                          kind: 'standard-insured-mandate',
                          gross: 2400000,
                          paymentFrom: '2019-04-01',
                          paymentTo: '2019-09-30',
                          regimeConfirmed: true,
                      },
                  }
                : row,
        ),
    });
    assert.equal(d.calculation.final, independentlyReviewed.final);
    assert.equal(d.calculation.total, independentlyReviewed.total);
    assert.equal(d.calculation.days, 7300);
    assert.equal(d.difference, independentlyReviewed.final - expected.final);
    assert.equal(d.calculation.final, 280560);
    assert.equal(d.difference, 105);
    console.log(
        `Concurrent career: simplified ${expected.final} HUF, detailed ${d.calculation.final} HUF, difference ${d.difference} HUF; 7300 divisor days. PASS`,
    );
} catch {
    console.error(
        'Synthetic concurrent-career fixture failed. Use only the generated --concurrent-career PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
