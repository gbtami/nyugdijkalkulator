# Phase 336 — monetary extraction completeness (pre-fix audit)

This audit follows Finding 1 and the P0 recommendation in
[`LEGAL_CONFORMANCE_REVIEW.md`](../LEGAL_CONFORMANCE_REVIEW.md). It is a
synthetic extraction/propagation audit, not a new legal interpretation or a
release approval. Production sources, legal evidence and release gates are
unchanged.

## Independent PDF fixtures

`tests/pdf-monetary-extraction-fixtures.mjs` generates three-page PDF files in
memory. It uses standard PDF Helvetica with an explicit Unicode map, no
external fonts or tools, no input files and no real personal data. Each has a
service statement, 20 annual insurance rows and 20 annual earnings rows for
2006–2025. All baseline salaries are 3,600,000 Ft. Award date: 2026-12-01;
recognised service: 7,305 days. A 500,000 Ft bonus in 2025 is used for the
independent reproduction of the review. The page width is 842 PDF points, so
one layout unit equals one PDF point.

The 38 documents exercise the following dimensions:

- No grid, horizontal rules only, vertical rules only, and complete grids.
- Blank versus printed zero; aligned positive values; +2, +3, +5 and -5
  point shifts; an interior row; a number between adjacent date baselines.
- Grouped thousands on one baseline and the same two fragments on different
  baselines; an aligned bonus in a neighbouring row as a control.
- Aligned and shifted values in all seven financial columns, including
  fields that may change the legal preparation path, not just its amount.
- Numbers in the employer column and an out-of-table numeric footer.

The fixture's drawing instructions are the independent printed-data oracle.
The observer reads actual bytes with PDF.js (`getDocument`, `getTextContent`,
`positionRegistryPage` including drawing instructions) and first checks all
positioned financial lines against the drawing oracle. It then runs
`extractRegistryLayout`, `reviewRegistry`, preparation, simplified and
comparison estimates, hypothetical confirmation of all discovered scopes,
coverage audit and `renderBaseline` through the existing element double.
Every extracted financial cell is compared with the printed-cell oracle.
The observer checks propagation of existing structural issues and that no
operation mutates registry evidence. The test does not run the real browser
worker, a browser privacy audit, OCR, or an external MÁK calculation.

## Frozen pre-fix observations

`tests/fixtures/phase-336-monetary-extraction-observations.json` records
Phase 335 behaviour. A passing test reproducing a defect is **not** a
statement that the defect is acceptable. Keep the fixture as historical
pre-fix evidence; the fix phase must replace the relevant parity assertions
with an ownership-or-blocker requirement, not simply regenerate the JSON.

| Classification | Count | Meaning |
| --- | ---: | --- |
| Complete, no structural issue | 17 | Every printed financial value matches, including absent/zero distinctions; legal preparation may still block |
| Unflagged loss | 15 | One or more cells differ, but no structural issue is reported |
| Structural blocker | 6 | Existing layout issue reaches the result guard; five are financial loss cases and one is an unrelated footer control |
| Total | 38 | 40 tests including two aggregate assertions |

14 of the 15 unflagged-loss cases still calculate a pension. The missing
regular salary is blocked by annual preparation, but it does not report
its actual extraction failure. Four other shifted fields (profit share,
exempt regular, exempt bonus, contribution base) remove an existing annual
preparation blocker and allow a pension that the aligned document does not.
The reported contribution can disappear without changing the amount. Even
an unanchored printed zero becomes null, losing the distinction between
absence and a reported zero.

| Bonus case | Extracted value | Structural issue | Displayed simplified amount |
| --- | ---: | --- | ---: |
| Unruled blank | null | None | 274,490 Ft |
| Unruled printed zero | 0 | None | 274,490 Ft |
| Unruled aligned | 500,000 | None | 275,100 Ft |
| Unruled +2 points | 500,000 | None | 275,100 Ft |
| Unruled +3 or +5 points | null | None | 274,490 Ft |
| Unruled -5 points | null | None | 274,490 Ft |
| Unruled between rows | null | None | 274,490 Ft |
| Unruled split on same baseline | 500,000 | None | 275,100 Ft |
| Unruled split across baselines | 500 | None | 274,490 Ft |
| Horizontal rules only, +5 | null | None | 274,490 Ft |
| Vertical rules only, +5 | null | unanchored-cell | Unavailable |
| Complete grid, +5 | null | unanchored-cell | Unavailable |
| Complete grid, split across baselines | 500 | unanchored-cell | Unavailable |

The two independently generated unruled PDFs reproduce the review's exact
610 Ft/month discrepancy. In the split case PDF.js has both `500` and `000`
but row extraction consumes only `500`. Hence the problem is not just
missing optional values: partially consumed monetary cells are dangerous too.

A separate pre-existing guard reports `unrecognised-page` for the ruled
numeric-footer case; the ruled employer-only and unruled employer/footer
controls calculate normally. Keep this existing conservative suffix policy
separate from the financial ownership repair; do not broaden monetary scans
to the entire page or change suffix acceptance incidentally.

## Root cause and propagation

In `src/pdf/registry-layout.ts`, the numeric orphan loop currently skips
any token without `gridAt(w.y)`, while the row reader selects tokens within
2.5 layout units of a date anchor regardless of grid availability. Optional
financial fields become null when no tokens remain; a partial group can
become a smaller valid integer. The review and monetary-ledger preparation
cannot distinguish such a dropped token from an actually blank cell.

Where `unanchored-cell` is already emitted, `reviewRegistry` preserves it in
`layoutIssues` and adds `layout-issues` to service and annual issues. The
preparation guard returns `service-unavailable`; both estimate paths,
coverage audit and the rendered result remain unavailable. In this matrix
no conditional proposals are discoverable for structurally blocked histories.
The hypothetical all-scopes check is therefore not a separate adversarial
consent test. The independent confirmation isolation suites remain intact.

## Phase 337 acceptance contract

1. Account for all monetary tokens in the recognised earnings-table body,
   including fragments, irrespective of full vertical-grid availability.
2. A token must have exactly one unambiguous owner and be consumed by the
   validated cell, or create a structural issue. A value between row
   anchors must not be assigned merely to make a calculation available.
   No silent omission, truncation, duplication or guessed summation.
3. Keep the ordinary aligned, within-tolerance, same-baseline grouping,
   absent/zero and nonfinancial-number controls unchanged. Preserve existing
   ruled-table blockers unless a separately justified, exact ownership
   reconstruction is implemented and tested. Do not silently relax the
   existing suffix guard.
4. Check *all* seven monetary columns, not only bonus. A structural blocker
   must reach review, both estimate paths, hypothetical coverage and the UI.
5. Retain the frozen pre-fix observations; add post-fix checks explicitly
   separating safely recovered values from conservative rejection.

Prefer conservative rejection over a larger row-baseline tolerance or a
nearest-row guess. The initial repair need not recover shifted values; an
honest structural blocker meets the P0 invariant. Further layout coverage
can be expanded independently after the safety guard works.

This matrix uses one recognised layout, one page width, ordinary employment,
three pages, and synthetic text. It is not proof of exhaustive PDF token
ownership, including cross-page financial continuations, scan/OCR layouts,
font/geometry peculiarities or horizontally ambiguous column boundaries.
Authentic anonymised PDF coverage must still be measured locally after the
repair. No P1 legal rules or development-preview gates were changed.

## Phase 337 — fail-closed monetary ownership

The parser now tracks the identities of tokens consumed by each successfully
validated earnings row. In the recognised earnings-table body, a numeric-looking
financial token (including a detached sign or grouping separator) must have
exactly one validated owner. A token compatible with multiple date baselines,
or on/outside a proven horizontal row band, is not unambiguous. These checks
apply to the seven financial columns even when no vertical grid exists.
The existing `unanchored-cell` structural issue is reused; no monetary value,
raw source text or position is added to the issue. The existing grid-based
checks for dates, day counts and other numeric cells remain in place.

The baseline tolerance is unchanged. No displaced monetary cells are recovered
or stitched. A partially extracted or otherwise provisional row may still exist
in the diagnostic layout result, but any structural issue makes preparation and
both estimates unavailable, including hypothetical all-scope acceptance. The
existing coverage and UI guards also refuse to report a pension amount.

The independent Phase 336 JSON is unchanged. The post-fix tests preserve exact
parity for all 17 complete controls and six already blocked cases; all 15
formerly unflagged losses now report `unanchored-cell`, including the 14 that
previously calculated. Two additional actual-PDF variants exercise a detached
`.000` group and a detached negative sign. Six geometry tests cover a leading
continuation, a trailing orphan, a nonfinancial-number control, a horizontal
row boundary, overlapping baseline windows and a rejected row.

This is a deliberately bounded invariant over candidate tokens visible to
PDF.js within recognised financial columns and the existing inferred table
body, not proof that all printed data has been recovered or assigned to its
true source. The existing semantic column inference, vertical-grid choice and
administrative suffix rules are unchanged. Where the end of an unruled table
cannot be proved, an apparent monetary fragment in a financial column may
conservatively block a document even if it is really administrative text.
Numbers outside the recognised column/body geometry, unknown layouts, token
loss before this adapter, fragments misassigned to another apparently valid
row or column, and arbitrary financial continuations still require independent
layout evidence. Do not solve these by widening the baseline tolerance or
assuming that a missing token has zero value. Authentic local coverage and
real-browser tests remain outstanding; no legal or release gate changes.
