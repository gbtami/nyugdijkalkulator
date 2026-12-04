# Maintenance roadmap

v0.2.0 is the released development-preview regression baseline. The active
engineering milestone is v0.3.0; see [ENGINEERING-0.3.0](ENGINEERING-0.3.0.md)
for current module boundaries, test evidence, review decisions and release
checks. Do not expand historical assumptions merely to cover more cases.
The next vocabulary and coverage milestone is v0.4.0, not this refactor.

This is a development preview, **not a public pension estimator**. The full
[development history and outstanding research backlog](DEVELOPMENT-HISTORY.md)
remains part of this roadmap: moving it out of the active checklist does not
resolve, waive or downgrade any item or release gate. Evidence status and
synthetic test success are not release approval.

## Phase 381 — Release sequence after the December review

The [2026-12-04 independent review](reviews/2026-12-04/LEGAL_CONFORMANCE_REVIEW.md)
is a dated AI-assisted legal and engineering assessment, not legal sign-off.
F1–F5 were addressed for v0.2.0; see [review fixes](RELEASE-0.2.0-REVIEW-FIXES.md). Preserve its reproductions.
Keep the development-preview scope and all public release gates.

| Release | Objective | Work |
|---|---|---|
| v0.2.0 | Correctness and practical usability | F1–F5, explicit unsupported cases, synthetic regression and local browser/privacy verification; no new regimes |
| v0.3.0 | Architecture and maintainability | Scenario descriptors, smaller modules, formatter/linter, rule-pack architecture, evidence-tagged tests, seeded properties, streamlined CI and current-state documentation; preserve numerical behaviour apart from documented fixes |
| v0.4.0 | Systematic registry category coverage | Versioned vocabulary inventory from historical NYENYI/ONYF, NAV 08/58, legislation and MÁK guidance; distinguish label recognition, legal applicability and input sufficiency; synthetic composition tests and amount-free coverage feedback |

A verified 2027 statutory rule pack remains legislation-dependent, not a
version-number commitment. Reporting manuals are vocabulary evidence, never
legal authority. No authentic financial records belong in the catalogue or tests.

## Engineering follow-up (Phases 397–407)

See the [December 4 engineering review](reviews/2026-12-04/ENGINEERING_FOLLOWUP_REVIEW.md)
and [remediation checkpoint](ENGINEERING-0.3.0-REVIEW-FIXES.md). Before tagging,
verify the refreshed wheelhouse, the real-browser comparison, CI and native
standalone checks. Public-use gates remain unchanged.

Before expanding the v0.4.0 vocabulary, consolidate strict date handling and
award-date selection, route remaining direct 2026 factor imports through an
explicit award context, and complete the typed preparation-family registry.
Decompose the large extraction and preparation functions with the cross-release
parity harness in place. Add independent pack-parameterized properties and
cell-accounting invariants; do not broaden legal eligibility or acceptance scopes.

## Maintain the 2026 baseline

- Fix reproducible defects with synthetic regression tests; preserve the
  official observations in [ORACLE-TESTING](ORACLE-TESTING.md). The latest
  ordinary-form comparison checkpoint records 26 exact matches, two documented
  minimum-pension discrepancies and three pending KATA comparisons.
- Keep PDF preparation assumptions visible and fail closed on unsupported or
  missing data. Previously locally tested authentic histories demonstrate feasibility,
  not general PDF coverage or legal correctness. Do not commit private inputs,
  outputs, screenshots or document-derived fixtures.
- Preserve the [legal evidence register](LEGAL-EVIDENCE.md) and unresolved
  effective-date audits. In particular, pension-specific EKHO deduction bases,
  historical income classification, shared ceilings and absence attribution
  remain conditional. See [EKHO](EKHO.md) and the historical backlog for details.
- Do not require reconstruction of unavailable payroll history. Defer speculative
  feature work until better evidence becomes available.

## Phase 219 — Prioritise actual applicant coverage

Resume calculation work on the basis of applicable legislation, information
actually available in the authority PDF and an observable benefit to the
applicant. Original reporting manuals are historical context only, not legal
authority or proof of the modern PDF mapping. Defer further investigation of
NYENYI internals unless a specific real PDF issue can be resolved with it and
applicable law. Keep all existing evidence and guards.

First establish a fresh local coverage checkpoint on the available authentic
histories using `pdf:probe -- --coverage-audit` (see [PDF-IMPORT](PDF-IMPORT.md)).
Compare the ordinary automatic path with a hypothetical run of all existing
conditional scenarios, and separate missing earnings, unprepared years,
service/coverage failures and deferred favourable calculations. A conditional
known-earnings-only result is not a complete estimate. Count documents that
can actually reach a result, not raw parser warnings or synthetic test counts.
The authentic histories are not in the repository; no measured coverage or
personal pension impact is claimed in this checkpoint.

| Priority | Work item | Exit criterion |
|---|---|---|
| First | Real layout and remaining annual preparation blockers | Identify an applicant-relevant reproducible defect or rule supported by legislation and available source fields; demonstrate it end to end on independently invented histories. Private coverage is a separate observation. |
| High | Favourable benefit treatment (FAV-02, BEN-01/04/05) | Verify permitted grouping, complete included/excluded annual inputs and independent coverage for each branch. Prefer complete reported benefit cases; no arbitrary subsets, invented benefit amounts or automatic use of unverified bounds. |
| High where observed | Ordinary concurrent deductions, EKHO and amount-service | Resolve legal deduction/eligible-base or divisor ambiguity using available source fields and applicable provisions; compare independent amounts where possible. Do not infer missing payment dates, work hours, exemptions or payment identity. |
| High for near-retirement use | Recent employment and forecast workflow | Verify existing 2025–26 supplements, cutoffs and assumptions; extend only supported missing portions or applicant-supplied future scenarios. Keep 2027 forecast distinct from an enacted rule pack. |
| Evidence-dependent | Missing historical wages, overlapping corrections, rare regimes | Explain absent evidence and preserve existing conditional-only/unavailable status unless the PDF or a lawful fallback supplies the required information. |
| Parallel release work | Browser/privacy/security and independent award comparisons | Complete applicable release gates; an exact MÁK form match does not validate preparation or the detailed estimate. |

Select the next code change using applicant relevance, legal evidence and
source-field availability. Local coverage review is helpful when available,
not a prerequisite for contributors. Prioritise reusable ordinary or favourable
refinements over enabling another rare category. Do not spend
multiple phases on a rule whose required inputs are absent; retain the
explicit limitation and return to it only when usable evidence appears.

## Phase 225 — Generalise PDF preparation

Follow the [preparation architecture audit and migration plan](PREPARATION-ARCHITECTURE.md)
before adding further applicant-year scenarios. Phase 219's applicant relevance
and available-evidence priorities remain, but a real PDF discovers a missing
rule, not the rule's date or record-shape boundary. Separate true legislative
transitions, insufficient evidence and unimplemented combinations. Migrate
reusable components, compare legacy outputs and fail closed until a rule's
applicability is verified. Next: general ordinary absence evidence and divisor
reconciliation, then shared wage and special-income components. Keep all
existing legal, numerical, privacy and release gates.

## Phase 335 — Consolidation checkpoint and next development preview

The Phase 226 preparation-contract migration is complete: by Phase 329 all
ten legacy conditional acceptance families were retired, and by Phase 334
all six consumers used the shared lazy inventory for twelve conditional
families. The historical [handoff](PREPARATION-HANDOFF.md) remains useful as
an audit trail, not the current implementation plan. See
[LEGACY-RETIREMENT](LEGACY-RETIREMENT.md) and
[PROPOSAL-DISCOVERY](PROPOSAL-DISCOVERY.md) for the frozen compatibility
observations and remaining policy questions.

The independent [legal conformance review](../LEGAL_CONFORMANCE_REVIEW.md)
identified reproducible defects and unresolved result semantics. Address its
P0 recommendations before the local coverage checkpoint:

| Phase | Objective | Status |
|---|---|---|
| 336 | Monetary extraction audit | Complete |
| 337 | Monetary-token ownership validation | Implemented for audited layouts |
| 338 | Exact amount-service reporting | Implemented |
| 339 | Manual ordinary service/earnings consistency | Implemented |
| 340 | Result completeness semantics | Implemented |
| 341 | P0 regression checkpoint | Complete within audited scope |
| 342 | Private authentic PDF coverage assessment | Local checkpoint completed |
| 343 | Residual annual blocker diagnostics | Implemented |
| 344 | Residual contribution-reference and independent wage/ceiling investigation | Diagnostic implemented; preparation expansion requires evidence |
| 345 | Review local coverage and residual evidence; retain unsupported-case guards | Assessment complete on available local reports; no preparation expansion |
| 346 | Reopen applicant coverage research; following-year arithmetic reference | Diagnostic only |
| 347 | Disjoint historical unemployment and wage evidence audit | Diagnostic only; see [audit](HISTORICAL-BENEFIT-COMPOSITION-AUDIT.md) |
| 348–349 | Disjoint historical unemployment exclusion accounting and combined category | Research draft and exact label normalization |
| 350 | Scoped disjoint historical unemployment exclusion | Integrated, conditional; included-benefit comparison deferred |
| 351 | Historical JENYI wages and absent explicitly classified benefit records | Research draft and diagnostic only; broad label unresolved |
| 352 | Cross-year unemployment continuity evidence | Inactive research alternative and amount-free corroboration; subtype not verified |
| 353 | Scoped continuity research alternative | Conditional developer calculation only; subtype and favourable comparison unresolved |
| Next | Cooperative averaging, contractual evidence and mixed-regime preparation | Evidence-dependent |
| Later | Development-preview documentation and release assessment | Deferred |

See [PDF-MONETARY-EXTRACTION-AUDIT](PDF-MONETARY-EXTRACTION-AUDIT.md),
[PDF-AMOUNT-SERVICE-REPORTING](PDF-AMOUNT-SERVICE-REPORTING.md) and
[ACTUAL-EARNINGS-SERVICE-CONSISTENCY](ACTUAL-EARNINGS-SERVICE-CONSISTENCY.md),
and [PDF-RESULT-QUALIFICATIONS](PDF-RESULT-QUALIFICATIONS.md).
See [LEGAL-CONFORMANCE-P0-CHECKPOINT](LEGAL-CONFORMANCE-P0-CHECKPOINT.md)
for the combined regression evidence, remaining P1 research and private coverage
procedure. These engineering fixes neither establish legal applicability of conditional
service reductions nor change the public release gates.

The development target for v0.2.0 is a defensible estimate for every history
in the existing local trial cohort, where the available fields and applicable
law permit one. Postpone release preparation while investigating the remaining
blockers. This is a private coverage goal, not a population-wide guarantee,
and does not authorize weakening any existing evidence or release gate.

Prioritise: (1) contractual reporting-field semantics and liability timing,
(2) disjoint historical ordinary wages and favourable benefit exclusion,
(3) pre-1993 cooperative averaging and the later cooperative/JENYI transition,
(4) mixed ordinary wages, benefits, EFO and absence in a single year. Reuse
existing research and require independent synthetic cases and applicable legal
sources. If required information is absent, document the precise limitation;
never treat unresolved income as zero or a debugging calculation as a complete
estimate. Reassess the release target explicitly if a history remains blocked.

The Phase 360 mixed EFO/taxable-unemployment research alternative retains
EFO dates during the excluded benefit period as an explicit, unverified
divisor hypothesis (see [CASUAL-EMPLOYMENT](CASUAL-EMPLOYMENT.md)). Its
availability is not a completed favourable calculation. Verify its local
coverage separately from legally supported estimates.

Phases 361–363 add inactive cross-year other-work research references,
including a whole-career sensitivity comparison for the two possible income
years. Verify the amount-free availability locally and inspect the private
sensitivity locally if useful. Neither allocation is an active estimate;
actual payment timing, annual-income attribution and ceiling settlement
remain unverified. Assess these limitations before any conditional
integration. See [CONTRACTUAL-ELIGIBILITY](CONTRACTUAL-ELIGIBILITY.md).
Phase 364 exposes both allocations in a separately accepted local research
panel, without selecting one or promoting either into an ordinary estimate.
Track successful research comparisons separately from supported calculations;
keep the outstanding legal and release gates unchanged.

Phase 365 compares isolated 1991 cooperative deduction and tax-period
references, with whole-career sensitivity only when no other year remains
blocked. Use the private annual comparison even when the mixed 1990, 1992
transition and 1993 JENYI years remain unresolved. No hypothesis is selected;
see [AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md).

Phase 366 adds annual mixed pre-1991 cooperative/ordinary research for
exact disjoint sources. The two combined annual tax references do not
establish the legally applicable formula or resolve overlapping periods.
Check the local mixed-year diagnostic, then address the March 1992 and
1993 JENYI boundaries before whole-career composition.

Phase 367 adds separately reported March 1992 transition annual research,
with an explicit already-capped eligible-base hypothesis and four deduction/
tax references. Unsplit transition amounts and mixed categories remain
blocked. Check local source compatibility before combining years; next
research the 1993 JENYI boundary. No release gate change.

Before assessing v0.2.0 as a **development preview**:

1. Run a fresh local, amount-free coverage checkpoint on the available
   private authentic histories, ideally against the same cohort and fixed
   award date for the v0.1.0 comparison. Record counts of automatic and
   hypothetical successful documents, remaining blocked years and issue
   classes, service/coverage failures and deferred favourable decisions.
   Do not commit PDF-derived observations or share private details. A
   hypothetical result is not applicant consent or independent validation.
2. Use the opt-in `--residual-blockers` probe (see [PDF-IMPORT](PDF-IMPORT.md))
   to investigate remaining applicant-relevant blockers only where evidence
   supports an actual improvement. Review the grouped UI blocker policy
   separately; do not broaden legal eligibility or invent missing inputs.
3. Review current documentation, local packaging and synthetic smoke tests;
   assess whether a new draft development prerelease is useful. Keep actual
   browser privacy/security, accessibility, independent legal/award review
   and all public release gates outstanding until independently satisfied.

Do not change the version number or publish a release as part of this
architectural checkpoint. Historical observations stay frozen; no new
legislative or numeric assumption is introduced.

## Next annual rule pack: 2027

Follow [2027-CHANGES](2027-CHANGES.md). The existing planning panel is a
hypothetical sensitivity calculation with 2026 final-stage mechanics, not an
implemented 2027 statutory rule pack.

1. Verify promulgated legislation, effective versions and transitional rules
   (including minimum-pension eligibility and amount, earnings-basis cap,
   proportional service, notional taxation and KATA).
2. Obtain the official 2027 valorisation factors and other applicable legal
   parameters. Do not use announcements or extrapolated factors as official data.
3. Keep the 2026 pack and fixtures; add a separate commencement-year pack and
   boundary, minimum, tax, service and end-to-end tests for 2027.
4. Keep statutory 2027 awards rejected until the rule/data pack is verified.
   Revisit the forecast UI separately when actual coefficients are available.

## Public release gates (unchanged)

- Complete applicable primary-law audits and independent pension-law review;
  resolve or explicitly exclude unsupported regimes, rounding and coverage cases.
- Independently validate the PDF preparation and detailed calculation assumptions;
  ordinary MÁK-form matches do not establish special-regime correctness. Review
  further layouts and official award comparisons where evidence is available.
- Complete real-browser accessibility, layout, reset, offline/network, worker,
  malicious-PDF and security tests; verify restrictive response headers and
  review dependencies. See [PRIVACY](PRIVACY.md), [PDF-REVIEW](PDF-REVIEW.md)
  and [UI-PREVIEW](UI-PREVIEW.md).
- Establish the privacy notice and hosting policy before public use, and maintain
  the repository’s MIT license.
- Retain the synthetic-only preview gate until all applicable gates, including
  those in the historical backlog, are satisfied. Private, self-directed local trials on a trusted device are documented in the
  README as experimental use only. Local installation does not constitute
  approval for a public real-document service or validated estimates.

## Developer checks

Use `npm ci`, `npm test` and `npm run build`. The optional synthetic PDF integration
scripts and legal-source tools remain useful for future rule packs; see
[PDF-IMPORT](PDF-IMPORT.md) and [the source archive guide](legal-sources/README.md).

## Standalone packaging preview

The dependency-free Go launcher is a packaging aid for local development trials,
not approval to distribute a validated pension estimator. Tagged builds prepare
a **draft prerelease** only; inspect the binaries and applicable release gates
before publication. Verify Windows browser launch and shutdown, real-browser
PDF worker/network behavior, the supported Go toolchain and unsigned executable
trust warnings. See [launcher documentation](../release_make/README.md).

Phase 368 adds research-only 1993 cooperative/JENYI annual references for
exact disjoint matched pairs, the existing hybrid ceiling plausibility screen
and ordinary calendar-year tax alternatives. No legal or release promotion;
authentic shape compatibility and four-year career composition remain open.

Phase 374 records the historical cooperative preparation policy and separates
special-period/zero-exclusion research subsets from the original full stress
matrix. Both ordinary estimates remain withheld for unresolved cooperative
inputs. Prioritize applicable promulgated legislation, current-award
special tax/averaging arithmetic, and available evidence for divisor exclusions before
promoting any scenario. No sensitivity threshold waives a release gate. See
[AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md).

Phase 375 records an uninspected historical reporting-source lead and tests
fractional-month arithmetic independently. Phase 376 supersedes the retrieval
priority: the publication is not accessible remotely to the maintainer and is
not a source of promulgated legislation. Its absence is not a research task or
an independent release requirement. Unresolved field meanings remain evidence
limitations, not grounds for assuming facts. Use applicable promulgated law
and available authority-record evidence; the paired monthly averaging experiment
isolates the effect of 30-day conversion from the existing tax hypotheses.
No preparation or release changes. See
[AGRICULTURAL-COOPERATIVE](AGRICULTURAL-COOPERATIVE.md).

Phase 377 documents the statutory exclusion/credit distinction and adds
an amount-free cooperative divisor evidence inventory to the compatibility
report. Neither blank nor zero absence fields, workday units, nor full
recognition establish the excluded-day count. Ordinary preparation stays
withheld; consider a separately labelled research projection contract rather
than an unverified automatic fallback. No further periodical retrieval.

Phase 378 adds an explicit private conditional cooperative projection contract
and local opt-in diagnostic. It exposes the existing special-period,
zero-exclusion subset, with assumptions and qualifications and no selected
amount. Ordinary preparation, public UI and release gates are unchanged.
Phase 379 exposes the cooperative projection in a separately accepted local
PDF research panel, following the already implemented Phase 364 other-work
panel. Both modes show only tested endpoints and spread, with all retained
qualifications. No selected pension, later earnings or MÁK export; resetting
or changing the review discards consent. The authentic cooperative history
can now reach a local research projection alongside the three previously
covered authentic histories. Track practical conditional coverage separately
from supported estimates. No further historical source reconstruction is
required of applicants; legal and release gates are unchanged. Next verify
the actual browser presentation and four-document practical coverage before
reviewing release readiness.

Phase 380 starts the v0.2.0 development-preview assessment, not a public
release or a new legal audit. See [RELEASE-0.2.0](RELEASE-0.2.0.md) for
reproducible local browser/packaging checks, candidate notes and outstanding
gates. Keep the version unchanged until a separate tagging decision.


Phase 388 addresses local GUI feedback before v0.2.0: display existing
conditional PDF-only amounts immediately as hypothetical previews, with
visible qualifications and collapsed historical assumptions. Preserve the
ordinary preparation and structural guards, distinct research contracts,
no selected research endpoint, and explicit scoped acceptance for supported
later-earnings calculations. No release-gate change. Actual browser and
privacy verification remain required.

Phase 390 separates the supplementary part-time wage plausibility warning
from the contribution-base guard. For ordinary complete months, 1–7 daily
hours and gross at or above the monthly 30% floor can use the existing
proportional amount-service calculation even below the hours-adjusted wage
reference, with explicit result qualifications for both 2026 and the 2027
forecast. Full-time and below-floor guards remain. No release-gate change.
