# PDF result qualifications (Phase 340)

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
- `supported-estimate`: only when no other qualifications apply and the
  statement covers through the commencement boundary. This means supported
  within the ordinary input model, not independently verified statutory
  entitlement or complete real-world data. The ordinary assumptions (including
  no reported records in blank years, not verified zero earnings) remain
  disclosed. A post-statement gap or unknown statement boundary is never
  labelled complete; an empty flag array in this case still has the explicit
  history scope and known gap or unknown boundary.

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

The 2027 planning sensitivity model is a distinct, already labelled research
forecast, not a statutory PDF estimate; this phase does not change it. The
manual development form, private numerical exports and amount-free diagnostic
schemas are unchanged. The new metadata is not authority evidence or export
authorization and is not transmitted or persisted.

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
