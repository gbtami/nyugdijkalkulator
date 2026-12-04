import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Keep this identical to the standalone CSP; the regression test checks drift.
export const csp =
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const types = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
};
export function createDevServer(root = fileURLToPath(new URL('../dist/', import.meta.url))) {
    const server = createServer(async (req, res) => {
        res.setHeader('Content-Security-Policy', csp);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Frame-Options', 'DENY');
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.setHeader('Cache-Control', 'no-store');
        const fail = (code) => {
            res.statusCode = code;
            res.end();
        };
        const target = req.url ?? '';
        if (
            req.headers.host !== `127.0.0.1:${server.address()?.port}` ||
            req.headers['sec-fetch-site'] === 'cross-site'
        )
            return fail(403);
        if (!['GET', 'HEAD'].includes(req.method)) return fail(405);
        if (req.headers['transfer-encoding'] || Number(req.headers['content-length'] ?? 0) !== 0) return fail(400);
        if (
            !/^\/[A-Za-z0-9._/-]*$/.test(target) ||
            target.includes('//') ||
            target.split('/').some((s) => s === '.' || s === '..')
        )
            return fail(400);
        const relative = target === '/' ? 'index.html' : target.slice(1);
        try {
            const base = await realpath(root),
                file = await realpath(resolve(base, relative));
            if (!file.startsWith(base + sep) || !(await stat(file)).isFile()) return fail(404);
            res.setHeader('Content-Type', types[extname(file)] ?? 'text/plain; charset=utf-8');
            const data = await readFile(file);
            res.setHeader('Content-Length', data.length);
            res.end(req.method === 'HEAD' ? undefined : data);
        } catch {
            fail(404);
        }
    });
    return server;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    createDevServer().listen(8000, '127.0.0.1', () => console.log('http://127.0.0.1:8000/'));
}
