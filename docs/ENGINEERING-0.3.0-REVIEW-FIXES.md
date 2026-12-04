# Engineering review remediation — phases 397–407

Baseline: v0.2.0 development preview and the v0.3.0 Oxc candidate.
Review: [December 4 engineering follow-up](reviews/2026-12-04/ENGINEERING_FOLLOWUP_REVIEW.md).
This checkpoint addresses engineering findings, not new statutory cases or
public-use approval. Frozen official observations are unchanged.

## Release-blocking findings

1. **Real PDF integration (398–399).** Reproduced the ordinary synthetic
   career extraction failure on the compiled v0.2.0 snapshot. A centered
   pagination digit below a closed earnings grid was treated as unowned money.
   Ignore only a recognizable pagination line below a locally proven closed
   grid; retain the ownership guard and its fail-closed behavior for extra
   numeric tokens and ambiguous grid boundaries. Fixtures with open split
   rows now place pagination in the right margin rather than inside the
   unresolved financial columns. Ordinary fixtures retain centered pagination.
   The documented 274,490 HUF synthetic result is restored. Five existing
   detailed-mode assertions were stale relative to implemented preparation.
   Their replacements explicitly check annual refinements, deductions and
   final results against assembled calculation inputs and existing documented
   assumptions. Simplified expectations are unchanged. These are local
   regression checks, not new independent statutory observations.
2. **Offline wheelhouse (401/407).** Cache and dependency lockfile unchanged;
   both manifest snapshots must match the candidate, including script-only
   package.json changes. Refresh the wheelhouse after the final patch, or use
   the refreshed bundle prepared from the matching cache. The strict offline
   installer check remains intact.
3. **Redaction (400).** The parser correction also restores calculation-parity
   checks used by the anonymizer. All 31 existing Python tests pass without
   modifying the anonymizer or its assertions. No redaction safeguard changed.
4. **Browser wiring (402).** Inject a reader only for deterministic tests; the
   production default remains the real reader. Test abort/reselect, pending
   validation, late completion, reset/pagehide, dialog cleanup and failure
   handling through the actual installer with a DOM stub. Real-browser checks
   remain mandatory and are not implied by these tests.
5. **Documentation (397/405).** Archive the follow-up review, repair the stale
   EFO link, mark the v0.2.0 fixes complete, clarify the source-quality scope
   and describe known direct 2026 factor imports and award-date coupling.

## Additional engineering safeguards

- Separate CI PDF-tools job for all discovered real synthetic PDF integration
  scripts (including benefit and layout variants) and the existing Python
  redaction suite, using locked uv dependency groups. Main CI remains split
  into both Node tiers. Node 24, read-only permissions and concurrency added.
  Action SHA pinning and test sharding are not part of this checkpoint.
- Real HTTP probes for the development server's host, cross-site, method,
  path, query and symlink rejection and response headers; HTML meta CSP now
  agrees with the applicable header directives. `frame-ancestors` is HTTP-only.
- Ratchet for the ranked lengths of functions over 150 lines per `src/` file
  (including nested functions), alongside the existing physical size and
  long-line budgets. Count additional TypeScript and Oxlint suppressions.
  `npm run lint:tighten` may reduce, but not increase, existing debt budgets.
  Four additional TypeScript strictness checks enabled. This does not claim
  that long functions have already been decomposed.
- Optional cross-release harness reuses the invented whole-career composition
  and proposal discovery matrices; compare actual compiled v0.2.0 results,
  preparations, qualifications, scoped acceptance and discovery/UI outputs.
  See [test guide](../tests/README.md). No private data is stored in this harness.

## Validation performed on the candidate

| Check | Result |
|---|---|
| Complete Node suite | 6,318/6,318 |
| PDF layout regression tests | 158/158 (included above) |
| Browser installer and HTTP tests | 5/5 (included above) |
| Actual generated PDF integration | 33/33 |
| Python redaction suite | 31/31, existing assertions unchanged |
| Cross-release matrix run | 250/250 against separately compiled v0.2.0 snapshot |
| Private local regression checks | Four previously supplied deidentified documents, extraction and simulated result-first UI parity; no data retained in fixtures or published output |
| TypeScript, Oxfmt, Oxlint and ratchet | Passed |
| Production web build | Passed |
| Refreshed offline JS bundle | Clean install, checksum, manifest and native-tool smoke checks passed |

Local validation used Node 22.16.0 and Python 3.13.5, with ReportLab 4.4.9,
PyMuPDF 1.26.7 and the environment's tqdm 4.67.3 (lockfile specifies 4.70.1).
Python suites were run directly with the available installed dependencies,
not via a fully locked uv environment. The new CI jobs target Node 24 and
Python 3.14; their actual hosted execution remains to be verified.

## Before tagging

- Run the documented locked uv commands locally/CI and verify the hosted CI.
- Record real-browser parity with v0.2.0 and actual privacy/accessibility
  checks. The local headless Chromium attempt was blocked by the environment's
  administrator policy on loopback navigation. DOM and HTTP tests do not
  close this gate.
- Verify standalone distribution and native platform checks with the supported
  patched Go toolchain; no new native release build was attempted here.
- Preserve the [release checklist](RELEASE-0.2.0.md) and public-use gates.

## Early v0.4.0, before expanding category coverage

Consolidate strict dates, award-date intervals and remaining award-pack
consumers; expand the preparation-family registry without changing the consent
boundary; use the function ratchet to guide decomposition; add independent
pack-parameterized properties and cell-accounting invariants. Remaining
manifest-specific evidence notes, test sharding, stricter optional-property
semantics and other engineering preferences can be evaluated separately.
Neither successful tests nor AI review substitute for human legal review.
