import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const manifest = JSON.parse(readFileSync(new URL('../tests/suite-manifest.json', import.meta.url)));
const files = readdirSync(new URL('../tests/', import.meta.url))
    .filter((f) => f.endsWith('.test.mjs'))
    .sort();
const tier = process.argv[2] ?? 'all';
if (!['all', 'fast', 'extended'].includes(tier)) throw new Error('Unknown test tier');
if (JSON.stringify(Object.keys(manifest).sort()) !== JSON.stringify(files))
    throw new Error('Test manifest must cover every test file exactly');
for (const [file, entry] of Object.entries(manifest)) {
    if (
        !['fast', 'extended'].includes(entry.tier) ||
        !['mixed-external-reference', 'characterization', 'synthetic-regression', 'seeded-invariant'].includes(
            entry.evidence,
        ) ||
        !entry.note
    )
        throw new Error(`Invalid evidence entry: ${file}`);
}
const selected = files.filter((f) => tier === 'all' || manifest[f].tier === tier);
if (!selected.length) throw new Error('Empty test tier');
const result = spawnSync(process.execPath, ['--test', ...selected.map((f) => `tests/${f}`)], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
