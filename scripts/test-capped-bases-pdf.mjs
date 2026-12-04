// Optional PDF.js integration test for the generated --capped-bases fixture only.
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
    assert.equal(layout.insurance.length, 20);
    assert.equal(layout.earnings.length, 20);
    const start = '2026-12-01',
        review = reviewRegistry(layout, start);
    assert.equal(review.recognisedDays, 7305);
    assert.deepEqual(review.serviceIssues, []);
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    for (const [year, base, cap, daily, category, rate, standardRate] of [
        [2008, 7137000, 7137000, 19500, 'company-member', 17, 19.5],
        [2012, 4800000, 7942200, 21700, 'contractor', 18.5, 17],
    ]) {
        const entry = estimate.years.find((y) => y.year === year);
        assert.equal(entry.status, 'reported-base-baseline');
        assert.equal(entry.row.regular, base);
        assert.equal(entry.row.days, 366);
        assert.equal(entry.row.capAlreadyApplied, true);
        assert.equal(entry.trace.reportedBase, base);
        assert.equal(entry.trace.rate, rate);
        assert.deepEqual(entry.trace.ceiling, { dailyLimit: daily, days: 366, amount: cap });
        assert.equal(entry.trace.sources[0].category, category);
        assert.equal(entry.trace.sources[0].standardRate, standardRate);
        assert.equal(review.years.find((y) => y.year === year).candidate, null);
        const source = review.sourceRecords.earnings.find((r) => r.start.startsWith(String(year)));
        assert.equal(source.regular, null);
        assert.equal(source.contributionBase, base);
    }
    const earnings = Array.from({ length: 20 }, (_, i) => ({
        year: 2006 + i,
        regular: i === 2 ? 7137000 : i === 6 ? 4800000 : 3600000,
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
    assert.equal(expected.final, 292285);
    assert.deepEqual(estimate.result.simplified, expected);
    // Explicit conditional refinements: compare the full annual calculation
    // against independently assembled rows and pin the contribution arithmetic.
    const detailed = estimate.result.detailed;
    assert.equal(detailed.status, 'calculated');
    const replacements = new Map([
        [2008, { assumedHistoricalRegime: 'standard-entrepreneur' }],
        [2012, { assumedHistoricalRegime: 'standard-insured-mandate' }],
    ]);
    const refined = earnings.map((row) => ({
        ...row,
        ...([2008, 2012].includes(row.year) ? { capAlreadyApplied: true } : {}),
        ...replacements.get(row.year),
    }));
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
    assert.equal(detailed.calculation.final, 291825);
    assert.equal(detailed.difference, 291825 - expected.final);
    for (const [year, net] of [
        [2008, 5745285],
        [2012, 3984000],
    ])
        assert.equal(detailed.calculation.annual.find((a) => a.year === year).regularAfterContributions, net);
    assert.ok(estimate.assumptions.includes('capped-reported-base'));
    assert.ok(!estimate.assumptions.includes('historical-reported-base'));
    console.log(
        `Synthetic capped-base PDF: 40 records, 7305 days, automatic simplified pension ${expected.final} HUF. PASS`,
    );
} catch {
    console.error(
        'Synthetic capped-base fixture failed. Use only the generated --capped-bases PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
