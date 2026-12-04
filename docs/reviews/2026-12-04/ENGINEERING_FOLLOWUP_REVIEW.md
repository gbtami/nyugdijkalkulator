## nyugdijkalkulator v0.3.0 candidate: engineering follow-up review

**Reviewed:** the supplied snapshot (`package.json` 0.3.0; no `.git`), on 4 Dec 2026.\
&#x20;**Scope:** engineering only. This is not a legal audit, and nothing below suggests weakening evidence requirements or guards.\
&#x20;**Environment:** Node 22.23.5 (the wheelhouse was built on Node 24.15.0), 1 CPU. `uv` was used for the Python fixtures with the pinned reportlab 4.4.9.

### 1. Verdict

**Ready for v0.3.0 as an engineering-focused development preview, after the five Group 1 items.** All of them are small. Group 1 items 1 and 3 are verification and decision work as much as fixes. The refactor delivered most of what was asked: formatter, linter, size ratchet, evidence manifest, test tiers, pack scaffolding and a dev server I could not break. The main gaps are things that are not gated:

- The synthetic-PDF integration scripts (24 of 25 fail as shipped, CI never runs them).
- The browser wiring in `installPdfReview`, which has no tests.
- The file-size ratchet, which hides function-size monoliths.

**Checks that passed on the snapshot:**

| Check                                                               | Result                             |
| ------------------------------------------------------------------- | ---------------------------------- |
| `format:check`                                                      | 250 files clean                    |
| `lint` (tsc, oxlint 1.86.0, source-quality)                         | 0 warnings, 0 errors               |
| `tsc`                                                               | 8 s                                |
| Fast tier                                                           | 847/847, 5 s                       |
| Extended tier                                                       | 5,466/5,466, 212 s                 |
| Total tests                                                         | 6,313 (6,294 at my earlier review) |
| `scripts/oracle.mjs`                                                | runs                               |
| Named imports from `dist/` in `scripts/`, `tests/`, `release_make/` | 877/877 resolve                    |

Passing frozen and characterization tests is the only parity evidence I could gather. It is not proof of v0.2.0 numerical parity (see §5).

### 2. Findings

#### Group 1: Must fix before v0.3.0

**1. The documented synthetic-PDF integration scripts fail, and nothing gates them.** This is confirmed.

- **Reproduce:**&#x20;
  - `uv run --group fixtures python scripts/make-synthetic-pdf.py --career /tmp/c.pdf`
  - `node scripts/test-career-pdf.mjs /tmp/c.pdf` exits 1.
  - `docs/PDF-IMPORT.md` says this must print 274,490 HUF.
  - Looping over all `scripts/test-*-pdf.mjs` and judging by exit code, 1 of 25 pass. I skipped `isolated-benefit`, which needs a flag value.
- **Cause A, 19 of the 24 failures:**&#x20;
  - The generator writes a page footer at `scripts/make-synthetic-pdf.py:124` (`Minta / N`, y=560).
  - On the earnings page, the monetary-ownership guard (`src/pdf/registry-layout.ts` \~1262–1285) sees the footer digit as an unowned amount and raises `unanchored-cell`.
  - I confirmed this by temporarily instrumenting `dist/pdf/registry-layout.js`; the one-digit token had `owners.length === 0`. I restored the file and checked it with `cmp`.
  - Replacing line 124 with `pass` in a temporary copy of the generator takes the suite to 20/25 pass, and `--career` returns 274,490.
- **Cause B, the remaining 5** (`capped-bases`, `capped-concurrent`, `early-sole-proprietor`, `primary-jel`, `sole-proprietor-bases`):&#x20;
  - Each asserts `detailed.status === 'not-prepared'`, and the engine now returns `'calculated'`.
  - In the two scripts I read (`capped-bases` line 80, `primary-jel` line 75), the simplified-pension assertions before the failing line pass.
  - I saw the same mismatch message on the other three but did not read their lines.
  - The expectations look stale, but whether the new `'calculated'` detailed results are legitimate needs a human check. Do not just flip them.
- **Open question:** I cannot tell whether this predates v0.3.0, or whether the footer false positive would also hit authentic statements. Page numbers sitting inside a ruled table's body window may be fixture-only.
- **Action:**&#x20;
  - Decide between bounding the guard to the proven table area (below the last closed rule) and removing the fixture footer. The guard must keep failing closed for a genuine unowned cell. Add both-sides tests: footer with a ruled table, and a stray digit inside the grid.
  - Re-baseline the five stale expectations only after reviewing the `'calculated'` outcomes.
  - Put the scripts in a gate: add a manifest tier, or port the fixtures to JS-generated text layers, plus a CI job using `uv run --group fixtures`.

**2. The wheelhouse does not match the repo.**

- `bash js-wheelhouse/install-offline.sh <repo>` stops with `package.json differs from wheelhouse snapshot`.
- The lockfile is identical and the checksums pass, but the script byte-compares `package.json`, whose scripts changed.
- The cache itself works: an equivalent offline `npm ci --offline` succeeded.
- Regenerate the wheelhouse. `ENGINEERING-0.3.0.md` says to do this after lockfile changes; it is also needed after any `package.json` change.
- Add a check, ideally in CI, that the snapshot matches.

**3. The Python redaction tests need confirming.**

- `uv run --group redact python -m unittest tests.test_anonymize_pdf` gave 20 failures out of 31.
- The one failure I read expected the Hungarian word `egyeznek` in output that says `számítási egyezés nem igazolt`. That looks like a stale wording expectation.
- The documented invocation is `uv run --offline --no-sync python tests/test_anonymize_pdf.py -v`. I did not use it, and I did not diagnose the other failures.
- The suite is in no workflow. Run it with the documented command. Fix or explain the failures, because this tooling protects the private-trial workflow.

**4. The browser wiring has no automated coverage, and the manual comparison must be done and recorded.**

- `installPdfReview` (`src/pdf/review-install.ts:32`, 532 lines) and `main.ts` have no test references.
- This is the code that handles consent invalidation, reset on `pagehide`, abort-on-reselect and the confirm prompts.
- Rendering tests use a hand-rolled `PreviewElement`, which does not exercise this wiring.
- The engineering doc already requires a real-browser comparison with v0.2.0. Do it and record the result.
- A minimal DOM-stub test covering reset, `pagehide` → `resetAll`, and `assertReady` is a Group 2 item.

**5. Documentation corrections.**

- `docs/PREPARATION-HANDOFF.md` links to `../src/pdf/concurrent-efo-scenario.ts`, which does not exist. It is the only broken link out of 605 relative links.
- `ENGINEERING-0.3.0.md` says the engine, netting and favourable comparison select the pack explicitly. That is true, but three modules still bypass it (see 6 below); add them to the doc as known gaps.
- The doc describes a "source-wide" ratchet, but it covers `src/` only.
- `ROADMAP.md` still says to address F1–F5 "before the v0.2.0 candidate". Mark that complete.
- Add known-failing integration scripts to the doc if you ship before fixing them.

#### Group 2: Before expanding in v0.4.0

**6. Commencement-year pack: partly done, with leaks.** These are architectural preferences, not defects. Only 2026 is supported and non-2026 awards throw.

- **Leaks:**&#x20;
  - `historical-gyes-netting.ts`, `historical-cooperative-netting.ts` and `benefit-upper-bound.ts` import `factorThousandths` straight from `valorisation-2026.js`. A 2027 pack would silently reach 2026 factors through them.
  - `form-data.ts` owns `AWARD_YEAR = 2026` (line 27) and `validStart`'s `^2026-` regexp (line 117).
- **Layering:** nine `src/pdf` modules, including `simplified-estimate.ts` and `annual-review.ts`, import award and date concepts from `form-data.ts`. That module holds the UI form model, Hungarian `FormError` strings and calls into the engine. `AGENTS.md` asks for calculation to stay independent of the UI.
- **Keying:** the pack is selected by year. The `firstDate`/`lastDate` check in `validateActualHistory` (`pension.ts`) looks like it can never fail, because the pack is chosen from the start year. That is my reading, not a tested result. The legal review found 2026 changes inside the year (Vhr. annex on 29 March, Tny. on 1 July and 27 September). Key packs by effective-date interval.
- **Constants still outside the pack:**&#x20;
  - `pension.ts`: `15*365`, `20*365`, the `/200` delay arithmetic, the 1988 start, the pre-1988 `9/10` deduction and the `year < 2013` cutoff.
  - `core.ts` (lines 12–17): `degress` and `monthlyAverage` are test-only float duplicates of the final stage with hardcoded 372000/421000/0.9/0.8.
- **Action:**&#x20;
  - Move award date, assessment window and `availableDays` to one pure module.
  - Route every earning-year valorisation through the pack, or assert 2026 explicitly.
  - Delete the `core.ts` duplicates, or turn them into an independent oracle inside the tests.
  - Add fail-closed tests for 2025 and 2027 at every entry point.
- I found three copies of "days available before commencement". A differential check of `availableDays` against the `pension.ts` formula over 14,235 (year, date) pairs found zero mismatches. Keep that check when consolidating.

**7. Duplicated date handling.**

- About 27 files define their own `const DAY = 86400000`, and the inline `(Date.parse(end) - Date.parse(start)) / 86400000 + 1` appears about 15 times.
- Bare `Date.parse` rolls invalid days over: `2026-02-30` becomes 2 March.
- Validated PDF and form paths are protected today. v0.4 will add many more parsed fields, so one strict `utcDay`/`inclusiveDays` helper with a differential test is worth doing first.

**8. File splitting did not reduce function-level complexity.**

- 29 top-level functions are 150 lines or longer, and 44 are 100 or longer, out of 496.
- `renderBaseline` is 1,128 lines, and `review-baseline.ts` is essentially that one function. Other large functions:

| Function                         | Lines |
| -------------------------------- | ----- |
| `extractRegistryLayout`          | 746   |
| `composedMixedRegimePreparation` | 608   |
| `mandatePreparation`             | 569   |
| `prepareDetailedPlan`            | 553   |
| `installPdfReview`               | 532   |
| `preparePdf`                     | 503   |
| `buildScenarioOffers`            | 440   |
| `netEarningsForAward`            | 434   |

- There are 17 files over 400 lines. `simplified-estimate.ts` is still 1,459 lines.
- Add a function-length ratchet. `scripts/source-quality.mjs` already parses the AST. Oxlint's `max-lines-per-function` and `complexity` are alternatives.
- Decompose first the functions v0.4 will touch: `registry-layout`, the `preparePdf` dispatch, and `review-scenario-offers`.
- Do not refactor `netEarningsForAward` without a parity harness (§5).

**9. Scenario descriptors: honest but thin.**

- `scenario-descriptors.ts` is 39 lines and mostly maps `status` strings to family kinds, in an order-sensitive list.
- The proposal inventory (`preparation-proposals.ts`) is good: typed payloads, lazy evaluation, and an exhaustiveness assertion.
- Consumption is still hand-written per kind. Adding one family touched 8–10 files in the four I sampled. There are 244 `status ===` comparisons across 16 files. `preparePdf`, `review-scenario-offers.ts` and `probe-details.ts` each carry their own per-kind blocks.
- Introduce one `PreparationFamily` registry, typed with `satisfies Record<PreparationProposalKind, …>`, holding the status match, disclosures, offer builder and probe label. Keep the proposal and consent boundary exactly as is. This does not need to become a generic engine.

**10. Property tests do not constrain the rule pack.**

- `tests/award-rules-properties.test.mjs` has one 20,000-iteration loop checking bounds, multiples of five and monotonicity.
- I mutated five pack constants one at a time in `dist/award-rules.js` and restored the file after each.
- The property file caught none of the five (minimum 28500→28000, upper bound 421000→422000, middle rate 9→8, delay period 30→31, minimum amount years 20→21). The fast tier caught all five, with 3, 24, 36, 1 and 5 failing tests.
- The delay-period mutation was caught by a single test, which fits the delayed-increase rounding still being marked unverified.
- Make the properties pack-parameterised, with an independent BigInt reference implementation that takes published parameters from the test, not from the pack. Add properties for the v0.4 cell-accounting rule: each monetary cell is accounted once per alternative.

**11. Test architecture.**

- **Manifest:** it has four distinct note strings across 95 files, so it is boilerplate. Of the 95 files, 24 are fast synthetic, 42 extended synthetic, 22 characterization, 6 mixed-external and 1 seeded-invariant. Require file-specific notes. Do not claim assertion-level tags.
- **Extended tier:** it is 98% of the run time, in one process, and one test takes 16.8 s (`phase 312 expanded EKHO retirement audit`). Split or shard the tier in CI.
- **Dev server:** `tests/dev-server.test.mjs` only checks that the CSP matches `release_make/main.go`. I probed the server directly and it behaved correctly:

| Request                      | Status |
| ---------------------------- | ------ |
| `Host: localhost`            | 403    |
| foreign `Host`               | 403    |
| `Sec-Fetch-Site: cross-site` | 403    |
| `/../package.json`           | 400    |
| `/%2e%2e/package.json`       | 400    |
| `?x=1`                       | 400    |
| `POST`                       | 405    |
| directory                    | 404    |

&#x20; Turn that probe into tests.

- **CSP drift:** `index.html`'s meta CSP differs from the header CSP (no `img-src` or `font-src`). It is outside the drift test. I found no image or font use, so there is no current impact.

**12. CI and lint configuration.**

- `ci.yml` has no `permissions: contents: read`, no `concurrency`, runs on both `push` and `pull_request`, and pins actions by tag.
- Node is 22 in `ci.yml`, 24 in `standalone.yml`, and the wheelhouse used 24, with no `engines` field.
- CI runs no Python tests or integration scripts. Go tests run only in `standalone.yml`.
- **Ratchet behaviour:** the baseline has no slack today. It cannot shrink on its own, so a file can shrink and later regrow to its old ceiling. Fail when actual is below baseline, or add a `--tighten` mode.
- **Ratchet scope:** it ignores `oxlint-disable`, `@ts-expect-error` and `@ts-nocheck`. Extend it.
- **TypeScript flags with zero errors today:** `noFallthroughCasesInSwitch`, `noUnusedParameters`, `noImplicitOverride`, `verbatimModuleSyntax`. Enable them.
- **Flags with errors:** `noImplicitReturns` (14), `exactOptionalPropertyTypes` (9) and `noPropertyAccessFromIndexSignature` (8). `exactOptionalPropertyTypes` is worth evaluating because the project's core invariant is "absent versus zero".

#### Group 3: Optional longer-term

- Type-aware Oxlint, for example `no-floating-promises` for the async handlers.
- Typed error classes with codes. There are 205 `throw` sites and one error class, and tests match on message text.
- Roughly 136 non-null assertions (my regex count, approximate).
- `checkJs` or JSDoc types for `tests/` and `scripts/`.
- Move the inline Hungarian confirm texts in `review-install.ts` to `review-copy.ts`, and deduplicate the `incomplete` expression repeated in `refresh()` and `manual()`.
- Split `ROADMAP.md` into an active page and an archive; its phase 368–390 notes sit after the gates. Move the narrative phase history in `PDF-IMPORT.md` to `DEVELOPMENT-HISTORY.md`.
- Explain or drop the "matches the PyChess project" style reference.

### 3. Reassessment of the original recommendations

| #  | Item                            | Status                                                                                                                                        |
| -- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Estimate policy                 | Retained by decision. Fine.                                                                                                                   |
| 2  | Commencement-year packs         | Partially done: pack exists and fails closed, but see Group 2 item 6.                                                                         |
| 3  | Extraction completeness         | Guards retained; the end-to-end scripts do not currently pass, and the doc already says general completeness is unproven. See Group 1 item 1. |
| 4  | Scenario descriptors            | Partial, documented as partial. Adequate for v0.3.0; see Group 2 item 9.                                                                      |
| 5  | Formatter, lint, split          | Formatter, lint and ratchet done. The split is by file only; see Group 2 item 8.                                                              |
| 6  | Test tiers and evidence         | Manifest and tiers done. Properties do not constrain the pack; integration scripts are ungated.                                               |
| 7  | Minimum-pension wording         | Deferred explicitly. Acceptable for an engineering preview. I did not re-check the discrepancy itself.                                        |
| 8  | Documentation                   | Reference map and changelog done. `ROADMAP.md` and `PDF-IMPORT.md` remain history-heavy; one broken link.                                     |
| 9  | External real-shaped validation | Deferred. Fine.                                                                                                                               |
| 10 | Human legal review              | Outstanding, and not an engineering item.                                                                                                     |
| 11 | CI and dev server               | Dev server verified. CI and wheelhouse gaps as in Group 1 item 2 and Group 2 item 12.                                                         |

### 4. Readiness for v0.4.0

Before the vocabulary catalogue grows, do these first:

1. Decide the guard-versus-fixture question and get the integration scripts gated (Group 1 item 1).
2. Consolidate award date, assessment window and dates into pure modules (Group 2 items 6 and 7).
3. Add the function-length ratchet (item 8).
4. Add the family registry (item 9) and pack-parameterised properties (item 10).

For the catalogue itself:

- Keep label recognition, legal applicability and input sufficiency as three separate states in the data model.
- Version the vocabulary with a source citation and status per entry.
- Recognising a label must never create an acceptance scope.
- Report coverage amount-free and use only invented fixtures.

### 5. Regression risk

I could not establish parity with v0.2.0. Concrete mitigation: build a parity harness that runs the v0.2.0 tag and the candidate over generated synthetic reviews. Reuse the whole-career pair matrix and the preview text from `PreviewElement`. Diff the JSON for the prepared years, assumptions, qualifications and results. Disclosure order and family precedence in `scenario-descriptors.ts` and `estimate-assumptions.ts` are the places a silent change would most likely hide.

### 6. Not verified

- The text of my earlier review, and v0.2.0 numerical parity.
- A recount of the oracle summary (26 exact matches, 2 discrepancies, 3 pending KATA).
- Any real-browser behaviour.
- Node 24, the Go tests and the standalone build.
- The cause of the other Python test failures.
- Whether the footer false positive affects authentic layouts.

I left your source untouched. Temporary instrumentation and mutations touched only `dist/`, which I restored and checked by hash, and temporary scripts were deleted. The only side effects in my copy are `node_modules/` and a rebuilt `dist/`.

This response ended early.
