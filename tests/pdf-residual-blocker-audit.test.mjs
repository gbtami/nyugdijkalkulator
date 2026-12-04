import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coverageAudit, residualBlockerAudit } from '../scripts/pdf-coverage-audit.mjs';
import { blockedYearProbe } from '../dist/pdf/probe-details.js';
import { confirmPreparationAssumption } from '../dist/pdf/preparation-contracts.js';
import { estimatePdfComparison } from '../dist/pdf/simplified-estimate.js';
import { get } from './pdf-estimate-fixtures.mjs';
import { discoveryCases } from './pdf-proposal-discovery-audit-fixtures.mjs';
import { monetaryExtractionCases, monetaryExtractionPdf } from './pdf-monetary-extraction-fixtures.mjs';

// The original independent Phase 330 discovery oracle is immutable. Derive
// the existing coverage first-match acceptance from its recorded scopes,
// rather than using the new residual projection to determine expectations.
const frozen = JSON.parse(
    readFileSync(new URL('./fixtures/phase-330-proposal-discovery-observations.json', import.meta.url), 'utf8'),
);
const priority = [
    'monthly',
    'mixed',
    'ekho',
    'mandate',
    'efo',
    'wage',
    'cooperative',
    'sequential',
    'mixed1998',
    'jenyi',
    'absence',
    'missing',
];
for (const [name, make] of discoveryCases)
    test(`residual blocker audit: ${name}`, () => {
        const review = get(make()),
            before = structuredClone(review),
            automatic = blockedYearProbe(review);
        const { residualYears, ...summary } = residualBlockerAudit(review);
        assert.deepEqual(summary, frozen[name].coverage);
        assert.deepEqual(summary, coverageAudit(review));
        const selected = new Map();
        for (const year of frozen[name].automatic.unavailable) {
            const candidates = frozen[name].discovered.filter((p) => p.year === year);
            const proposal = priority.map((kind) => candidates.find((p) => p.kind === kind)).find(Boolean);
            if (proposal) selected.set(year, proposal);
        }
        const confirmations = [...selected.values()].flatMap((p) =>
            p.scopes.map((s) => confirmPreparationAssumption(review, s)),
        );
        const estimate = estimatePdfComparison(review, { confirmations });
        const expected = estimate.years.filter((y) => y.status === 'unavailable');
        assert.deepEqual(
            residualYears.map((y) => ({ year: y.year, issues: y.issues })),
            expected.map((y) => ({ year: y.year, issues: y.issues })),
        );
        assert.deepEqual(
            residualYears.map((y) => y.hypotheticalProposalKind),
            expected.map((y) => selected.get(y.year)?.kind ?? null),
        );
        assert.equal(residualYears.length, summary.allExistingScenarios.blockedYearCount);
        const issueCounts = {};
        for (const y of residualYears)
            for (const issue of new Set(y.issues)) issueCounts[issue] = (issueCounts[issue] ?? 0) + 1;
        assert.deepEqual(issueCounts, summary.allExistingScenarios.blockedYearIssueCounts);
        assert.deepEqual(blockedYearProbe(review), automatic, 'hypothetical acceptance does not persist');
        assert.deepEqual(review, before, 'diagnostics do not mutate source evidence');
    });

const fixture = (name) => get(discoveryCases.find(([n]) => n === name)[1]());
test('residual details omit resolved years but preserve the unsupported source shape', () => {
    const review = fixture('missing-with-unresolved');
    const r = residualBlockerAudit(review);
    assert.deepEqual(
        blockedYearProbe(review).years.map((y) => y.year),
        [1994, 1995, 2025],
    );
    assert.equal(r.newlyPreparedYearCount, 2);
    assert.equal(r.residualYears.length, 1);
    const { hypotheticalProposalKind, ...detail } = r.residualYears[0];
    assert.equal(hypotheticalProposalKind, null);
    assert.equal(detail.year, 2025);
    assert.deepEqual(
        detail,
        blockedYearProbe(review).years.find((y) => y.year === 2025),
    );
    assert.equal(detail.earnings[0].fields.regular, 'empty');
});
test('zero residual years do not imply successful whole-career calculation', () => {
    const r = residualBlockerAudit(fixture('missing-half-failed'));
    assert.deepEqual(r.residualYears, []);
    assert.equal(r.allExistingScenarios.status, 'unavailable');
    assert.deepEqual(r.allExistingScenarios.blockers, ['insufficient-coverage']);
});
test('residual projection does not disclose source identifiers, amounts, exact dates or raw text', () => {
    const layout = discoveryCases.find(([n]) => n === 'mandate-unsupported')[1]();
    const row = layout.earnings.find((e) => e.category === 'other-work' || e.category === 'contractor');
    assert.ok(row);
    row.privateText = 'FICTIONAL_PRIVATE_NAME';
    row.contributionBase = 123456789;
    row.page = 987654;
    row.serial = 876543;
    const review = get(layout),
        r = residualBlockerAudit(review),
        json = JSON.stringify(r);
    assert.ok(r.residualYears.length > 0);
    for (const forbidden of [
        'FICTIONAL_PRIVATE',
        '123456789',
        '987654',
        '876543',
        row.start,
        row.end,
        '"page"',
        '"serial"',
        '"sources"',
        '"confirmations"',
        '"recognisedDays"',
        '"payload"',
        '"trace"',
        '"result"',
    ])
        assert.ok(!json.includes(forbidden), forbidden);
    assert.doesNotMatch(json, /\d{4}-\d{2}-\d{2}/);
    for (const year of r.residualYears)
        for (const e of year.earnings)
            for (const state of Object.values(e.fields))
                assert.ok(['empty', 'zero', 'positive', 'other'].includes(state));
});

const script = fileURLToPath(new URL('../scripts/pdf-probe.mjs', import.meta.url));
for (const [name, exit, blocked] of [
    ['unruled-aligned', 0, false],
    ['unruled-profitShare-aligned', 0, true],
    ['unruled-plus-5', 1, true],
])
    test(`residual CLI real synthetic PDF: ${name}`, () => {
        const dir = mkdtempSync(join(tmpdir(), 'residual-probe-'));
        try {
            const path = join(dir, 'FICTIONAL_PRIVATE.pdf');
            writeFileSync(path, monetaryExtractionPdf(monetaryExtractionCases.find((f) => f.name === name)));
            const run = (mode) =>
                spawnSync(process.execPath, [script, mode, path], { encoding: 'utf8', timeout: 15000 });
            const r = run('--residual-blockers'),
                a = run('--coverage-audit');
            for (const result of [r, a]) {
                assert.ifError(result.error);
                assert.equal(result.status, exit);
                assert.ok(!result.stderr.includes('FICTIONAL_PRIVATE'));
            }
            const { residualYears, ...summary } = JSON.parse(r.stdout);
            assert.deepEqual(summary, JSON.parse(a.stdout));
            assert.equal(residualYears.length, summary.allExistingScenarios.blockedYearCount);
            assert.equal(residualYears.length > 0, blocked);
            assert.doesNotMatch(r.stdout, /FICTIONAL_PRIVATE|3600000|500000|\d{4}-\d{2}-\d{2}/);
            if (exit === 1) {
                assert.equal(summary.allExistingScenarios.status, 'unavailable');
                assert.ok(residualYears.some((y) => y.issues.includes('layout-issues')));
            }
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
