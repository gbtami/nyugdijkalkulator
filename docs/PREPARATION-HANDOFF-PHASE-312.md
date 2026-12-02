# PDF preparation review handoff after phase 312

**Review checkpoint** · 2026-12-02 · 52 commits from the phase 261 handoff at `a33af0b` to `6dbc316` · 2026 award preview

Before retiring a sixth adapter, make the two supported years in finding 1 calculate together. This gives contributors a whole-career regression they can reproduce using independently invented records. The same checkpoint leaves two stale test assertions and an open decision about the ordinary-wage threshold in standalone EKHO preparation.

## Progress since the phase 261 handoff

The project retired five of its ten legacy families by migrating concurrent EFO, overlapping wages, historical unpaid leave, concurrent mandates and EKHO. The monthly wage component can now calculate a contribution-floor adjustment from separately reported months and carry it into EFO, mandate and EKHO compositions. The EKHO migration also preserved the original pension checkpoints and withdrew 49 low-wage and five owner-window ceiling cases for which the retirement audit found insufficient support. All ten regressions for the four findings in the previous handoff pass. [Previous handoff](PREPARATION-HANDOFF-PHASE-261.md) · [Retirement audit](LEGACY-RETIREMENT.md) · [Monthly composition tests](../tests/pdf-mixed-monthly-floor.test.mjs)

## 1. High priority — Preserve the monthly EFO proposal when another year has a reconciled overlap

**Reproduce.** Start with `recognisedOverlappingEkhoCareer(2018)` and `fixture(2021, ['casual-employment']).l`. Each career calculates separately with its required scopes. The 2021 proposal includes an 8,300 HUF contribution-floor adjustment. In the first career, replace the 2021 insurance and earnings rows with the corresponding rows from the second. Give the imported rows distinct source references and run `resetEkhoUniqueService` so the statement counts each insured day once. In the combined review, the 2018 EKHO proposal is still available, the 2021 EFO proposal disappears, and `coverageAudit(review).allExistingScenarios.status` is `unavailable`. [EKHO fixture and service helper](../tests/pdf-estimate-fixtures.mjs) · [Monthly EFO fixture](../tests/pdf-mixed-monthly-floor.test.mjs)

**Cause.** The EFO caller allows an overlap reconciled in a different year. Its monthly-floor helper rejects any review with a service diagnostic. The reconciled 2018 overlap leaves those diagnostics on the review, so the helper exits before inspecting either 2021 wage record. [EFO caller](../src/pdf/efo-composition.ts) · [Monthly-floor helper](../src/pdf/monthly-floor.ts) · [Service reconciliation](../src/pdf/concurrent-baseline.ts)

**Acceptance.** Issue fresh scopes against the combined review. Compare both prepared annual rows with their standalone results, including the 8,300 HUF adjustment. Verify that the estimate and the all-scenarios audit calculate with the reconciled service total. Then withhold the 2018 overlap confirmation and verify that the estimate is unavailable. Independently change the statement by one day and verify that both the estimate and the audit withhold the result. [Estimate entry point](../src/pdf/simplified-estimate.ts) · [Coverage audit](../scripts/pdf-coverage-audit.mjs)

## 2. Update the two EKHO recognition tests to use scoped confirmations

**Reproduce.** Run the phase 278 test named “recognition discrepancy is descriptive, not a preparation decision” for 2012 and 2013. Both cases pass `[year]` to `prepareSimplifiedPdf` and expect `prepared`. Phase 312 retired year-only EKHO confirmation, so each assertion now receives `unavailable`. Supplying the scopes issued by `composedEkhoPreparation` reproduces the original divisor of **358 days in 2012** and **357 days in 2013**. Both preparations preserve the recognised service total. [Recognition tests](../tests/pdf-estimate-payment-envelope-composition.test.mjs) · [Phase 312 confirmation contract](PREPARATION-ARCHITECTURE.md#phase-312--ekho-compatibility-path-retired)

**Acceptance.** In those two cases, assert rejection of the year-only input, then confirm each issued scope against the same review. Keep the existing checks for the recognition diagnostic, annual divisor, original service records and total service. The 2011 case in the same table already uses its mixed-regime confirmation.

## 3. Policy decision — Define when ordinary pay supports full service in standalone EKHO

**Reproduce.** Start with `ekhoCareer(2018)`. Set the ordinary wage, its insurance record and the EKHO payment to 1 March 2018. Set recognised insurance to one day, regular pay to 10 HUF and the reported ordinary contribution to 1 HUF. Keep the fixture’s EKHO base and reported contribution, leave the ordinary bonus blank, and reconcile the service statement. The engine’s ordinary minimum for that day is 4,600 HUF. The proportional calculation rounds to one day, and accepting `composed-ekho-netting` produces an estimate. Changing only the ordinary bonus to 1 HUF makes the proposal unavailable. [EKHO fixture](../tests/pdf-estimate-fixtures.mjs) · [Ordinary service and bonus checks](../src/pdf/ordinary-absence.ts)

**Decision and acceptance.** Standalone EKHO checks whether ordinary preparation reports a reduction in service days. The month-resolved special-payment path also compares the adjusted ordinary base with the monetary minimum. Determine which evidence the standalone path requires, including what the bonus changes, and document the reason. Exercise 10, 4,599 and 4,600 HUF of ordinary pay, plus the 1 HUF bonus variant, through both preparation and the estimate entry point. The observed outputs establish current software behaviour. A change to the legal interpretation needs its own evidence. [Standalone EKHO](../src/pdf/ekho-composition.ts) · [Monthly threshold](../src/pdf/monthly-floor.ts) · [Proportional-service evidence](PROPORTIONAL-SERVICE.md)

## Verification and next checkpoint

At `6dbc316`, `npm test` reported **4,055 passed and 2 failed** out of 4,057. Finding 2 accounts for both failures. `npm run build` succeeded. After the fixes, rerun both commands and the combined-career case in finding 1.

The five remaining legacy families are `cooperative`, `missing-earnings`, `sequential-1996`, `mixed-1998` and `jenyi-sickness`. The halfway count measures adapter retirement. Coverage among new applicants and independent validation of award amounts remain open. Keep the synthetic regressions and independent observations separately identified under the existing public release gates. [Retirement inventory](LEGACY-RETIREMENT.md#phase-312--retire-the-ekho-compatibility-adapter) · [Evidence register](LEGAL-EVIDENCE.md) · [Release gates](ROADMAP.md#public-release-gates-unchanged)
