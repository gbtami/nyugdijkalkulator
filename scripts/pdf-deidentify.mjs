// Private subprocess for anonymize-pdf.py. Never run directly on a real PDF:
// the plan contains financial data. Python captures stdout in memory.
import { readFile, stat } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { extractRegistryLayout, serviceStatements } from '../dist/pdf/registry-layout.js';
import { positionRegistryPage, positionTextItems } from '../dist/pdf/text-layer.js';
import { tableRules } from '../dist/pdf/table-borders.js';
import { physicalTables, headerWords } from './pdf-redaction-geometry.mjs';
import { reviewRegistry } from '../dist/pdf/annual-review.js';
import { estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { prepareSimplifiedPdf } from '../dist/pdf/simplified-estimate.js';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

const rawDebug = process.argv.at(-1) === '--debug-raw';
const debug = rawDebug || process.argv.at(-1) === '--debug';
async function read(path, plan = false) {
    const info = await stat(path);
    if (!info.isFile() || info.size > 20 * 1024 * 1024) throw Error('limits');
    const task = pdfjs.getDocument({
        data: new Uint8Array(await readFile(path)),
        verbosity: 0,
        disableFontFace: true,
        useSystemFonts: false,
        isEvalSupported: false,
        useWorkerFetch: false,
        enableXfa: false,
        stopAtErrors: true,
    });
    task.onPassword = () => {
        void task.destroy();
    };
    try {
        const pdf = await task.promise;
        if (pdf.numPages > 100) throw Error('limits');
        const pages = [],
            sizes = new Map();
        for (let i = 1; i <= pdf.numPages; i++) {
            const p = await pdf.getPage(i),
                v = p.getViewport({ scale: 1 });
            if (p.rotate !== 0 || ![v.width, v.height].every((n) => Number.isFinite(n) && n >= 100 && n <= 2000))
                throw Error('rotation or page dimensions');
            sizes.set(i, { width: v.width, height: v.height });
            const content = await p.getTextContent();
            if (content.items.length > 20_000) throw Error('limits');
            if (plan) {
                const positioned = positionTextItems(i, v, content.items);
                const rules = tableRules(
                    v,
                    await p.getOperatorList({ annotationMode: pdfjs.AnnotationMode.DISABLE }),
                    pdfjs.OPS,
                );
                pages.push({ ...positioned, horizontalRules: rules.horizontal, verticalRules: rules.vertical });
            } else pages.push(await positionRegistryPage(p, i, pdfjs, content.items));
            p.cleanup();
        }
        if (!plan) {
            try {
                return { layout: extractRegistryLayout(pages) };
            } catch {
                return { layout: null };
            } // Geometry checks are independent of parser success.
        }
        const geometry = physicalTables(pages);
        // Extract the service statement independently of income-row parsing.
        const statements = [];
        for (const page of pages.filter((p) => p.page < geometry[0].page)) {
            for (const statement of serviceStatements(page)) {
                if (!statements.some((s) => isDeepStrictEqual(s, statement))) statements.push(statement);
            }
        }
        return { statements, pages: geometry.map((p) => ({ ...p, ...sizes.get(p.page) })) };
    } finally {
        await task.destroy();
    }
}
// Renumbering after administrative pages are removed is expected. All row
// fields, service statements and structural counters must otherwise match.
function normalized(layout) {
    const pages = [...new Set([...layout.insurance, ...layout.earnings].map((r) => r.page))].sort((a, b) => a - b);
    const rows = (rs) => rs.map((r) => ({ ...r, page: pages.indexOf(r.page) + 1 }));
    return { ...layout, insurance: rows(layout.insurance), earnings: rows(layout.earnings) };
}
try {
    const [mode, source, target] = process.argv.slice(2, debug ? -1 : undefined);
    if (mode === 'plan' && !target && !process.stdout.isTTY) {
        const { statements, pages } = await read(source, true);
        console.log(JSON.stringify({ statements, pages, headerWords: [...headerWords] }));
    } else if (mode === 'verify' && target) {
        const sourceLayout = (await read(source)).layout;
        if (!sourceLayout || sourceLayout.issues.length || !sourceLayout.serviceStatements?.length) {
            // Incomplete parsing is useful for developing the parser. The Python
            // geometry verification is independent; do not claim calculation parity.
            console.log('UNAVAILABLE');
        } else {
            const targetLayout = (await read(target)).layout;
            if (!targetLayout) throw Error('records differ');
            const a = normalized(sourceLayout),
                b = normalized(targetLayout);
            if (!isDeepStrictEqual(a, b)) throw Error('records differ');
            const x = reviewRegistry(a, '2026-12-01'),
                y = reviewRegistry(b, '2026-12-01');
            if (!isDeepStrictEqual(x, y)) throw Error('review differs');
            const years = x.years.map((r) => r.year);
            for (const confirmed of [[], years]) {
                if (
                    !isDeepStrictEqual(prepareSimplifiedPdf(x, confirmed), prepareSimplifiedPdf(y, confirmed)) ||
                    !isDeepStrictEqual(estimatePdfComparison(x, confirmed), estimatePdfComparison(y, confirmed))
                )
                    throw Error('estimate differs');
            }
            console.log('OK');
        }
    } else throw Error('arguments');
} catch (e) {
    const known = new Set([
        'limits',
        'rotation or page dimensions',
        'records differ',
        'review differs',
        'estimate differs',
        'arguments',
        'uncertain table geometry',
        'uncertain employer column',
        'uncertain continuation grid',
    ]);
    const code = known.has(e?.message) ? e.message : 'PDF or dependency error';
    console.error(`Private PDF redaction check failed (${code}). No records printed.`);
    if (debug) {
        if (rawDebug) console.error(e?.stack ?? e);
        // Safe debug frames are also available in raw mode.
        for (const line of String(e?.stack ?? '')
            .split('\n')
            .slice(1)) {
            const frame = line.match(
                /^\s*at (?:[^()]+ \()?file:\/\/[^\n]*\/scripts\/pdf-deidentify\.mjs:(\d+):(\d+)\)?$/u,
            );
            if (frame) console.error(`Private PDF debug frame ${frame[1]}:${frame[2]}`);
        }
    }
    process.exitCode = 1;
}
