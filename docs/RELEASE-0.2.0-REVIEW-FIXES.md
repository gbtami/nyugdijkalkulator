# December 2026 conformance review — correction checkpoint

Baseline: the review committed at `077a950` (reviewed code `6998d5a`).
See [review](reviews/2026-12-04/LEGAL_CONFORMANCE_REVIEW.md).
The findings are scoped to a 2026 commencement, not a new historical-rate audit.

| Finding | Engineering change | Regression evidence / remaining boundary |
|---|---|---|
| F2 | Earlier career completeness explicitly unverified on PDF-derived amounts. | Earlier and later synthetic statements remain calculated with the same evidence warning; no inferred wages or missing service, no first-insured-date or prior-decision import. Tny. §§20, 22, 43, 96/B, 96/D. |
| F5 | Private comparison and form export preserve result qualifications, including the copied expression; fallback comparison retains the actual statement tail. | Private parity fixtures preserve earlier numerical and rejection fingerprints; new metadata separately tested. No extra export authority. |
| F3 | Validate/net actual common rows without applying half coverage until the complete reviewed alternative is assembled. | 3,649 common days, 3,650 and 3,651 alternative days; reject either below 3,650. No alternative-specific supplementation or broader PDF benefit grouping. Tny. §22(2), (4)–(5), (10); Vhr. §§14–16. |
| F4 | Both alternatives must fit unscaled recognised service. | Reject either 7,301+ actual days for 7,300 service days; reduced amount-service remains distinct. Tny. §§22(4),(10),43(1); Vhr. §16. |
| F1 | A source text run matching a grouped thousands expression cannot be silently split across financial columns. | Real synthetic PDF.js controls at horizontal shifts 0–18; ambiguous shifts block, aligned shifts preserve amount. Does not claim completeness of unknown layouts or guess grouping between independent text runs. |
| S1–S4 | Disclose unsupported service-only periods, healthcare additional service, private-fund/fixed-pension adjustments and supplementation limits. | No newly supported regime, inferred absence of special circumstances or invented source data. |

Legal references: [Tny. effective 2026-09-27](https://njt.jog.gov.hu/jogszabaly/1997-81-00-00.103),
[Vhr. effective 2026-07-01](https://njt.jog.gov.hu/jogszabaly/1997-168-20-22.101).
Earlier 2026 version comparison is documented in the dated review. No new
statutory rates, tax assumptions, legal evidence levels or public gates change.
The synthetic-only development-preview gate remains controlling.

## Consolidated candidate validation (Phase 387)

- Final `npm test`: 6,300 passed, zero failed (117.2 seconds).
- `npm run build`: passed at version 0.2.0.
- Frozen private consumer observations are unchanged: the parity adapters
  explicitly check the newly required qualification metadata and compare the
  remaining legacy payload, not regenerated expected fingerprints.
- The available anonymized cooperative document retains all four annual
  research references and its combined conditional projection. The other
  three authentic documents were not available for this candidate rerun.
- Real-browser verification was not completed in the sandbox. The final
  standalone cross-build was not completed; the older Go toolchain is not
  suitable for distribution. Repeat the native, privacy, dependency and
  packaging checks in the release checklist before tagging.

This is a consolidated development-preview candidate, not a published release
or independent legal sign-off.
