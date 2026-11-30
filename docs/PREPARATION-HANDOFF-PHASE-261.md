# PDF preparation review handoff after phase 261

**Review checkpoint** · 2026-12-01 · 37 commits from `5d25385` to `a0870b3` · 2026 award preview

Fix the wage-threshold check and the combined confirmation offer before expanding conditional coverage. Two further regressions affect careers with supported scenarios in different years and the local mode-comparison command. All four findings below were reproduced with independently invented histories. The fixture builders and preview helpers are in the [preparation test suite](../tests/pdf-simplified-estimate.test.mjs).

## Progress since the first handoff

The original two-day EFO example now reaches a conditional estimate through `estimatePdfComparison` in 2017, 2018, 2019 and 2021 when the required component scopes are accepted. At phase 225 the 2018 and 2019 cases were unavailable. Use this example as a regression for moving the same evidence between years. The roadmap now allows contributors to select a rule using legislation, available PDF fields and synthetic histories alone. [First handoff](PREPARATION-HANDOFF.md) · [EFO composition](../src/pdf/efo-composition.ts) · [Roadmap](ROADMAP.md)

## 1. High priority — Compare regular pay directly with the wage threshold

**Reproduce.** Use `modernAbsenceCareer` with employment from 2021-02-28 through 2021-03-01, exact unpaid leave on February 28, regular pay of 100 HUF, zero bonus, and a reported contribution of 10 HUF. One paid day remains. Preparation reports a paid-period minimum of 5,580 HUF and offers `assumed-no-monthly-uplift`. Accepting the scope produces a calculated estimate.

**Cause.** The proportional-service calculation rounds a positive fraction of a day upward. On this input, both the rounded amount-service count and the insured count equal one. The caller passes that equality to the multi-month floor check as evidence that regular pay reached the documented minimum. [Ordinary absence preparation](../src/pdf/ordinary-absence.ts) · [Service rounding](../src/pdf/proportional-service.ts) · [Documented floor policy](PARTIAL-INSURANCE.md)

**Acceptance.** Use an amount comparison for each guard that requires regular pay to reach a monetary threshold. In this fixture, 100 HUF and 5,579 HUF must fail the multi-month no-uplift check even though service rounds to one day. At 5,580 HUF, verify that the otherwise eligible case can proceed with its required confirmation. Assert both the preparation decision and the outcome through the estimate entry point. Check the historical low-pay and count-only guards for the same use of rounded days.

## 2. High priority — Bind the combined offer text to the scopes it activates

**Reproduce.** Use `concurrentMandateCareer(1998)` and move the last mandate's start to May 1, as in the legacy retirement comparison. Both mandate adapters qualify. Render the preview and inspect the combined offer before clicking it. The summary describes inclusion of the mandate, distinct payments and counting wage days once. Clicking it activates three composed assumptions covering eligibility, the historical ceiling and standard historical deductions.

**Cause.** The composed branch stores its explanation and scopes in separate maps keyed by year. The legacy branch then overwrites only the explanation. The combined button still issues the composed tokens. [Offer construction and click handler](../src/pdf/review-ui.ts) · [Confirmation contract](../src/pdf/preparation-contracts.ts)

**Acceptance.** Keep the displayed explanation and its acceptance action together for each offered alternative. Exercise the combined button in the dual-eligible 1998 fixture. Inspect its own summary, click it, and verify that the resulting preparation uses exactly the assumptions disclosed there. Also exercise the individual action and the existing rejection when a required component scope is missing.

## 3. Medium priority — Allow supported years to coexist after service reconciliation

**Reproduce.** Calculate `concurrentEfoFixture(2018).layout` and `recognisedOverlappingEkhoCareer(2021)` separately with their required scopes. Both succeed. In the 2021 career, replace the ordinary 2018 earnings with the 2018 fixture's wage and EFO rows, using unique table references. The 2018 insurance period stays the same. The statement still matches the unique insured days across the career. Yet the all-scenarios coverage audit reports one unavailable year, 2018.

**Cause.** EFO preparation rejects any review-wide service issue. The reconciled 2021 overlap leaves diagnostic flags on the review, so the EFO adapter exits before evaluating the 2018 records. [EFO preparation](../src/pdf/efo-composition.ts) · [Service reconciliation](../src/pdf/concurrent-baseline.ts) · [Final overlap check](../src/pdf/simplified-estimate.ts)

**Acceptance.** Issue fresh scopes against the combined review and compare each year's prepared row with its standalone result. Both years should calculate together with the reconciled service total. Then remove the 2021 overlap confirmation or change the statement total by one day. Each negative control must withhold the estimate. Check both the estimate and the [coverage audit](../scripts/pdf-coverage-audit.mjs).

## 4. Medium priority — Restore private mode comparison for absence years

**Reproduce.** Call `privateModeComparison(get(absenceCareer(2018, 'leave', 'count')))`. The estimate succeeds, then the comparison throws `ReferenceError: entr is not defined`. The confirmation filter evaluates `entr(y.trace...)` on a partial-insurance entry. [Mode-comparison script](../scripts/pdf-mode-comparison.mjs)

**Acceptance.** Read the trace from the current entry and distinguish automatic preparation from a conditional historical absence. Run the synthetic 2018 case without confirmation and a supported historical leave case with its matching confirmation. Assert that the comparison returns the annual reconciliation and the correct confirmed years. Retain the rejection of unmatched confirmations.

## Verification and adapter retirement

At `a0870b3`, all 3,160 tests passed and the build succeeded. Add the reproductions above to the suite and run `npm test` and `npm run build` after the fixes.

Keep the legacy mandate adapter while the payment-envelope discrepancy is open. The retirement audit records a one-day, 90,000 HUF mandate that passes the composed annual cap screen and fails the legacy per-envelope screen. Resolving that difference requires evidence about what the reporting period establishes. Record independent legal and award-amount validation separately from synthetic regression results. The synthetic-only public release gate still applies. [Retirement audit](LEGACY-RETIREMENT.md) · [Evidence register](LEGAL-EVIDENCE.md) · [Release gates](ROADMAP.md)
