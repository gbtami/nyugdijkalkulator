import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csp } from '../scripts/dev-server.mjs';

test('development server CSP matches the standalone policy', () => {
    const go = readFileSync(new URL('../release_make/main.go', import.meta.url), 'utf8');
    assert.equal(csp, go.match(/const csp = "([^"\n]+)"/)[1]);
    assert.match(csp, /connect-src 'none'/);
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    assert.equal(
        html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1],
        csp.replace("; frame-ancestors 'none'", ''),
    );
});

test('development server rejects unsafe requests and serves only local regular files', async (t) => {
    const { createDevServer } = await import('../scripts/dev-server.mjs');
    const { mkdtemp, mkdir, writeFile, rm, symlink } = await import('node:fs/promises');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const { request } = await import('node:http');
    const { once } = await import('node:events');
    const root = await mkdtemp(join(tmpdir(), 'nyugdij-http-'));
    t.after(() => rm(root, { recursive: true, force: true }));
    await mkdir(join(root, 'public'));
    await mkdir(join(root, 'public', 'folder'));
    await writeFile(join(root, 'public', 'index.html'), 'invented static fixture');
    await writeFile(join(root, 'private.txt'), 'not served');
    if (process.platform !== 'win32') await symlink(join(root, 'private.txt'), join(root, 'public', 'link.txt'));
    const server = createDevServer(join(root, 'public'));
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise((resolve) => server.close(resolve)));
    const port = server.address().port;
    const get = (path, method = 'GET', headers = {}) =>
        new Promise((resolve, reject) => {
            const req = request({ host: '127.0.0.1', port, path, method, headers }, (res) => {
                let body = '';
                res.setEncoding('utf8');
                res.on('data', (data) => (body += data));
                res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
            });
            req.on('error', reject);
            req.end();
        });
    const ok = await get('/');
    assert.equal(ok.status, 200);
    assert.equal(ok.body, 'invented static fixture');
    assert.equal(ok.headers['content-security-policy'], csp);
    assert.equal(ok.headers['cache-control'], 'no-store');
    assert.equal((await get('/', 'HEAD')).body, '');
    for (const [path, method, headers, status] of [
        ['/', 'GET', { Host: 'localhost' }, 403],
        ['/', 'GET', { Host: 'foreign.invalid' }, 403],
        ['/', 'GET', { 'Sec-Fetch-Site': 'cross-site' }, 403],
        ['/../private.txt', 'GET', {}, 400],
        ['/%2e%2e/private.txt', 'GET', {}, 400],
        ['/?x=1', 'GET', {}, 400],
        ['//index.html', 'GET', {}, 400],
        ['/', 'POST', {}, 405],
        ['/folder', 'GET', {}, 404],
        ['/missing', 'GET', {}, 404],
        ...(process.platform !== 'win32' ? [['/link.txt', 'GET', {}, 404]] : []),
    ]) {
        const r = await get(path, method, headers);
        assert.equal(r.status, status, path);
        assert.equal(r.body, '');
        assert.equal(r.headers['content-security-policy'], csp);
    }
});
