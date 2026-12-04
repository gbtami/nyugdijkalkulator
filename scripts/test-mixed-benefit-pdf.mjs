// Optional PDF.js integration test for the fictional --mixed-benefit fixture only.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { positionRegistryPage } from '../dist/pdf/text-layer.js';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { calculatePension } from '../dist/pension.js';
import { compareFavourable } from '../dist/favourable.js';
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
    for (const rows of [layout.insurance, layout.earnings])
        assert.equal(rows.find((r) => r.start === '2024-01-01').benefitKind, 'jobseekerAllowance');
    const start = '2026-12-01',
        review = reviewRegistry(layout, start);
    assert.equal(review.recognisedDays, 7305);
    const estimate = estimatePdfComparison(review);
    assert.equal(estimate.status, 'calculated');
    const wage = { year: 2024, regular: 2700000, bonus: 0, exempt: 0, days: 276 };
    assert.deepEqual(
        estimate.years.find((y) => y.year === 2024),
        {
            year: 2024,
            status: 'mixed-benefit-baseline',
            contributionFloorUnresolved: true,
            row: wage,
            trace: { kind: 'jobseekerAllowance', year: 2024, gross: 600000, days: 90, wage },
        },
    );
    const earnings = Array.from({ length: 20 }, (_, i) => 2006 + i)
        .filter((y) => y !== 2024)
        .map((year) => ({ year, regular: 3600000, bonus: 0, exempt: 0, days: year % 4 === 0 ? 366 : 365 }));
    const common = {
        start,
        earnings,
        historyConfirmed: true,
        serviceDays: 7305,
        amountServiceDays: 7305,
        pensionType: 'full',
        delayDays: 0,
    };
    const expected = calculatePension({ ...common, earnings: [...earnings, wage] });
    assert.deepEqual(estimate.result.simplified, expected);
    assert.equal(expected.days, 7215);
    // Independently assembled annual nets: wages 2,200,500 after contributions,
    // benefit 540,000; PIT 330,075 excluded and 411,075 included.
    const reviewed = compareFavourable(common, {
        alternativesConfirmed: true,
        years: [{ year: 2024, included: { net: 2329425, days: 366 }, excluded: { net: 1870425, days: 276 } }],
    });
    const d = estimate.result.detailed;
    assert.equal(d.status, 'favourable-calculated');
    assert.deepEqual(d.comparison.included, reviewed.included);
    assert.deepEqual(d.comparison.excluded, reviewed.excluded);
    assert.equal(reviewed.included.final, 274175);
    assert.equal(reviewed.excluded.final, 276175);
    assert.equal(d.comparison.mixedAnnual.included.tax, 411075);
    assert.equal(d.comparison.mixedAnnual.excluded.tax, 330075);
    assert.equal(d.comparison.netting.tax, null);
    assert.equal(d.difference, 0);
    assert.equal(d.comparison.preferred, 'excluded');
    console.log(
        'Mixed benefit: simplified 276175 HUF, detailed 276175 HUF, included 274175 HUF; 7305 service days; 7215/7305 divisor days. PASS',
    );
} catch {
    console.error(
        'Synthetic mixed-benefit fixture failed. Use only a generated --mixed-benefit PDF; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
