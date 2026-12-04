// Optional PDF.js integration test for the generated --contribution-floor fixture only.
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
    assert.equal(review.recognisedDays, 6969);
    assert.deepEqual(review.serviceIssues, []);
    const prepared = prepareSimplifiedPdf(review);
    assert.equal(prepared.status, 'prepared');
    assert.equal(prepared.input.amountServiceDays, 6948);
    assert.equal(prepared.input.serviceDays, 6969);
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    const trace = estimate.years.find((y) => y.year === 2020).proportionalService;
    assert.deepEqual(trace, { gross: 48300, minimumWageTotal: 161000, months: 1, insuredDays: 30, amountDays: 9 });
    const entry = estimate.years.find((y) => y.year === 2020);
    assert.deepEqual(entry.contributionFloor, {
        month: '2020-09',
        reportedWage: 16100,
        floor: 48300,
        pensionBase: 48300,
        service: trace,
    });
    assert.equal(layout.earnings.find((e) => e.start === '2020-09-01').regular, 16100);
    const earnings = Array.from({ length: 20 }, (_, i) => ({
        year: 2006 + i,
        regular: i === 14 ? 48300 : 3600000,
        bonus: 0,
        exempt: 0,
        days: i === 14 ? 30 : (2006 + i) % 4 === 0 ? 366 : 365,
    }));
    const common = { start, earnings, historyConfirmed: true, serviceDays: 6969, pensionType: 'partial', delayDays: 0 };
    const expected = calculatePension({ ...common, amountServiceDays: 6948 });
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(expected.days, 6969);
    assert.equal(expected.serviceYears, 19);
    assert.equal(expected.final, 267025);
    assert.equal(
        calculatePension({
            ...common,
            earnings: earnings.map((r) => (r.year === 2020 ? { ...r, regular: 16100 } : r)),
            amountServiceDays: 6942,
        }).final,
        266955,
    );
    assert.equal(estimate.result.detailed.status, 'not-prepared');
    assert.ok(estimate.assumptions.includes('assumed-proportional-service'));
    assert.ok(estimate.assumptions.includes('assumed-contribution-floor'));
    assert.ok(estimate.assumptions.includes('unresolved-contribution-floor'));
    console.log(
        'Synthetic contribution-floor PDF: 6969 entitlement and divisor days, 6948 amount days, pension 267025 HUF. PASS',
    );
} catch {
    console.error(
        'Synthetic contribution-floor fixture failed. Use only the generated --contribution-floor PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
