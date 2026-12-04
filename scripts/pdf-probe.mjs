// Optional local developer experiment. Default probe is amount-free. Only the
// explicit --mak-fill and --compare-modes modes print private prepared amounts; never raw PDF text or identifiers.
import { readFile, stat } from 'node:fs/promises';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { ordinaryBaseDraft, jenyiSalaryDraft } from '../dist/pdf/ordinary-draft.js';
import { divisorDraft } from '../dist/pdf/divisor-draft.js';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { privateMakFill } from './pdf-mak-fill.mjs';
import { privateModeComparison } from './pdf-mode-comparison.mjs';
import {
    coverageAudit,
    residualBlockerAudit,
    privateOtherWorkSensitivity,
    privateCooperativeSensitivity,
    privateCooperativeProjection,
    cooperativeCompatibilityAudit,
} from './pdf-coverage-audit.mjs';
import { positionRegistryPage } from '../dist/pdf/text-layer.js';

let loadingTask;
let timeout;
// Fixed labels only: exception messages and paths can contain private data.
let stage = 'arguments';
try {
    const privateFill = process.argv[2] === '--mak-fill';
    const privateComparison = process.argv[2] === '--compare-modes';
    const privateSensitivity = process.argv[2] === '--other-work-sensitivity';
    const privateCooperative = process.argv[2] === '--cooperative-sensitivity';
    const privateProjection = process.argv[2] === '--cooperative-projection';
    const privateOutput =
        privateFill || privateComparison || privateSensitivity || privateCooperative || privateProjection;
    const args = process.argv.slice(3);
    // Year-only acceptance is retired. Conditional private exports require the
    // programmatic helpers and explicit issued scopes.
    if (privateOutput && (args.length !== 1 || args[0].startsWith('--confirm-years='))) throw Error('usage');
    const detailed = process.argv.length === 4 && process.argv[2] === '--blocked-years';
    const audit = process.argv.length === 4 && process.argv[2] === '--coverage-audit';
    const residual = process.argv[2] === '--residual-blockers';
    const cooperativeCompatibility = process.argv[2] === '--cooperative-compatibility';
    if ((residual || cooperativeCompatibility) && process.argv.length !== 4) throw Error('usage');
    if (!privateOutput && process.argv.length !== 3 && !detailed && !audit && !residual && !cooperativeCompatibility)
        throw Error('usage');
    const path = privateOutput
        ? args[0]
        : process.argv[detailed || audit || residual || cooperativeCompatibility ? 3 : 2];
    stage = 'file lookup';
    const info = await stat(path);
    stage = 'file limits';
    if (!info.isFile() || info.size > 20 * 1024 * 1024) throw Error('size');
    stage = 'PDF.js import';
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    stage = 'file read';
    const data = new Uint8Array(await readFile(path));
    stage = 'PDF open';
    loadingTask = pdfjs.getDocument({
        data,
        verbosity: 0,
        disableFontFace: true,
        useSystemFonts: false,
        isEvalSupported: false,
        useWorkerFetch: false,
        enableXfa: false,
        stopAtErrors: true,
    });
    // Reject password-protected files instead of prompting or logging secrets.
    loadingTask.onPassword = () => {
        void loadingTask.destroy();
    };
    timeout = setTimeout(() => {
        void loadingTask.destroy();
    }, 30_000);
    const pdf = await loadingTask.promise;
    stage = 'page limit';
    if (pdf.numPages > 100) throw Error('pages');
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
        stage = 'page load';
        const page = await pdf.getPage(i);
        stage = 'page text';
        const content = await page.getTextContent();
        stage = 'text limit';
        if (content.items.length > 20_000) throw Error('items');
        stage = 'page layout';
        pages.push(await positionRegistryPage(page, i, pdfjs, content.items));
        page.cleanup();
    }
    stage = 'registry extraction';
    const result = extractRegistryLayout(pages);
    stage = 'annual review';
    const review = reviewRegistry(result, '2026-12-01');
    if (privateFill) {
        // Explicit private output mode only. Stdout is the console expression;
        // keep any instructions and errors off stdout. Never auto-submit.
        stage = 'private export preparation';
        const fill = privateMakFill(review);
        console.error(
            `PRIVATE earnings: do not share, log or commit this output. MÁK is external and may receive the data. End date ${fill.endDate}; service years ${fill.years}; divisor ${fill.days}; local conditional result ${fill.final} HUF. Review and submit manually only if you accept disclosure.`,
        );
        console.error(`Result qualifications: ${JSON.stringify(fill.qualifications)}`);
        console.log(fill.snippet);
    } else if (privateComparison) {
        stage = 'private mode comparison';
        const comparison = privateModeComparison(review);
        console.error(
            'PRIVATE financial comparison: keep this output local; do not share, log or commit it. Conditional results are not independently validated.',
        );
        console.log(JSON.stringify(comparison, null, 2));
    } else if (privateProjection) {
        stage = 'private cooperative conditional projection';
        console.error(
            'PRIVATE conditional research projection: keep local; do not share, log or commit. Zero cooperative exclusions and eligible income are hypotheses, not established facts. Other conditional preparation assumptions remain. No selected pension or legal range.',
        );
        const projection = privateCooperativeProjection(review);
        console.log(JSON.stringify(projection, null, 2));
        if (projection.status === 'unavailable') process.exitCode = 1;
    } else if (privateCooperative) {
        stage = 'private cooperative research sensitivity';
        console.error(
            'PRIVATE hypothetical cooperative amounts: keep local; do not share, log or commit. Neither the assumed days nor the deduction/tax alternatives are verified or legal bounds. Individual mixed-year references are annual only. Check combinedWholeCareer separately for the multi-year comparison.',
        );
        const sensitivity = privateCooperativeSensitivity(review);
        console.log(JSON.stringify(sensitivity, null, 2));
        if (sensitivity.status === 'unavailable') process.exitCode = 1;
    } else if (privateSensitivity) {
        stage = 'private research sensitivity';
        const sensitivity = privateOtherWorkSensitivity(review);
        console.error(
            'PRIVATE hypothetical research calculation: keep this output local; do not share, log or commit it. The two references are not a verified estimate or a guaranteed range. Other conditional assumptions and unresolved benefit decisions remain.',
        );
        console.log(JSON.stringify(sensitivity, null, 2));
        if (sensitivity.status === 'unavailable') process.exitCode = 1;
    } else if (cooperativeCompatibility) {
        stage = 'cooperative compatibility audit';
        console.log(JSON.stringify(cooperativeCompatibilityAudit(review), null, 2));
        if (result.issues.length) process.exitCode = 1;
    } else if (audit || residual) {
        stage = residual ? 'residual blocker audit' : 'coverage audit';
        console.log(JSON.stringify(residual ? residualBlockerAudit(review) : coverageAudit(review), null, 2));
        if (result.issues.length) process.exitCode = 1;
    } else {
        stage = 'annual diagnostics';
        const reviewIssueCounts = {};
        for (const year of review.years)
            for (const issue of year.issues) reviewIssueCounts[issue] = (reviewIssueCounts[issue] ?? 0) + 1;
        // Only structural aggregates. No years, dates, service lengths or financial values.
        const annualReview = {
            serviceStatementFound: review.coverage !== null,
            serviceIssues: review.serviceIssues,
            candidateYears: review.years.filter((y) => y.candidate).length,
            divisorDraftYears: review.years.filter((y) => divisorDraft(review, y.year)).length,
            ordinaryBaseDraftYears: review.years.filter((y) => ordinaryBaseDraft(review, y.year)).length,
            jenyiSalaryDraftYears: review.years.filter((y) => jenyiSalaryDraft(review, y.year)).length,
            partialCandidateYears: review.years.filter((y) => y.partialCandidate).length,
            reviewYears: review.years.filter((y) => !y.candidate).length,
            issueCounts: reviewIssueCounts,
        };
        stage = 'blocked-year diagnostics';
        const blockedYears = detailed ? blockedYearProbe(review) : undefined;
        stage = 'JSON output';
        console.log(
            JSON.stringify(
                {
                    annualReview,
                    ...(detailed ? { blockedYears } : {}),
                    pdfjsVersion: pdfjs.version,
                    pages: pdf.numPages,
                    insuranceRows: result.insurance.length,
                    earningsRows: result.earnings.length,
                    borderedRows: result.borderedRows,
                    columnRuledRows: result.columnRuledRows,
                    continuedRows: result.continuedRows,
                    headerlessPages: result.headerlessPages,
                    issues: result.issues,
                    requiresReview: true,
                },
                null,
                2,
            ),
        );
        if (result.issues.length) process.exitCode = 1;
    }
} catch (e) {
    if (stage === 'PDF.js import' && e?.code === 'ERR_MODULE_NOT_FOUND')
        console.error('PDF.js is not installed; see docs/PDF-IMPORT.md.');
    else if (process.argv[2] === '--compare-modes')
        console.error(
            `Private comparison unavailable (stage: ${stage}). Check PDF and supported complete detailed comparison. Year-only confirmation is retired; conditional comparisons require issued scopes in the local programmatic helper. No earnings were printed.`,
        );
    else if (process.argv[2] === '--mak-fill')
        console.error(
            `Private export unavailable (stage: ${stage}). Check PDF, preparation, official half-coverage and split-1992 requirements. Year-only confirmation is retired; conditional exports require issued scopes in the local programmatic helper. No earnings were printed.`,
        );
    else {
        const hint =
            stage === 'arguments'
                ? ' Supply exactly one PDF path; check wildcard expansion.'
                : stage === 'file lookup' && e?.code === 'ENOENT'
                  ? ' PDF file not found.'
                  : (stage === 'file lookup' || stage === 'file read') && e?.code === 'EACCES'
                    ? ' PDF file is not accessible.'
                    : stage === 'file limits'
                      ? ' Expected a regular file no larger than 20 MiB.'
                      : '';
        console.error(`PDF probe could not complete (stage: ${stage}). No records were printed.${hint}`);
    }
    process.exitCode = 1;
} finally {
    clearTimeout(timeout);
    if (loadingTask) {
        try {
            await loadingTask.destroy();
        } catch {
            process.exitCode = 1;
        }
    }
}
