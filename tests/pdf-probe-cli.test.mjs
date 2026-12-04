import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/pdf-probe.mjs', import.meta.url));
function failure(args, stage, hint) {
    const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', timeout: 15000 });
    assert.ifError(r.error);
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.ok(r.stderr.includes(`stage: ${stage}`));
    if (hint) assert.ok(r.stderr.includes(hint));
    assert.ok(!r.stderr.includes('FICTIONAL_PRIVATE'));
}
test('probe reports invalid argument count without echoing paths', () => {
    failure(
        ['--blocked-years', 'FICTIONAL_PRIVATE_one.pdf', 'FICTIONAL_PRIVATE_two.pdf'],
        'arguments',
        'exactly one PDF',
    );
});
test('probe distinguishes missing file, file limits and invalid PDF without revealing data', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pension-probe-'));
    try {
        failure(['--blocked-years', join(dir, 'FICTIONAL_PRIVATE_missing.pdf')], 'file lookup', 'not found');
        const sub = join(dir, 'FICTIONAL_PRIVATE_invalid.pdf');
        failure(['--blocked-years', dir], 'file limits', 'regular file');
        writeFileSync(sub, 'FICTIONAL_PRIVATE not a PDF');
        failure(['--blocked-years', sub], 'PDF open');
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test('private CLI rejects retired year-only confirmations and missing files without private output', () => {
    failure(['--compare-modes', '--confirm-years=invalid', 'FICTIONAL_PRIVATE.pdf'], 'arguments');
    failure(['--compare-modes', '--confirm-years=2011', 'FICTIONAL_PRIVATE_missing.pdf'], 'arguments');
    failure(['--mak-fill', '--confirm-years=1994,1995', 'FICTIONAL_PRIVATE.pdf'], 'arguments');
    failure(['--compare-modes', 'FICTIONAL_PRIVATE_missing.pdf'], 'file lookup');
    failure(['--mak-fill', 'FICTIONAL_PRIVATE_missing.pdf'], 'file lookup');
});

test('coverage audit CLI rejects missing and excess paths without printing private values', () => {
    failure(['--coverage-audit', 'FICTIONAL_PRIVATE_missing.pdf'], 'file lookup');
    failure(['--coverage-audit', 'FICTIONAL_PRIVATE_one.pdf', 'FICTIONAL_PRIVATE_two.pdf'], 'arguments');
});

test('residual blocker CLI requires one path and does not echo private paths', () => {
    failure(['--residual-blockers'], 'arguments');
    failure(['--residual-blockers', 'FICTIONAL_PRIVATE_missing.pdf'], 'file lookup');
    failure(['--residual-blockers', 'FICTIONAL_PRIVATE_one.pdf', 'FICTIONAL_PRIVATE_two.pdf'], 'arguments');
});

test('private attribution sensitivity CLI requires one path and rejects obsolete flags', () => {
    failure(['--other-work-sensitivity'], 'arguments');
    failure(['--other-work-sensitivity', 'FICTIONAL_PRIVATE_missing.pdf'], 'file lookup');
    failure(['--other-work-sensitivity', 'FICTIONAL_PRIVATE_one.pdf', 'FICTIONAL_PRIVATE_two.pdf'], 'arguments');
    failure(['--other-work-sensitivity', '--confirm-years=2010', 'FICTIONAL_PRIVATE.pdf'], 'arguments');
});

test('cooperative compatibility CLI requires one path and does not echo it', () => {
    failure(['--cooperative-compatibility'], 'arguments');
    failure(['--cooperative-compatibility', 'FICTIONAL_PRIVATE_missing.pdf'], 'file lookup');
    failure(['--cooperative-compatibility', 'FICTIONAL_PRIVATE_one.pdf', 'FICTIONAL_PRIVATE_two.pdf'], 'arguments');
});
