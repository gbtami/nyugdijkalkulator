import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const source = readFileSync(new URL('./export-versions.js', import.meta.url), 'utf8');
function execute(entries) {
    let blob, clicked = false;
    const anchor = { click() { clicked = true; } };
    const context = {
        location: { origin: 'https://njt.jog.gov.hu', pathname: '/jogszabaly/1991-4-00-00.0' },
        document: {
            querySelectorAll(selector) {
                assert.equal(selector, 'a[data-version]');
                return entries.map(([version, textContent]) => ({ dataset: { version: String(version) }, textContent }));
            },
            createElement() { return anchor; },
        },
        Blob,
        URL: { createObjectURL(value) { blob = value; return 'blob:local'; }, revokeObjectURL() {} },
        setTimeout(fn) { fn(); }, console: { info() {} },
    };
    runInNewContext(source, context);
    assert.equal(clicked, true);
    assert.equal(anchor.download, '1991-4-00-00-versions.json');
    return blob.text().then(JSON.parse);
}

test('export sorts dates without assuming version order; skips original; deduplicates', async () => {
    const old = [10, '1991. 03. 01. – 1991. 12. 28.'];
    const result = await execute([[4, '1991. 12. 29. – 1992. 02. 29.'], old, old, [0, 'Közlönyállapot 1991. 03. 01.']]);
    assert.deepEqual(result, { law: '1991-4-00-00', versions: [
        { version: 10, from: '1991-03-01', to: '1991-12-28', url: 'https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.10' },
        { version: 4, from: '1991-12-29', to: '1992-02-29', url: 'https://njt.jog.gov.hu/jogszabaly/1991-4-00-00.4' },
    ] });
});
test('unsupported date labels and empty selector fail closed', () => {
    assert.throws(() => execute([[1, '1991. 03. 01. –']]), /Unsupported/);
    assert.throws(() => execute([]), /No consolidated/);
});
test('conflicting duplicate version rejected', () => {
    assert.throws(() => execute([[1, '1991. 03. 01. – 1991. 12. 28.'], [1, '1992. 03. 01. – 1992. 12. 28.']]), /Conflicting/);
});
