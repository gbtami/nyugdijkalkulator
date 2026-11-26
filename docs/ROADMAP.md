# Implementation roadmap

- [x] Establish scope, legal map, draft algorithm and source register.
- [x] Establish effective-date change-control policy and initial legal evidence register; see [LEGAL-EVIDENCE.md](LEGAL-EVIDENCE.md). Evidence labels are not release approval.
- [x] Transcribe 2026 valorisation factors and final checkpoint values; implement isolated final-stage helpers.
- [ ] Review all 31 example pages and transcribe full row inputs (including bonus and cap details), annexes 1–4, 7. Double-check every cell against authoritative law; compare effective versions and temporary rules.
- [ ] Resolve rounding, tax credit annualisation, historical ceiling and split-year handling, coverage days and supplementation.
- [x] Implement pure engine for supported ordinary paths, coverage, final-stage rules, explicit missing-data errors and exact rational rounding.
- [ ] Complete remaining special-case support and typed year-specific data packs. Fail closed on missing rule/data.
- [x] Reproduce all three MÁK final pension amounts from annual gross inputs; 8B/C match totals exactly, 8A differs by 8 HUF at 2001; 1992/93 fixture uses already-confirmed eligible gross.
- [ ] Resolve 2001 discrepancy and verify 1992–93 partial-month/mixed cap rules, capped-year minimum-wage supplementation, intermediate rounding and delay increase rounding against authoritative sources. The planned synthetic live comparisons are complete; additional targeted tests may be needed. Never send real records there for testing.
- [x] Prepare offline synthetic differential-testing suite and manual official form helper (28 cases, 27 live-eligible; see ORACLE-TESTING.md).
- [x] Record first independent live match (service-40, 414,320 HUF); adapt synthetic histories to the official coverage restriction and separate final-year date field.
- [x] Record live rounding-2001 match (250,150 HUF); retain current rounding policy, with the published intermediate discrepancy still open.
- [x] Record live partial-2026 match (235,435 HUF); add optional service-year widget selection to reduce manual work.
- [x] Record live supergross-2012 match (202,230 HUF); confirm service selector automation and attempt automatic period end date entry.
- [x] Record first live discrepancy (minimum-full, 25,035 vs statutory 28,500 HUF); retain statutory minimum; restore manual date selection after live converter rejection.
- [x] Record second live discrepancy (below-minimum, 10,730 vs statutory 20,245 HUF); keep 2026 minimum rules. Document parliamentary adoption of T/932.
- [x] Record live split-1992 match (248,475 HUF) for combined taxation of already eligible earnings; monthly ceiling allocation remains open.
- [x] Record live bonus-1988 match (241,805 HUF) for mixed taxable and tax-exempt earnings.
- [x] Record five further exact matches: bonus-2001, ceiling-1999, ceiling-2012, uncapped-2013 and degression-mid.
- [x] Record five further exact matches: minimum-partial, degression-low, degression-high, supergross-2010 and supergross-2011.
- [x] Record remaining nine service-year live outputs; all match. Planned 2026 differential round complete: 25 exact matches, two documented minimum-pension differences, zero pending, one local-only.
- [ ] Test 1992 split, leap years, 2010–12 supplement, 2013 ceiling removal, 2020 changes, partial years, 15/20/50-year boundaries, low averages, delayed retirement and missing/overlapping records.
- [x] Implement Hungarian single-page development preview with native form controls, editable annual rows, clear errors, breakdown and reset. No frameworks or additional runtime dependencies. Synthetic testing only; no real-user estimates yet.
- [x] Expose the supported 1992–93 period normaliser in the UI, retain explicit verified annual fallback, and add native Hungarian contextual help. Partial capped months and mixed above-cap allocation remain release gates.
- [ ] Verify layout, accessibility, keyboard interaction and offline/network/reset behavior in real browsers (see UI-PREVIEW.md). Extend UI for supported supplementation and delayed-retirement paths after legal review.
- [x] Prototype header-based positioned-text extraction for one registry layout; preserve numeric source columns and null/zero distinctions, with synthetic tests and fixture generator. See PDF-IMPORT.md.
- [x] Verify locked PDF.js in Node with the offline npm wheelhouse, and add conservative annual proposals, service statement candidates, review flags and a read-only synthetic browser review panel. See PDF-REVIEW.md.
- [x] Prototype two-branch favourable-benefit comparison for an independently reviewed group, isolated modern GYES demonstration, and conditional/overlap flags in PDF review. See FAVOURABLE.md; historical grouping, netting and PDF integration remain open.
- [x] Add restricted historical benefit-specific netting for independently reviewed isolated GYES, GYET, GYED and ordinary jobseeker allowance years (2014 onward, with GYED 2025+ blocked). See BENEFIT-NETTING.md. Earlier years, mixed netting, grouping and independent validation remain open.
- [x] Extend isolated netting to 2013 and implement independently confirmed historical benefit contribution-stage rules for selected 1992, 1996–2000 cases. See HISTORICAL-BENEFITS.md. Historical notional tax and grouping remain open.
- [x] Add explicit ordinary PDF prefill and manual per-year review workflow, with no-overwrite transfers, distinct no-earnings confirmation, invalidation after edits, calculation guard and full reset. Conditional benefits and structural/coverage failures remain blocked. Service time remains manual; synthetic development preview only. See PDF-REVIEW.md.
- [x] Improve wrapped role hints and retain uncertain benefit evidence, tolerate synthetic header variations, expose source/structural warning locations and add explicitly confirmed blank-year batch review. Generate complete fictional career PDF and verify actual PDF.js-to-engine integration; other authentic layout families and arbitrary continuations remain open.
- [x] Add horizontal and vertical table-rule evidence to the known-layout parser, with bounded fallback and structural crossing warnings. Verify synthetic career integration and compare one authentic layout locally. Horizontal- and vertical-border browser smoke tests confirmed; general continuation/layout support remains open. See PDF-IMPORT.md.
- [ ] Improve review usability and verify actual browser interactions; add more document layouts and legally supported resolutions without weakening the guard.
- [x] Add bounded geometry-backed descriptive joins across adjacent pages with repeated recognised headers, structural warnings for unanchored numeric cells and a split synthetic career integration fixture. Split fixture browser test confirmed at 274,490 HUF. Continuation-only pages and numeric-cell stitching remain open.
- [x] Add bounded headerless continuation schema inheritance with matching ruled geometry and consecutive serials; test four fictional career PDF variants. Combined headerless/split fixture browser smoke test confirmed at 274,490 HUF; additional authentic layouts remain open.
- [x] Add read-only annual source-record inspection with separate insurance/earnings records, raw numeric null/zero distinction, warnings and in-memory reset. See PDF-REVIEW.md. Dialog browser smoke test remains open.
- [ ] Test review panel/worker in real browsers, acquire additional layouts, reconstruct full categories and continuations, implement legally correct special-benefit and cap-day treatment, then extend the existing explicit review and prefill to the newly supported cases. Never silently accept ambiguous extraction; OCR deferred.
- [x] Distinguish ordinary insured nonemployee category hints from conditional benefits; add a narrow reviewed 1995–96 contribution and mixed annual tax prototype. See [ORDINARY-INSURED-INCOME](ORDINARY-INSURED-INCOME.md).
- [x] Expose reviewed 1995–96 nonemployee input and stage a raw source base without automatic confirmation; include fields in review/reset and result trace.
- [x] Expand the reviewed nonemployee regime allowlist, form and raw PDF base drafts to 2005, 2007–08, 2009 H1 and standard unified 2020 H2–2026. See ORDINARY-INSURED-INCOME.md; evidence D.
- [x] Document historical JENYI/JEL form provenance, stage reviewed JENYI salary cells, and extend standard entrepreneur deductions through 2010–19 (restricted windows, evidence D).
- [x] Add reviewed insured mandate deductions for 2010–19, explicit selection when multiple regimes exist, and unconfirmed base-only PDF drafts. Evidence D; no automatic eligibility or overlap resolution.
- [x] Extend reviewed standard entrepreneur and insured mandate common-base deductions to 1997–2004. Evidence D; concurrent relationships, special bases and independent calculation validation remain open.
- [x] Add multiple independently reviewed nonemployee components, then a post-1996 concurrent divisor-day helper and conservative PDF day-only draft. See DIVISOR-DAYS.md; D, independent example and browser checks outstanding.
- [x] Research 36-hour payroll exemption chronology, including the 2006 gap, separate levy and base rules; see CONCURRENT-CONTRIBUTIONS.md.
- [x] Adopt the two-estimate product scope and missing-data policy, introduce the shared-engine comparison API and distinguish incomplete debug calculations from the intended simplified method. See [ESTIMATION-MODES](ESTIMATION-MODES.md).
- [x] Prepare a narrow automatic record-only ordinary baseline from the supported PDF review, with explicit scope/service assumptions, annual preparation provenance, withheld results for unresolved records and a separate synthetic preview. See [ESTIMATION-MODES](ESTIMATION-MODES.md).
- [x] Extend automatic simplified PDF preparation to supported 1992–93 ordinary aggregate ceilings, including explicit split/unsplit provenance; retain manual restrictions and block partial capped months and unresolved allocation. Local synthetic PDF test only; see ESTIMATION-MODES.
- [ ] Extend automatic baseline preparation to additional PDF record types, prepare detailed refinements independently, retain assumption/coverage provenance and integrate side-by-side results. No mandatory reconstruction of missing payroll history.
- [ ] Verify reported historical pension bases and shared ceiling days/allocations where available and relevant to estimates; investigate NYENYI field semantics as needed.
- [ ] Deferred: resolve pension-specific treatment of concurrent contribution exemptions and establish PDF input availability or defensible fallback before enabling the rates; full historical payroll reconstruction is out of scope.
- [ ] Audit remaining ordinary insured regimes, resolve remaining JENYI/mandate classifications and complete year aggregation, verify the new browser controls, and obtain independent validation; do not map nonemployee bases to employee salary automatically.
- [ ] Production build, offline/network tests, security review, privacy notice, independent pension-law review, release.

2027 release gate: verify promulgated T/932 and implementing amendments; adapt minimum-pension eligibility and cap as well as amount, examine 2027 notional tax and other changes, and obtain official 2027 coefficients. See [2027-CHANGES.md](2027-CHANGES.md).

Annual maintenance: add new year pack only after official coefficients published, compare legal versions, record source dates and checksums, rerun fixtures; do not extrapolate. Explicitly label supported award year. Choose repository license before publication.
