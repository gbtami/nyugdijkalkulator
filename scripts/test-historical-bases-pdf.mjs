// Optional PDF.js integration test for the generated --historical-bases fixture only.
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
    for (const [year, base, days, category] of [
        [2013, 4800000, 365, 'company-member'],
        [2019, 6000000, 365, 'contractor'],
    ]) {
        const entry = estimate.years.find((y) => y.year === year);
        assert.equal(entry.status, 'reported-base-baseline');
        assert.equal(entry.row.regular, base);
        assert.equal(entry.row.days, days);
        assert.equal(entry.trace.reportedBase, base);
        assert.equal(entry.trace.rate, 18.5);
        assert.equal(entry.trace.sources[0].category, category);
        assert.equal(entry.trace.sources[0].standardRate, category === 'contractor' ? 17 : 18.5);
        assert.equal(review.years.find((y) => y.year === year).candidate, null);
        const source = review.sourceRecords.earnings.find((r) => r.start.startsWith(String(year)));
        assert.equal(source.regular, null);
        assert.equal(source.contributionBase, base);
    }
    const earnings = Array.from({ length: 20 }, (_, i) => ({
        year: 2006 + i,
        regular: i === 7 ? 4800000 : i === 13 ? 6000000 : 3600000,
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
    assert.equal(expected.final, 284935);
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(estimate.result.detailed.status, 'calculated');
    assert.ok(estimate.assumptions.includes('historical-reported-base'));
    assert.ok(!estimate.assumptions.includes('standard-reported-base'));
    // Independent synthetic reviewed-regime input: the invented fixture has
    // known payment years and no special rules. The production preparation must
    // not manufacture these confirmations merely from a PDF label.
    const detailedInput = {
        start,
        earnings: earnings.map((row) =>
            row.year === 2019
                ? {
                      ...row,
                      regular: 0,
                      capAlreadyApplied: true,
                      ordinaryInsuredIncome: {
                          kind: 'standard-insured-mandate',
                          gross: 6000000,
                          paymentFrom: '2019-01-01',
                          paymentTo: '2019-12-31',
                          regimeConfirmed: true,
                      },
                  }
                : row,
        ),
        historyConfirmed: true,
        serviceDays: 7305,
        amountServiceDays: 7305,
        pensionType: 'full',
        delayDays: 0,
    };
    const expectedDetailed = calculatePension(detailedInput),
        d = estimate.result.detailed;
    assert.equal(d.calculation.final, expectedDetailed.final);
    assert.equal(d.calculation.total, expectedDetailed.total);
    assert.equal(d.calculation.days, expectedDetailed.days);
    assert.equal(d.difference, expectedDetailed.final - expected.final);
    assert.equal(d.years.find((y) => y.year === 2019).status, 'estimated');
    assert.equal(d.calculation.annual.find((a) => a.year === 2019).net, 4233000);
    console.log(`Detailed test amount ${d.calculation.final} HUF, difference ${d.difference} HUF. PASS`);
    console.log(
        `Synthetic historical-base PDF: 40 records, 7305 days, automatic simplified pension ${expected.final} HUF. PASS`,
    );
} catch {
    console.error(
        'Synthetic historical-base fixture failed. Use only the generated --historical-bases PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
