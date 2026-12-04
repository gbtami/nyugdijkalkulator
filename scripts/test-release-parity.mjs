// Cross-build verification using only the two existing invented-career matrices.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
if (process.argv.length !== 3) throw Error('Usage: node scripts/test-release-parity.mjs <compiled v0.2.0 checkout>');
const result = spawnSync(
    process.execPath,
    ['--test', 'tests/pdf-whole-career-composition.test.mjs', 'tests/pdf-proposal-discovery-audit.test.mjs'],
    {
        stdio: 'inherit',
        env: { ...process.env, NYUGDIJ_PARITY_BASELINE: resolve(process.argv[2]) },
    },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
