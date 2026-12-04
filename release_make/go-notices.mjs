import { copyFileSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const fallback = fileURLToPath(new URL('./go-notices/', import.meta.url));

// Debian/Ubuntu omit the upstream top-level notices from GOROOT.
export function copyGoNotices(goroot, staged, docRoot = '/usr/share/doc') {
    const version = /^go-(\d+\.\d+)$/u.exec(basename(goroot))?.[1];
    const copyright = version && join(docRoot, `golang-${version}-src`, 'copyright');
    for (const name of ['LICENSE', 'PATENTS']) {
        const installed = join(goroot, name);
        const source = existsSync(installed)
            ? installed
            : name === 'LICENSE' && copyright && existsSync(copyright)
              ? copyright
              : join(fallback, name);
        copyFileSync(source, join(staged, `${name}-go`));
    }
}
