# Handoff for the first PDF preparation migration

**Starting point:** `5d25385` · Phase 225 · 2026 award preview

Start with ordinary absence reconciliation. The first migration should show that a rule gives a predictable result for an independently invented employment history and explains precisely when the PDF supplies too little evidence. A contributor can do this work entirely with synthetic inputs. The four privately tested PDFs helped discover problems and can serve as private regression checks. The applicable legislation and the meaning of the reported fields determine which other histories a rule covers. [Preparation architecture](PREPARATION-ARCHITECTURE.md) · [Estimation modes](ESTIMATION-MODES.md)

## What the review established

Phase 225 extracted shared date, money and coverage checks and reused the fixed daily EFO reference. The simplified preparer still selects a single scenario per year. The detailed preparer still depends on that selection. At the reviewed commit, all 2,215 tests passed and the build succeeded. [Shared helpers](../src/pdf/preparation-evidence.ts) · [Simplified and detailed preparation](../src/pdf/simplified-estimate.ts)

An invented career illustrates the boundary. With ordinary wages and a two-day casual employment (EFO) record in March, the reference helper returned possible bases of 2,740 and 5,480 HUF in every year below. The record reported a base of 5,480 HUF and a contribution of 548 HUF. Moving it between years produced these annual preparation decisions with the scenario explicitly confirmed.

| Income year | Annual preparation decision |
|---|---|
| 2017 | Conditional EFO scenario accepted |
| 2018 | Unavailable |
| 2019 | Unavailable |
| 2021 | Conditional EFO scenario accepted |

At Phase 225 the EFO adapter checked an explicit year list. This result demonstrates why a migration needs a test through the annual preparer even when the underlying helper works across dates. Extending EFO coverage requires its own effective-date and netting audit. [Current EFO composition](../src/pdf/efo-composition.ts) · [EFO evidence](CASUAL-EMPLOYMENT.md)

## Three review findings to carry forward

1. **Give contributors a selection criterion they can use without private files.** Phase 219 still prioritises a change that improves a real history. Clarify in the roadmap that an applicant-relevant rule, supported by legal and source-field evidence and demonstrated end to end on invented histories, can justify a migration on its own. Keep private coverage counts as a separate observation. [Roadmap](ROADMAP.md)
2. **Scope a confirmation to the assumption and records it covers.** The review UI describes a particular scenario, but passes a list of years to preparation. This works while annual scenarios are mutually exclusive. Before composing two conditional components in one year, test each confirmation on its own. Accepting an EFO fallback must leave a separate assumption about overlapping wage payments unresolved. Withhold the estimate if it depends on both. These controls are for development trials. [Review UI](../src/pdf/review-ui.ts) · [Scenario dispatch](../src/pdf/simplified-estimate.ts)
3. **Account for each monetary cell within each calculation alternative.** A wage row can hold regular pay, a bonus and a paid contribution. Preserve the source reference for all three. Trace which amounts enter earnings, which fields corroborate a decision, and which are excluded or unresolved and why. The same row's dates can also support a day decision. Test that regular pay and bonus each enter once, the corroborating contribution adds no earnings, and the shared dates add no extra days. [Source records](../src/pdf/source-records.ts) · [Existing multi-field preparation tests](../tests/pdf-estimate-cooperative-and-early-composition.test.mjs)

## First implementation and acceptance cases

Choose one ordinary employment and absence regime. Establish the applicable income interval, award-date scope, absence category, and available PDF facts before writing the rule. Document which facts establish earnings divisor days, recognised service, and service used for the pension amount. These quantities can differ for the same absence. Start from the existing reconciliation and its evidence. [Partial insurance implementation](../src/pdf/partial-insurance-baseline.ts) · [Partial insurance evidence](PARTIAL-INSURANCE.md) · [Sickness absences](SICKNESS-ABSENCES.md) · [Divisor days](DIVISOR-DAYS.md)

Write expected outcomes first. Pass invented records through `reviewRegistry` and `prepareSimplifiedPdf`. Use a complete invented career for comparisons through `estimatePdfComparison`, so unrelated missing years cannot mask a failing case.

| Invented case | What to assert |
|---|---|
| One ordinary relationship, regular pay and bonus, exact leave, service statement already reduced for that leave | Retain both earnings fields. Reconcile divisor days and each service measure separately. Applying the leave a second time must fail the expected service comparison. |
| One identifiable relationship, only an absence count reported | Use the count only for decisions the evidence establishes. If a cap or service decision still needs exact dates, disclose a documented fallback or withhold the affected estimate with the specific reason. |
| Same count, two concurrent relationships, ambiguous absence ownership | Surface the unresolved owner. An invented date, an arbitrary owner, or omission of either relationship must fail the test. |
| Same supported facts in another year within the interval, plus partial and leap-year periods | Derive expected days from each case and apply its dated monetary rules. Verify the same decision wherever the required evidence is equivalent. |
| Both sides of a transition, an interval crossing it, and a missing or malformed source field | Exercise the supported and unsupported boundaries. Distinguish a structural error from an absent historical fact. Preserve aggregate money when its allocation across a transition is unknown. |

Compare the legacy and migrated paths on prepared earnings, divisor and service days, assumptions, blockers, and final amounts wherever an estimate is available. Explain intended differences against the evidence. Retain the legacy adapter until its supported and rejected cases are covered. Record independent validation separately, run `npm test` and `npm run build`, and keep the synthetic-only public release gate in force. [Evidence register](LEGAL-EVIDENCE.md) · [Independent calculation observations](ORACLE-TESTING.md) · [Privacy](PRIVACY.md) · [Release gates](ROADMAP.md)
