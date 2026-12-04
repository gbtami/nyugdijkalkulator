// Optional PDF.js integration test for the generated --early-sole-proprietor fixture only.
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
    assert.equal(layout.insurance.length, 24);
    assert.equal(layout.earnings.length, 24);
    const start = '2026-12-01',
        review = reviewRegistry(layout, start);
    assert.equal(review.recognisedDays, 8433);
    assert.deepEqual(review.serviceIssues, []);
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    const historical = [
        { year: 1992, regular: 480000, days: 306 },
        { year: 1993, regular: 900000, days: 365 },
        { year: 1995, regular: 225000, days: 91 },
        { year: 1996, regular: 900000, days: 366 },
    ];
    for (const row of historical) {
        const entry = estimate.years.find((y) => y.year === row.year);
        assert.equal(entry.status, 'reported-base-baseline');
        assert.equal(entry.row.regular, row.regular);
        assert.equal(entry.row.days, row.days);
        assert.equal(entry.row.capAlreadyApplied, true);
        assert.ok(entry.trace.sources.every((s) => s.category === 'self-employed' && s.standardRate === null));
        assert.equal(review.years.find((y) => y.year === row.year).candidate, null);
        assert.equal(entry.trace.earlyCeiling.amount, row.regular);
    }
    assert.deepEqual(
        estimate.years.find((y) => y.year === 1992).trace.earlyCeiling.periods.map((p) => [p.amount, p.reportedBase]),
        [[480000, 480000]],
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
        serviceDays: 8433,
        amountServiceDays: 8433,
        pensionType: 'full',
        delayDays: 0,
    });
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(expected.days, 8433);
    assert.equal(expected.final, 331760);
    // Explicit conditional refinements: compare the full annual calculation
    // against independently assembled rows and pin the contribution arithmetic.
    const detailed = estimate.result.detailed;
    assert.equal(detailed.status, 'calculated');
    const replacements = new Map([[1995, { assumedEarlyEntrepreneurBase: 225000 }]]);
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
    assert.equal(detailed.calculation.final, 331825);
    assert.equal(detailed.difference, 331825 - expected.final);
    for (const [year, net] of [[1995, 202500]])
        assert.equal(detailed.calculation.annual.find((a) => a.year === year).regularAfterContributions, net);
    assert.ok(estimate.assumptions.includes('historical-sole-proprietor-base'));
    assert.ok(!estimate.assumptions.includes('primary-jel-base'));
    console.log(
        `Synthetic early sole-proprietor PDF: 48 records, 8433 days, automatic simplified pension ${expected.final} HUF. PASS`,
    );
} catch {
    console.error(
        'Synthetic early sole-proprietor fixture failed. Use only the generated --early-sole-proprietor PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
