// Optional PDF.js integration test for the generated --capped-concurrent fixture only.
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
    assert.equal(review.insuranceDaySum, 7488);
    assert.deepEqual(review.concurrentService, { uniqueDays: 7305, overlapYears: [2012] });
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    assert.ok(estimate.assumptions.includes('unresolved-concurrent-proportional-service'));
    const entry = estimate.years.find((y) => y.year === 2012);
    assert.equal(entry.status, 'concurrent-baseline');
    assert.equal(entry.row.regular, 7942200);
    assert.equal(entry.row.days, 366);
    assert.deepEqual(entry.trace, {
        reportedRegular: 3600000,
        reportedBase: 4342200,
        mandateBase: 4342200,
        rate: 18.5,
        insuredDays: 366,
        concurrentDays: 183,
        excludedDays: 0,
        ceiling: { dailyLimit: 21700, days: 366, amount: 7942200 },
    });
    const earnings = Array.from({ length: 20 }, (_, i) => ({
        year: 2006 + i,
        regular: i === 6 ? 7942200 : 3600000,
        bonus: 0,
        exempt: 0,
        days: (2006 + i) % 4 === 0 ? 366 : 365,
        ...(i === 6 ? { capAlreadyApplied: true } : {}),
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
    assert.equal(expected.days, 7305);
    assert.equal(expected.final, 291215);
    // Explicit conditional refinements: compare the full annual calculation
    // against independently assembled rows and pin the contribution arithmetic.
    const detailed = estimate.result.detailed;
    assert.equal(detailed.status, 'calculated');
    const replacements = new Map([
        [2012, { assumedMandateBase: 4342200, assumedMandatePeriod: '2011-2012-concurrent-standard' }],
    ]);
    const refined = earnings.map((row) => ({ ...row, ...replacements.get(row.year) }));
    assert.deepEqual(
        detailed.years.filter((y) => y.status === 'estimated').map((y) => y.year),
        [...replacements.keys()],
    );
    for (const entry of detailed.years.filter((y) => y.status === 'estimated')) {
        assert.deepEqual(entry.row, {
            ...estimate.years.find((y) => y.year === entry.year).row,
            ...replacements.get(entry.year),
        });
        assert.match(entry.reason, /feltételez/i);
    }
    assert.deepEqual(
        detailed.calculation,
        calculatePension({
            start,
            earnings: refined,
            historyConfirmed: true,
            serviceDays: expected.days,
            amountServiceDays: expected.days,
            pensionType: 'full',
            delayDays: 0,
        }),
    );
    assert.equal(detailed.calculation.final, 291525);
    assert.equal(detailed.difference, 291525 - expected.final);
    for (const [year, net] of [[2012, 6538026]])
        assert.equal(detailed.calculation.annual.find((a) => a.year === year).regularAfterContributions, net);
    console.log(`Capped concurrent career: simplified ${expected.final} HUF; 7305 divisor days. PASS`);
} catch {
    console.error(
        'Synthetic capped-concurrent fixture failed. Use only the generated --capped-concurrent PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
