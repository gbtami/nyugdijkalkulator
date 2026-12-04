// Physical table detection for the local redactor. No row or earnings parsing.
import { verticalBands } from '../dist/pdf/table-borders.js';

// The old redaction header vocabulary (including semantic header anchors).
// Diagnostic only: a word not in this set is NEVER a deletion criterion.
export const headerWords = new Set(
    'sorszám sorsz. kezdete vége foglalkoztató jogviszony figyelembe napok jövedelem jutalom részesedés járulékalapot befizetett időtartama munkabérrel ellátatlan időszak /adatszolgáltató adatszolgáltató / megnevezése jogcím /jogcím vehető száma járulékköteles adómentes képező összeg nyugdíjcélú járulék jogosító idő munkakör keszonos bányászidő művészidő korkedvezményes kedvezményes nyugdíjára nők órás munkanapok * ** ***'.split(
        ' ',
    ),
);
const fold = (s) => s.normalize('NFC').toLocaleLowerCase('hu-HU');
function words(runs) {
    return runs.flatMap((r) =>
        Array.from(r.text.matchAll(/\S+/gu), (m) => ({
            text: fold(m[0]),
            y: r.y,
            x: r.x + (r.width * (m.index + m[0].length / 2)) / r.text.length,
        })),
    );
}
function mergedHorizontal(rules, unit) {
    const groups = [];
    for (const r of [...rules].sort((a, b) => a.y - b.y)) {
        if (groups.length && r.y - groups.at(-1)[0].y <= 1.8 * unit) groups.at(-1).push(r);
        else groups.push([r]);
    }
    return groups.flatMap((group) => {
        const spans = [];
        for (const r of [...group].sort((a, b) => a.left - b.left)) {
            if (spans.length && r.left <= spans.at(-1).right + 2 * unit)
                spans.at(-1).right = Math.max(r.right, spans.at(-1).right);
            else spans.push({ ...r, y: (group[0].y + group.at(-1).y) / 2 });
        }
        return spans;
    });
}
const near = (a, b, u) => Math.abs(a - b) <= 2 * u;
function isEmployerProse(page, words, employer, unit) {
    const text = page.runs.map((r) => r.text).join(' ');
    const reportHeading = /(?:^|\s)KIMUTATÁS(?=\s|$)/u;
    const numericDate = /\b\d{4}\s*[./-]\s*\d{1,2}\s*[./-]\s*\d{1,2}\b/u;
    if (reportHeading.test(text) || numericDate.test(text)) return false;
    const wordsOnLine = words.filter((w) => Math.abs(w.y - employer.y) < 2.5 * unit && /\p{L}/u.test(w.text));
    return wordsOnLine.length >= 6;
}
function region(bands, topLine, bodyTop, employerX, unit, prior) {
    const { left, right, y: top } = topLine;
    const interval = (b) => b.intervals.find((i) => i.top <= top + 2 * unit && i.bottom > bodyTop + 4 * unit);
    const l = bands.filter((b) => near(b.x, left, unit) && interval(b));
    const r = bands.filter((b) => near(b.x, right, unit) && interval(b));
    if (l.length !== 1 || r.length !== 1) throw Error('uncertain table geometry');
    const bottom = Math.min(interval(l[0]).bottom, interval(r[0]).bottom);
    if (!near(interval(l[0]).bottom, interval(r[0]).bottom, unit) || bottom <= bodyTop + 4 * unit)
        throw Error('uncertain table geometry');
    const edges = bands
        .filter(
            (b) =>
                b.x >= left - 2 * unit &&
                b.x <= right + 2 * unit &&
                b.intervals.some((i) => i.top <= bodyTop + 2 * unit && i.bottom >= bottom - 2 * unit),
        )
        .map((b) => b.x);
    if (edges.length < 5 || !near(edges[0], left, unit) || !near(edges.at(-1), right, unit))
        throw Error('uncertain table geometry');
    const employer = prior ? prior.employer : edges.findIndex((x) => x > employerX) - 1;
    if (
        employer < 1 ||
        employer >= edges.length - 2 ||
        (!prior &&
            (!bands.some((b) => near(b.x, edges[employer], unit) && interval(b)) ||
                !bands.some((b) => near(b.x, edges[employer + 1], unit) && interval(b))))
    )
        throw Error('uncertain employer column');
    if (prior && (edges.length !== prior.edges.length || edges.some((x, i) => Math.abs(x - prior.edges[i]) > 4 * unit)))
        throw Error('uncertain continuation grid');
    return { left: edges[0], right: edges.at(-1), top, bodyTop, bottom, employer, edges, header: !prior };
}
export function physicalTables(pages) {
    const result = [];
    let prior;
    for (const page of pages) {
        const unit = page.width / 842,
            ws = words(page.runs),
            lines = mergedHorizontal(page.horizontalRules ?? [], unit);
        const verticalRules = page.verticalRules ?? [],
            bands = verticalBands(verticalRules, unit);
        const employers = ws.filter((w) => w.text === 'foglalkoztató');
        const serials = ws.filter((w) => ['sorszám', 'sorsz.'].includes(w.text));
        // Allow a single employer mention in leading prose, including a boxed
        // notice. Keep validating pages with any indication of a data table.
        const hasAtMostTwoBorders = verticalRules.length === 0 || (bands.length > 0 && bands.length <= 2);
        if (
            !result.length &&
            employers.length === 1 &&
            !serials.length &&
            hasAtMostTwoBorders &&
            isEmployerProse(page, ws, employers[0], unit)
        )
            continue;
        const tables = [];
        for (const employer of employers) {
            const ss = serials.filter((s) => s.x < employer.x && Math.abs(s.y - employer.y) <= 43 * unit);
            if (ss.length !== 1) throw Error('uncertain employer column');
            const serial = ss[0];
            const spans = (l) => l.left < serial.x && l.right > employer.x && l.right - l.left > 200 * unit;
            const candidates = lines.filter(
                (l) =>
                    spans(l) &&
                    l.y < Math.min(serial.y, employer.y) &&
                    Math.min(serial.y, employer.y) - l.y < 90 * unit,
            );
            const top = candidates.at(-1);
            if (!top) throw Error('uncertain table geometry');
            const next = lines.find(
                (l) =>
                    l.y > Math.max(serial.y, employer.y) &&
                    near(l.left, top.left, unit) &&
                    near(l.right, top.right, unit),
            );
            if (!next || next.y - top.y > 120 * unit) throw Error('uncertain table geometry');
            const table = region(bands, top, next.y, employer.x, unit);
            // Establish that the serial anchor is in the first physical column.
            if (!(serial.x > table.edges[0] && serial.x < table.edges[1])) throw Error('uncertain table geometry');
            tables.push(table);
        }
        if (serials.length !== employers.length) throw Error('uncertain employer column');
        if (!tables.length && prior && prior.page === page.page - 1 && Math.abs(prior.width - page.width) <= unit) {
            const candidates = lines.filter(
                (l) =>
                    Math.abs(l.left - prior.table.left) <= 4 * unit &&
                    Math.abs(l.right - prior.table.right) <= 4 * unit,
            );
            for (const top of candidates) {
                try {
                    tables.push(region(bands, top, top.y, 0, unit, prior.table));
                    break;
                } catch {
                    /* try next ruled top */
                }
            }
        }
        if (!tables.length) {
            // Do not silently drop a page with apparent table rows or grid evidence.
            const dates = ws.filter((w) => /^\d{4}\.\d{2}\.\d{2}\.?$/u.test(w.text));
            if (
                (result.length &&
                    dates.some((w) => dates.some((v) => v.x > w.x && Math.abs(v.y - w.y) < 2.5 * unit))) ||
                bands.length >= 5
            )
                throw Error('uncertain table geometry');
            prior = undefined;
            continue;
        }
        tables.sort((a, b) => a.top - b.top);
        if (tables.some((t, i) => i && t.top < tables[i - 1].bottom - 2 * unit))
            throw Error('uncertain table geometry');
        result.push({ page: page.page, tables });
        prior = { page: page.page, width: page.width, table: tables.at(-1) };
    }
    if (result.some((p, i) => i && p.page !== result[i - 1].page + 1)) throw Error('uncertain table geometry');
    if (!result.length) throw Error('uncertain table geometry');
    return result;
}
