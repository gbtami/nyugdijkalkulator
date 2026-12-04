// Optional PDF.js integration test for the generated --short-amount-service fixture only.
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
    assert.equal(prepared.input.serviceDays, 7305);
    assert.equal(prepared.input.amountServiceDays, 5301);
    assert.equal(prepared.input.pensionType, 'full');
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    const halfWages = {
        2014: 609000,
        2015: 630000,
        2016: 666000,
        2017: 765000,
        2018: 828000,
        2019: 894000,
        2021: 1001200,
        2022: 1200000,
        2023: 1409400,
        2024: 1600800,
        2025: 1744800,
    };
    assert.deepEqual(
        estimate.years
            .filter((y) => y.proportionalService)
            .map((y) => [y.year, y.proportionalService.gross, y.proportionalService.amountDays]),
        Object.entries(halfWages).map(([year, gross]) => [Number(year), gross, 183]),
    );
    const earnings = Array.from({ length: 20 }, (_, i) => ({
        year: 2006 + i,
        regular: halfWages[2006 + i] ?? 3600000,
        bonus: 0,
        exempt: 0,
        days: (2006 + i) % 4 === 0 ? 366 : 365,
    }));
    const common = { start, earnings, historyConfirmed: true, serviceDays: 7305, pensionType: 'full', delayDays: 0 };
    const expected = calculatePension({ ...common, amountServiceDays: 5301 });
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(expected.days, 7305);
    assert.equal(expected.serviceYears, 14);
    assert.equal(expected.percent, 41);
    assert.equal(expected.final, 154885);
    assert.equal(expected.minimumEligible, false);
    assert.equal(estimate.result.detailed.status, 'not-prepared');
    assert.ok(estimate.assumptions.includes('assumed-proportional-service'));
    console.log(
        'Synthetic short-amount-service PDF: 7305 entitlement and divisor days, 5301 amount days, pension 154885 HUF. PASS',
    );
} catch {
    console.error(
        'Synthetic short-amount-service fixture failed. Use only the generated --short-amount-service PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
