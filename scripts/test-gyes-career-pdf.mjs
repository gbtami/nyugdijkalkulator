// Optional PDF.js integration test for the generated --gyes-career fixture only.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { positionRegistryPage } from '../dist/pdf/text-layer.js';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { calculatePension } from '../dist/pension.js';
import { compareFavourable, isolatedGyesYear } from '../dist/favourable.js';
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
    for (const rows of [layout.insurance, layout.earnings])
        assert.equal(rows.find((r) => r.start === '2024-01-01').benefitKind, 'gyes');
    const start = '2026-12-01',
        review = reviewRegistry(layout, start);
    assert.equal(review.recognisedDays, 7305);
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    assert.deepEqual(
        estimate.years.find((y) => y.year === 2024),
        { year: 2024, status: 'benefit-baseline', trace: { kind: 'gyes', year: 2024, gross: 342000, days: 366 } },
    );
    const earnings = Array.from({ length: 20 }, (_, i) => 2006 + i)
        .filter((y) => y !== 2024)
        .map((year) => ({ year, regular: 3600000, bonus: 0, exempt: 0, days: year % 4 === 0 ? 366 : 365 }));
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
    assert.equal(expected.days, 6939);
    assert.equal(expected.final, 281700);
    const d = estimate.result.detailed;
    assert.equal(d.status, 'favourable-calculated');
    const reviewed = compareFavourable(input, {
        alternativesConfirmed: true,
        years: [isolatedGyesYear({ year: 2024, gross: 342000, days: 366, isolatedConfirmed: true })],
    });
    assert.deepEqual(d.comparison.included, reviewed.included);
    assert.deepEqual(d.comparison.excluded, reviewed.excluded);
    assert.equal(reviewed.included.final, 270280);
    assert.equal(reviewed.excluded.final, 281700);
    assert.equal(d.comparison.preferred, 'excluded');
    assert.equal(d.comparison.netting.net, 307800);
    assert.equal(d.difference, 0);
    console.log(
        `GYES career: simplified ${expected.final} HUF, detailed included ${reviewed.included.final} HUF, excluded ${reviewed.excluded.final} HUF, 6939/7305 divisor days. PASS`,
    );
} catch {
    console.error(
        'Synthetic GYES-career fixture failed. Use only the generated --gyes-career PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
