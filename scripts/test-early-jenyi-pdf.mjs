// Optional PDF.js integration test for the generated --early-jenyi fixture only.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { positionRegistryPage } from '../dist/pdf/text-layer.js';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { estimateSimplifiedPdf } from '../dist/pdf/simplified-estimate.js';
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
    assert.equal(layout.insurance.length, 23);
    assert.equal(layout.earnings.length, 23);
    const start = '2026-12-01',
        review = reviewRegistry(layout, start);
    assert.equal(review.recognisedDays, 8036);
    assert.deepEqual(review.serviceIssues, []);
    const estimate = estimateSimplifiedPdf(review);
    assert.equal(estimate.status, 'calculated');
    const a = estimate.years.find((y) => y.year === 1992),
        b = estimate.years.find((y) => y.year === 1993);
    assert.equal(a.status, 'jenyi-baseline');
    assert.equal(b.status, 'jenyi-baseline');
    assert.equal(a.trace.ceiling, 750000);
    assert.equal(b.trace.ceiling, 915000);
    assert.equal(a.row.regular, 800000);
    assert.equal(a.row.bonus, 60000);
    assert.equal(b.row.regular, 865000);
    assert.equal(b.row.bonus, 50000);
    assert.deepEqual(a.trace.earlyLimit, { cappedPeriodMonths: 10, dailyPeriodDays: 0, uncappedEarnings: 110000 });
    assert.deepEqual(b.trace.earlyLimit, { cappedPeriodMonths: 2, dailyPeriodDays: 306, uncappedEarnings: 0 });
    assert.equal(layout.earnings.filter((r) => r.category === 'mixed-insured').length, 2);
    assert.ok(estimate.assumptions.includes('jenyi-salary'));
    assert.equal(review.years.find((y) => y.year === 1992).candidate, null);
    assert.equal(review.years.find((y) => y.year === 1993).candidate, null);
    const earnings = [
        { year: 1992, regular: 800000, bonus: 60000, exempt: 0, days: 366, capAlreadyApplied: true },
        { year: 1993, regular: 865000, bonus: 50000, exempt: 0, days: 365, capAlreadyApplied: true },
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
        serviceDays: 8036,
        amountServiceDays: 8036,
        pensionType: 'full',
        delayDays: 0,
    });
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(expected.final, 327400);
    assert.equal(expected.days, 8036);
    assert.equal(estimate.result.detailed.status, 'not-prepared');
    console.log(
        `Synthetic early JENYI PDF: 46 records, 8036 days, automatic simplified pension ${expected.final} HUF. PASS`,
    );
} catch {
    console.error(
        'Synthetic early JENYI fixture failed. Use only the generated --early-jenyi PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
