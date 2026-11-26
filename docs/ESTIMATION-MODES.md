# Estimation modes and available information

## Product goal

Provide two transparent, reproducible estimates of a newly awarded domestic
old-age pension from information available to an applicant. Neither estimate
is the authority's official determination. The authority has richer historical
records than its PDF extract (historical NYENYI and later NAV reporting); a
complete historical payroll reconstruction is neither realistic nor our goal.
See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md) for an example of
historical working-hour-dependent rules whose inputs and pension application
are not established from our supported PDF layout.

| Mode | Preparation | Validation target |
|---|---|---|
| Simplified (Egyszerűsített számítás) | Eligible annual regular/bonus/exempt earnings and divisor days, standard deductions | MÁK online calculator on matching inputs; retain documented statutory deviations |
| Detailed (Részletes számítás) | Refine the baseline with additional usable PDF evidence and supported historical rules | Applicable legislation, independent examples and synthetic regression tests |

Show both results side by side when available, with the signed difference and
explanations of the earnings, contribution or day changes. Identical amounts
are possible; a detailed estimate is not necessarily higher or more accurate.
A match with MÁK's online calculator is not proof of an official award amount.

## Data policy

The intended public workflow starts with the available pension PDF and a
proposed commencement date, not a questionnaire about historical payroll.
Use explicit data first, then reliably derived information. Present-day choices
(e.g. future employment or earnings assumptions) are distinct from missing
historical facts; future projections are not implemented in this phase.

- Never require users to recall weekly hours, historical payment dates,
  contribution exemptions, primary occupations or missing payroll records.
- Preserve absent values separately from explicit zeros. Prefer authoritative
  reported contribution bases where their meaning and applicability are verified;
  avoid recalculating a transformation that was already applied.
- Apply a documented, legally and mathematically defensible approximation or
  baseline fallback only when it preserves the required input meaning. Identify
  the affected year, component and reason. A fallback is not evidence that the
  detailed rule was applied, and no assumption becomes a verified legal fact.
- If no defensible input or fallback is available, withhold the affected estimate
  and explain why; keep any independently valid other estimate. Do not turn
  unknown earnings into zero or ignore a year to produce a number.
- Parser/layout failures are not missing historical facts. Fix the parser or
  report that the layout is unsupported; never silently bypass structural checks.
- Current synthetic review and confirmation controls are development tools, not
  requirements for future applicants. Explicitly incomplete developer test runs
  may omit items but must remain labelled as non-estimates; they are NOT the
  planned simplified method.

## Architecture and phase 45 implementation

Keep a single statutory calculation engine (`pension.ts`, `net-earnings.ts`,
existing historical helpers). Preparation is separate from the engine: a
normalized source record set will feed two independently prepared input paths.
Both use the same commencement, service-time and entitlement assumptions.
The simplified method is the reference baseline; the detailed method is a
progressive refinement, not a second unrelated engine.

`src/estimates.ts` introduces the pure `calculateEstimates(baseline, plan?)`
comparison API. The caller must provide a complete, independently prepared
ordinary annual `PensionInput`; the baseline cannot contain reviewed
nonemployee components or distinct ceiling days. The existing engine still
validates inputs and applies its existing statutory rules, including the
minimum-pension exceptions that differ from the observed official calculator.
It does not guarantee universal MÁK parity or certify preparation provenance.

Without a plan, the baseline is calculated and the detailed status is
`not-prepared`. With a plan, each baseline earnings year must have exactly one
explicit decision, a nonempty reason and, where applicable, a full replacement
row of the same year:

| Status | Planned Hungarian display | Meaning |
|---|---|---|
| `pdf-data` | PDF-adatok alapján | Prepared from usable additional PDF information |
| `estimated` | Becsült | Replacement based on a documented assumption |
| `simplified` | Egyszerűsített | Retain the unchanged baseline row for a stated reason |
| `unavailable` | Nem számítható | No defensible fallback, no detailed result |

A missing decision is a preparation error, not an implicit fallback. An
unavailable decision preserves the baseline and withholds the detailed amount.
Invalid replacements fail validation rather than silently falling back. The
entire engine runs again for valid detailed replacements, including coverage,
annual notional tax, valorisation and final rounding; divisor changes are not
merely applied to the final denominator. The signed difference is calculated
from the two final rounded amounts. Inputs are not mutated. All statuses are
preparation metadata, separate from legal evidence levels V/D/U.

Phase 45 comparison limitations: one decision per annual earnings row, no addition/removal
of baseline years, no component-level status or automatic favourable-benefit
branch construction. A valid simplified baseline is required by this initial
API; independent detailed-only availability and branch-specific service or
supplementation inputs remain future work. No PDF-to-two-input preparation was implemented in phase 45; see the phase 46 baseline below. In particular, do not automatically collapse reviewed nonemployee
income into employee wages just to obtain a baseline, or label a previously
refined divisor as a MÁK baseline without evidence. The existing manual and
PDF development form still executes its single reviewed calculation unchanged;
its incomplete debug mode has been relabelled to avoid confusion. The UI
explained the planned two estimates rather than showing two unearned numbers.

## Phase 46: automatic record-only simplified baseline

`src/pdf/simplified-estimate.ts` adds pure `prepareSimplifiedPdf(review)` and
`estimateSimplifiedPdf(review)` entry points. The supported-layout review is the
only data source; neither function reads, writes or requires the editable test
form or per-year confirmations. Preparation returns annual provenance and
assumption codes even when no result can be calculated. A prepared input goes
through `calculateEstimates()` without a detailed plan; the detailed result is
`not-prepared`, not a duplicated baseline. Existing manual review remains
unchanged and separate from the new synthetic-only automatic preview.

This is a **conditional, reported-history-only scenario**, not a claim that the
PDF contains all relevant history or that it reproduces the official award.
Its default assumptions, visible before any use of the test amount, are:

- No further earnings or service outside the statement's covered dates,
  including the gap between the document end and commencement. No extrapolation
  of future earnings or service. A statement may cover only a selected period;
  this scenario can then understate or otherwise distort the award.
- A year with neither insurance nor earnings records and no other unresolved
  flags contributes no additional earnings in the scenario; it is not a
  certified zero. Distinguish `outside-document` from `no-records` within the
  document. A year containing any unresolved record is not an empty year.
- Use the extracted entitlement-service statement also as amount-service time
  (no proportional reduction); the supported parser does not yet extract a
  separate amount-service statement. The scenario assumes ordinary domestic
  old-age entitlement, no delayed-retirement increase or special regime.
- Apply existing ordinary annual netting, including blank optional bonus and
  tax-exempt cells interpreted as no reported additional amounts, not missing
  required regular wages. Retain the existing statutory differences from the
  MÁK online calculator.

The full ordinary annual candidates are reused unchanged (`reported`). A
boundary year with **only** a partial-document-year issue may additionally
use `documentCandidate` (`reported-partial-year`): the complete aggregate of
all supported records inside the statement, not a partial wage subset. All
other review issues still block that year. In particular, `partialCandidate`
from the incomplete debugging path is never used. No new contribution or tax
rules, historical classifications, ceiling assumptions or benefit exclusions
are introduced. Actual paid pension contributions do not replace notional
netting. The technical engine flag `historyConfirmed: true` applies only to
this fully specified hypothetical scenario, not to factual completeness of
an applicant's history.

Structural issues, a missing/conflicting statement, overlapping insurance,
service-total mismatch, statement end on/after the award, fewer than 15 service
years, or any unresolved earnings year withhold the amount. The half-coverage
requirement is checked without assuming pre-1988 earnings exhausted or
inventing supplementation dates. Engine rejection also withholds the result.
1992–93, above-cap years, nonemployee bases, concurrent earnings, ambiguous
classification and conditional benefits remain blocked where the existing
review flags them. No historical questionnaire is introduced. This is narrow
engineering support based on existing ORD-01/02/05/06 and FAV-01/02 evidence;
no new legal evidence level or public release approval is claimed.

The PDF panel automatically shows the synthetic test amount (or blockers),
coverage, assumptions and annual preparation trace above the separate manual
debug controls. Changing the manual form does not change that PDF-only result;
changing commencement requires a new import as before. Reset removes the
result with the review. No new storage or network access. Four generated
career layout variants verify automatic and existing manual 274,490 HUF
checkpoints; the concurrent fixture still produces an unconfirmed divisor
draft but no automatic amount. These are local synthetic tests, not new
independent MÁK observations. Browser verification and broader source coverage
remain release gates.

## Next milestones

1. Extend the narrow automatic baseline to more PDF record types and verify
   field meanings, especially historical ceilings and eligibility; distinguish
   unavailable estimates from the record-only assumptions. Extract amount-specific
   service statements where supported and validate actual document coverage.
2. Derive detailed replacements and component-level provenance automatically
   where evidence allows; start with supported ordinary records and concurrent
   day calculations. Preserve explicit unresolved classifications, and avoid
   asking applicants to supply information not present in their document.
3. Compare reported pension bases against shared historical ceilings without
   unnecessarily reconstructing employer-level payroll allocation. Evaluate
   the availability and semantics of NYENYI/NAV-derived fields before adding
   historical rate rules. Defer 36-hour exemptions unless their relevance to
   pension netting and necessary inputs (or a defensible fallback) are established.
4. Integrate supported favourable calculation and a side-by-side result with
   annual explanations, including independent unavailable-result handling.
5. Complete independent legal, oracle, browser, privacy and release checks.
   The existing synthetic-only gate remains unchanged.
