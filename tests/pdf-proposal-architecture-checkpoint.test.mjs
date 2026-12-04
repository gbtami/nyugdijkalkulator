import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { annualProposalInventory, preparationProposalKinds } from '../dist/pdf/preparation-proposals.js';
import {
    annualSourceRefs,
    confirmPreparationAssumption,
    missingPreparationAssumptions,
} from '../dist/pdf/preparation-contracts.js';
import { prepareSimplifiedPdf } from '../dist/pdf/simplified-estimate.js';
import { selectedProposalKind, requirePrivateProposalConfirmations } from '../scripts/pdf-private-proposal-policy.mjs';
import { get } from './pdf-estimate-fixtures.mjs';
import { discoveryCases } from './pdf-proposal-discovery-audit-fixtures.mjs';

// A source-level architectural tripwire, not a proof against arbitrary
// dynamic imports or aliases. Component internals and independent direct
// preparer tests are deliberately outside the consumer restriction.
const root = fileURLToPath(new URL('../', import.meta.url));
function* files(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, e.name);
        if (e.isDirectory()) yield* files(path);
        else if (/\.(?:ts|mjs|js)$/.test(e.name)) yield path;
    }
}
const owners = {
    composedTaxableUnemploymentEfoPreparation: 'efo-benefit-netting-reference',
    monthlyFloorPreparation: 'monthly-floor',
    composedMixedRegimePreparation: 'mixed-regime-composition',
    composedEkhoPreparation: 'ekho-composition',
    composedEfoPreparation: 'efo-composition',
    composedOverlappingWagePreparation: 'overlapping-wage-composition',
    composedMandatePreparation: 'mandate-composition',
    ordinaryAbsencePreparation: 'ordinary-absence',
    ordinaryAbsencePreparedScope: 'ordinary-absence',
    ordinaryAbsenceScope: 'ordinary-absence',
    cappedOrdinaryAbsenceScope: 'ordinary-absence',
    composedJenyiSicknessPreparation: 'jenyi-baseline',
    composedCooperativePreparation: 'cooperative-scenario',
    composedSequential1996Preparation: 'sequential-1996',
    composedMixed1998Preparation: 'mixed-1998',
    composedMissingEarningsPreparation: 'missing-earnings',
    historicalBenefitExclusionDraft: 'historical-benefit-exclusion',
    historicalJenyiContinuationExclusionDraft: 'historical-benefit-exclusion',
};
const inventoryPath = 'src/pdf/preparation-proposals.ts';
const source = (path) =>
    ts.createSourceFile(path, readFileSync(join(root, path), 'utf8'), ts.ScriptTarget.Latest, true);
const imported = (path, name) =>
    source(path).statements.some(
        (s) =>
            ts.isImportDeclaration(s) &&
            s.importClause?.namedBindings &&
            ts.isNamedImports(s.importClause.namedBindings) &&
            s.importClause.namedBindings.elements.some((e) => (e.propertyName ?? e.name).text === name),
    );

test('phase 335 conditional discovery remains behind the inventory', () => {
    const violations = [];
    for (const dir of ['src', 'scripts'])
        for (const file of files(join(root, dir))) {
            const path = relative(root, file);
            if (path === inventoryPath) continue;
            function walk(node) {
                if (
                    ts.isIdentifier(node) &&
                    Object.hasOwn(owners, node.text) &&
                    path !== `src/pdf/${owners[node.text]}.ts`
                ) {
                    violations.push(`${path}:${node.text}`);
                }
                ts.forEachChild(node, walk);
            }
            walk(source(path));
        }
    assert.deepEqual(violations, []);
    for (const consumer of [
        'src/pdf/simplified-estimate.ts',
        'src/pdf/review-scenario-offers.ts',
        'src/pdf/probe-details.ts',
        'scripts/pdf-coverage-audit.mjs',
        'scripts/pdf-private-proposal-policy.mjs',
    ]) {
        assert.ok(imported(consumer, 'annualProposalInventory'), consumer);
    }
    for (const consumer of ['scripts/pdf-mode-comparison.mjs', 'scripts/pdf-mak-fill.mjs']) {
        assert.ok(imported(consumer, 'requirePrivateProposalConfirmations'), consumer);
    }
});

const scopeKey = (s) =>
    JSON.stringify([s.year, s.rule, s.sources.map((r) => `${r.table}/${r.page}/${r.serial}`).sort()]);
const refKey = (r) => `${r.table}/${r.page}/${r.serial}`;
const accept = (review, scopes) => ({ confirmations: scopes.map((s) => confirmPreparationAssumption(review, s)) });
const comparisonKinds = new Set(['mixed', 'ekho', 'cooperative', 'missing', 'sequential', 'mixed1998', 'jenyi']);
const makKinds = new Set(['missing', 'sequential', 'mixed1998']);
const histories = discoveryCases.map(([name, make]) => {
    const review = get(make());
    const proposals = review.years.flatMap((entry) => annualProposalInventory(review, entry).all());
    return { name, review, proposals };
});
// A real issued token from every other review is still foreign, even if its
// source references, rule and year happen to be identical.
const tokens = histories.map(
    ({ review, proposals }) =>
        accept(
            review,
            proposals.flatMap((p) => p.scopes),
        ).confirmations,
);
for (const [i, { name, review, proposals }] of histories.entries())
    test(`phase 335 scope and selected-family isolation: ${name}`, () => {
        const before = structuredClone(review);
        const foreign = { confirmations: tokens.flatMap((t, j) => (i === j ? [] : t)) };
        for (const p of proposals) {
            const exact = accept(review, p.scopes);
            const missing = (a) => missingPreparationAssumptions(review, p.scopes, a);
            assert.deepEqual(missing(exact), []);
            assert.deepEqual(missing(foreign), p.scopes);
            assert.deepEqual(missing({ confirmations: p.scopes }), p.scopes);
            assert.deepEqual(missing(structuredClone(exact)), p.scopes);
            assert.deepEqual(
                missing(
                    accept(
                        review,
                        p.scopes.map((s) => ({ ...s, sources: [...s.sources].reverse() })),
                    ),
                ),
                [],
            );
            // Other selected proposals may share a legitimate requirement. Consent
            // is keyed by exact year/rule/source set, NOT by family label alone.
            const other = proposals.filter((q) => q !== p).flatMap((q) => q.scopes);
            const otherKeys = new Set(other.map(scopeKey));
            assert.deepEqual(
                missing(accept(review, other)),
                p.scopes.filter((s) => !otherKeys.has(scopeKey(s))),
            );
            for (const [j, s] of p.scopes.entries()) {
                const remaining = p.scopes.filter((_, k) => k !== j);
                for (const changed of [
                    { ...s, rule: `phase-335-not-the-rule:${s.rule}` },
                    ...(s.sources.length > 1 ? [{ ...s, sources: s.sources.slice(1) }] : []),
                    ...annualSourceRefs(review, s.year)
                        .filter((r) => !s.sources.some((q) => refKey(q) === refKey(r)))
                        .slice(0, 1)
                        .map((r) => ({ ...s, sources: [...s.sources, r] })),
                ]) {
                    assert.deepEqual(missing(accept(review, [...remaining, changed])), [s]);
                }
            }
            const row = prepareSimplifiedPdf(review, exact).years.find((y) => y.year === p.year);
            assert.equal(selectedProposalKind(row), p.kind);
            // Family-level policy only, deliberately bypassing career/export guards
            // here to test the classifier/confirmation contract independently.
            for (const [consumer, allowed] of [
                ['comparison', comparisonKinds],
                ['mak', makKinds],
            ]) {
                const run = (a) => requirePrivateProposalConfirmations(review, [row], a, consumer);
                if (allowed.has(p.kind)) assert.deepEqual(run(exact), [{ year: p.year, kind: p.kind }]);
                else assert.throws(() => run(exact), /Unmatched confirmation/);
                assert.throws(() => run(foreign), /Unmatched confirmation/);
                assert.throws(() => run({ confirmations: [] }), /Unmatched confirmation/);
            }
        }
        assert.deepEqual(review, before);
    });

test('phase 335 checkpoint covers the twelve frozen kinds plus both newer families without duplicate enumeration', () => {
    // Use the fixture inventory directly rather than rely on other tests running
    // first (e.g. when using --test-name-pattern).
    const actual = [...new Set(histories.flatMap((h) => h.proposals.map((p) => p.kind)))].sort();
    assert.deepEqual(preparationProposalKinds, [...actual, 'historicalUnemployment', 'taxableUnemploymentEfo'].sort());
    assert.equal(new Set(preparationProposalKinds).size, preparationProposalKinds.length);
    assert.equal(histories.flatMap((h) => h.proposals).length, 50);
    assert.equal(histories.flatMap((h) => h.proposals.flatMap((p) => p.scopes)).length, 107);
});
