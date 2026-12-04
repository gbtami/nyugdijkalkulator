// Optional PDF.js integration test for the generated --primary-jel fixture only.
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
    assert.equal(review.recognisedDays, 7671);
    assert.deepEqual(review.serviceIssues, []);
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    const entry = estimate.years.find((y) => y.year === 1996);
    assert.equal(entry.status, 'reported-base-baseline');
    assert.equal(entry.row.regular, 915000);
    assert.equal(entry.row.days, 366);
    assert.deepEqual(entry.trace.ceiling, { dailyLimit: 2500, days: 366, amount: 915000 });
    assert.equal(entry.trace.sources[0].category, 'primary-company-member');
    assert.equal(entry.trace.sources[0].standardRate, 10);
    assert.equal(entry.trace.rate, 11.5);
    assert.equal(entry.row.capAlreadyApplied, true);
    assert.equal(review.years.find((y) => y.year === 1996).candidate, null);
    const earnings = [
        { year: 1996, regular: 915000, bonus: 0, exempt: 0, days: 366, capAlreadyApplied: true },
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
        serviceDays: 7671,
        amountServiceDays: 7671,
        pensionType: 'full',
        delayDays: 0,
    });
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(expected.days, 7671);
    assert.equal(expected.final, 288010);
    // Explicit conditional refinements: compare the full annual calculation
    // against independently assembled rows and pin the contribution arithmetic.
    const detailed = estimate.result.detailed;
    assert.equal(detailed.status, 'calculated');
    const replacements = new Map([[1996, { assumedEarlyEntrepreneurBase: 915000 }]]);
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
    assert.equal(detailed.calculation.final, 288225);
    assert.equal(detailed.difference, 288225 - expected.final);
    for (const [year, net] of [[1996, 823500]])
        assert.equal(detailed.calculation.annual.find((a) => a.year === year).regularAfterContributions, net);
    assert.ok(estimate.assumptions.includes('primary-jel-base'));
    console.log(`Synthetic JEL PDF: 42 records, 7671 days, automatic simplified pension ${expected.final} HUF. PASS`);
} catch {
    console.error('Synthetic JEL fixture failed. Use only the generated --primary-jel PDF; no input records printed.');
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
