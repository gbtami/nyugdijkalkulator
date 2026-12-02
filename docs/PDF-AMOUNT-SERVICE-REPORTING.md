# Phase 338 — exact PDF amount-service reporting

Finding 2 in [LEGAL_CONFORMANCE_REVIEW](../LEGAL_CONFORMANCE_REVIEW.md)
identified a display defect. Preparation already deducts amount-service
reductions from the reconciled unscaled total, including independent periods
in a mixed-regime year. The renderer previously reconstructed the reduction
from a shorter list of annual traces that omitted those independent periods.
The calculation itself used the correct prepared inputs for the existing
conditional model.

## Result contract

Successful PDF estimates now expose `serviceDays` and `amountServiceDays`
from the exact `PensionInput` used by the calculation. Both numbers are
returned on ordinary, conditional, favourable-benefit and fallback success
paths. Unavailable estimates do not return these calculated totals. The
renderer formats the amount-specific day count as completed 365-day years
plus remaining days, and displays the difference between the two totals as
the assumed reduction. It no longer reconstructs that difference from
annual component traces. The document's reported service statement remains
a separately labelled source fact. Divisor days, service eligibility and
pension amounts are unchanged.

## Synthetic regressions

| Case | Unscaled days | Amount days | Amount years | Multiplier | Minimum eligible |
|---|---:|---:|---:|---:|---|
| Independent mixed 2021 (review counterexample) | 7184 | 7170 | 19 | 51% | No |
| Additional 129 ordinary days | 7313 | 7299 | 19 | 51% | No |
| Additional 130 ordinary days | 7314 | 7300 | 20 | 53% | Yes |
| Mixed and historical ordinary reductions | 7184 | 6988 | 19 | 51% | No |

The 14-day reduction in the original synthetic case is now displayed as
19 years 235 days, rather than the erroneous 19 years 249 days. Both modes
use the same service totals. Tests also cover automatic service, proportional
ordinary service, favourable and deferred benefit branches, detailed failure
with a valid baseline, unavailable calculations and consent/reset. UI tests
use the existing element double, not a browser.

The Phase 330/332 estimate fingerprints are compared using the original
result fields; the two added service totals are checked separately against
preparation. Frozen observation files are not regenerated. No statutory
formula, legal evidence classification, eligibility policy or release gate
changes. The actual applicability of proportional-service rules and their
exceptions remains an independent evidence question. No authentic records or
external calculator were used.
