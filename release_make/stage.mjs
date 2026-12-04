// Copy only the fresh static build; never include repository files or PDFs.
import { cpSync, copyFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyGoNotices } from './go-notices.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const build = join(root, 'dist');
const staged = join(root, 'release_make', 'dist');
const goroot = execFileSync('go', ['env', 'GOROOT'], { encoding: 'utf8' }).trim();
function verify(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith('.')) throw Error('Unexpected hidden build asset');
        const file = join(dir, entry.name);
        if (entry.isDirectory()) verify(file);
        else if (!entry.isFile() || !/\.(?:html|css|m?js)$|^LICENSE$/u.test(entry.name)) {
            throw Error('Unexpected static build asset: ' + entry.name);
        }
    }
}
verify(build);
for (const name of [
    'index.html',
    'styles.css',
    'main.js',
    'pdf/vendor/pdf.min.mjs',
    'pdf/vendor/pdf.worker.min.mjs',
    'pdf/vendor/LICENSE',
]) {
    if (!statSync(join(build, name)).isFile()) throw Error('Missing build asset: ' + name);
}
rmSync(staged, { recursive: true, force: true });
cpSync(build, staged, { recursive: true });
copyFileSync(join(root, 'LICENSE'), join(staged, 'LICENSE-project'));
copyGoNotices(goroot, staged);
