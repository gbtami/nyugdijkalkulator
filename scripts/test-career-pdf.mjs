// Optional end-to-end check for the generated --career fixture ONLY.
// No private input, no raw document text or extracted records in output.
import { readFile } from 'node:fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { positionRegistryPage } from '../dist/pdf/text-layer.js';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { sourceRecordsForYear } from '../dist/pdf/source-records.js';
import { estimateSimplifiedPdf } from '../dist/pdf/simplified-estimate.js';
import { PrefillSession } from '../dist/pdf/prefill.js';
import { availableDays, calculateForm, demoFields, emptyRows } from '../dist/form-data.js';

const check = (condition, stage) => {
    if (!condition) throw Error(stage);
};
let task;
try {
    const flags = process.argv.slice(3);
    const split = flags.includes('--split'),
        headerless = flags.includes('--headerless');
    check(
        process.argv.length >= 3 &&
            flags.every((f) => ['--split', '--headerless'].includes(f)) &&
            new Set(flags).size === flags.length,
        'Provide only the generated --career PDF [--split] [--headerless]',
    );
    const data = new Uint8Array(await readFile(process.argv[2]));
    check(data.length < 1024 * 1024, 'Fixture too large');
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
    check(pdf.numPages === 5, 'Page count');
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        pages.push(await positionRegistryPage(page, i, pdfjs, (await page.getTextContent()).items));
        page.cleanup();
    }
    const layout = extractRegistryLayout(pages);
    check(!layout.issues.length && layout.insurance.length === 20 && layout.earnings.length === 20, 'Table extraction');
    check(layout.borderedRows === (split ? 38 : 40), 'Ruled rows');
    check(layout.continuedRows === (split ? 2 : 0), 'Cross-page continuations');
    check(layout.columnRuledRows === 40, 'Vertical column grid');
    check(layout.headerlessPages === (headerless ? 2 : 0), 'Headerless pages');
    const start = '2026-12-01';
    const review = reviewRegistry(layout, start);
    check(review.recognisedDays === 7305 && !review.serviceIssues.length, 'Service statement');
    const automatic = estimateSimplifiedPdf(review);
    check(
        automatic.status === 'calculated' &&
            automatic.result.simplified.final === 274490 &&
            automatic.result.detailed.status === 'not-prepared',
        'Automatic simplified pension',
    );
    check(automatic.years.filter((y) => y.status === 'outside-document').length === 19, 'Explicit uncovered years');
    const session = new PrefillSession(review);
    const years = review.years.filter((y) => y.candidate).map((y) => y.year);
    check(years.length === 20 && years.every((y, i) => y === 2006 + i), 'Proposal years');
    check(
        review.years
            .filter((y) => y.candidate)
            .every(
                ({ year, candidate: c }) =>
                    c.regular === 3600000 && c.bonus === 0 && c.exempt === 0 && c.days === availableDays(year, start),
            ),
        'Annual fields',
    );
    check(
        review.sourceRecords.insurance.length === 20 && review.sourceRecords.earnings.length === 20,
        'Source snapshot',
    );
    for (const year of years) {
        const sources = sourceRecordsForYear(review, year);
        check(sources.insurance.length === 1 && sources.earnings.length === 1, 'Source references');
        check(
            sources.insurance[0].recognisedDays === availableDays(year, start) &&
                sources.earnings[0].regular === 3600000 &&
                sources.earnings[0].bonus === 0 &&
                sources.earnings[0].paidPensionContribution === null,
            'Source fields',
        );
    }
    let fields = { ...demoFields(), years: '20', days: '5', rows: emptyRows(), confirmed: false };
    const proposed = session.planTransfer(fields, years);
    fields = {
        ...fields,
        rows: fields.rows.map((r) => {
            const p = proposed.find((x) => x.year === r.year);
            return p ? { ...p, exempt: '' } : r;
        }),
    };
    session.confirmTransfer(fields, years);
    const blanks = session.blankReviewYears(fields);
    check(blanks.length === 19 && blanks.every((y) => y < 2006 || y === 2026), 'Blank years');
    session.resolveBlankYears(fields, blanks);
    check(!session.pending(fields).length, 'Review guard');
    check(calculateForm({ ...fields, confirmed: true }).final === 274490, 'Final pension');
    console.log(
        'Synthetic career PDF: 40 source rows with column grids, 20 proposals, 19 explicitly confirmed blank years; automatic and manually reviewed pension 274490 HUF. PASS',
    );
} catch {
    console.error(
        'Synthetic career fixture check failed. Use only the generated --career fixture; no input records printed.',
    );
    process.exitCode = 1;
} finally {
    if (task) await task.destroy();
}
