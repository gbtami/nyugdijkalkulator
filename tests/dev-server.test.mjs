import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csp } from '../scripts/dev-server.mjs';

test('development server CSP matches the standalone policy', () => {
    const go = readFileSync(new URL('../release_make/main.go', import.meta.url), 'utf8');
    assert.equal(csp, go.match(/const csp = "([^"\n]+)"/)[1]);
    assert.match(csp, /connect-src 'none'/);
});
