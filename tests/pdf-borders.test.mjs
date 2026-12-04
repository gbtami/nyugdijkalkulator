import test from 'node:test';
import assert from 'node:assert/strict';
import { OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { horizontalRules, tableSeparators } from '../dist/pdf/table-borders.js';
const view = { width: 842, convertToViewportPoint: (x, y) => [x, 600 - y] };
const path = (paint, coords) => [OPS.constructPath, [paint, [new Float32Array(coords)], null]];
const line = (a, b, y) => path(OPS.stroke, [0, a, y, 1, b, y]);
const rect = (x, y, w, h) => [0, x, y, 1, x + w, y, 1, x + w, y + h, 1, x, y + h, 4];
const extract = (...ops) =>
    horizontalRules(view, { fnArray: ops.map((o) => o[0]), argsArray: ops.map((o) => o[1]) }, OPS);
test('stroked lines and thin filled polygons use common top-down coordinates', () => {
    const rules = extract(
        line(20, 700, 200),
        path(OPS.fill, rect(20, 300, 680, 1)),
        path(OPS.fill, rect(20, 400, 680, 20)),
        path(OPS.stroke, [0, 20, 400, 1, 20, 500]),
    );
    assert.deepEqual(rules, [
        { left: 20, right: 700, y: 400 },
        { left: 20, right: 700, y: 299.5 },
    ]);
});
test('graphics transforms are scoped to save/restore', () => {
    const rules = extract(
        [OPS.save, null],
        [OPS.transform, [2, 0, 0, 2, 10, 30]],
        line(20, 300, 200),
        [OPS.restore, null],
        line(20, 300, 200),
    );
    assert.deepEqual(rules, [
        { left: 50, right: 610, y: 170 },
        { left: 20, right: 300, y: 400 },
    ]);
});
test('rectangular clipping and adjacent thin fills reconstruct a single border', () => {
    const rules = extract(
        [OPS.clip, null],
        path(OPS.endPath, rect(40, 100, 600, 400)),
        path(OPS.fill, rect(20, 200, 320, 0.75)),
        path(OPS.fill, rect(340, 200, 330, 0.75)),
        line(20, 700, 70),
    );
    assert.equal(rules.length, 2);
    assert.equal(rules[0].left, 40);
    assert.equal(rules[1].right, 640);
    assert.equal(tableSeparators(rules, [50, 630], 1).length, 1);
});
test('nonrectangular clip never supplies subsequent borders', () => {
    assert.deepEqual(
        extract([OPS.clip, null], path(OPS.endPath, [0, 20, 20, 1, 700, 20, 1, 20, 700, 4]), line(20, 700, 200)),
        [],
    );
});
test('disjoint fragments do not span semantic columns; close parallel edges coalesce', () => {
    assert.deepEqual(
        tableSeparators(
            [
                { y: 100, left: 0, right: 100 },
                { y: 100, left: 200, right: 300 },
            ],
            [20, 280],
            1,
        ),
        [],
    );
    assert.deepEqual(
        tableSeparators(
            [
                { y: 100, left: 0, right: 150 },
                { y: 100.75, left: 149, right: 300 },
                { y: 100.75, left: 0, right: 150 },
            ],
            [20, 280],
            1,
        ),
        [100.375],
    );
});
test('unknown nested form geometry falls back and operator count is bounded', () => {
    assert.deepEqual(extract(line(20, 700, 200), [OPS.paintFormXObjectBegin, null]), []);
    assert.throws(
        () =>
            horizontalRules(
                view,
                {
                    fnArray: Array.from({ length: 100001 }, () => OPS.save),
                    argsArray: Array.from({ length: 100001 }, () => null),
                },
                OPS,
            ),
        /operator-limit/,
    );
});

test('vertical strokes and filled fragments retain orientation and clipping', async () => {
    const { tableRules } = await import('../dist/pdf/table-borders.js');
    const input = [
        [OPS.clip, null],
        path(OPS.endPath, rect(40, 100, 600, 400)),
        path(OPS.stroke, [0, 100, 80, 1, 100, 450]),
        path(OPS.fill, rect(200, 150, 0.75, 250)),
        path(OPS.fill, rect(300, 150, 20, 250)),
        line(20, 700, 200),
    ];
    const r = tableRules(view, { fnArray: input.map((o) => o[0]), argsArray: input.map((o) => o[1]) }, OPS);
    assert.deepEqual(r.vertical, [
        { x: 100, top: 150, bottom: 500 },
        { x: 200.375, top: 200, bottom: 450 },
    ]);
    assert.deepEqual(r.horizontal, [{ left: 40, right: 640, y: 400 }]);
});
test('vertical fragments merge only across short gaps; complete semantic grid required', async () => {
    const { verticalBands, columnGrid } = await import('../dist/pdf/table-borders.js');
    const lines = [10, 90, 155, 210].flatMap((x) => [
        { x, top: 100, bottom: 150 },
        { x: x + 0.5, top: 151, bottom: 200 },
    ]);
    const bands = verticalBands(lines, 1);
    assert.deepEqual(columnGrid(bands, [50, 120, 180], 120, 180, 1), [10.25, 90.25, 155.25, 210.25]);
    assert.equal(
        columnGrid(
            verticalBands(
                lines.filter((r) => r.x !== 90.5),
                1,
            ),
            [50, 120, 180],
            120,
            180,
            1,
        ),
        undefined,
    );
    assert.equal(
        columnGrid(verticalBands([...lines, { x: 70, top: 100, bottom: 200 }], 1), [50, 120, 180], 120, 180, 1),
        undefined,
    );
    assert.equal(
        columnGrid(verticalBands([...lines, { x: 50, top: 100, bottom: 200 }], 1), [50, 120, 180], 120, 180, 1),
        undefined,
    );
    assert.equal(columnGrid(bands, [50, 120, 180], 220, 220, 1), undefined);
});
test('extra insurance columns are ignored beyond first right boundary and excessive geometry falls back', async () => {
    const { verticalBands, columnGrid } = await import('../dist/pdf/table-borders.js');
    const rules = [10, 90, 155, 210, 300, 360].map((x) => ({ x, top: 100, bottom: 200 }));
    assert.deepEqual(columnGrid(verticalBands(rules, 1), [50, 120, 180], 140, 140, 1), [10, 90, 155, 210]);
    assert.deepEqual(
        verticalBands(
            Array.from({ length: 129 }, (_, i) => ({ x: i * 3, top: 100, bottom: 200 })),
            1,
        ),
        [],
    );
});
