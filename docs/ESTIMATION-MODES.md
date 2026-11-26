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

Current limitations: one decision per annual earnings row, no addition/removal
of baseline years, no component-level status or automatic favourable-benefit
branch construction. A valid simplified baseline is required by this initial
API; independent detailed-only availability and branch-specific service or
supplementation inputs remain future work. No PDF-to-two-input preparation is
implemented. In particular, do not automatically collapse reviewed nonemployee
income into employee wages just to obtain a baseline, or label a previously
refined divisor as a MÁK baseline without evidence. The existing manual and
PDF development form still executes its single reviewed calculation unchanged;
its incomplete debug mode has been relabelled to avoid confusion. The UI
explains the planned two estimates rather than showing two unearned numbers.

## Next milestones

1. Define baseline preparation from supported PDF source fields, including
   how annual days and gross components are obtained; record any baseline
   assumptions and unresolved coverage independently of detailed decisions.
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
