import test from 'node:test';
import assert from 'node:assert/strict';
import { extractRegistryLayout } from '../dist/pdf/registry-layout.js';
import { positionTextItems } from '../dist/pdf/text-layer.js';

// Invented positions and values. Not derived from a person's records.
const ins = [65, 115, 175, 245, 345, 415];
const earn = [65, 120, 180, 225, 295, 390, 455, 495, 535, 585, 630, 685, 745];
const word = (text, center, y, width = String(text).length * 4) => ({
    text: String(text),
    x: center - width / 2,
    y,
    width,
});
function head(kind, y) {
    const c = kind === 'insurance' ? ins : earn;
    const h = [
        word('Sorszám', c[0], y),
        word('kezdete', c[1], y + 14),
        word('vége', c[2], y + 14),
        word('Foglalkoztató', c[kind === 'insurance' ? 3 : 4], y - 4),
        word('Jogviszony', c[kind === 'insurance' ? 4 : 5], y - 4),
    ];
    if (kind === 'insurance') h.push(word('Figyelembe', c[5], y - 5));
    else {
        h.push(word('Napok', c[3], y - 4), word('Járulékalapot', c[11], y - 4), word('Befizetett', c[12], y - 4));
        ['jövedelem', 'jutalom', 'részesedés', 'jövedelem', 'jutalom'].forEach((s, i) =>
            h.push(word(s, c[6 + i], y + 14)),
        );
    }
    return h;
}
const row = (c, y, values) => values.flatMap((v, i) => (v === null ? [] : [word(v, c[i], y)]));
const irow = (n, y) => row(ins, y, [n, '2004.01.01.', '2004.12.31.', 'Minta', 'Munkaviszony', 366]);
const erow = (n, y) =>
    row(earn, y, [n, '2004.01.01.', '2004.12.31.', null, 'Minta', 'Munkaviszony', 123456, 0, null, 0, 0, 0, 12345]);
const page = (n, runs) => ({ page: n, width: 842, runs });
const basic = () => [
    page(1, [...head('insurance', 100), ...irow(1, 140)]),
    page(2, [...head('earnings', 100), ...erow(1, 140)]),
];
test('two table types, both on one page, repeated headers and continuation text', () => {
    const pages = [
        page(1, [word('HATÁROZAT', 300, 100)]),
        page(2, [...head('insurance', 100), ...irow(1, 140), ...head('earnings', 240), ...erow(1, 280)]),
        page(3, [...head('earnings', 100), word('folytatás', 390, 130), ...erow(2, 160)]),
    ];
    const r = extractRegistryLayout(pages);
    assert.deepEqual(r.issues, []);
    assert.equal(r.insurance.length, 1);
    assert.equal(r.earnings.length, 2);
    assert.equal(r.earnings[1].serial, 2);
    assert.equal(r.requiresReview, true);
});
test('blank cells remain null while printed zeros remain zero', () => {
    const r = extractRegistryLayout(basic());
    assert.deepEqual(r.issues, []);
    const e = r.earnings[0];
    assert.equal(e.unpaidDays, null);
    assert.equal(e.bonus, 0);
    assert.equal(e.profitShare, null);
    assert.equal(e.regular, 123456);
    assert.equal(e.paidPensionContribution, 12345);
    assert.equal(JSON.stringify(r).includes('Minta'), false);
});
test('translation and proportional scaling of pages does not require fixed coordinates', () => {
    const p = basic().map((p) => ({
        ...p,
        width: p.width * 1.2,
        runs: p.runs.map((w) => ({ ...w, x: w.x * 1.2 + 12, y: w.y * 1.2 + 30, width: w.width * 1.2 })),
    }));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.earnings[0].regular, 123456);
});
test('a missing or duplicated serial is flagged', () => {
    const p = basic();
    p[1].runs.push(...erow(3, 170), ...erow(3, 190));
    assert.ok(extractRegistryLayout(p).issues.some((i) => i.code === 'serial-sequence'));
});
test('unrecognised or missing table headers cannot count as complete', () => {
    const p = basic();
    p[1].runs = p[1].runs.filter((w) => w.text !== 'Járulékalapot');
    const r = extractRegistryLayout(p);
    assert.ok(r.issues.some((i) => i.code === 'unrecognised-header'));
    assert.ok(r.issues.some((i) => i.code === 'missing-table'));
});
test('invalid calendar dates and day counts are flagged, never silently normalised', () => {
    const p = basic();
    p[0].runs = p[0].runs.map((w) => (w.text === '366' ? { ...w, text: '367' } : w));
    p[1].runs = p[1].runs.map((w) => (w.text === '2004.12.31.' ? { ...w, text: '2004.02.30.' } : w));
    assert.equal(extractRegistryLayout(p).issues.filter((i) => i.code === 'invalid-row').length, 2);
});
test('PDF.js text transforms map to top-down page coordinates', () => {
    const v = { width: 842, convertToViewportPoint: (x, y) => [x, 600 - y] };
    const p = positionTextItems(1, v, [
        { type: 'beginMarkedContent' },
        { str: 'Minta', transform: [9, 0, 0, 9, 20, 400], width: 30 },
    ]);
    assert.deepEqual(p.runs, [{ text: 'Minta', x: 20, y: 200, width: 30 }]);
    assert.throws(
        () => positionTextItems(1, v, [{ str: 'x', transform: [0, 9, 0, 9, 20, 400], width: 30 }]),
        /unsupported-text-geometry/,
    );
});
test('unpaid rows retain days independently of empty money columns', () => {
    const p = basic();
    p[1].runs.push(
        ...row(earn, 170, [
            2,
            '2004.01.05.',
            '2004.01.06.',
            2,
            null,
            'Táppénz',
            null,
            null,
            null,
            null,
            null,
            null,
            null,
        ]),
    );
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.earnings[1].unpaidDays, 2);
    assert.equal(r.earnings[1].regular, null);
});
test('simple employment labels become coarse hints; a page continuation is not assumed ordinary', () => {
    const r = extractRegistryLayout(basic());
    assert.equal(r.insurance[0].category, 'employee');
    assert.equal(r.earnings[0].category, 'employee');
    const p = basic();
    p.push(page(3, [...head('earnings', 100), word('folytatás', 390, 130), ...erow(2, 160)]));
    const continuation = extractRegistryLayout(p);
    assert.equal(continuation.earnings[0].category, 'ambiguous');
    assert.equal(continuation.earnings[1].category, 'ambiguous');
});

test('wrapped exact ordinary labels and multiline benefit names are reconstructed', () => {
    const p = basic();
    p[0].runs = p[0].runs.filter((w) => w.text !== 'Munkaviszony');
    p[0].runs.push(word('Munkaviszonyban', 345, 134), word('álló dolgozó', 345, 146));
    p[1].runs = p[1].runs.filter((w) => w.text !== 'Munkaviszony');
    p[1].runs.push(word('gyermekgondozási', 390, 134), word('segély', 390, 146));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.insurance[0].category, 'employee');
    assert.equal(r.earnings[0].category, 'conditional-benefit');
});
test('only a narrow recognised ordinary phrase is reconstructed across pages', () => {
    const p = basic();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszony' ? word('Munkaviszonyban', 390, 140) : w));
    p.push(page(3, [...head('earnings', 100), word('álló dolgozó', 390, 130), ...erow(2, 160)]));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['employee', 'employee'],
    );
});
test('uncertain page continuation retains potential benefit evidence on both sides', () => {
    const p = basic();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszony' ? word('Munkanélküli', 390, 140) : w));
    p.push(page(3, [...head('earnings', 100), word('járadékban', 390, 130), ...erow(2, 160)]));
    const r = extractRegistryLayout(p);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['conditional-benefit', 'conditional-benefit'],
    );
});
test('midpoint fragments cannot disguise a possible benefit as ordinary', () => {
    const p = basic();
    p[1].runs.push(...erow(2, 170), word('GYED', 390, 155));
    const r = extractRegistryLayout(p);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['conditional-benefit', 'conditional-benefit'],
    );
});
test('synthetic header case and serial abbreviation variants preserve field mapping', () => {
    const p = basic();
    for (const pg of p)
        pg.runs = pg.runs.map((w) =>
            w.y < 120 ? { ...w, text: w.text === 'Sorszám' ? 'SORSZ.' : w.text.toLocaleUpperCase('hu-HU') } : w,
        );
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.earnings[0].regular, 123456);
});

const ruled = (page, ys, columns = earn) => ({
    ...page,
    horizontalRules: ys.map((y) => ({ y, left: columns[0] - 20, right: columns.at(-1) + 20 })),
});
test('ruled rows reconstruct long labels beyond the anchor window without borrowing neighbouring text', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...erow(1, 180).filter((w) => w.text !== 'Munkaviszony'),
            word('Munkaviszonyban', 390, 128),
            word('álló dolgozó', 390, 140),
            ...erow(2, 230),
        ]),
        [117, 205, 250],
    );
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.borderedRows, 2);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['employee', 'employee'],
    );
});
test('border geometry separates a wrapped benefit from an adjacent ordinary row', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...erow(1, 140).filter((w) => w.text !== 'Munkaviszony'),
            word('GYED', 390, 155),
            ...erow(2, 170),
        ]),
        [118, 160, 190],
    );
    const r = extractRegistryLayout(p);
    assert.equal(r.borderedRows, 2);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['conditional-benefit', 'employee'],
    );
});
test('missing interior separator cannot establish ownership for a band with two anchors', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [...head('earnings', 100), ...erow(1, 140), ...erow(2, 170), word('GYED', 390, 155)]),
        [118, 190],
    );
    const r = extractRegistryLayout(p);
    assert.equal(r.borderedRows, 0);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['conditional-benefit', 'conditional-benefit'],
    );
});
test('partial-width decorations are not row borders', () => {
    const p = basic();
    p[1].horizontalRules = [
        { y: 118, left: 40, right: 200 },
        { y: 160, left: 40, right: 200 },
    ];
    const r = extractRegistryLayout(p);
    assert.equal(r.borderedRows, 0);
    assert.equal(r.earnings[0].category, 'employee');
});
test('a possible benefit on a shared border is preserved on both neighbouring rows', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [...head('earnings', 100), ...erow(1, 140), ...erow(2, 170), word('GYED', 390, 155)]),
        [118, 155, 190],
    );
    const r = extractRegistryLayout(p);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['conditional-benefit', 'conditional-benefit'],
    );
});

const verticalEdges = [40, 90, 150, 210, 260, 345, 420, 460, 515, 560, 608, 658, 715, 775];
const columnRuled = (p, edges = verticalEdges) => ({
    ...p,
    verticalRules: edges.map((x) => ({ x, top: 118, bottom: 160 })),
});
function offCenterEarnings() {
    const p = basic();
    // Bonus is printed left-aligned within its actual cell, but would fall in
    // the regular-income cell if inferred solely from header midpoints.
    p[1].runs = p[1].runs.map((w) =>
        w.text === '123456' ? word(123456, 445, 140) : w.text === '0' && w.x > 480 && w.x < 500 ? word(7, 467, 140) : w,
    );
    return p;
}
test('vertical geometry corrects off-centre numeric cells without changing blank cells', () => {
    const p = offCenterEarnings();
    const legacy = extractRegistryLayout(p);
    assert.ok(legacy.issues.length || legacy.earnings[0]?.bonus !== 7);
    p[1] = columnRuled(p[1]);
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.columnRuledRows, 1);
    assert.equal(r.earnings[0].regular, 123456);
    assert.equal(r.earnings[0].bonus, 7);
    assert.equal(r.earnings[0].profitShare, null);
});
test('missing or contradictory vertical separators fall back to semantic columns', () => {
    const p = basic(),
        legacy = extractRegistryLayout(p);
    for (const edges of [verticalEdges.filter((x) => x !== 460), [...verticalEdges, 470]]) {
        p[1] = columnRuled(p[1], edges);
        const r = extractRegistryLayout(p);
        assert.equal(r.columnRuledRows, 0);
        assert.deepEqual(r.earnings, legacy.earnings);
        assert.deepEqual(r.issues, legacy.issues);
    }
});
test('a numeric token substantially crossing a selected border creates a structural issue', () => {
    const p = basic();
    p[1] = columnRuled(p[1]);
    const r = extractRegistryLayout(p);
    assert.ok(r.issues.some((i) => i.code === 'column-boundary'));
});
test('geometry cannot silently remove a benefit hint from the previous role column', () => {
    const p = basic();
    p[1] = columnRuled(p[1]);
    p[1].runs = p[1].runs.map((w) =>
        w.text === 'Munkaviszony' ? word('GYED', 344, 140) : w.text === '123456' ? word(123456, 445, 140) : w,
    );
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.earnings[0].category, 'conditional-benefit');
});

// Two independently invented fragments of an open earnings row. The next
// page has a separate anchor-free band under a repeated semantic header.
const splitEdges = [40, ...earn.slice(1).map((x, i) => (x + earn[i]) / 2), 775];
function splitRow(prefix = 'Munkaviszonyban', suffix = 'álló dolgozó') {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...erow(1, 140).filter((w) => w.text !== 'Munkaviszony'),
            word(prefix, 390, 140),
        ]),
        [118],
    );
    p[1].verticalRules = splitEdges.map((x) => ({ x, top: 118, bottom: 190 }));
    p.push(ruled(page(3, [...head('earnings', 100), word(suffix, 390, 135), ...erow(2, 170)]), [118, 150, 190]));
    p[2].verticalRules = splitEdges.map((x) => ({ x, top: 118, bottom: 190 }));
    return p;
}
test('open row and separate ruled leading fragment reconstruct the previous label only', () => {
    const r = extractRegistryLayout(splitRow());
    assert.deepEqual(r.issues, []);
    assert.equal(r.continuedRows, 1);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['employee', 'employee'],
    );
    assert.equal(r.earnings[0].regular, 123456);
    assert.equal(r.earnings[1].regular, 123456);
});
test('ruled split conditional benefit stays with previous row, not following employment', () => {
    const r = extractRegistryLayout(splitRow('ápolási', 'díj'));
    assert.deepEqual(r.issues, []);
    assert.equal(r.continuedRows, 1);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['conditional-benefit', 'employee'],
    );
});
test('known conditional evidence survives a descriptive continuation', () => {
    const r = extractRegistryLayout(splitRow('GYED', 'folytatás'));
    assert.equal(r.continuedRows, 1);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['conditional-benefit', 'employee'],
    );
});
test('closed previous row is not promoted by a ruled continuation', () => {
    const p = splitRow();
    p[1].horizontalRules.push({ y: 190, left: 40, right: 775 });
    const r = extractRegistryLayout(p);
    assert.equal(r.continuedRows, 0);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['ambiguous', 'ambiguous'],
    );
});
test('missing or conflicting continuation grid cannot establish ownership', () => {
    const p = splitRow();
    p[2].verticalRules = p[2].verticalRules.filter((r) => r.x !== 422.5);
    const r = extractRegistryLayout(p);
    assert.equal(r.continuedRows, 0);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['ambiguous', 'ambiguous'],
    );
});
test('serial discontinuity prevents ruled joining', () => {
    const p = splitRow();
    p[2].runs = p[2].runs.map((w) => (w.text === '2' ? { ...w, text: '3' } : w));
    const r = extractRegistryLayout(p);
    assert.equal(r.continuedRows, 0);
    assert.ok(r.issues.some((i) => i.code === 'serial-sequence'));
});
test('unanchored continuation amount blocks review rather than silently dropping money', () => {
    const p = splitRow();
    p[2].runs.push(word(98765, 495, 135));
    const r = extractRegistryLayout(p);
    assert.equal(r.continuedRows, 0);
    assert.ok(r.issues.some((i) => i.code === 'unanchored-cell'));
});
test('multiple anchors in open bottom band are not ownership evidence', () => {
    const p = splitRow();
    p[1].runs.push(...erow(2, 165));
    p[2].runs = p[2].runs.map((w) => (w.text === '2' ? { ...w, text: '3' } : w));
    const r = extractRegistryLayout(p);
    assert.equal(r.continuedRows, 0);
});
test('open bottom row can retain long role text inside continuous vertical rules', () => {
    const p = splitRow();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszonyban' ? word('Munkaviszonyban', 390, 182) : w));
    const r = extractRegistryLayout(p);
    assert.equal(r.continuedRows, 1);
    assert.equal(r.earnings[0].category, 'employee');
});
test('ruled leading fragment after a skipped page is not treated as a verified continuation', () => {
    const p = splitRow();
    p[2].page = 4;
    const r = extractRegistryLayout(p);
    assert.equal(r.continuedRows, 0);
    assert.ok(r.issues.some((i) => i.code === 'unowned-continuation'));
});

// A headerless page can only inherit an immediately preceding ruled schema.
function headerlessPage(split = true) {
    const p = splitRow();
    p[2].runs = p[2].runs.slice(head('earnings', 100).length);
    if (!split) {
        p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszonyban' ? word('Munkaviszony', 390, 140) : w));
        p[1].horizontalRules.push({ y: 190, left: 40, right: 775 });
        p[2].runs = p[2].runs.filter((w) => w.text !== 'álló dolgozó');
        p[2].horizontalRules = p[2].horizontalRules.filter((r) => r.y !== 118);
    }
    return p;
}
test('headerless ruled earnings page inherits adjacent schema and joins a split role', () => {
    const r = extractRegistryLayout(headerlessPage());
    assert.deepEqual(r.issues, []);
    assert.equal(r.headerlessPages, 1);
    assert.equal(r.continuedRows, 1);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['employee', 'employee'],
    );
    assert.equal(r.earnings[1].regular, 123456);
});
test('closed rows can continue across multiple consecutive headerless pages', () => {
    const p = headerlessPage(false);
    p.push({ ...p[2], page: 4, runs: erow(3, 170) });
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.headerlessPages, 2);
    assert.deepEqual(
        r.earnings.map((r) => r.serial),
        [1, 2, 3],
    );
});
test('headerless insurance table inherits only its own semantic columns', () => {
    const edges = [40, ...ins.slice(1).map((x, i) => (x + ins[i]) / 2), 445, 510];
    const make = (n, runs) => ({
        ...ruled(page(n, runs), [118, 160], ins),
        verticalRules: edges.map((x) => ({ x, top: 118, bottom: 160 })),
    });
    const r = extractRegistryLayout([
        make(1, [...head('insurance', 100), ...irow(1, 140)]),
        make(2, irow(2, 140)),
        { ...basic()[1], page: 3 },
    ]);
    assert.deepEqual(r.issues, []);
    assert.equal(r.headerlessPages, 1);
    assert.deepEqual(
        r.insurance.map((r) => r.recognisedDays),
        [366, 366],
    );
});
test('headerless schema is refused on missing or changed geometry', () => {
    for (const change of [
        (p) => {
            p[2].verticalRules = [];
        },
        (p) => {
            p[2].horizontalRules = [];
        },
        (p) => {
            p[1].verticalRules = [];
        },
        (p) => {
            p[2].verticalRules = p[2].verticalRules.map((r, i) => (i === 7 ? { ...r, x: r.x + 12 } : r));
        },
        (p) => {
            p[2].width = 850;
        },
        (p) => {
            p[2].page = 4;
        },
    ]) {
        const p = headerlessPage();
        change(p);
        const r = extractRegistryLayout(p);
        assert.equal(r.headerlessPages, 0);
        assert.equal(r.earnings.length, 1);
        assert.ok(r.issues.some((i) => i.code === 'unrecognised-page'));
    }
});
test('headerless continuation cannot skip or duplicate serials', () => {
    for (const serial of ['1', '3']) {
        const p = headerlessPage();
        p[2].runs = p[2].runs.map((w) => (w.text === '2' ? { ...w, text: serial } : w));
        const r = extractRegistryLayout(p);
        assert.equal(r.headerlessPages, 0);
        assert.ok(r.issues.length);
    }
});
test('unrecognised explicit header is never treated as a missing header', () => {
    const p = headerlessPage();
    p[2].runs.push(word('Sorszám', 65, 80));
    const r = extractRegistryLayout(p);
    assert.equal(r.headerlessPages, 0);
    assert.ok(r.issues.some((i) => i.code === 'unrecognised-header'));
});
test('headerless leading financial cells are not silently discarded', () => {
    const p = headerlessPage();
    p[2].runs.push(word(12345, 495, 135));
    const r = extractRegistryLayout(p);
    assert.equal(r.headerlessPages, 0);
    assert.ok(r.issues.length);
});
test('headerless table with extra unbounded row is rejected', () => {
    const p = headerlessPage(false);
    p[2].runs.push(...erow(3, 210));
    const r = extractRegistryLayout(p);
    assert.equal(r.headerlessPages, 0);
    assert.ok(r.issues.length);
});
test('headerless continuation retains conditional benefit evidence', () => {
    const p = headerlessPage();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszonyban' ? word('ápolási', 390, 140) : w));
    p[2].runs = p[2].runs.map((w) => (w.text === 'álló dolgozó' ? word('díj', 390, 135) : w));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.headerlessPages, 1);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['conditional-benefit', 'employee'],
    );
});
test('a rejected page cannot supply a schema to a later page', () => {
    const p = headerlessPage();
    p[2].verticalRules = [];
    p.push({ ...headerlessPage()[2], page: 4 });
    const r = extractRegistryLayout(p);
    assert.equal(r.headerlessPages, 0);
    assert.equal(r.earnings.length, 1);
    assert.ok(r.issues.length >= 2);
});
test('an extra short vertical rule at the anchor invalidates inherited schema', () => {
    const p = headerlessPage(false);
    p[2].verticalRules.push({ x: 480, top: 165, bottom: 175 });
    const r = extractRegistryLayout(p);
    assert.equal(r.headerlessPages, 0);
    assert.ok(r.issues.length);
});
test('an open prior row requires a separately ruled descriptive continuation on a headerless page', () => {
    const p = headerlessPage(false);
    p[1].horizontalRules = p[1].horizontalRules.filter((r) => r.y !== 190);
    const r = extractRegistryLayout(p);
    assert.equal(r.headerlessPages, 0);
    assert.ok(r.issues.length);
});

// The registry's enumerated employment-group label is a category hint, not
// an open-ended match for any text containing the word munkaviszony.
const employmentGroup =
    'Munkaviszony jellegű jogviszony: munkaviszony, országgyűlési képviselő, közalkalmazotti, közszolgálati, bírósági (ügyészségi) szolgálati jogviszony, igazságügyi alkalmazotti szolgálati viszony';
const groupLines = [
    'Munkaviszony jellegű',
    'jogviszony: munkaviszony,',
    'országgyűlési képviselő,',
    'közalkalmazotti,',
    'közszolgálati, bírósági',
    '(ügyészségi) szolgálati',
    'jogviszony, igazságügyi',
    'alkalmazotti szolgálati',
    'viszony',
];
function forwardSplit(prefix = 'Munkaviszonyban', suffix = 'álló dolgozó') {
    const p = basic();
    p[1] = ruled(page(2, [...head('earnings', 100), ...erow(1, 140), word(prefix, 390, 175)]), [118, 160]);
    p[1].verticalRules = splitEdges.map((x) => ({ x, top: 118, bottom: 190 }));
    p.push(
        ruled(
            page(3, [
                ...head('earnings', 100),
                ...erow(2, 150).filter((w) => w.text !== 'Munkaviszony'),
                word(suffix, 390, 140),
            ]),
            [118, 190],
        ),
    );
    p[2].verticalRules = splitEdges.map((x) => ({ x, top: 118, bottom: 190 }));
    return p;
}
test('complete enumerated employment group is recognised in a ruled tall row', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...erow(1, 185).filter((w) => w.text !== 'Munkaviszony'),
            ...groupLines.map((text, i) => word(text, 390, 130 + 12 * i)),
        ]),
        [118, 240],
    );
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.earnings[0].category, 'employee');
    assert.equal(JSON.stringify(r).includes(employmentGroup), false);
});
test('unknown or conditional extensions to the employment label are not ordinary', () => {
    for (const [extra, expected] of [
        [' egyéb jogviszony', 'other'],
        [' GYES', 'conditional-benefit'],
    ]) {
        const p = basic();
        p[1] = ruled(
            page(2, [
                ...head('earnings', 100),
                ...erow(1, 185).filter((w) => w.text !== 'Munkaviszony'),
                ...groupLines.map((text, i) => word(text, 390, 130 + 12 * i)),
                word(extra.trim(), 390, 235),
            ]),
            [118, 250],
        );
        const r = extractRegistryLayout(p);
        assert.equal(r.earnings[0].category, expected);
    }
});
test('trailing anchor-free description is joined to next numbered row, not previous row', () => {
    const r = extractRegistryLayout(forwardSplit());
    assert.deepEqual(r.issues, []);
    assert.equal(r.continuedRows, 1);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['employee', 'employee'],
    );
    assert.deepEqual(
        r.earnings.map((r) => r.regular),
        [123456, 123456],
    );
});
test('forward split of enumerated employment label reconstructs the full label', () => {
    const p = forwardSplit('Munkaviszony', 'jellegű jogviszony:');
    const suffix = [
        'jellegű jogviszony:',
        'munkaviszony,',
        'országgyűlési képviselő,',
        'közalkalmazotti,',
        'közszolgálati, bírósági',
        '(ügyészségi) szolgálati',
        'jogviszony, igazságügyi',
        'alkalmazotti szolgálati',
        'viszony',
    ];
    p[2] = ruled(
        page(3, [
            ...head('earnings', 100),
            ...erow(2, 185).filter((w) => w.text !== 'Munkaviszony'),
            ...suffix.map((text, i) => word(text, 390, 130 + 12 * i)),
        ]),
        [118, 240],
    );
    p[2].verticalRules = splitEdges.map((x) => ({ x, top: 118, bottom: 240 }));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.continuedRows, 1);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['employee', 'employee'],
    );
});
test('forward split benefit evidence is not assigned to preceding salary row', () => {
    const r = extractRegistryLayout(forwardSplit('ápolási', 'díj'));
    assert.deepEqual(r.issues, []);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['employee', 'conditional-benefit'],
    );
});
test('forward employer-only fragment requires adjacency but does not change category', () => {
    const p = forwardSplit('Minta', 'Munkaviszony');
    p[1].runs = p[1].runs.map((w) => (w.y === 175 ? word('Minta', 295, 175) : w));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.continuedRows, 0);
    assert.deepEqual(
        r.earnings.map((r) => r.category),
        ['employee', 'employee'],
    );
});
test('unowned forward fragments fail closed at end, skipped page, wrong serial or changed grid', () => {
    for (const change of [
        (p) => p.pop(),
        (p) => {
            p[2].page = 4;
        },
        (p) => {
            p[2].runs = p[2].runs.map((w) => (w.text === '2' ? { ...w, text: '3' } : w));
        },
        (p) => {
            p[2].verticalRules = p[2].verticalRules.map((r, i) => (i === 7 ? { ...r, x: r.x + 10 } : r));
        },
        (p) => {
            p[2].verticalRules = [];
        },
    ]) {
        const p = forwardSplit();
        change(p);
        const r = extractRegistryLayout(p);
        assert.ok(r.issues.some((i) => i.code === 'unowned-continuation'));
        assert.equal(r.continuedRows, 0);
    }
});
test('a financial fragment in the trailing band prevents forward joining', () => {
    const p = forwardSplit();
    p[1].runs.push(word(92837, 495, 175));
    const r = extractRegistryLayout(p);
    assert.ok(r.issues.some((i) => i.code === 'unanchored-cell'));
    assert.equal(r.continuedRows, 0);
});

test('sole proprietor is identified without making it an ordinary employee', () => {
    const p = basic();
    for (const pg of p)
        pg.runs = pg.runs.map((w) => (w.text === 'Munkaviszony' ? { ...w, text: 'Egyéni vállalkozó' } : w));
    const r = extractRegistryLayout(p);
    assert.equal(r.insurance[0].category, 'self-employed');
    assert.equal(r.earnings[0].category, 'self-employed');
});

for (const [label, category] of [
    ['Társas vállalkozó', 'company-member'],
    ['Kft. tag', 'company-member'],
    ['Társas vállalkozás biztosított (főfoglalkozású) tagja (JEL)', 'primary-company-member'],
    ['Munkaviszony és egyéb biztosítási jogviszony (JENYI)', 'mixed-insured'],
    ['Megbízási jogviszony', 'contractor'],
    ['Vállalkozói járadék', 'conditional-benefit'],
    ['Egyéni vállalkozó GYES', 'conditional-benefit'],
    ['Egyéni vállalkozó (ismeretlen változat)', 'other'],
])
    test(`recognises registry label without assuming netting: ${label}`, () => {
        const p = basic();
        for (const pg of p)
            pg.runs = pg.runs.map((w) =>
                w.text === 'Munkaviszony' ? word(label, pg.page === 1 ? 345 : 390, 140, 42) : w,
            );
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        assert.equal(r.insurance[0].category, category);
        assert.equal(r.earnings[0].category, category);
    });

test('Specific benefit hints require an exact complete label and an unambiguous ruled row', () => {
    for (const [label, expected] of [
        ['GYES', 'gyes'],
        ['gyermekgondozást segítő ellátás', 'gyes'],
        ['gyermekgondozási segély', 'gyes'],
        ['gyermekgondozási segély (GYES)', 'gyes'],
        ['Munkanélküli járadékban részesülő', 'unemploymentAllowance'],
        ['Munkanélküli-járadékban részesülő', 'unemploymentAllowance'],
        ['munkanélküli járadék', 'unemploymentAllowance'],
        ['munkanélküli járadék egyéb', undefined],
        ['GYED', 'gyed'],
        ['gyermekgondozási díj', 'gyed'],
        ['GYET', 'gyet'],
        ['gyermeknevelési támogatás', 'gyet'],
        ['álláskeresési járadék', 'jobseekerAllowance'],
        ['nyugdíj előtti álláskeresési segély', undefined],
        ['GYES egyéb jogviszony', undefined],
    ]) {
        const p = basic();
        p[1] = ruled(
            page(2, [
                ...head('earnings', 100),
                ...erow(1, 140).filter((w) => w.text !== 'Munkaviszony'),
                word(label, 390, 140, 50),
            ]),
            [118, 160],
        );
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        assert.equal(r.earnings[0].category, 'conditional-benefit');
        assert.equal(r.earnings[0].benefitKind, expected);
    }
    const p = basic();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszony' ? word('GYES', 390, 140) : w));
    assert.equal(extractRegistryLayout(p).earnings[0].benefitKind, undefined);
});
test('GYES hint is revoked when a following page adds ambiguous continuation text', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...erow(1, 140).filter((w) => w.text !== 'Munkaviszony'),
            word('GYES', 390, 140),
        ]),
        [118, 160],
    );
    p.push(page(3, [...head('earnings', 100), word('egyéb jogviszony', 390, 130), ...erow(2, 160)]));
    const r = extractRegistryLayout(p);
    assert.equal(r.earnings[0].category, 'conditional-benefit');
    assert.equal(r.earnings[0].benefitKind, undefined);
});

test('only an exact ruled ordinary sickness label preserves the full-value hint', () => {
    for (const [label, expected] of [
        ['Táppénz', true],
        ['Baleseti táppénz', undefined],
        ['Fizetés nélküli szabadság', undefined],
        ['Táppénz egyéb', undefined],
    ]) {
        const p = basic();
        p[1] = ruled(
            page(2, [
                ...head('earnings', 100),
                ...row(earn, 140, [
                    1,
                    '2004.01.05.',
                    '2004.01.06.',
                    2,
                    null,
                    label,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                ]),
            ]),
            [118, 160],
        );
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        assert.equal(r.earnings[0].sicknessBenefit, expected);
    }
    const p = basic();
    p[1].runs.push(
        ...row(earn, 170, [
            2,
            '2004.01.05.',
            '2004.01.06.',
            2,
            null,
            'Táppénz',
            null,
            null,
            null,
            null,
            null,
            null,
            null,
        ]),
    );
    assert.equal(extractRegistryLayout(p).earnings[1].sicknessBenefit, undefined);
});
test('sickness hint is revoked by ambiguous cross-page continuation', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...row(earn, 140, [
                1,
                '2004.01.05.',
                '2004.01.06.',
                2,
                null,
                'Táppénz',
                null,
                null,
                null,
                null,
                null,
                null,
                null,
            ]),
        ]),
        [118, 160],
    );
    p.push(page(3, [...head('earnings', 100), word('egyéb jogviszony', 390, 130), ...erow(2, 160)]));
    assert.equal(extractRegistryLayout(p).earnings[0].sicknessBenefit, undefined);
});

// Independently invented geometry: the PDF text layer merges two dates and
// employer words, so proportional character widths cross the date dividers.
function mergedDateRow() {
    const p = basic();
    p[0] = ruled(
        page(1, [
            ...head('insurance', 100),
            ...irow(1, 140).filter((w) => !w.text.startsWith('2004.') && w.text !== 'Minta'),
            { text: '2004.01.01. 2004.12.31. Példa Intézet', x: 96, y: 140, width: 190 },
        ]),
        [118, 160],
        ins,
    );
    p[0].verticalRules = [40, 90, 145, 200, 300, 380, 445].map((x) => ({ x, top: 118, bottom: 160 }));
    return p;
}
test('merged insurance date pair and employer text retain exact dates with closed grid evidence', () => {
    const p = mergedDateRow();
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.columnRuledRows, 1);
    assert.deepEqual(r.insurance, [
        { page: 1, serial: 1, start: '2004-01-01', end: '2004-12-31', category: 'employee', recognisedDays: 366 },
    ]);
    assert.ok(!JSON.stringify(r).includes('Intézet'));
});
test('standalone date crossing still triggers a structural warning', () => {
    const p = mergedDateRow();
    p[0].runs = p[0].runs.flatMap((w) =>
        w.text.includes('Példa')
            ? [word('2004.01.01.', 121, 140, 66), word('2004.12.31.', 175, 140, 40), word('Minta', 245, 140)]
            : [w],
    );
    assert.ok(extractRegistryLayout(p).issues.some((i) => i.code === 'column-boundary'));
});
test('merged date exception does not cover an open row, numeric suffix or a run entering the role cell', () => {
    for (const change of [
        (p) => {
            p[0].horizontalRules.pop();
        },
        (p) => {
            p[0].runs.find((w) => w.text.includes('Példa')).text = '2004.01.01. 2004.12.31. Példa 1234567';
        },
        (p) => {
            p[0].runs.find((w) => w.text.includes('Példa')).width = 220;
        },
    ]) {
        const p = mergedDateRow();
        change(p);
        assert.ok(extractRegistryLayout(p).issues.length);
    }
});
function closingFixture() {
    const p = basic();
    p[1] = ruled(p[1], [118, 160]);
    p[1].verticalRules = splitEdges.map((x) => ({ x, top: 118, bottom: 160 }));
    p.push(
        page(3, [
            word('Minta Vármegyei Kormányhivatal', 420, 50),
            word('Név: Fiktív Minta TAJ:000000000 Ügyszám: TESZT/0', 420, 80),
            word('Kelt: Mintaváros, 2005.01.01', 180, 120),
            word('3', 790, 560),
        ]),
    );
    return p;
}
test('final administrative suffix is not treated as a missing table', () => {
    const r = extractRegistryLayout(closingFixture());
    assert.deepEqual(r.issues, []);
    assert.equal(r.earnings.length, 1);
    assert.equal(r.requiresReview, true);
    assert.ok(!JSON.stringify(r).includes('Fiktív'));
});
test('closed earnings table does not require specific footer text or identity fields', () => {
    const p = closingFixture(),
        expected = extractRegistryLayout(p.slice(0, 2));
    p[2].runs = [word('Tetszőleges megjegyzés 10 nappal', 300, 120)];
    assert.deepEqual(extractRegistryLayout(p), expected);
});
test('administrative suffix can span multiple pages with arbitrary prose', () => {
    const p = closingFixture(),
        expected = extractRegistryLayout(p.slice(0, 2));
    p[2].runs = [word('Első megjegyzés', 300, 120), word('3', 790, 560)];
    p.push(
        page(4, [
            word('Második megjegyzés', 300, 120),
            word('Kelt: Mintaváros, 2005.01.01', 180, 150),
            word('4', 790, 560),
        ]),
    );
    assert.deepEqual(extractRegistryLayout(p), expected);
});
test('footer below the final closed earnings row is outside the data body', () => {
    const p = closingFixture().slice(0, 2),
        expected = extractRegistryLayout(p);
    p[1].runs.push(
        word('GYED', 390, 195),
        word('Kelt: Mintaváros,', 260, 220),
        word('2005.01.01', 120, 220),
        word('2', 65, 560),
    );
    assert.deepEqual(extractRegistryLayout(p), expected);
});
test('footer can start below the earnings table and finish on another page', () => {
    const p = closingFixture(),
        expected = extractRegistryLayout(p.slice(0, 2));
    p[1].runs.push(word('* Egy magyarázat', 300, 200), word('** Munkabérrel ellátatlan napok száma', 390, 220));
    p[2].runs = [word('Kelt: Mintaváros, 2005.01.01', 180, 120), word('3', 790, 560)];
    assert.deepEqual(extractRegistryLayout(p), expected);
});
test('suffix exception rejects potential extra records, numeric fragments, unknown grids and open tables', () => {
    for (const change of [
        (p) => p[2].runs.push(...erow(2, 180)),
        (p) => p[2].runs.push(word(12345, 450, 180)),
        (p) => {
            p[2].runs = p[2].runs.map((w) => (w.text === '3' ? { ...w, text: '4' } : w));
        },
        (p) => {
            p[2].runs = [];
        },
        (p) => {
            p[2].horizontalRules = [{ y: 180, left: 40, right: 775 }];
        },
        (p) => {
            p[2].verticalRules = splitEdges.map((x) => ({ x, top: 118, bottom: 160 }));
        },
        (p) => {
            p[1].verticalRules = [];
        },
        (p) => {
            p[1].horizontalRules.pop();
        },
        (p) => {
            p[1].verticalRules = splitEdges.map((x) => ({ x, top: 118, bottom: 190 }));
        },
    ]) {
        const p = closingFixture();
        change(p);
        assert.ok(extractRegistryLayout(p).issues.some((i) => i.code === 'unrecognised-page'));
    }
});
test('unruled date pair below a closed earnings grid is not ignored', () => {
    const p = closingFixture().slice(0, 2);
    p[1].runs.push(...erow(2, 200));
    assert.ok(extractRegistryLayout(p).issues.some((i) => i.code === 'unrecognised-page'));
});
test('a closed earnings page followed by another earnings page keeps all records', () => {
    for (const explicit of [true, false]) {
        const p = closingFixture().slice(0, 2);
        p.push({
            ...ruled(page(3, [...(explicit ? head('earnings', 100) : []), ...erow(2, 140)]), [118, 160]),
            verticalRules: splitEdges.map((x) => ({ x, top: 118, bottom: 160 })),
        });
        p.push(page(4, [word('Kelt: Mintaváros, 2005.01.01', 180, 120)]));
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        assert.deepEqual(
            r.earnings.map((r) => r.serial),
            [1, 2],
        );
    }
});
test('unrecognised intervening page before further table records is not a footer', () => {
    const p = closingFixture();
    p.push(page(4, [...head('earnings', 100), ...erow(2, 140)]));
    const r = extractRegistryLayout(p);
    assert.ok(r.issues.some((i) => i.code === 'unrecognised-page'));
    assert.equal(r.earnings.length, 2);
});

test('exact public employee aliases are ordinary employment hints in both tables', () => {
    for (const label of ['Közalkalmazott', 'közalkalmazotti jogviszony', 'KÖZALKALMAZOTT']) {
        const p = basic();
        for (const pg of p)
            pg.runs = pg.runs.map((w) =>
                w.text === 'Munkaviszony' ? word(label, w.x + w.width / 2, w.y, Math.min(76, label.length * 3)) : w,
            );
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        assert.equal(r.insurance[0].category, 'employee');
        assert.equal(r.earnings[0].category, 'employee');
        assert.equal(r.earnings[0].regular, 123456);
    }
});
test('wrapped public employment labels retain ordinary classification', () => {
    const p = basic();
    for (const pg of p) {
        const center = pg.page === 1 ? 345 : 390;
        pg.runs = pg.runs.filter((w) => w.text !== 'Munkaviszony');
        pg.runs.push(word('Közalkalmazotti', center, 134), word('jogviszony', center, 146));
    }
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.insurance[0].category, 'employee');
    assert.equal(r.earnings[0].category, 'employee');
});
test('broader work relationships, special regimes and qualified public labels are not ordinary aliases', () => {
    for (const label of [
        'Munkavégzésre irányuló egyéb jogviszony',
        'Közalkalmazotti jogviszony EKHO',
        'EKHO',
        'Közalkalmazotti jogviszony megszűnt',
    ]) {
        const p = basic();
        p[1] = page(2, [
            ...head('earnings', 100),
            ...erow(1, 180).filter((w) => w.text !== 'Munkaviszony'),
            word(label, 390, 180, 60),
        ]);
        const r = extractRegistryLayout(p);
        assert.equal(
            r.earnings[0]?.category,
            label === 'Munkavégzésre irányuló egyéb jogviszony'
                ? 'other-work'
                : label.includes('EKHO')
                  ? 'ekho'
                  : 'other',
            JSON.stringify({ label, issues: r.issues }),
        );
    }
    const p = basic();
    p[1] = page(2, [
        ...head('earnings', 100),
        ...erow(1, 180).filter((w) => w.text !== 'Munkaviszony'),
        word('Megbízási jogviszony', 390, 180, 60),
    ]);
    assert.equal(extractRegistryLayout(p).earnings[0].category, 'contractor');
});

test('broad contractual label is preserved in both tables, not a mandate alias', () => {
    const p = basic();
    for (const pg of p)
        pg.runs = pg.runs.map((w) =>
            w.text === 'Munkaviszony' ? word('Munkavégzésre irányuló egyéb jogviszony', w.x + w.width / 2, w.y, 60) : w,
        );
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.insurance[0].category, 'other-work');
    assert.equal(r.earnings[0].category, 'other-work');
});

test('explicit EKHO hints in both tables are not ordinary categories or verified amounts', () => {
    for (const label of [
        'EKHO',
        'Megbízási jogviszony (ekho)',
        'Közalkalmazotti jogviszony EKHO',
        'Egyszerűsített közteherviselési hozzájárulás',
    ]) {
        const p = basic();
        for (const pg of p)
            pg.runs = pg.runs.map((w) => (w.text === 'Munkaviszony' ? word(label, w.x + w.width / 2, w.y, 60) : w));
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        assert.equal(r.insurance[0].category, 'ekho');
        assert.equal(r.earnings[0].category, 'ekho');
    }
});

test('ambiguous EKHO continuation preserves the signal for both possible owners', () => {
    const p = basic();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszony' ? word('Egyszerűsített', 390, 140) : w));
    p.push(page(3, [...head('earnings', 100), word('közteherviselési hozzájárulás', 390, 130, 60), ...erow(2, 160)]));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.ok(r.earnings.every((r) => r.ekhoEvidence));
});
test('explicit EKHO and benefit signals can coexist without discarding either', () => {
    const p = basic();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszony' ? word('GYED EKHO', 390, 140) : w));
    const r = extractRegistryLayout(p);
    assert.equal(r.earnings[0].category, 'conditional-benefit');
    assert.equal(r.earnings[0].ekhoEvidence, true);
});

test('only an exact closed ruled unpaid leave label provides the leave hint', () => {
    for (const [label, expected] of [
        ['Fizetés nélküli szabadság', true],
        ['Táppénz', undefined],
        ['Baleseti táppénz', undefined],
        ['Fizetés nélküli szabadság egyéb', undefined],
    ]) {
        const p = basic();
        p[1] = ruled(
            page(2, [
                ...head('earnings', 100),
                ...row(earn, 140, [
                    1,
                    '2004.01.05.',
                    '2004.01.06.',
                    2,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                ]),
                word(label, 390, 140, 50),
            ]),
            [118, 160],
        );
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        assert.equal(r.earnings[0].unpaidLeave, expected);
    }
    const p = basic();
    p[1].runs.push(
        ...row(earn, 170, [2, '2004.01.05.', '2004.01.06.', 2, null, null, null, null, null, null, null, null, null]),
        word('Fizetés nélküli szabadság', 390, 170, 50),
    );
    assert.equal(extractRegistryLayout(p).earnings[1].unpaidLeave, undefined);
});
test('unpaid leave hint is revoked by ambiguous continuation', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...row(earn, 140, [
                1,
                '2004.01.05.',
                '2004.01.06.',
                2,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
            ]),
            word('Fizetés nélküli szabadság', 390, 140, 50),
        ]),
        [118, 160],
    );
    p.push(page(3, [...head('earnings', 100), word('egyéb jogviszony', 390, 130), ...erow(2, 160)]));
    assert.equal(extractRegistryLayout(p).earnings[0].unpaidLeave, undefined);
});

test('historical tax-exempt regular earnings and bonuses remain separate source columns', () => {
    const p = [
        page(1, [
            ...head('insurance', 100),
            ...row(ins, 140, [1, '1988.01.01.', '1988.12.31.', 'Minta', 'Munkaviszony', 366]),
        ]),
        page(2, [
            ...head('earnings', 100),
            ...row(earn, 140, [
                1,
                '1988.01.01.',
                '1988.12.31.',
                null,
                'Minta',
                'Munkaviszony',
                93000,
                15000,
                null,
                2000,
                5000,
                null,
                11500,
            ]),
        ]),
    ];
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    const e = r.earnings[0];
    assert.equal(e.regular, 93000);
    assert.equal(e.bonus, 15000);
    assert.equal(e.exemptRegular, 2000);
    assert.equal(e.exemptBonus, 5000);
    assert.equal(e.profitShare, null);
    assert.equal(e.paidPensionContribution, 11500);
});

test('historical profit-share cell is separate from taxable and exempt bonuses', () => {
    const p = [
        page(1, [
            ...head('insurance', 100),
            ...row(ins, 140, [1, '1988.01.01.', '1988.12.31.', 'Minta', 'Munkaviszony', 366]),
        ]),
        page(2, [
            ...head('earnings', 100),
            ...row(earn, 140, [
                1,
                '1988.01.01.',
                '1988.12.31.',
                null,
                'Minta',
                'Munkaviszony',
                93000,
                15000,
                7000,
                2000,
                5000,
                null,
                12200,
            ]),
        ]),
    ];
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    const e = r.earnings[0];
    assert.equal(e.profitShare, 7000);
    assert.equal(e.bonus, 15000);
    assert.equal(e.exemptBonus, 5000);
});

test('paid sick leave is preserved separately and never classified as sickness benefit or unpaid leave', () => {
    for (const label of ['Betegszabadság', 'Betegszabadság / táppénz']) {
        const p = basic();
        p[1] = ruled(
            page(2, [
                ...head('earnings', 100),
                ...row(earn, 140, [
                    1,
                    '2004.01.05.',
                    '2004.01.06.',
                    2,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                ]),
                word(label, 390, 140, 50),
            ]),
            [118, 160],
        );
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        const e = r.earnings[0];
        assert.equal(e.paidSickLeaveEvidence, true);
        assert.notEqual(e.category, 'unpaid');
        assert.equal(e.sicknessBenefit, undefined);
        assert.equal(e.unpaidLeave, undefined);
    }
});
test('paid sick leave evidence survives an ambiguous continuation', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...row(earn, 140, [
                1,
                '2004.01.05.',
                '2004.01.06.',
                2,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
            ]),
            word('Betegszabadság', 390, 140, 50),
        ]),
        [118, 160],
    );
    p.push(page(3, [...head('earnings', 100), word('egyéb jogviszony', 390, 130), ...erow(2, 160)]));
    assert.equal(extractRegistryLayout(p).earnings[0].paidSickLeaveEvidence, true);
});

test('accident sickness has its own exact ruled hint, distinct from ordinary sickness', () => {
    for (const [label, expected] of [
        ['Baleseti táppénz', true],
        ['Táppénz', undefined],
        ['Baleseti táppénz egyéb', undefined],
        ['Passzív táppénz', undefined],
        ['Gyermekápolási táppénz', undefined],
        ['Baleseti járadék', undefined],
    ]) {
        const p = basic();
        p[1] = ruled(
            page(2, [
                ...head('earnings', 100),
                ...row(earn, 140, [
                    1,
                    '2016.01.05.',
                    '2016.01.06.',
                    2,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                ]),
                word(label, 390, 140, 50),
            ]),
            [118, 160],
        );
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        assert.equal(r.earnings[0].accidentSicknessBenefit, expected);
        if (expected) assert.equal(r.earnings[0].sicknessBenefit, undefined);
    }
});
test('accident sickness hint is revoked by ambiguous cross-page continuation', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...row(earn, 140, [
                1,
                '2016.01.05.',
                '2016.01.06.',
                2,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
            ]),
            word('Baleseti táppénz', 390, 140, 50),
        ]),
        [118, 160],
    );
    p.push(page(3, [...head('earnings', 100), word('egyéb jogviszony', 390, 130), ...erow(2, 160)]));
    assert.equal(extractRegistryLayout(p).earnings[0].accidentSicknessBenefit, undefined);
});
test('unruled accident sickness is not trusted full-value evidence', () => {
    const p = basic();
    p[1] = page(2, [
        ...head('earnings', 100),
        ...row(earn, 140, [
            1,
            '2016.01.05.',
            '2016.01.06.',
            2,
            null,
            'Baleseti táppénz',
            null,
            null,
            null,
            null,
            null,
            null,
            null,
        ]),
    ]);
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.earnings[0].category, 'unpaid');
    assert.equal(r.earnings[0].accidentSicknessBenefit, undefined);
});

test('exact passive sickness evidence is distinct in both ruled tables', () => {
    const p = basic();
    p[0] = ruled(
        page(1, [
            ...head('insurance', 100),
            ...row(ins, 140, [1, '2010.06.01.', '2010.06.30.', 'Minta', null, 30]),
            word('Passzív táppénz', 345, 140, 50),
        ]),
        [118, 160],
        ins,
    );
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...row(earn, 140, [
                1,
                '2010.06.01.',
                '2010.06.30.',
                30,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
            ]),
            word('Passzív táppénz', 390, 140, 50),
        ]),
        [118, 160],
    );
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    for (const a of [...r.insurance, ...r.earnings]) {
        assert.equal(a.category, 'passive-sickness');
        assert.equal(a.passiveSicknessBenefit, true);
        assert.equal(a.sicknessBenefit, undefined);
    }
});
test('unruled or qualified passive labels remain unresolved evidence', () => {
    for (const label of ['Passzív táppénz', 'Passzív táppénz egyéb', 'Baleseti passzív táppénz']) {
        const p = basic();
        p[1] = page(2, [
            ...head('earnings', 100),
            ...row(earn, 140, [
                1,
                '2010.06.01.',
                '2010.06.30.',
                30,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
            ]),
            word(label, 390, 140, 50),
        ]);
        const r = extractRegistryLayout(p);
        assert.equal(r.earnings[0].category, 'passive-sickness');
        assert.equal(r.earnings[0].passiveSicknessBenefit, undefined);
    }
});
test('ambiguous cross-page passive sickness revokes exact evidence and preserves review hint', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...row(earn, 140, [
                1,
                '2010.06.01.',
                '2010.06.30.',
                30,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
            ]),
            word('Passzív táppénz', 390, 140, 50),
        ]),
        [118, 160],
    );
    p.push(page(3, [...head('earnings', 100), word('egyéb jogviszony', 390, 130), ...erow(2, 160)]));
    const r = extractRegistryLayout(p);
    assert.equal(r.earnings[0].category, 'passive-sickness');
    assert.equal(r.earnings[0].passiveSicknessBenefit, undefined);
    assert.equal(r.earnings[1].category, 'passive-sickness');
});

test('GYÁP only trusts the exact ruled full label in the supported income window', () => {
    for (const [label, y, grid, expected, category] of [
        ['Gyermekápolási táppénz', 2013, true, true, 'unpaid'],
        ['GYERMEKÁPOLÁSI TÁPPÉNZ', 2019, true, true, 'unpaid'],
        ['Gyermekápolási táppénz', 2012, true, true, 'other'],
        ['Gyermekápolási táppénz', 2020, true, true, 'other'],
        ['Gyermekápolási táppénz', 2016, false, undefined, 'other'],
        ['Gyermekápolási táppénz egyéb', 2016, true, undefined, 'other'],
        ['GYÁP', 2016, true, undefined, 'other'],
        ['Táppénz', 2016, true, undefined, 'unpaid'],
        ['Baleseti táppénz', 2016, true, undefined, 'unpaid'],
    ]) {
        const p = basic(),
            q = page(2, [
                ...head('earnings', 100),
                ...row(earn, 140, [
                    1,
                    `${y}.01.05.`,
                    `${y}.01.06.`,
                    2,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                ]),
                word(label, 390, 140, 50),
            ]);
        p[1] = grid ? ruled(q, [118, 160]) : q;
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        const a = r.earnings[0];
        assert.equal(a.childCareSicknessBenefit, expected, label);
        assert.equal(a.category, category, label);
        if (expected) {
            assert.equal(a.sicknessBenefit, undefined);
            assert.equal(a.accidentSicknessBenefit, undefined);
        }
    }
});
test('ambiguous cross-page continuation revokes exact GYÁP evidence', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...row(earn, 140, [
                1,
                '2016.01.05.',
                '2016.01.06.',
                2,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
            ]),
            word('Gyermekápolási táppénz', 390, 140, 50),
        ]),
        [118, 160],
    );
    p.push(page(3, [...head('earnings', 100), word('egyéb jogviszony', 390, 130), ...erow(2, 160)]));
    const a = extractRegistryLayout(p).earnings[0];
    assert.equal(a.childCareSicknessBenefit, undefined);
    assert.notEqual(a.category, 'unpaid');
});

// Phase 95: lexical evidence is independent of the legal relationship.
for (const label of ['KATA', 'Egyéni vállalkozó (KATA)', 'Főállású kisadózó', 'Kisadózói jogviszony', 'Katás'])
    test(`KATA evidence in both tables: ${label}`, () => {
        const p = basic();
        for (const pg of p)
            pg.runs = pg.runs.map((w) => (w.text === 'Munkaviszony' ? word(label, w.x + w.width / 2, w.y, 60) : w));
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        assert.equal(r.insurance[0].kataEvidence, true);
        assert.equal(r.earnings[0].kataEvidence, true);
    });
test('KATA and benefit evidence coexist', () => {
    const p = basic();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszony' ? word('GYED KATA', 390, 140) : w));
    const r = extractRegistryLayout(p);
    assert.equal(r.earnings[0].category, 'conditional-benefit');
    assert.equal(r.earnings[0].kataEvidence, true);
});
test('ambiguous KATA continuation preserves both potential owners', () => {
    const p = basic();
    p.push(page(3, [...head('earnings', 100), word('KATA', 390, 130, 60), ...erow(2, 160)]));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.ok(r.earnings.every((r) => r.kataEvidence));
});

// Phase 98: agricultural producer is distinct from an ordinary entrepreneur.
for (const label of [
    'Mezőgazdasági őstermelő',
    'Őstermelő',
    'Őstermelői jogviszony',
    'Mezőgazdasági őstermelői jogviszony',
])
    test(`agricultural producer in both tables: ${label}`, () => {
        const p = basic();
        for (const pg of p)
            pg.runs = pg.runs.map((w) => (w.text === 'Munkaviszony' ? word(label, w.x + w.width / 2, w.y, 60) : w));
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        for (const row of [...r.insurance, ...r.earnings]) {
            assert.equal(row.category, 'agricultural-producer');
            assert.equal(row.agriculturalProducerEvidence, true);
        }
    });
test('agricultural producer and benefit hints coexist', () => {
    const p = basic();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszony' ? word('GYED őstermelő', 390, 140) : w));
    const r = extractRegistryLayout(p);
    assert.equal(r.earnings[0].category, 'conditional-benefit');
    assert.equal(r.earnings[0].agriculturalProducerEvidence, true);
});
test('ambiguous agricultural producer continuation preserves both potential owners', () => {
    const p = basic();
    p.push(page(3, [...head('earnings', 100), word('Őstermelő', 390, 130, 60), ...erow(2, 160)]));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.ok(r.earnings.every((r) => r.agriculturalProducerEvidence));
});

// Phase 100: explicit casual employment is not generic employee evidence.
for (const label of [
    'Alkalmi munkavállalói könyv',
    'AM-könyv',
    'Egyszerűsített foglalkoztatás',
    'EFO',
    'Alkalmi munka',
    'Mezőgazdasági idénymunka',
    'Turisztikai idénymunka',
    'Filmipari statiszta',
])
    test(`casual employment in both tables: ${label}`, () => {
        const p = basic();
        for (const pg of p)
            pg.runs = pg.runs.map((w) => (w.text === 'Munkaviszony' ? word(label, w.x + w.width / 2, w.y, 60) : w));
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        for (const row of [...r.insurance, ...r.earnings]) {
            assert.equal(row.category, 'casual-employment');
            assert.equal(row.casualEmploymentEvidence, true);
        }
    });
test('casual employment and benefit evidence coexist', () => {
    const p = basic();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszony' ? word('GYED EFO', 390, 140) : w));
    const r = extractRegistryLayout(p);
    assert.equal(r.earnings[0].category, 'conditional-benefit');
    assert.equal(r.earnings[0].casualEmploymentEvidence, true);
});
test('ambiguous casual employment continuation preserves both potential owners', () => {
    const p = basic();
    p.push(page(3, [...head('earnings', 100), word('EFO', 390, 130, 60), ...erow(2, 160)]));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.ok(r.earnings.every((r) => r.casualEmploymentEvidence));
});

test('broad historical unemployment label stays distinct from a specific allowance in both tables', () => {
    const p = basic();
    p[0] = ruled(
        page(1, [
            ...head('insurance', 100),
            ...irow(1, 140).filter((w) => w.text !== 'Munkaviszony'),
            word('Munkanélküli', 345, 134, 48),
            word('ellátásban részesülő', 345, 146, 60),
        ]),
        [118, 160],
        ins,
    );
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...erow(1, 140).filter((w) => w.text !== 'Munkaviszony'),
            word('Munkanélküli járadékban részesülő', 390, 140, 60),
        ]),
        [118, 160],
    );
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.insurance[0].category, 'conditional-benefit');
    assert.equal(r.insurance[0].benefitKind, 'historicalUnemploymentBenefit');
    assert.equal(r.earnings[0].benefitKind, 'unemploymentAllowance');
});
test('broad unemployment hint requires exact complete ruled evidence', () => {
    for (const [label, closed, expected] of [
        ['Munkanélküli ellátásban részesülő', true, 'historicalUnemploymentBenefit'],
        ['Munkanélküli ellátásban részesülő egyéb', true, undefined],
        ['Munkanélküli ellátásban részesülő', false, undefined],
        ['Munkanélküli', true, undefined],
    ]) {
        const p = basic();
        const a = page(1, [
            ...head('insurance', 100),
            ...irow(1, 140).filter((w) => w.text !== 'Munkaviszony'),
            word(label, 345, 140, 60),
        ]);
        p[0] = closed ? ruled(a, [118, 160], ins) : a;
        const r = extractRegistryLayout(p);
        assert.equal(r.insurance[0].category, 'conditional-benefit');
        assert.equal(r.insurance[0].benefitKind, expected);
    }
});

// A separately registered long-term mandate must not become an ordinary alias.
test('long-term mandate label is distinct in both tables', () => {
    const p = basic();
    for (const pg of p)
        pg.runs = pg.runs.map((w) =>
            w.text === 'Munkaviszony' ? word('Tartós megbízási jogviszony', w.x + w.width / 2, w.y, 60) : w,
        );
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.insurance[0].category, 'long-term-mandate');
    assert.equal(r.earnings[0].category, 'long-term-mandate');
});

// Phase 200: independent historical cooperative hint and optional workday column.
for (const label of ['Mezőgazdasági szövetkezeti tag', 'Mezőgazdasági termelőszövetkezeti tag'])
    test(`cooperative category in both tables: ${label}`, () => {
        const p = basic();
        for (const pg of p)
            pg.runs = pg.runs.map((w) => (w.text === 'Munkaviszony' ? word(label, w.x + w.width / 2, w.y, 40) : w));
        const r = extractRegistryLayout(p);
        assert.deepEqual(r.issues, []);
        for (const row of [...r.insurance, ...r.earnings]) {
            assert.equal(row.category, 'agricultural-cooperative');
            assert.equal(row.agriculturalCooperativeEvidence, true);
            assert.equal(row.agriculturalProducerEvidence, undefined);
        }
    });
test('ambiguous cross-page cooperative label preserves possible ownership', () => {
    const p = basic();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszony' ? word('Mezőgazdasági', 390, 140) : w));
    p.push(page(3, [...head('earnings', 100), word('szövetkezeti tag', 390, 130), ...erow(2, 160)]));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.ok(r.earnings.every((r) => r.agriculturalCooperativeEvidence));
});
function historicalColumn(value, missingBorder = false, header = '10 órás') {
    const p = basic();
    p[0].runs.push(word(header, 730, 95), word('munkanapok', 730, 105), word('száma', 730, 115));
    if (value !== null) p[0].runs.push(word(value, 730, 140));
    p[0].verticalRules = [45, 90, 145, 205, 295, 380, 450, 700, ...(missingBorder ? [] : [760])].map((x) => ({
        x,
        top: 80,
        bottom: 160,
    }));
    return extractRegistryLayout(p);
}
test('ten-hour workdays preserve positive, printed zero and blank values separately', () => {
    for (const v of [175, 0, null]) {
        const r = historicalColumn(v);
        assert.deepEqual(r.issues, []);
        assert.equal(r.insurance[0].tenHourWorkdays, v);
        assert.equal(r.insurance[0].recognisedDays, 366);
    }
});
test('optional count needs the complete label and local borders; malformed values are unknown', () => {
    for (const r of [
        historicalColumn(175, true),
        historicalColumn(175, false, '8 órás'),
        historicalColumn('ismeretlen'),
    ]) {
        assert.deepEqual(r.issues, []);
        assert.equal(r.insurance[0].tenHourWorkdays, undefined);
    }
});

// Phase 211: original ONYF terminology is source evidence, not payroll classification.
function cooperativeLabels(label, closed = true, year = 2004) {
    const p = basic();
    for (const [index, pg] of p.entries()) {
        pg.runs = pg.runs.map((w) =>
            w.text === 'Munkaviszony'
                ? word(label, w.x + w.width / 2, w.y, 48)
                : w.text.startsWith('2004.')
                  ? { ...w, text: w.text.replace('2004', String(year)) }
                  : w.text === '366' && year === 1997
                    ? { ...w, text: '365' }
                    : w,
        );
        if (closed) p[index] = ruled(pg, [118, 160], index === 0 ? ins : earn);
    }
    return extractRegistryLayout(p);
}
for (const [label, subtype] of [
    ['Szövetkezeti tag, munkaviszony', 'employment'],
    ['Szövetkezeti tag, vállalkozási jellegű jogviszony', 'enterprise-like'],
    ['Szöv.tag, mviszony', 'employment'],
    ['Szöv.tag, váll.jell.jogv.', 'enterprise-like'],
    ['Szöv. tag, munkaviszony', 'employment'],
    ['Szöv. tag, váll. jell. jogv.', 'enterprise-like'],
    ['Szövetkezeti tag, vállalk. jellegű jogviszony', 'enterprise-like'],
    ['Szövetkezeti tag, vállalk. jellegû jogviszony', 'enterprise-like'],
])
    test(`explicit cooperative wording: ${label}`, () => {
        const r = cooperativeLabels(label);
        assert.deepEqual(r.issues, []);
        for (const row of [...r.insurance, ...r.earnings]) {
            assert.equal(row.category, 'other');
            assert.equal(row.cooperativeEvidence, true);
            assert.equal(row.agriculturalCooperativeEvidence, undefined);
            assert.equal(row.cooperativeSubtype, subtype);
        }
    });
test('cooperative subtype hints require exact, closed, post-1996 evidence', () => {
    for (const [label, closed, y] of [
        ['Szövetkezeti tag', true, 2004],
        ['Szövetkezeti tag, munkaviszony egyéb', true, 2004],
        ['Szövetkezeti tag, munkaviszony', false, 2004],
        ['Szövetkezeti tag, munkaviszony', true, 1996],
        ['Szövetkezeti tag, munkaviszony EKHO', true, 2004],
        ['Szövetkezeti tag, munkaviszony GYES', true, 2004],
    ]) {
        const r = cooperativeLabels(label, closed, y);
        assert.deepEqual(r.issues, []);
        for (const row of [...r.insurance, ...r.earnings]) {
            assert.equal(row.cooperativeEvidence, true);
            assert.equal(row.cooperativeSubtype, undefined);
        }
    }
    for (const row of [
        ...cooperativeLabels('Szövetkezeti tag, munkaviszony', true, 1997).insurance,
        ...cooperativeLabels('Szövetkezeti tag, munkaviszony', true, 1997).earnings,
    ])
        assert.equal(row.cooperativeSubtype, 'employment');
});
test('numeric NYENYI-like labels are not interpreted as relationship codes', () => {
    for (const label of ['15', '16']) {
        const r = cooperativeLabels(label);
        assert.equal(r.insurance.length, 1);
        assert.equal(r.earnings.length, 1);
        for (const row of [...r.insurance, ...r.earnings]) {
            assert.equal(row.cooperativeEvidence, undefined);
            assert.equal(row.cooperativeSubtype, undefined);
        }
    }
});
test('explicit agricultural prefix remains separate from generic cooperative evidence', () => {
    const r = cooperativeLabels('Mezőgazdasági szövetkezeti tag, munkaviszony');
    assert.deepEqual(r.issues, []);
    for (const row of [...r.insurance, ...r.earnings]) {
        assert.equal(row.agriculturalCooperativeEvidence, true);
        assert.equal(row.cooperativeEvidence, undefined);
        assert.equal(row.cooperativeSubtype, 'employment');
    }
});
test('ambiguous cross-page generic cooperative evidence blocks both owners without subtype', () => {
    const p = basic();
    p[1].runs = p[1].runs.map((w) => (w.text === 'Munkaviszony' ? word('Szövetkezeti', 390, 140) : w));
    p.push(page(3, [...head('earnings', 100), word('tag, munkaviszony', 390, 130, 48), ...erow(2, 160)]));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.ok(r.earnings.every((r) => r.cooperativeEvidence && !r.cooperativeSubtype));
});

// Phase 337: exercise ownership geometry beyond the real-PDF matrix.
test('unruled repeated header cannot hide a leading financial continuation', () => {
    const p = basic();
    p.push(page(3, [...head('earnings', 100), word(98765, 495, 120), ...erow(2, 160)]));
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, [{ page: 3, code: 'unanchored-cell' }]);
    assert.equal(r.earnings[1].bonus, 0);
});
test('an isolated numeric fragment after the last unruled row has no proven owner', () => {
    const p = basic();
    p[1].runs.push(word(123, 745, 220));
    assert.deepEqual(extractRegistryLayout(p).issues, [{ page: 2, code: 'unanchored-cell' }]);
});
test('nonfinancial numeric fragments on unanchored baselines do not become monetary cells', () => {
    const p = basic();
    p[1].runs.push(word(123, 295, 155), word(456, 815, 220));
    assert.deepEqual(extractRegistryLayout(p).issues, []);
});
test('a monetary token near a proven horizontal divider is not assigned by baseline alone', () => {
    const p = basic();
    // The bonus is within 2.5 points of the date but on the row's lower border.
    p[1] = ruled(
        page(
            2,
            erow(1, 140)
                .map((w) => (w.text === '0' && w.x > 480 && w.x < 500 ? word(123, 495, 142) : w))
                .concat(head('earnings', 100)),
        ),
        [118, 142],
    );
    const r = extractRegistryLayout(p);
    assert.equal(r.earnings[0].bonus, 123);
    assert.deepEqual(r.issues, [{ page: 2, code: 'unanchored-cell' }]);
});
test('a token in two overlapping baseline windows cannot silently belong to either row', () => {
    const p = basic();
    p[1].runs.push(...erow(2, 144), word(123, 535, 142));
    const r = extractRegistryLayout(p);
    assert.ok(r.issues.some((i) => i.code === 'unanchored-cell'));
});
test('financial tokens in a rejected row do not count as validated consumption', () => {
    const p = basic();
    p[1].runs = p[1].runs.map((w) => (w.text === '2004.12.31.' ? { ...w, text: '2004.02.30.' } : w));
    const r = extractRegistryLayout(p);
    assert.ok(r.issues.some((i) => i.code === 'invalid-row'));
    assert.ok(r.issues.some((i) => i.code === 'unanchored-cell'));
    assert.equal(r.earnings.length, 0);
});

// A combined public category name does not assert which individual benefit was paid.
test('closed wrapped unemployment allowance/replacement label stays distinct', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...erow(1, 151).filter((w) => w.text !== 'Munkaviszony'),
            word('Munkanélküli', 390, 130, 65),
            word('járadékban,', 390, 141, 60),
            word('keresetpótló', 390, 152, 65),
            word('juttatásban részesülő', 390, 163, 70),
        ]),
        [118, 180],
    );
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.earnings[0].category, 'conditional-benefit');
    assert.equal(r.earnings[0].benefitKind, 'unemploymentAllowanceOrEarningsReplacement');
});
for (const [label, closed, expected] of [
    ['Munkanélküli járadékban, keresetpótló juttatásban részesülő', true, 'unemploymentAllowanceOrEarningsReplacement'],
    ['Munkanélküli járadékban, keresetpótló juttatásban részesülő', false, undefined],
    ['Munkanélküli járadékban, keresetpótló juttatásban részesülő egyéb', true, undefined],
])
    test(`combined unemployment exact label, closed=${closed}, ${label}`, () => {
        const p = basic();
        const a = page(1, [
            ...head('insurance', 100),
            ...irow(1, 140).filter((w) => w.text !== 'Munkaviszony'),
            word(label, 345, 140, 60),
        ]);
        p[0] = closed ? ruled(a, [118, 160], ins) : a;
        const r = extractRegistryLayout(p);
        assert.equal(r.insurance[0].category, 'conditional-benefit');
        assert.equal(r.insurance[0].benefitKind, expected);
    });

test('closed wrapped taxable unemployment category preserves broad reporting kind', () => {
    const p = basic();
    p[1] = ruled(
        page(2, [
            ...head('earnings', 100),
            ...erow(1, 151).filter((w) => w.text !== 'Munkaviszony'),
            word('adóköteles', 390, 130, 65),
            word('munkanélküli', 390, 141, 60),
            word('ellátásban', 390, 152, 65),
            word('részesülő személy', 390, 163, 70),
        ]),
        [118, 180],
    );
    const r = extractRegistryLayout(p);
    assert.deepEqual(r.issues, []);
    assert.equal(r.earnings[0].category, 'conditional-benefit');
    assert.equal(r.earnings[0].benefitKind, 'taxableUnemploymentBenefit');
});
for (const [label, closed, expected] of [
    ['adóköteles munkanélküli ellátásban részesülő személy', true, 'taxableUnemploymentBenefit'],
    ['adóköteles munkanélküli ellátásban részesülő személy', false, undefined],
    ['adómentes munkanélküli ellátásban részesülő személy', true, undefined],
    ['adóköteles munkanélküli ellátásban részesülő személy egyéb', true, undefined],
])
    test(`taxable unemployment exact label, closed=${closed}, ${label}`, () => {
        const p = basic();
        const a = page(1, [
            ...head('insurance', 100),
            ...irow(1, 140).filter((w) => w.text !== 'Munkaviszony'),
            word(label, 345, 140, 60),
        ]);
        p[0] = closed ? ruled(a, [118, 160], ins) : a;
        const r = extractRegistryLayout(p);
        assert.equal(r.insurance[0].category, 'conditional-benefit');
        assert.equal(r.insurance[0].benefitKind, expected);
    });

test('closed intermediate earnings grid excludes its page-number line, not unowned cells', () => {
    const fixture = () => {
        const p = closingFixture().slice(0, 2);
        p[1].runs.push(word('Minta', 410, 560), word('/', 430, 560), word('2', 450, 560));
        p.push(ruled(page(3, [...head('earnings', 100), ...erow(2, 140)]), [118, 160]));
        return p;
    };
    const p = fixture();
    assert.deepEqual(extractRegistryLayout(p).issues, []);
    assert.equal(extractRegistryLayout(p).earnings.length, 2);
    for (const change of [
        (p) => p[1].runs.push(word('98765', 450, 153)),
        (p) => p[1].runs.push(word('98765', 450, 545)),
        (p) => (p[1].verticalRules = []),
    ]) {
        const p = fixture();
        change(p);
        assert.ok(extractRegistryLayout(p).issues.length);
    }
});
