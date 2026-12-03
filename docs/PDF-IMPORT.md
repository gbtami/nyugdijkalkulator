# PDF import: geometry feasibility experiment

This is a developer-only prototype, not a production PDF import feature. Do not use imported data to calculate a pension yet. The original geometry prototype has been extended with a conservative review model and a synthetic-only browser preview; see [PDF-REVIEW.md](PDF-REVIEW.md). The calculation engine remains unchanged.

## Document structure

A reconciliation decision (`adategyeztetési határozat`) can include narrative sections and an annex with two independent numbered tables: `Biztosítási jogviszonyok/korkedvezményes időszakok` and `Jövedelmi adatok/munkabérrel ellátatlan időszakok`. The two may share a page. Headings repeat, rows may span page boundaries, and text may wrap within cells. The layouts of other years, authorities and document types are not established. Detect a supported layout from semantic headers rather than filenames, page numbers or column counts alone. The present experiment supports just one header family.

The source PDF never belongs in the repository. Tests use invented data. The optional generator creates a new fictional PDF from scratch and does not modify or read an original. Merely replacing names in an authentic decision is insufficient: earnings, employer history, dates, case identifiers, PDF metadata and other content can re-identify people. Do not commit private PDFs, extracted JSON, text dumps or screenshots. Keep any source file outside the project or under ignored `private/`.

## Two independent phases

1. Extract geometry and reconstruct source cells. Use serial numbers, paired date anchors, and column positions derived from headings. Preserve null versus zero. Flag malformed or missing tables, invalid dates, suspicious serials and missing pages after tables begin. All output requires review, even when no structural issues are detected. The prototype only recovers numeric/date fields on row baselines; it does not reconstruct full occupation/category text or validate completeness of unnumbered continuations. A layout change can still yield an incorrect result without a warning. Real browser/worker validation and broader sample coverage remain required.
2. Interpret records using the pension legislation. The `Figyelembe vehető napok száma` in the insurance table is not the earnings divisor. In the earnings table `Napok száma ***` means days without wages; it is not the divisor either. Retain regular earnings, bonuses, profit sharing, tax-exempt income and bonus, contribution base, and actual paid pension contribution as separate fields; never blindly sum columns or replace notional deductions with actual contributions. Recover/validate the legally recognised entitlement service-time total separately. Reconciliation decisions do not determine proportional amount-service time (see [PROPORTIONAL-SERVICE](PROPORTIONAL-SERVICE.md), phase 91); estimate it separately. Pension-award decisions are not a supported import type. Resolve special benefits counted only if advantageous, overlapping employment/absence periods, missing earnings, historical caps, and later years not covered by the decision. Do not assume absence of data means zero earnings. Require explicit user review of all candidates and missing periods before any form prefill or calculation.

## Local PDF.js experiment

PDF.js provides positioned text via `getTextContent()` and page coordinates via `getViewport()`; it is not a turnkey Camelot table parser. `src/pdf/registry-layout.ts` operates on geometry without a PDF dependency. `src/pdf/text-layer.ts` adapts PDF.js text items to that contract. Text items can be merged/split differently across versions; the adapter needs testing with actual PDF.js output. No OCR, rotated/vertical text, other document families or browser integration are supported yet.

References: https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib-PDFPageProxy.html and https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html.

The offline npm wheelhouse enables testing the actual lockfile-pinned PDF.js package. The Node probe has been exercised with PDF.js and a separately checked layout; only synthetic tests and code are committed. Install the locked dependencies (PDF.js is a build-time dependency whose local assets are now bundled in the preview):

```sh
npm ci
npm run --silent pdf:probe -- /absolute/path/to/private/document.pdf
```

Use a supported Node release for the selected PDF.js version. The probe reports only its version, page and row counts, structural issue codes and review status. It does not print raw text, earnings, identifiers or filenames. Do not upload private output or enable debugging that dumps records. A timeout and input limits are preliminary safeguards, not a security sandbox; use only trusted local test PDFs. If it fails, do not work around errors by disabling validation. Library warnings cannot be guaranteed to be free of sensitive details. The optional browser review preview is synthetic-only; production PDF processing is not enabled.

Optional synthetic PDF generator (requires Python ReportLab and a local Unicode font; not an app dependency):

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py /tmp/synthetic-pension-registry.pdf
npm run --silent pdf:probe -- /tmp/synthetic-pension-registry.pdf
```

Expected synthetic probe result: 3 pages, 2 insurance rows, 3 earnings rows, no structural issues, one annual proposal and `requiresReview: true` (updated fictional fixture). This is a fabricated layout fixture, not a sanitised authentic decision or legal calculation example.

## Production gate

Before enabling real PDF inputs in the browser, review the pinned release, serve restrictive CSP on the worker as well as the page, test offline with restrictive CSP (no network access to user data), enforce file/page/time limits, disable PDF scripting and unneeded features, and dispose of worker and buffers on reset. Acquire additional independently synthetic/anonymised layouts where possible; implement full category and row-continuation reconstruction, completeness and classification checks, and a review screen before populating any inputs. Keep the existing synthetic-only application gate until the roadmap's legal and privacy requirements are met.

## Layout robustness and complete fictional career fixture

The parser accepts case variations and the synthetic `Sorsz.` abbreviation in the existing semantic header family. Header-derived centers still determine columns. Wrapped role text is grouped by nearby row anchors and reconstructed in reading order; exact known ordinary labels can be recognised. Only a narrow known split phrase (`Munkaviszonyban` / `álló dolgozó`) is reconstructed across adjacent pages when the next row has its own ordinary label. Otherwise leading continuations and near-midpoint text are treated conservatively. Possible conditional-benefit hints survive ambiguous ownership and can block both affected rows. Raw role strings are not returned. This is heuristic extraction, not proof of complete row ownership or legal category. Headerless pages, arbitrary schemas, rotated text, OCR and other authentic layout families remain unsupported. The variations tested here are fictional, not evidence that another official version is supported.

The optional complete career fixture uses entirely fictional 2006–2025 ordinary earnings (20 insurance and 20 earnings rows), wrapped labels, repeated headers and an intentionally varied header style. Generate it and run the actual PDF.js-to-engine integration check:

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --career /tmp/synthetic-pension-career.pdf
npm run build
node scripts/test-career-pdf.mjs /tmp/synthetic-pension-career.pdf
```

Expected: 5 pages, 20 annual proposals, 19 blank years requiring explicit confirmation, 20 years 5 days of service, pension 274,490 HUF for commencement 2026-12-01. The pension checkpoint is a local synthetic calculation, not a new live official observation. Never pass real documents to this fixture-specific test. The optional Python generator does not become an application dependency.

## Experimental horizontal table-border reconstruction

The PDF.js adapter now requests `getOperatorList()` on pages with a candidate serial-number heading or at least two date tokens (a potential headerless continuation), with annotation appearances disabled. `table-borders.ts` recognises the pinned PDF.js 6.5 drawing representation for straight stroked lines and thin filled polygons, including graphics transforms, save/restore and rectangular clipping. Adjacent fragments are joined only when they cover the semantic header columns. Nested forms, complex clips and unsupported shapes are not used as border evidence. Operator and candidate-line limits supplement the existing file/page/text/time limits (they do not bound all work inside PDF.js). No page rendering, extra package, network endpoint or storage is introduced. Requesting operators can do more work inside PDF.js than text extraction alone, so browser resource use and worker CSP/network behavior still require testing before release.

Within a table, two horizontal separators enclosing exactly one date anchor establish a candidate row band for role-label text. This removes the need to guess the nearest date for long wrapped descriptions within that band. Tokens close to a border remain ambiguous; possible benefit hints are retained. Missing or incomplete borders fall back to the existing text-based heuristics, including the conservative page-continuation handling. Numeric/date fields still use the previous baseline and header-derived column mapping; this is not a general grid parser. No row is accepted solely because borders exist. `borderedRows` in the local probe counts candidate bands, not independently verified records.

The complete synthetic career PDF integration test now checks all 40 row bands in addition to the existing pension checkpoint. Unit tests exercise stroke/fill geometry, clipping, transforms, partial borders, wrapped roles, missing separators and ambiguous benefit text. One authentic layout was also checked locally using aggregate diagnostics only; no private fixture is added. The new geometry path requires a fresh browser smoke test, and the prior real-user release gates remain unchanged.

### Vertical grid evidence

The same bounded PDF.js drawing-operator traversal now extracts vertical rules as well as horizontal ones. Thin strokes and filled polygons are supported, with the existing transform and rectangular clipping restrictions. Nearby vertical fragments are merged only over short gaps; more than 128 distinct vertical bands disables the column-grid path. At a text baseline, a usable grid must bracket every required semantic header anchor, with exactly one separator between adjacent anchors and plausible outer boundaries. The extra insurance columns to the right of the recognised-day field are not interpreted. Missing or conflicting borders retain the existing header-midpoint fallback. A complete grid can correct an off-centre amount that would otherwise be assigned to a neighbouring column. A numeric/date token substantially crossing a selected internal border (more than two scaled PDF units on either side, to allow for small text measurement differences) produces a structural review issue, not a verified result. Existing positive single-token benefit hints remain conservative when the geometry shifts the role column assignment.

`columnRuledRows` counts date anchors with a usable grid at their baseline, not verified whole rows or proof that all text is correctly assigned. In local checks with the locked PDF.js release, the fictional career PDF has 40/40 such anchors and retains the 274,490 HUF integration checkpoint. The one authentic layout had 81/81 anchors; an in-memory comparison with the prior text-column path found identical extracted records and structural issues. No private records or coordinates are stored in the repository. The previous horizontal-only version's fictional career calculation was confirmed in Firefox by the developer; the new vertical path still needs its own browser check. Arbitrary multi-page continuation, unknown layouts and all legal/production release gates remain open.

### Bounded cross-page descriptive continuations

The parser can now associate a leading role-label fragment below a repeated semantic header with the last numbered row of the immediately preceding page. It requires the same table kind (last table of the preceding page, first table of the next page), consecutive row serials, an open bottom row with only one anchor and continuous column boundaries, and a separately ruled, anchor-free leading band with a complete grid. The leading band must contain only role/employer text, with no tokens near the bounding rules. Role text in an open last row can also be recovered beyond the former proximity window if continuous column borders establish ownership. Known benefit evidence is preserved; an ambiguous prior label is not promoted to ordinary employment. The narrow pre-existing lexical fallback remains for unruled text with consecutive serials, not for an incomplete geometry-backed continuation. Unanchored numeric/date-like tokens in a recognised grid (including numeric fragments away from a row's baseline) and unowned ruled leading role bands trigger structural review issues. No date or money cell is stitched across pages. `continuedRows` counts geometry-supported descriptive joins, not proof of the legal classification or source completeness. Row source references still identify the numbered anchor page.

The optional `--split` career fixture is independently invented, with a split ordinary role in each table, and retains the original career's financial inputs. Both the original and split fixture must yield 274,490 HUF:

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --career --split /tmp/synthetic-pension-split-career.pdf
npm run build
node scripts/test-career-pdf.mjs /tmp/synthetic-pension-split-career.pdf --split
```

Expected: 40 numbered source rows, 38 closed row bands, 40 column grids, two geometry-supported role joins, 20 annual proposals, and 19 years requiring explicit blank-year confirmation. The developer confirmed the preceding vertical-border build's ordinary career checkpoint in Firefox. The developer subsequently confirmed the split fixture in Firefox at 274,490 HUF. Continuation-only pages with no numbered anchor, financial-cell reconstruction, other authentic formats and all legal/privacy release gates remain open.

### Bounded headerless continuation pages

A page without a serial-number heading may inherit the last table schema of the immediately preceding physical page only if the earlier page had no newly detected structural issues and a complete column grid at its final numbered anchor. The page widths must agree within one scaled PDF unit and the selected column edges within four scaled units. Every accepted band must have continuous vertical boundaries and closed horizontal separators, form one contiguous sequence, and contain exactly one valid date pair and the next serial. An open prior row requires a separately ruled leading descriptive band; it uses the same cross-page joining safeguards as the repeated-header path. A headerless page must contain at least one numbered row. The inferred body is bounded by the proven table area. Missing borders, incompatible columns, ambiguous numeric fragments, invalid dates, unexpected explicit headers and disconnected or unbounded rows fail closed; a rejected page cannot seed another inferred schema. The existing explicit-header parser still has its text-based fallback. This is layout evidence only, not proof that a structurally identical schema has the same legal semantics.

PDF.js now requests drawing operators on candidate headerless pages as well as pages with known heading candidates. This may include prose pages with multiple date tokens; the existing limits still apply and resource use must be measured in the browser. `headerlessPages` in the local probe counts inferred schemas, not legally verified pages. Mixed pages with headerless rows followed by a new explicit table remain unsupported; detected leading date pairs trigger a structural issue. Other unknown header vocabularies, changed page sizes, headerless open bottom rows, pages containing only a continuation fragment, and numeric-cell stitching remain unsupported. No real records or coordinates are included in the repository.

Generate the five-page fictional fixture, combining split descriptions with omitted repeated headers:

```sh
uv run --group fixtures python scripts/make-synthetic-pdf.py --career --split --headerless /tmp/synthetic-pension-headerless-career.pdf
npm run build
node scripts/test-career-pdf.mjs /tmp/synthetic-pension-headerless-career.pdf --split --headerless
```

Expected: 40 numbered rows, 38 closed row bands, 40 column grids, two inferred headerless pages, two descriptive joins, 20 annual proposals, 19 explicitly reviewed blank years and 274,490 HUF. `--headerless` can also be used without `--split`. All four combinations pass actual PDF.js integration with the pinned dependencies. One authentic layout retains its previous aggregate extraction results but contains no headerless pages; it therefore does not independently validate this new layout path. The new fictional fixture requires Firefox smoke testing. All existing legal and privacy release gates remain unchanged.

### Rows whose description begins before the numbered anchor

A closed last numbered row can be followed by the beginning of the *next* row's descriptive cells at the foot of a page. This is distinct from continuing a previously numbered open row. The parser retains transient role text only when a complete matching column grid covers a trailing open band and the band contains only employer/role text. It then requires the adjacent page, same table kind and page width, consecutive numbered anchor, matching complete grid and a closed first row with no competing leading role fragment. Missing or conflicting continuation evidence produces `unowned-continuation`; numeric/date fragments are still unsupported. Employer-only fragments require the same ownership checks but do not supply a role label. `continuedRows` counts descriptive role joins in both directions. Source references still point to the numbered anchor page; the preceding page can contain the beginning of a description. No employer name or verbatim role text is retained in the output.

The exact enumerated registry category beginning `munkaviszony jellegű jogviszony:` is now recognised as an employment-type hint, including when the complete label is reconstructed across a page break. This is a finite exact label match, not a general substring rule or proof of ordinary contribution eligibility. Additional unknown text, ambiguity and conditional-benefit evidence remain subject to review. The user must still confirm legal classification, amounts and days. No historical benefit rules, contribution formulas or review gates are changed. Tests use invented geometry and amounts. In-memory checks on one authentic layout recovered two additional ordinary annual proposals with all numeric/date fields unchanged; that does not establish compatibility with other authentic layouts or validate the legal status of individual records.

The narrow automatic GYES scenario retains an additional enumerated `benefitKind`
hint only for a complete exact GYES label in an unambiguous closed ruled row.
Continuation ambiguity revokes this specific hint; the broad conditional-benefit
category remains. No raw role text or identities are retained. The source
inspection dialog shows the hint, not a legal classification. Both tables must
independently provide the hint for automatic preparation; see FAVOURABLE.

### Merged date runs and final administrative closing page

PDF.js can merge two insurance date cells and employer text into one text item. The parser's proportional character-width estimates can then appear to cross date column boundaries even though the two date tokens have unambiguous ownership. A narrow exception requires a closed numbered insurance row, a complete local column grid, exactly two valid ordered dates in the same original run with centres strictly inside the respective date columns, and only alphabetic descriptive words in the employer column for the remainder of the run. The whole run must start within the first date column and end no later than the employer-column boundary. No financial cell or standalone date receives this exception; unknown geometry and unanchored numeric fragments remain review issues. Original text-run references are transient, not part of extracted records.

Administrative content after the earnings table is not a calculation input. Instead of matching particular office headings, identities, footnotes or closing-date text, the parser uses the last numbered row's closed horizontal band and complete column grid, with no continuing vertical borders. Text below that boundary is excluded only when the rest of the document also has no evidence of table continuation. Adjacent trailing pages of readable administrative text may be skipped, including a footer split across the last table page and later pages. The remaining pages are checked for table headers, date pairs, bare numeric fragments other than page numbers, and possible ruled tables; intervening pages before more records, unknown page geometry, unreadable/empty pages, open rows and pending row fragments remain review issues. This is a conservative boundary heuristic, not proof that the original document is complete. Headerless continuation and serial validation still apply. Footer text is not retained.

A second authentic document was checked privately with the pinned PDF.js version: an in-memory before/after comparison found unchanged extracted insurance, earnings and service statement records, with the structural warnings resolved. Public regression tests use independently invented text, dates, values and geometry only. No authentic records, images, identifiers or private calculation checkpoints are included. Browser verification, legal classification and preparation of unsupported real-world income/absence scenarios remain open.

### Exact public-employee labels (phase 78)

`Közalkalmazott` and `Közalkalmazotti jogviszony` now map to the existing
`employee` hint in both tables, including case variants and reliably reconstructed
wrapped text. No substring matching or new calculation rate is introduced.
Additional qualifiers, ambiguous ownership, generic work relationships and EKHO
remain outside this alias rule. See ORD-23 in [LEGAL-EVIDENCE](LEGAL-EVIDENCE.md).
All annual matching, ceiling, absence, overlap and special-income checks still
apply. The parser does not preserve the raw role string or establish the actual
historical contribution regime. Private compatibility checks are separate from
public fixtures; no authentic records or numerical checkpoints are included here.

### Contractual work labels (phase 79)

The exact broad work-relationship label is retained as `other-work`, not an
ordinary mandate or an EKHO classification. Contractual rows lacking full
same-category insurance-date coverage receive a specific review warning;
no automatic exclusion follows. See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md).

### Explicit EKHO hints (phase 80)

Explicit EKHO role-label hints in either table receive a separate unsupported category; original amounts remain unchanged. No inference from generic contractual labels or numerical ratios. Affected years block PDF preparation; see [EKHO](EKHO.md). Synthetic layout cases only; authentic labels and field mapping remain unverified.

## Phase 81: partially recognised insurance

See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md) for the narrow 2013–2019 ordinary unpaid-leave reconciliation scenario, separate service and divisor counts, safeguards and remaining evidence gaps. No automatic allocation of an unexplained service deficit. Synthetic-only gate unchanged.

Phase 82 maps the two distinct contribution-liable exempt fields to a single annual exempt gross component for eligible 1988–90 ordinary employee rows. The original source fields, actual paid contributions and day counts are not changed; see [EXEMPT-BONUSES](EXEMPT-BONUSES.md).

Phase 83 detects overlapping earnings within recognition families and identical-looking projected rows; both source records remain inspectable. No deduplication or partial/manual fallback is inferred from dates, amounts or serial numbers. See [OVERLAPPING-EARNINGS](OVERLAPPING-EARNINGS.md).

Phase 84 combines the separate contribution-liable profit-share field with the taxable bonus input for supported ordinary 1988–1991 wage rows, under an explicitly disclosed source-column assumption. Raw cells remain separate; unresolved cases block preparation. See [PROFIT-SHARING](PROFIT-SHARING.md).

Phase 85: preserve separate `Betegszabadság` evidence as a blocking hint, never as an unpaid absence. The restricted partial insurance preparation now accepts exact disjoint sickness benefit and unpaid leave records with independently reconciled service and divisor counts. See [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md).

Phase 86: exact ordinary `Táppénz` absence rows can establish a service-only full calendar year in the restricted 2013–2019 automatic preparation. Require full recognised insurance, reconciled statement, exact complete nonoverlapping absence coverage and no reported contributory amounts or other income records (optional matching explicit zero wage). The original cells and manual review issues remain available; the automatic annual trace explicitly distinguishes this case from missing earnings. See SICKNESS-ABSENCES.md. No parser layout expansion or public release approval.

Phase 87: preserve exact `Baleseti táppénz` separately from ordinary `Táppénz`; reuse the guarded sickness preparations within the 2013–2019 window. See [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md).

Phase 88: exact ruled `Passzív táppénz` is distinct in both tables; uncertain labels retain a blocking review hint. A fully recognised separate service row may establish zero earnings and divisor days within the narrow historical scenario; see [PASSIVE-SICKNESS](PASSIVE-SICKNESS.md).

Phase 89: preserve exact ruled `Gyermekápolási táppénz` separately in earnings; only 2013–2019 matched ordinary employee scenarios use the sickness preparation. Abbreviated, ambiguous and out-of-window labels are not automatically treated as absences. See [SICKNESS-ABSENCES](SICKNESS-ABSENCES.md).

Phase 95: retain explicit `kataEvidence` from either table, including ambiguous continuation. `kata-unresolved` blocks all estimates and incomplete review; no inference from generic entrepreneur categories or amounts. See [KATA](KATA.md).

Phase 98: recognise agricultural producer labels separately from ordinary sole proprietors; retain `agriculturalProducerEvidence` even on uncertain continuation rows. The hint does not establish insurance or contribution-base meaning. See [AGRICULTURAL-PRODUCER](AGRICULTURAL-PRODUCER.md).

Phase 100 recognises explicit AM könyv / EFO / casual or seasonal employment evidence in both tables, including uncertain continuations. The `casual-employment-unresolved` annual issue blocks automatic and active manual/incomplete review; amounts and recognised days remain unchanged. The daily reference helpers are not wired into PDF estimates. See [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md), ORD-31.

### Phase 101 — optional blocked-year diagnostics

For local investigation, `npm run --silent pdf:probe -- --blocked-years /absolute/path/to/private/document.pdf` adds the actual automatic preparation status, blockers and unavailable years (not every raw review issue). The default aggregate-only output remains unchanged. The optional report contains calendar years, category/benefit hints, explicit flags, full/partial recognition, relative interval relations, and empty/zero/positive/other field states. No amounts, exact dates, recognised-day counts, page/serial identifiers or raw labels are printed by this projection. The relation array follows the insurance array order for that year, with the earnings interval as subject. Categories and years can nevertheless reveal private circumstances; review locally and redact or summarise before sharing. Do not share real PDFs, raw labels containing identifying information, or financial data. This is diagnostic only; no calculation or release gate changes. Unknown benefit labels remain unknown.

Phase 102: the optional blocked-year probe also reports `soleProprietorChecks` for one fully recognised exact sole-proprietor pair in 1994–1996. Three booleans (or null for an inapplicable ceiling check) distinguish partial calendar months and aggregate ceiling failures under the existing ORD-22 preparation guard; no amounts, day counts or exact dates are disclosed. This does not establish the true historical contribution settlement.

Phase 104 adds `preparedRowsMeetHalfCoverage`, per-insurance calendar coverage and pairwise earnings interval relations, plus a descriptive daily aggregate ceiling check to the optional blocked-year probe. None is a finding of legal coverage or an override of a blocker. See [MISSING-EARNINGS](MISSING-EARNINGS.md).

Phase 162: explicit EKHO earnings in blocked years also report `ekhoRatioCheck`, an amount-free comparison with 3.9% of the reported base for 2011–2021. See [EKHO](EKHO.md) for status meanings and limitations. No preparation changes.

Phase 163: `ekhoFullRateCheck` separately compares the full 15% individual EKHO payment, with the same statuses and scope as the existing 3.9% diagnostic. Neither match proves field semantics. See [EKHO](EKHO.md).

The local CLI failure message identifies a fixed processing stage (arguments,
file lookup/limits/read, PDF.js import/open, page loading/text/layout/limits,
registry extraction, annual review/diagnostics, blocked-year diagnostics, or
output). It never prints raw exception messages, input filenames, extracted
text or monetary values. In particular, if a wildcard selects several files,
pass exactly one quoted path. The default probe and `--blocked-years` retain
their successful JSON format; private export remains opt-in. This is diagnostic
only and does not change calculation or release gates.


### Phase 219 — Local coverage checkpoint

Run `npm run --silent pdf:probe -- --coverage-audit /absolute/path/to/document.pdf`
for each locally available statement. Uses the same fixed 2026-12-01
commencement as the existing probe. It calls the existing two-mode calculation
first without confirmations, then with the unavailable years supplied as
hypothetical conditional selections. This is a developer experiment, not
applicant consent, a UI offer or an approval of those assumptions; an
unavailable year with no supported scenario remains blocked. No user-facing
calculation, rule, privacy policy or release gate changes.

The report contains aggregate counts and fixed status/issue codes only, not
calendar years, amounts, service days, identifiers, PDF text, paths or private
calculation output. `blockedYearIssueCounts` counts occurrences in still
unavailable years; multiple issues can coexist, so these are not independent
causes and cannot be summed as blocked years. A zero blocked-year count does
not imply successful calculation (check `status` and `blockers`). The
`newlyPreparedYearCount` is not a count of verified years. A nonzero
`missingWageScenarioCount` identifies an incomplete known-earnings-only
scenario. `benefitYearCount` counts prepared benefit-bearing years;
`benefitExclusionOnlyCount` counts those without an established included
calculation path in that preparation. `deferredBenefitCount` is populated
when the calculated baseline explicitly leaves the favourable calculation
unavailable or deferred; null is not evidence that there were no benefits.
Check `detailedStatus` separately. No document-derived fixtures or amounts
are emitted or saved. The aggregate categories can still be sensitive;
review locally and share only voluntarily selected non-identifying summaries.

### Phase 343 — Residual annual blocker diagnostics

Run `npm run --silent pdf:probe -- --residual-blockers /absolute/path/to/document.pdf`
for an individual local statement. This opt-in mode returns exactly the
`--coverage-audit` summary plus a `residualYears` array: the existing
amount-free blocked-year projection of **only** the unavailable annual
outcomes from the same hypothetical conditional calculation. It does not
filter the automatic projection or repeat proposal selection with a different
priority. Optional alternatives for already prepared years are not selected.
The existing `--coverage-audit` and `--blocked-years` output formats remain
unchanged.

Each residual year additionally reports `hypotheticalProposalKind` (the
first-match family attempted by the coverage audit, or null if none was
selected). This is not a diagnosis of the first failed guard, an issued
confirmation token, or proof that no other conceivable rule could apply.
Annual issues may overlap. An empty `residualYears` array is not sufficient
to establish calculation availability: inspect `allExistingScenarios.status`
and `blockers`, e.g. for insufficient whole-career coverage. Structural
extraction failures retain their blockers and nonzero CLI exit status.

As with `--blocked-years`, exact calendar years, category/benefit hints,
field presence and relative interval geometry can reveal private history.
The report contains no amounts, exact dates, actual day counts, raw labels,
source identifiers, confirmation scopes or pension results. Keep full
reports local, outside Git, and share only voluntarily chosen non-identifying
summaries if needed. No authentic-document data is needed in tests. No
preparation, consent or release gate changes.

Phase 252: `ekhoRatioCheck` now covers 2006–2026, using 4% for 2006–07
and 3.9% from 2008; `ekhoFullRateCheck` retains 15%. These are amount-free
corroboration categories, not a mapping of actual contribution semantics.

Phase 278: `--blocked-years` adds `absenceRecognitionCheck` for applicable
post-1997 blocked years. Fixed categorical comparisons are returned in the
insurance array's order when exact, disjoint, amount-free absence intervals
have unique ordinary owners. Count-only/ambiguous/invalid evidence gives a
fixed unresolved status. Unidentified candidates use the existing bounded
historical screen, not an asserted absence category. This is a descriptive
count comparison, not a service, divisor, cap or acceptance decision. The
optional output remains private even without amounts or dates. See
[PARTIAL-INSURANCE](PARTIAL-INSURANCE.md#phase-278--recognition-versus-absence-evidence-audit).

## Phase 296 — service statement provenance audit (2026-12-01)

The supported table layout is **not** a document-type or finality detector.
For the 2026 award preview, [Tny §§67,96/B(3),(8),(10)–(11),96/D,
2026-09-27 text](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103)
distinguishes preliminary registry statements from decisions closing
reconciliation. In the award procedure §67 permits reduction of finally
recognised entitlement service only for wrongful recognition attributable
to the applicant or qualifying duplicate foreign service. Sections
96/B(10)–(11) and 96/D provide separate routes for revision in reconciliation.
A final decision is not immutable. [Kúria Kfv.VII.45.095/2024/4,
published decision 179, paras 21–29](https://kuria-birosag.hu/hu/kuriai-dontesek/179-nyugellatas-megallapitasa-iranti-eljarasban-tny-67-ss-anak-megallapitott),
already identified in Phase 91, confirms that §67 does not prevent applying
§39 proportional amount-service calculation. Its facts (paras 3–6) illustrate
why erroneous recognition and earnings evidence must not be conflated.
It does not establish an ordinary unpaid-leave exception or an EKHO divisor.
These are award/procedure rules, not new historical earnings-year rules.

Official MÁK guidance distinguishes [registry extracts](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/kivonat-a-nyugdijbiztositasi-nyilvantartas-adatairol),
[reconciliation statements and closing decisions](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/nyugdijbiztositasi-adategyeztetesi-eljaras),
and [individual account extracts](https://www.allamkincstar.gov.hu/nyugdij/nyugdijbiztositasi-nyilvantartas/tarsadalombiztositasi-egyeni-szamla).
Neither an extract nor a preliminary statement is a final reconciliation
decision. The individual account (from 2013) is a separate document family.
The [calculator user guide, p. 1](https://kalkulator.onyf.hu/resources/docs/nyugdijkalkulator-hasznalati-utmutato.pdf)
explicitly distinguishes entitlement totals in reconciliation decisions and
historical authority certificates from amount-specific service. The
[current service guide, p. 1](https://www.allamkincstar.gov.hu/pfile/file?inline=true&path=/nyugdij/jogszabalyi-hivatkozasok/utmutato-a-figyelembe-veheto-szolgalati-ido-kiszamitasahoz)
also requires proportional calculation where applicable. Both page images
were checked. Do not equate older hatósági bizonyítvány terminology with a
current extract; historical certificate procedures and document versions
need their own audit. No verified blank official output specimen or authentic
decision was inspected in this phase.

[Ákr §§80–82,85, 2026-10-01 text](https://njt.jog.gov.hu/jogszabaly/2016-150-00-00.25)
separates decision form, communication and finality, including appeal-related
conditions. A HATÁROZAT heading or clause saying a decision becomes final on
communication does not establish that communication occurred or that no later
decision supersedes it. Older decisions require the applicable procedural
law (including former jogerő terminology); complete historical procedural
and form-version boundaries remain unknown. No generic keyword, creation
date, signature presence or file name can establish these facts by itself.

### Current implementation audit

- `registry-layout.ts:serviceStatements` joins page text runs, normalises
  whitespace and extracts an exact range, years, residual days and the label
  `nyugdíjjogosultság elbírálásához figyelembe vehető szolgálati idővel`.
  The introductory clause is outside the match. Other labels, including
  amount-service and Nők 40 qualifying time, are not interchangeable. A
  different entitlement label may be legitimate but is not supported merely
  because it contains `szolgálati idő`. Statements are collected before rows
  begin, on pages without a serial header; equal values are deduplicated.
  No narrative page/source kind, decision status, delivery or signature proof
  is retained. The KIMUTATÁS structural check is not a provenance classifier.
- `annual-review.ts:statement` chooses one distinct statement covering all
  insurance and earnings dates. Multiple inconsistent covering totals withhold
  coverage, even if one title says HATÁROZAT. Numeric agreement with insurance
  day sum is reconciliation evidence only, not a proof of legal finality or
  a determination of the cause of non-earning days. Overlap and award-date
  guards remain independent.
- `simplified-estimate.ts` uses the reviewed entitlement total with explicit
  amount-service assumptions and independent service reductions. Legacy EKHO
  scenarios are separate conditional research hypotheses; the strict generic
  unpaid-leave guard remains unchanged.
- `scripts/pdf-deidentify.mjs` extracts statements before the first physical
  table independently of the parser. `scripts/anonymize-pdf.py` reconstructs
  them on a new summary page labelled `ADATMENTESÍTETT TESZTMÁSOLAT – NEM HATÓSÁGI IRAT`.
  It intentionally discards original administrative narrative, identifiers
  and document provenance. Its record/review parity check is not a provenance
  check. Do not infer the original status from such a copy, restore identifying
  prose or share private decision pages to make tests pass.

Eight synthetic regressions in `pdf-review.test.mjs` demonstrate the boundary:
identical entitlement text under six invented headings (including no heading,
conditional finality language and the anonymizer summary) yields the same
numeric statement, but none unlocks ordinary unpaid leave with full recognition.
Conflicting covering totals remain unresolved and amount-service-only wording
is not an entitlement candidate. These tests are not verified official templates.

### Proposed decision-reliance contract (superseded by Phase 297)

A decision-reliance estimate requires explicit evidence of an applicable final
reconciliation decision, the selected entitlement statement and affected source
intervals, with no known superseding decision or applicable §67 exception.
An original local document may be reviewed by its holder; if necessary, use
minimal local source-scoped confirmation of these facts, not a generic year-level
checkbox or reconstructed payroll. A heading can be a candidate hint at most;
missing/ambiguous provenance stays unknown. Keep synthetic test copies explicitly
non-authoritative; a fictional provenance input may exercise the contract but
cannot attest to an actual decision. Preserve aggregate entitlement, reconcile
row ownership, independently assess amount service under §39 and establish
non-earning divisor and ceiling days. Never infer a leave exception, separate
insurance, earnings or payment dates from a protected aggregate. A future
confirmation must not override contradictory source records, unsupported regimes
or export/release gates. An unresolved amount-service or divisor question can
still block the estimate even where entitlement is protected. No runtime change,
evidence promotion or release approval in this phase.

## Phase 297 — document-neutral estimation policy

The project maintainer clarified that an ÉRTESÍTÉS and a HATÁROZAT may
supply the same numerical information in the same format. Their procedural
status affects how settled the data is, not how the estimator interprets
identical numerical inputs. The proposed final-decision evidence contract
above is therefore superseded, not implemented. Do not classify documents
by heading, require proof of finality or ask an applicant to confirm an
administrative status to unlock a calculation.

Use the selected reported entitlement statement as the starting input for
both estimates, subject to existing structural, coverage and reconciliation
checks. Keep amount-specific service, earnings divisor and ceiling days
independent. Identical numerical records must yield identical preparation,
assumptions and estimates regardless of heading or anonymization. This is a
product estimation policy, not a finding that a preliminary notification has
the legal effect of a final decision under Tny §67.

Next implementation: investigate a narrowly scoped, explicitly disclosed
recognition-preserving absence hypothesis based on the reported statement
and affected records. Do not manufacture a statutory leave exception,
additional insured periods or payment dates; independently justify the
amount-service and divisor treatment, preserve conservative ceiling screens
and withhold unsupported alternatives. The existing Phase 296 tests remain
valid characterization of current behavior, including the unresolved leave
conflict; no runtime behavior or release/export gate changes in Phase 297.

## Phase 337 — financial token ownership without vertical borders

The earnings-table adapter now checks candidate monetary fragments in all seven
recognised financial columns against exact validated-row token ownership,
including tables extracted from semantic headers without vertical borders.
Orphaned or ambiguously owned fragments report `unanchored-cell` and block
both pension estimates. The parser does not move tokens or broaden its
baseline tolerance. See [PDF-MONETARY-EXTRACTION-AUDIT](PDF-MONETARY-EXTRACTION-AUDIT.md)
for the frozen pre-fix evidence, post-fix regression contract and limitations.
This check is not a guarantee of extraction completeness for arbitrary layouts.

### Phase 344 — 2010 other-work residual reference checks

The opt-in residual projection can additionally include `otherWork2010Checks`
for an unresolved 2010 year containing broad `other-work` payment records.
The array `references` follows their order in the existing earnings projection.
It compares positive integer base/contribution fields against the already
recorded Phase 289 references (rounded 9.5% standard component, historical
1.5% state component, 8% fund fee, and the sum of separately rounded
components). The additional following-year reference compares the same
fields against rounded 10% (the documented 2011 standard reference), with
`followingYearStandardMatch` and `relativeToFollowingYearStandard`. This is
not evidence of a 2011 liability or a permitted 2010 rate. The relative
direction and one-forint-difference flag are
arithmetic descriptions, not acceptance tolerances. The before/after/crosses
November category describes the source interval, **not** liability due dates.
A reference match does not establish fund membership, an exemption, payment
rounding, settlement or the actual meaning of a reported field. See
[CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md), Phases 280 and 289.

For the narrow single ordinary owner / overlapping wages / exact absence
shape, reuse the existing distinct-wage subcomponent with the recognition
residual option enabled. Report whether that subcomponent is available,
whether an unexplained recognition deficit remains, and whether each broad
base fits the conservative reduced payment-window reference and the combined
annual gross fits the existing conditional daily-ceiling aggregate. The
bounds are independent screens, not successful preparation or a complete
legal/eligibility audit. `null` means a bound could not be evaluated; an
unavailable wage group does not supply days for a ceiling screen. No source
relabeling, monetary substitution, hypothetical extra consent, calculated
pension, source identifiers, amounts, exact dates or counts of deficit days
are emitted. Structural layout failures suppress these additional checks.
`--coverage-audit` and `--blocked-years` are unchanged. Keep reports local.

Synthetic tests use the pre-existing independent Phase 174 fixture, including
exact standard matching, one-forint mismatches in both directions, separate
component rounding, different historical reference matches, source-window
boundaries, invalid values, wage/absence failures and distinct ceiling
outcomes. None of the mismatch cases authorizes preparation. No authentic
observations are committed. The Phase 289 corroboration requirement remains
unchanged pending evidence of the actual reported field and regime. No new
legal research, deduction rate, public release approval or evidence promotion.

### Phase 363 — Private whole-career contractual timing sensitivity

The residual probe's `otherWork2010Checks` can report
`wholeCareerResearchAvailable` and, when available, the amount-free
`wholeCareerSimplifiedEffect` / `wholeCareerDetailedEffect` directions.
This does not change the ordinary coverage summary or unblock the estimate.
For explicit private numerical investigation only, run:

```sh
npm run --silent pdf:probe -- --other-work-sensitivity /absolute/path/to/document.pdf
```

This mode hypothetically accepts the existing coverage scenarios and the
separate research scopes. It prints only the final monthly HUF amounts for
reported-year and payment-year allocation and their signed difference,
separately for the simplified-style and detailed-style research references.
It does not print annual amounts, service data or source identifiers. Both
references use the hypothetical following-year contribution deduction and
hold the source-year ceiling assumption fixed. Neither is a legally verified
estimate or guaranteed bound. Other assumptions, incomplete earnings,
deferred benefit decisions and the reported-history-only limitation remain.
Keep the output local and out of shared logs, support requests and Git. An
unavailable sensitivity emits no pension amounts. Private MÁK export and the
ordinary comparison API remain restricted. See CONTRACTUAL-ELIGIBILITY.md.

### Phase 364 — local review research action

When the Phase 363 career sensitivity is feasible, the local development
review offers a separate conditional research action. It shows the two
allocation results per mode only after explicit acceptance, retains evidence
warnings, and can be reset. It is not the ordinary PDF estimate and does not
support later earnings, forecasts or MÁK export. Coverage output may include
`otherWorkCareerResearchAvailable: true` at the top level; ordinary annual
blockers and `allExistingScenarios` remain unchanged. Absence of the marker
does not establish a legal conclusion. Keep authentic amounts local.
