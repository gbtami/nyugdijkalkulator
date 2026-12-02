# Phase 339 — actual earnings and unscaled service consistency

Finding 3 in [LEGAL_CONFORMANCE_REVIEW](../LEGAL_CONFORMANCE_REVIEW.md)
identified inconsistent manual ordinary input: the confirmed demo retains
7,305 distinct actual earning days (2006–2025) with only 5,475 recognised
unscaled service days. The unmodified form returns 222,700 HUF. The
half-coverage minimum alone does not detect this contradiction.

## Supported input contract

`PensionRow.days` represents already classified, distinct actual earning days
in the supported prepared history. The guard checks the sum of these days
against `PensionInput.serviceDays` after annual row validation and before any
pre-1988 or synthetic minimum-wage supplementation. Equality is allowed.
Both `toPensionInput` and `calculatePension` reject the contradiction; the
form identifies the service-years field with a Hungarian error including
both counts. The engine raises a `RangeError`, including for callers of the
comparison engine. The form has no supplementation interface.

This is an engineering consistency condition on the existing supported input
contract, not an independently established universal legal rule about every
possible pension divisor. All currently prepared PDF rows use the same
contract. No unsupported exceptional days are reclassified or inferred; an
exception that legitimately requires other evidence would need its own
reviewed representation before broadening this guard. Do not compare the
final divisor or hypothetical benefit alternatives with amount-specific
service. Contribution-ceiling days, statutory supplements, actual earning
days and service reductions retain their separate meanings. No new guard in
`pensionAmount` or change to the favourable-comparison alternatives; the
common baseline still goes through `calculatePension`. Coverage versus
actual divisor semantics in exceptional/concurrent cases remains a separate
research question (Tny 22, 39, 43; Vhr 16; existing legal source map).

## Regressions

| Scenario | Actual days | Unscaled days | Outcome |
|---|---:|---:|---|
| Review counterexample | 7305 | 5475 | Rejected |
| One day over | 7305 | 7304 | Rejected |
| Exact fit | 7305 | 7305 | Accepted |
| One extra service day | 7305 | 7306 | Accepted |
| Reduced amount-service (5474 days) | 7305 | 7305 | Accepted |
| Early 1992 period plus demo | 7336 | 7336 | Accepted |
| Early 1992 period, service one day short | 7336 | 7335 | Rejected |

Tests also exercise reviewed multiple ordinary income components sharing
annual earning days, detailed replacements, and both official supplementation
examples (4443 actual days, 4481 final divisor, original final amounts
346525 and 346065 HUF). No pension formula, minimum-coverage formula or
supplementation logic changes. Two old multiple-ordinary-income form tests
used 7300 service days for 7305 or 7505 actual days. Their stipulated service
inputs are corrected to 7305 and 7505 respectively, preserving their
annual earnings and completed-year multiplier; they were contradictory
synthetic fixtures, not independent observations. Frozen observations and
official input files remain unchanged.

No new legal evidence classification, real records, external calculator
comparison or real-browser validation. Public release gates remain in force.
