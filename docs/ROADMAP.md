# Maintenance roadmap

The 2026 engine is at a maintenance checkpoint (phase 182). Keep existing
calculation paths, regression tests and independent observations intact. Do not
expand historical assumptions merely to cover more cases. Resume research when
new primary evidence, an independent calculation or a reproducible defect
justifies it.

This is a development preview, **not a public pension estimator**. The full
[development history and outstanding research backlog](DEVELOPMENT-HISTORY.md)
remains part of this roadmap: moving it out of the active checklist does not
resolve, waive or downgrade any item or release gate. Evidence status and
synthetic test success are not release approval.

## Maintain the 2026 baseline

- Fix reproducible defects with synthetic regression tests; preserve the
  official observations in [ORACLE-TESTING](ORACLE-TESTING.md). The latest
  ordinary-form comparison checkpoint records 26 exact matches, two documented
  minimum-pension discrepancies and three pending KATA comparisons.
- Keep PDF preparation assumptions visible and fail closed on unsupported or
  missing data. Two locally tested authentic histories demonstrate feasibility,
  not general PDF coverage or legal correctness. Do not commit private inputs,
  outputs, screenshots or document-derived fixtures.
- Preserve the [legal evidence register](LEGAL-EVIDENCE.md) and unresolved
  effective-date audits. In particular, pension-specific EKHO deduction bases,
  historical income classification, shared ceilings and absence attribution
  remain conditional. See [EKHO](EKHO.md) and the historical backlog for details.
- Do not require reconstruction of unavailable payroll history. Defer speculative
  feature work until better evidence becomes available.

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
