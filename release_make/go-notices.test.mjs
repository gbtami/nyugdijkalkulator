import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { copyGoNotices } from './go-notices.mjs';

for (const mode of ['official archive', 'Ubuntu package', 'offline fallback']) {
    test(`Go notices: ${mode}`, () => {
        const root = mkdtempSync(join(tmpdir(), 'go-notices-'));
        try {
            const goroot = join(root, 'go-1.26');
            const staged = join(root, 'dist');
            const docRoot = join(root, 'doc');
            const packageDoc = join(docRoot, 'golang-1.26-src');
            for (const dir of [goroot, staged, packageDoc]) mkdirSync(dir, { recursive: true });
            if (mode === 'official archive') {
                writeFileSync(join(goroot, 'LICENSE'), 'installed license');
                writeFileSync(join(goroot, 'PATENTS'), 'installed patents');
            }
            if (mode !== 'offline fallback') {
                writeFileSync(join(packageDoc, 'copyright'), 'package copyright');
            }
            copyGoNotices(goroot, staged, docRoot);
            assert.equal(
                readFileSync(join(staged, 'LICENSE-go'), 'utf8'),
                mode === 'official archive'
                    ? 'installed license'
                    : mode === 'Ubuntu package'
                      ? 'package copyright'
                      : readFileSync(new URL('./go-notices/LICENSE', import.meta.url), 'utf8'),
            );
            assert.equal(
                readFileSync(join(staged, 'PATENTS-go'), 'utf8'),
                mode === 'official archive'
                    ? 'installed patents'
                    : readFileSync(new URL('./go-notices/PATENTS', import.meta.url), 'utf8'),
            );
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });
}
