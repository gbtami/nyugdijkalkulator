# Test suites and evidence

Run `npm test` for the complete Node suite; neither tier is optional in CI.
`npm run test:fast` is the shorter feedback loop for engine changes.
`npm run test:extended` covers PDF and remaining characterization cases.
After an up-to-date `npm run compile`, use the corresponding `:compiled`
commands. The manifest must include every top-level `*.test.mjs` exactly once.

Evidence tags describe files, not proof for every individual assertion:

- `mixed-external-reference`: some expected values are externally published
  or manually recorded official calculator observations; other assertions in
  the same file may be local. See `docs/ORACLE-TESTING.md` and `docs/LEGAL-EVIDENCE.md`.
- `characterization`: includes frozen implementation observations. These guard
  numerical or behavioral parity, not statutory correctness.
- `synthetic-regression`: invented scenarios, source-contract checks or local
  regression cases; no independent award validation is claimed by this tag.
- `seeded-invariant`: repeatable generated arithmetic properties with fixed seed
  and iteration index in failures. No claim of independent legal validity.

For new files, record the tier, conservative evidence tag and a short note
in `suite-manifest.json`. Preserve original external observations and frozen
fixtures; do not update a frozen expectation solely to make a refactor pass.
Never add private earnings, PDFs, amount-free personal coverage reports or
identifying career sequences to repository fixtures.

## Real synthetic PDF gates and cross-release parity

After `npm run compile`, run:

```sh
npm run test:pdf:integration
npm run test:pdf:redaction
```

These separate CI gates use uv's locked fixture/redaction dependencies and
invented PDFs, not private records. The integration runner discovers the
standalone PDF checks and exercises isolated benefits and layout variants.
The redaction suite checks privacy and preservation of calculation-relevant
content; neither is a claim of complete real-world layout coverage.

For a cross-release comparison, prepare a separate checkout of the released
baseline (do not build into the candidate's `dist/`):

```sh
git worktree add --detach ../nyugdijkalkulator-v020 v0.2.0
(cd ../nyugdijkalkulator-v020 && npm ci && npm run build)
npm run compile
npm run test:release-parity -- ../nyugdijkalkulator-v020
```

The two synthetic whole-career/discovery matrices compare prepared entries,
assumption ordering, qualifications, scoped acceptance, results and simulated
DOM presentation against the actual baseline implementation. The check is
optional locally and does not replace independent legal or real-browser tests.

## Historical domain and fixture guide

To iterate on one calculation domain, compile first and run the relevant file:

```sh
npx tsc
node --test tests/pdf-estimate-ekho-retirement.test.mjs
```

Run the complete `npm test` and `npm run build` before committing a change.
Do not run a build that modifies `dist/` concurrently with tests that import it.

## PDF estimation tests (Phase 315)

The former `pdf-simplified-estimate.test.mjs` is split by domain. All the
original tests and parameterized registration loops are preserved. The names
below omit the `pdf-estimate-` prefix and `.test.mjs` suffix.

| Domain | Files |
| --- | --- |
| Baseline, eligibility and historical categories | `baseline`, `historical-insurance`, `historical-benefits-and-incomplete-history`, `legacy-scenarios`, `cooperative-and-early-composition` |
| Benefits, service and ordinary wages | `benefits`, `proportional-service`, `ordinary-absence-and-bonus`, `ordinary-absence-composition`, `ordinary-period-composition`, `distinct-wage-composition` |
| Contracts and special income | `historical-contracts`, `mandate-composition`, `efo-composition`, `ekho-composition`, `mixed-income-composition`, `payment-envelope-composition` |
| Comparison, UI and forecasting | `comparison-and-exports`, `ui-and-forecast` |
| Frozen compatibility and migration audits | `legacy-compatibility`, `historical-leave-retirement`, `mandate-retirement`, `ekho-migration`, `ekho-retirement` |

The three large retirement matrices for historical leave, mandates and EKHO
have separate worker files. The distinct-wage compatibility matrix remains in
`distinct-wage-composition`. Other PDF test files (review, layout, modern
monthly floors, special minimum, etc.) remain independent and unchanged.

`pdf-estimate-fixtures.mjs` contains shared synthetic history constructors,
service reconciliation utilities and scoped confirmation helpers. Domain-only
fixtures remain with their tests. `pdf-estimate-retirement-fixtures.mjs`
contains the frozen observation loaders and retirement comparison helpers, so
unrelated workers do not load the retirement JSON data. Neither helper module
registers tests. Do not edit frozen observation data to make a regression pass.

Use independently invented records; never include private registry data in a
fixture. Test file isolation is intentional: avoid shared mutable test state
or assumptions about execution order across files.

## Whole-career composition (Phase 316)

`pdf-whole-career-composition.test.mjs` compares 18 independently supported
synthetic annual histories in all 153 pairs, plus longer combinations and
confirmation/service-proof controls. It checks full annual entries and
scopes, independently assembled pension inputs and service reductions. The
18 currently blocked pairs are explicitly recorded limitations, not intended
legal exclusions. When correcting them, retain the isolated controls and
replace the relevant blocked expectations with successful parity checks.

Phase 317 resolves all eight service-proof failures in the original matrix;
137 pairs now calculate and 16 remain blocked by annual preparation guards.
`pdf-review.test.mjs` also checks disjoint partial recognition, order
independence, nested and boundary overlaps, cross-year geometry and invalid
counts. The whole-career suite checks multiple overlaps with disjoint partial
recognition and retains statement equality and confirmation controls.

Phase 318 resolves the remaining 16 annual-guard failures: all 153 pairs and
the complete 18-scenario career now retain their independent annual proposals.
The two new tests exercise the shared disjoint-year gate and withholding
individual overlap scopes in the full career. Keep the existing negative
service-proof controls and frozen retirement fixtures unchanged.

Phase 319 adds eight overlap fragments (historical mandate, capped ordinary,
capped mixed, uncapped ordinary, three distinct 2020 alternatives, 2026
long-term mandate). Of the 41 new distinct-year overlap pairs, 16 failed
before the shared own-year proof gate; all now pass. Three 24-fragment
careers each contain one of the 2020 alternatives. Keep the original 153
pairs, the full annual/scope and pension parity checks, and the negative
controls for unsupported transition-year geometry, unsupported local
annual evidence and absent overlap scopes. Alternatives for the same
income year are deliberately not combined in a single history.

## Monetary extraction completeness (Phase 336)

`pdf-monetary-extraction-audit.test.mjs` exercises 38 generated, actual
three-page PDFs through PDF.js, text positioning, layout, review, preparation,
both estimates, coverage audit and the existing UI element double. The fixture
writer needs no Python, font files, browser or private PDF. The printed-data
oracle verifies all seven financial columns before and after layout extraction.
The 15 unflagged-loss observations reproduce known defects, **not** intended
behaviour. Keep the pre-fix observation file immutable and implement the
ownership-or-structural-blocker contract in the repair phase. See
[`docs/PDF-MONETARY-EXTRACTION-AUDIT.md`](../docs/PDF-MONETARY-EXTRACTION-AUDIT.md).

## Legal conformance P0 checkpoint (Phase 341)

See [LEGAL-CONFORMANCE-P0-CHECKPOINT](../docs/LEGAL-CONFORMANCE-P0-CHECKPOINT.md)
for the focused suite command and the precise limits of the four engineering
fixes. The new combined-history test checks service totals, incomplete
evidence, consent and recent supplementation together. The actual-PDF observer
now also checks that a structural blocker prevents later supplementation and
successful result metadata. The existing official fixtures and frozen PDF
observations remain immutable; these tests do not independently validate law.
