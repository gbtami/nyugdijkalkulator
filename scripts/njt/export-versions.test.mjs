import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const source = readFileSync(new URL('./export-versions.js', import.meta.url), 'utf8');
function execute(entries, warnings = []) {
    let blob,
        clicked = false;
    const anchor = {
        click() {
            clicked = true;
        },
    };
    const context = {
        location: { origin: 'https://njt.jog.gov.hu', pathname: '/jogszabaly/1991-4-00-00.0' },
        document: {
            querySelectorAll(selector) {
                assert.equal(selector, 'a[data-version]');
                return entries.map(([version, textContent]) => ({
                    dataset: { version: String(version) },
                    textContent,
                }));
            },
            createElement() {
                return anchor;
            },
        },
        Blob,
        URL: {
            createObjectURL(value) {
                blob = value;
                return 'blob:local';
            },
            revokeObjectURL() {},
        },
        setTimeout(fn) {
            fn();
        },
        console: {
            info() {},
            warn(message) {
                warnings.push(message);
            },
        },
    };
    runInNewContext(source, context);
    assert.equal(clicked, true);
    assert.equal(anchor.download, '1991-4-00-00-versions.json');
    return blob.text().then(JSON.parse);
}

test('export sorts dates without assuming version order; skips original; deduplicates', async () => {
    const old = [10, '1991. 03. 01. – 1991. 12. 28.'];
    const result = await execute([[4, '1991. 12. 29. – 1992. 02. 29.'], old, old, [0, 'Közlönyállapot 1991. 03. 01.']]);
    assert.deepEqual(result, {
        law: '1991-4-00-00',
        versions: [
            {
                version: 10,
                from: '1991-03-01',
                to: '1991-12-28',
                url: 'https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.10',
            },
            {
                version: 4,
                from: '1991-12-29',
                to: '1992-02-29',
                url: 'https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.4',
            },
        ],
    });
});
test('unsupported date labels and empty selector fail closed', () => {
    assert.throws(() => execute([[1, '1991. 03. 01. – Ismeretlen formátum']]), /Unsupported/);
    assert.throws(() => execute([]), /No consolidated/);
});
test('conflicting duplicate version rejected', () => {
    assert.throws(
        () =>
            execute([
                [1, '1991. 03. 01. – 1991. 12. 28.'],
                [1, '1992. 03. 01. – 1992. 12. 28.'],
            ]),
        /Conflicting/,
    );
});

test('unknown date row skipped and open-ended interval retained', async () => {
    const warnings = [];
    const result = await execute(
        [
            [90, 'Nem ismert'],
            [89, '2026. 09. 27. – Nem ismert'],
            [88, '2026. 07. 01. – 2026. 09. 26.'],
        ],
        warnings,
    );
    assert.deepEqual(
        result.versions.map((v) => [v.version, v.from, v.to]),
        [
            [88, '2026-07-01', '2026-09-26'],
            [89, '2026-09-27', null],
        ],
    );
    assert.match(warnings[0], /90/);
});
test('standalone unknown rows cannot constitute an index', () => {
    assert.throws(() => execute([[90, 'Nem ismert']]), /No consolidated/);
});

test('blank end date in a future interval retained as null', async () => {
    const result = await execute([
        [44, '2028. 01. 01. –'],
        [43, '2026. 10. 01. – 2027. 12. 31.'],
    ]);
    assert.deepEqual(
        result.versions.map((v) => [v.version, v.from, v.to]),
        [
            [43, '2026-10-01', '2027-12-31'],
            [44, '2028-01-01', null],
        ],
    );
});
