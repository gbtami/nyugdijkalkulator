// Phase 336: deliberately small, independently invented real PDF documents.
// This is a test-only PDF writer (not a general PDF generator). Standard
// Helvetica + an explicit ToUnicode map avoids Python/font-file dependencies.
// All positions are in PDF points; the table's width is exactly 842 points.
const accents = [
    ['á', 'aacute'],
    ['é', 'eacute'],
    ['í', 'iacute'],
    ['ó', 'oacute'],
    ['ö', 'odieresis'],
    ['ő', 'ohungarumlaut'],
    ['ú', 'uacute'],
    ['ü', 'udieresis'],
    ['ű', 'uhungarumlaut'],
    ['Á', 'Aacute'],
    ['É', 'Eacute'],
    ['Ö', 'Odieresis'],
    ['Ő', 'Ohungarumlaut'],
    ['Ü', 'Udieresis'],
    ['Ű', 'Uhungarumlaut'],
];
const codes = new Map(accents.map(([c], i) => [c, 128 + i]));
const hex = (n, width = 2) => n.toString(16).padStart(width, '0');
const encode = (s) =>
    [...String(s)]
        .map((c) => {
            const code = codes.get(c) ?? c.charCodeAt(0);
            if (code > 255) throw Error('unsupported synthetic glyph');
            return hex(code);
        })
        .join('');
const stream = (s) => `<< /Length ${Buffer.byteLength(s, 'ascii')} >>\nstream\n${s}\nendstream`;
const W = 842,
    H = 842,
    top = 100,
    headerHeight = 46,
    rowHeight = 28;
const columns = {
    insurance: [65, 120, 180, 285, 405, 535],
    earnings: [65, 120, 180, 225, 295, 390, 455, 495, 535, 585, 630, 685, 745],
};
const headers = {
    insurance: ['Sorszám', 'kezdete', 'vége', 'Foglalkoztató', 'Jogviszony', 'Figyelembe'],
    earnings: [
        'Sorszám',
        'kezdete',
        'vége',
        'Napok',
        'Foglalkoztató',
        'Jogviszony',
        'jövedelem',
        'jutalom',
        'részesedés',
        'jövedelem',
        'jutalom',
        'Járulékalapot',
        'Befizetett',
    ],
};
const width = (s) => [...String(s)].reduce((w, c) => w + (/[ilI., ]/.test(c) ? 0.26 : /[MW]/.test(c) ? 0.83 : 0.56), 0);
const text = (s, x, y, size = 7) =>
    `BT /F1 ${size} Tf 1 0 0 1 ${(x - (width(s) * size) / 2).toFixed(3)} ${H - y} Tm <${encode(s)}> Tj ET`;
const line = (x, y, x2, y2) => `${x} ${H - y} m ${x2} ${H - y2} l S`;
const baseline = (i) => top + headerHeight + i * rowHeight + 18;
const last = 19;
const yearDays = (y) => 365 + Number(y % 4 === 0);
const financialFields = [
    'regular',
    'bonus',
    'profitShare',
    'exemptRegular',
    'exemptBonus',
    'contributionBase',
    'paidPensionContribution',
];
export const monetaryFields = financialFields;
// Printed values are specified independently of extraction. A split value is
// deliberately emitted as separate drawing operations, possibly at different y.
const single = (field, value, dy = 0, row = last, dx = 0) => ({
    field,
    value,
    row,
    parts: [{ text: String(value), dy, dx }],
});
const split = (dy = 0) => ({
    field: 'bonus',
    value: 500000,
    row: last,
    parts: [
        { text: '500', dx: -8, dy: 0 },
        { text: '000', dx: 8, dy },
    ],
});
const scenario = (name, grid, extra = [], options = {}) => ({ name, grid, extra, ...options });
export const monetaryExtractionCases = [
    scenario('unruled-blank', 'none'),
    scenario('unruled-printed-zero', 'none', [single('bonus', 0)]),
    scenario('unruled-aligned', 'none', [single('bonus', 500000)]),
    scenario('unruled-plus-2', 'none', [single('bonus', 500000, 2)]),
    scenario('unruled-plus-3', 'none', [single('bonus', 500000, 3)]),
    scenario('unruled-plus-5', 'none', [single('bonus', 500000, 5)]),
    scenario('unruled-interior-shifted', 'none', [single('bonus', 500000, 5, 9)]),
    scenario('unruled-shifted-zero', 'none', [single('bonus', 0, 5)]),
    scenario('unruled-minus-5', 'none', [single('bonus', 500000, -5)]),
    scenario('unruled-between-rows', 'none', [single('bonus', 500000, -14)]),
    scenario('unruled-split-aligned', 'none', [split()]),
    scenario('unruled-split-shifted', 'none', [split(5)]),
    scenario('horizontal-only-shifted', 'horizontal', [single('bonus', 500000, 5)]),
    scenario('vertical-only-shifted', 'vertical', [single('bonus', 500000, 5)]),
    scenario('ruled-blank', 'full'),
    scenario('ruled-printed-zero', 'full', [single('bonus', 0)]),
    scenario('ruled-aligned', 'full', [single('bonus', 500000)]),
    scenario('ruled-shifted', 'full', [single('bonus', 500000, 5)]),
    scenario('ruled-shifted-zero', 'full', [single('bonus', 0, 5)]),
    scenario('ruled-between-rows', 'full', [single('bonus', 500000, -14)]),
    scenario('ruled-split-aligned', 'full', [split()]),
    scenario('ruled-split-shifted', 'full', [split(5)]),
    ...financialFields
        .filter((f) => f !== 'bonus')
        .flatMap((field) => [
            scenario(`unruled-${field}-aligned`, 'none', [single(field, field === 'regular' ? 3600000 : 123456)]),
            scenario(`unruled-${field}-shifted`, 'none', [single(field, field === 'regular' ? 3600000 : 123456, 5)]),
        ]),
    // Two neighbouring nonzero bonuses: one aligned, one at an ambiguous
    // intermediate baseline. Do not silently drop either or sum into one row.
    scenario('unruled-neighbour-and-between', 'none', [
        single('bonus', 200000, 0, last - 1),
        single('bonus', 500000, -14),
    ]),
    scenario('unruled-nonfinancial-numbers', 'none', [], { nonfinancial: true }),
    scenario('ruled-numeric-employer', 'full', [], { numericEmployer: true }),
    scenario('ruled-nonfinancial-numbers', 'full', [], { nonfinancial: true }),
];
function table(kind, fixture) {
    const xs = columns[kind],
        edges = [xs[0] - 25, ...xs.slice(1).map((x, i) => (x + xs[i]) / 2), xs.at(-1) + 30];
    const ops = [
        text('KITALÁLT TESZTDOKUMENTUM', 421, 35, 12),
        text(kind === 'insurance' ? 'Biztosítási jogviszonyok' : 'Jövedelmi adatok', 421, 70, 12),
        '0.5 w',
    ];
    const bottom = top + headerHeight + 20 * rowHeight;
    if (['vertical', 'full'].includes(fixture.grid)) for (const x of edges) ops.push(line(x, top, x, bottom));
    if (['horizontal', 'full'].includes(fixture.grid))
        for (const y of [top, ...Array.from({ length: 21 }, (_, i) => top + headerHeight + i * rowHeight)])
            ops.push(line(edges[0], y, edges.at(-1), y));
    headers[kind].forEach((heading, i) =>
        ops.push(
            text(heading, xs[i], top + ([1, 2].includes(i) || (kind === 'earnings' && i >= 6 && i <= 10) ? 35 : 20)),
        ),
    );
    for (let i = 0; i < 20; i++) {
        const y = 2006 + i,
            at = baseline(i);
        const employer = fixture.nonfinancial || fixture.numericEmployer ? 'Minta 123' : 'Minta A';
        const cells =
            kind === 'insurance'
                ? [i + 1, `${y}.01.01.`, `${y}.12.31.`, employer, 'Munkaviszony', yearDays(y)]
                : [i + 1, `${y}.01.01.`, `${y}.12.31.`, 0, employer, 'Munkaviszony', 3600000];
        cells.forEach((v, j) => {
            if (kind === 'earnings' && j === 6 && fixture.extra.some((c) => c.row === i && c.field === 'regular'))
                return;
            ops.push(text(v, xs[j], at));
        });
        if (kind === 'earnings')
            for (const c of fixture.extra.filter((c) => c.row === i))
                for (const part of c.parts)
                    ops.push(text(part.text, xs[6 + financialFields.indexOf(c.field)] + part.dx, at + part.dy));
    }
    if (fixture.nonfinancial) ops.push(text('123', 815, bottom + 24));
    return ops.join('\n');
}
export function monetaryExtractionPdf(fixture) {
    const mapping = [
        ...Array.from({ length: 95 }, (_, i) => [32 + i, 32 + i]),
        ...accents.map(([c], i) => [128 + i, c.charCodeAt(0)]),
    ];
    const cmap = [
        '/CIDInit /ProcSet findresource begin',
        '12 dict begin',
        'begincmap',
        '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def',
        '/CMapName /FixtureUnicode def',
        '/CMapType 2 def',
        '1 begincodespacerange',
        '<00> <ff>',
        'endcodespacerange',
        ...Array.from({ length: Math.ceil(mapping.length / 100) }, (_, i) => {
            const chunk = mapping.slice(i * 100, i * 100 + 100);
            return `${chunk.length} beginbfchar\n${chunk.map(([a, b]) => `<${hex(a)}> <${hex(b, 4)}>`).join('\n')}\nendbfchar`;
        }),
        'endcmap',
        'CMapName currentdict /CMap defineresource pop',
        'end',
        'end',
    ].join('\n');
    const pages = [
        [
            text('KITALÁLT TESZTDOKUMENTUM', 421, 35, 12),
            text('A 2006.01.01. és 2025.12.31. dátum közötti időszakra vonatkozóan Ön összesen', 421, 180, 9),
            text('20 év 5 nap nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel', 421, 195, 9),
        ].join('\n'),
        table('insurance', fixture),
        table('earnings', fixture),
    ];
    const objects = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Kids [5 0 R 7 0 R 9 0 R] /Count 3 >>',
        `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [128 ${accents.map(([, glyph]) => '/' + glyph).join(' ')}] >> /ToUnicode 4 0 R >>`,
        stream(cmap),
    ];
    for (const [i, content] of pages.entries())
        objects.push(
            `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${6 + 2 * i} 0 R >>`,
            stream(content),
        );
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (const [i, obj] of objects.entries()) {
        offsets.push(Buffer.byteLength(pdf, 'ascii'));
        pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
    }
    const xref = Buffer.byteLength(pdf, 'ascii');
    pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets
        .slice(1)
        .map((n) => String(n).padStart(10, '0') + ' 00000 n \n')
        .join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return new Uint8Array(Buffer.from(pdf, 'ascii'));
}

// Independent printed-data oracle. This groups parts by their actual drawing
// baseline, not by the parser's row-assignment tolerance.
export function printedFinancialLines(fixture) {
    const lines = new Map();
    const add = (field, y, value) => {
        const key = `${field}:${y}`;
        lines.set(key, (lines.get(key) ?? '') + value);
    };
    for (let i = 0; i < 20; i++) {
        if (!fixture.extra.some((c) => c.row === i && c.field === 'regular')) add('regular', baseline(i), '3600000');
        for (const c of fixture.extra.filter((c) => c.row === i))
            for (const p of c.parts) add(c.field, baseline(i) + p.dy, p.text);
    }
    return [...lines].sort(([a], [b]) => a.localeCompare(b));
}
export function observedFinancialLines(page) {
    const xs = columns.earnings,
        lines = new Map();
    for (const run of [...page.runs].sort((a, b) => a.y - b.y || a.x - b.x)) {
        if (run.y <= top + headerHeight || run.y > top + headerHeight + 20 * rowHeight) continue;
        const center = run.x + run.width / 2;
        const col = xs.findIndex((x, i) => center <= (x + (xs[i + 1] ?? x + 60)) / 2);
        if (col < 6 || center < (xs[5] + xs[6]) / 2) continue;
        const key = `${financialFields[col - 6]}:${Math.round(run.y * 100) / 100}`;
        lines.set(key, (lines.get(key) ?? '') + run.text.replace(/\s/g, ''));
    }
    return [...lines].sort(([a], [b]) => a.localeCompare(b));
}
export function printedFinancialCells(fixture) {
    return Array.from({ length: 20 }, (_, i) =>
        Object.fromEntries(
            financialFields.map((field) => {
                const cell = fixture.extra.find((c) => c.row === i && c.field === field);
                return [field, cell ? cell.value : field === 'regular' ? 3600000 : null];
            }),
        ),
    );
}
