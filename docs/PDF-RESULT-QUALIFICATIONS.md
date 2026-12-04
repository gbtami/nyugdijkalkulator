# PDF result qualifications (Phases 340, 382–383)

Engineering response to the P0 result-semantics recommendation in
[LEGAL_CONFORMANCE_REVIEW](../LEGAL_CONFORMANCE_REVIEW.md). This changes the
result envelope and its presentation, not any legal rule, eligibility decision,
prepared input, arithmetic, confirmation scope or export permission.

## Contract

`estimateSimplifiedPdf` and `estimatePdfComparison` return the existing
unavailable branch (with blockers and no result or qualifications), or a
calculated branch with the existing service totals, numerical `result` and a
`qualifications: PdfResultQualifications` field. `estimateSupplementedPdf`
returns the same qualifications beside its numerical `result` and supplement
trace. The prepared-only comparison helper has no statement metadata and
therefore reports `uncoveredAfterStatementDays: null`.

| Field | Meaning |
|---|---|
| `earlierHistory` | `not-established`: the PDF interval does not establish that it contains the first insured period or every earlier decision; even a pre-1988 statement start cannot prove earlier service is absent. No missing years or earnings are inferred. |
| `history` | `reported-history-only` for PDF-only calculation; `reported-history-with-supplement` for an explicitly supplied recent-employment scenario |
| `uncoveredAfterStatementDays` | Calendar days from the day after the statement ends to the day before commencement, less validated supplemental days; not a claim of lost service or earnings; `null` if unknown |
| `missingEarningsYears` | Selected incomplete-evidence years, including the sequential JENYI/JEL trace if its recognised membership interval contains uncovered earnings days |
| `benefitYears` | Selected benefit-baseline, mixed-benefit-baseline and mixed-1998 years potentially needing favourable comparison |
| `simplified` | Qualifications of the simplified amount |
| `detailed` | Qualifications of the displayed detailed amount, or `null` if no detailed amount exists |

Each amount's qualifications are independent and composable:

- `conditional-assumptions`: a selected confirmed component, a non-ordinary
  preparation assumption (including automatic unresolved/fallback service or
  contribution-floor assumptions), a detailed assumption/refinement, or a
  recent-employment scenario. Confirmation establishes consent, not legal
  verification. This deliberately does not call all automatic estimates
  complete simply because their arithmetic succeeded.
- `known-earnings-only`: a selected incomplete-earnings scenario or partially
  uncovered sequential JENYI/JEL insurance. This is a research amount, not a
  complete pension estimate. No fabricated zero wages or divisor days.
- `deferred-favourable-calculation`: the selected benefit years were not
  compared for this particular amount. The simplified exclusion-only result
  retains this qualification even if the detailed mode successfully compares
  the alternatives. Research upper bounds do not remove the qualification.
- The former `supported-estimate` flag is no longer issued for PDF-only
  calculations. A current end date does not establish earlier career
  completeness. All amounts disclose `earlierHistory: not-established`,
  including prepared-only, supplemented and research paths. No earlier-history
  confirmation or prior-decision importer is implemented in this preview.
  The absence of that evidence does not prove that earlier records exist.

A successful detailed amount can carry different qualifications from the
simplified amount. An unavailable detailed branch has no amount-specific
qualification; its existing status and explanation remain in the result.

## Presentation

The Hungarian PDF result cards display the qualifications directly after each
amount, in the same card and outside the annual/expert disclosure sections.
For the detailed result this is inside the existing detailed comparison panel,
so when the amount is visible its qualifications are visible too. The
recent-employment test uses the same rendering helper and recomputes its
remaining calendar gap. Supplementing post-statement months does not resolve
historical missing earnings or deferred benefit decisions. Existing test-result
warnings and release-gate messaging are preserved. Reset/edit removes the
corresponding amount and qualifications together.

The 2027 planning sensitivity model is a distinct research forecast, not a
statutory PDF estimate; its result now also carries the historical
qualifications. Private `--compare-modes` and `--mak-fill` preserve the structured
qualifications, including the tail gap and missing/benefit years. The private
form expression carries a leading comment so copied output remains qualified;
CLI stderr repeats the metadata. No extra export permissions are introduced.
The manual development form and amount-free diagnostic schemas are unchanged.
The metadata is not authority evidence or export authorization and is not
transmitted or persisted by the application.

## Verification

`pdf-result-qualifications.test.mjs` covers ordinary covered/uncovered
statements, automatic assumptions, prepared-only unknown statement boundary,
resolved and deferred benefit decisions, cross-year missing earnings, partial
sequential earnings, combined qualifications, recent-employment gaps, consent
reset, edits and structural blockers. The actual PDF.js synthetic extraction
observer also asserts that layout-blocked results and their UI contain no
qualification implying a successful estimate, even after hypothetical consent.

Phase 330/332 estimate fingerprints project out only the new envelope field
(along with Phase 338 service fields); Phase 333's UI fingerprint projects out
only the new, independently tested qualification subtree. No frozen observations
are rewritten. Existing numbers, decisions, disclosures, confirmation actions
and diagnostic/export policies remain regression-tested.

No new legal evidence classifications or public release gates are established.
Real-browser accessibility/layout and privacy testing, authentic-document
coverage and independent validation remain separate tasks.

## Phase 353 — historical continuity research

For the conditional historical JENYI/benefit continuity alternative only,
`benefitContinuityYears` and `incompleteBenefitYears` are optional arrays,
present when nonempty. The corresponding per-amount flags
`unverified-benefit-continuity` and `incomplete-benefit-evidence` disclose the
unverified earlier benefit classification and absent financial rows separately
from missing wages. Both modes retain deferred favourable comparison. A
continuity research result is explicitly not a complete pension estimate. See
[HISTORICAL-BENEFIT-COMPOSITION-AUDIT](HISTORICAL-BENEFIT-COMPOSITION-AUDIT.md).

## Phase 388 — result-first local preview

The import UI displays all already-available PDF-only amounts immediately,
including the documented grouped conditional scenarios and the two separate
whole-career research paths. It uses exactly the previously successful
preflight scopes and the same numerical helpers. Hypothetical tokens are not
applicant acceptance: no preparation authorization is stored or exported, and
no later-earnings workflow receives these tokens. A separate, optional user
action issues fresh scoped confirmations for the existing supported
later-earnings workflow. Neither research comparison supports that workflow.

Both calculation modes (when available) and all research alternatives are
prominent; no research alternative is selected. Important limitations remain
visible with amounts, and complete qualifications, per-year assumptions and
endpoint explanations are in closed disclosures. The old explicit opt-in
developer renderer is retained for existing regression/parity checks. The
actual import renderer has separate tests for preview amounts, missing data,
structural blockers, and consent isolation. No numerical, preparation,
private diagnostic, export, legal evidence or release-gate change.
