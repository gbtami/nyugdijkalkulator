# Engineering checkpoint — v0.3.0 candidate

The December 3, 2026 AI-assisted engineering review is an input to this
checkpoint, not a legal review or approval. v0.2.0 is the numerical and
preparation-policy baseline. The v0.3.0 candidate deliberately changes no
statutory parameter, historical rate, eligibility decision, assumed income,
research endpoint, output qualification or user consent requirement.

## Current reference map

| Area | Source | Evidence / policy |
|---|---|---|
| Award commencement rules | `src/award-rules.ts`, `src/pension.ts` | [ALGORITHM](ALGORITHM.md), [LEGAL-EVIDENCE](LEGAL-EVIDENCE.md) |
| Earnings-year netting | `src/historical.ts`, `src/net-earnings.ts` | [LEGAL-EVIDENCE](LEGAL-EVIDENCE.md) |
| External observations | `tests/official-examples.json`, `tests/oracle/observations.json` | [ORACLE-TESTING](ORACLE-TESTING.md) |
| PDF preparation and research | `src/pdf/simplified-estimate.ts`, `preparation-proposals.ts`, `preparation-contracts.ts` in the same directory | [ROADMAP](ROADMAP.md), [DEVELOPMENT-HISTORY](DEVELOPMENT-HISTORY.md) |
| Distribution and privacy | `release_make/`, `scripts/dev-server.mjs` | [PRIVACY](PRIVACY.md), [v0.2 release checklist](RELEASE-0.2.0.md) |
| Test scope and evidence | `tests/suite-manifest.json`, `scripts/test-suite.mjs` | [Test guide](../tests/README.md) |

## Module boundaries

- `award-rules.ts` owns the explicit 2026 commencement-year pack. Historical
  earnings-year rules remain distinct. The pension engine, ordinary annual
  netting and favourable comparison select the award pack explicitly; the
  existing compatibility wrappers mean 2026. Other years throw rather than
  falling back. This is a foundation, not a complete future-year implementation:
  the 2027 sensitivity forecast is still hypothetical and annual netting and
  preparation must be independently reviewed before another award pack exists.
- `simplified-estimate.ts` retains preparation orchestration and the private
  research-draft boundary. `estimate-types.ts`, `estimate-assumptions.ts`,
  `estimate-qualifications.ts` and `detailed-plan.ts` own their corresponding
  contracts and pure planning functions. The old public imports remain valid.
- `scenario-descriptors.ts` centralizes selected-family identification for
  preparation and private diagnostics. Ordered assumption descriptors make
  disclosure mapping explicit. Discovery, applicability and scope authorization
  still live in the existing typed proposal inventory and contracts. This is a
  partial migration, not a new generic scenario execution engine.
- `review-ui.ts` is a compatibility facade. `review-install.ts` manages browser
  import and workflow wiring; `review-baseline.ts` composes results;
  `review-recent-employment.ts`, `review-scenario-offers.ts`, `review-research.ts`,
  `review-annual-details.ts`, `review-qualifications.ts` and `review-copy.ts`
  separate presentation concerns. `review-dom.ts` contains small shared helpers.
  No research preview becomes accepted input simply by being displayed.

## Review decisions

| Review item | Decision |
|---|---|
| 1. Estimate policy | Retain fail-closed preparation and existing explicitly conditional previews. Do not invent central estimates or universal bounds. |
| 2. Commencement-year packs | Introduced explicit 2026 pack; future award support remains gated. |
| 3. Extraction completeness | Retain P0 ownership checks and subsequent grouped-expression guard and fixtures. General completeness for unknown layouts is not proven; follow up in the coverage milestone. |
| 4. Scenario descriptors | Centralize family identification and ordered disclosures. Further generic dispatch is deferred to avoid crossing the private research boundary. |
| 5. Formatter, lint and split modules | Split the two main files; pinned Oxfmt and Oxlint, with a `src/` file/function-size and suppression ratchet. Correctness lints are errors. |
| 6. Test tiers and evidence | Complete file-level manifest, fast and extended tiers; both run in CI and `npm test` runs both Node tiers; separate PDF-tool gates run in CI. Seeded synthetic arithmetic properties do not constitute an independent oracle. |
| 7. Contextual minimum-pension discrepancy | Existing external observations remain documented in ORACLE-TESTING. Result-specific UI wording remains follow-up work; this checkpoint prioritizes exact presentation parity. |
| 8. Documentation | Current reference map and concise changelog; retain archival ledger and unresolved evidence. Do not erase historical provenance. |
| 9. Real-shaped external validation | Deferred; use independently invented histories, never authentic or merely deidentified financial records in an external service. |
| 10. Human legal review | Outstanding. AI-assisted reviews and local parity do not substitute for it. |
| 11. CI and dev server | Compile once per main CI job, run both tiers, then copy assets. Loopback-only Node development server with standalone CSP; native server security and browser validation remain separate. |

## Local workflow

`npm run test:fast` runs the non-PDF engine/reference and supporting tests;
`npm run test:extended` runs the remaining PDF and characterization tests.
`npm test` runs both Node tiers. The separate `test:pdf:integration` and
`test:pdf:redaction` commands exercise real synthetic PDFs and de-identification. `npm run compile` followed by the `:compiled` variants
avoids repeated compilation when the source has not changed.

`npm run format` uses Oxfmt 0.71.0 for TypeScript and JavaScript source,
scripts, tests and standalone JavaScript tooling; `npm run format:check`
checks the same scope. The 120-column, four-space, single-quote style matches
the PyChess project. Import sorting and embedded-language formatting are off.
Legal evidence, JSON reference fixtures, HTML/CSS and generated files are not
formatted by this command. `scripts/official-form.mjs` is excluded from Oxfmt
because its function source is serialized verbatim in private MÁK diagnostics
and covered by frozen byte-level fingerprints; it is still linted. `npm run lint` checks TypeScript and calls
`npm run lint:source` (Oxlint 1.86.0 correctness rules plus the architecture
ratchet). CI uses the latter before its single TypeScript compilation.

The first Oxfmt migration remeasures physical lines and long-line counts for
the formatted source; explicit-any and ts-ignore budgets are unchanged.
New files retain the 400-line budget and no lines over 200 characters. The
ratchet also tracks the descending lengths of functions exceeding 150 lines
per file, including nested functions, and counts suppression directives.
Use `npm run lint:tighten` after cleanup to shrink existing budgets; do not regenerate the baseline to
bypass a failing check. The intentional sparse-array negative fixture uses a
narrow lint suppression. No historical observations were rewritten.

Both Oxc tools are dev dependencies with optional platform-specific native
bindings. Use `npm ci --include=optional` (or the matching platform's offline
wheelhouse); the wheelhouse snapshot must match both `package.json` and `package-lock.json`;
refresh it after either changes, even for script-only edits.

## Remaining architectural gaps

The 2026-only `historical-gyes-netting.ts`, `historical-cooperative-netting.ts`
and `benefit-upper-bound.ts` still import 2026 factors directly. Award/date
concepts still enter preparation through `form-data.ts`. The current year-keyed
pack is not sufficient to represent intra-year effective-date transitions.
Do not enable a new statutory award year before these paths are audited.
The large preparation and presentation functions remain targets for incremental
decomposition; file splitting alone did not remove function-level complexity.
The [follow-up checkpoint](ENGINEERING-0.3.0-REVIEW-FIXES.md) records the
additional safeguards and outstanding checks.

## Candidate release checks

Use the existing [v0.2.0 release checklist](RELEASE-0.2.0.md) in addition to
`npm ci`, `npm run format:check`, `npm run lint`, `npm test`, `npm run build`.
Compare the ordinary and research previews and later-earnings behavior with
the v0.2.0 tag in a real browser, using synthetic data or private local trials.
Verify actual CSP behavior, static assets and no network leakage; run the
standalone build, native platform checks and checksum validation. Do not
publish private diagnostics or document-derived fixtures. No public release
gate is closed by this engineering checkpoint. The v0.4.0 vocabulary catalogue
and additional statutory cases remain separate work.
