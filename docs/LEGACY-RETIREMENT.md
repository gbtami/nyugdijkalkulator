# Legacy preparation retirement audit — phase 261

Scope: all ten `LegacyAssumptionRule` IDs in
[preparation-contracts.ts](../src/pdf/preparation-contracts.ts), at phase 260.
These are synthetic comparisons and a source audit, not an exhaustive proof
of equivalence, authentic-document coverage, legal validation or MÁK parity.

## Retirement criteria

Compare accepted and rejected inputs, monetary ownership, both prepared
branches, divisor and both service totals, annual netting and final pension,
assumption meaning and exact scope, cap/payment-window restrictions,
diagnostics, UI, local CLI and export restrictions. Numerical parity is not
assumption parity. Never translate a legacy year confirmation into component
tokens silently or create a missing component confirmation for the caller.
A compatibility API is a separate migration.

| Legacy rule | Candidate replacement | Observed common cases | Reason to retain |
|---|---|---|---|
| `concurrent-efo` | `composedEfoPreparation` | 2017, 2021, 2022 full-year wage and payment-only EFO; same rows and calculations | Modern ordinary-floor scope, ledger/relationship evidence, legacy acceptance API; prove full old domain or explicitly deprecate the old assumption |
| `ekho` | `composedEkhoPreparation`, mixed path | 2015–2021 standard wage plus EKHO; same rows and calculations | 2011 mixed overlapping wages, leave and `other-work`; 2012 partial recognition and unidentified absence; 2013 overlapping wage and leave; 2014 overlapping wage payments. All four existing fixtures are legacy-only |
| `concurrent-mandate` | `composedMandatePreparation`, mixed path | 1997, 1998, 2006 distinct disjoint payment envelopes and adequate ordinary wages; same calculations | Overlapping payment-only mandates in 1997/98/2006; 2004 unidentified absence; 2010 overlapping wage, leave and other-work; low ordinary wages; different cap screens |
| `historical-unpaid-leave` | `ordinaryAbsencePreparation` | 2000, 2009 exact leave: same cap, days, netting and pension | 2007 unidentified non-earning interval hypothesis; legacy acceptance API |
| `overlapping-wages` | none for additive same-relationship wage reports | none claimed | Distinct-payment versus replacement hypothesis, not distinct-category insurance overlap; existing 2002/03/2019 paths |
| `cooperative` | none | none claimed | Agricultural cooperative reported-base meaning and eligibility |
| `sequential-1996` | none | none claimed | JENYI + primary JEL, including recognised days without earnings; not a wage/mandate combination |
| `mixed-1998` | none | none claimed | Historical GYES/earnings and service with benefit exclusion |
| `jenyi-sickness` | none | none claimed | JENYI salary hypothesis and hybrid 1993 cap with sickness; ordinary employee absence does not establish JENYI classification |
| `missing-earnings` | none | none claimed | Explicit incomplete-history scenario; absence of earnings cannot become a complete zero-money ledger |

Automatic baseline paths (including clean JENYI, early/ordinary ceilings,
reported bases, concurrent and sequential recognised relationships, benefit
selection and passive/full-year sickness) are outside this ten-rule audit.
The legacy partial-insurance implementation also has an automatic 2013–19
branch; this audit compares the historical opt-in branch only.

## Numerical parity versus evidence parity

The new regressions issue exact legacy and separate component tokens against
the same review and compare prepared rows, service totals, netting and final
results. Historical mandate plans have different deduction markers and
explanations, and explicit `capDays` on the composed row. These differences
are not erased by comparing only final amounts. The new EFO and EKHO paths
account for all monetary cells. The 2021/22 EFO and 2020/21 EKHO cases require
an additional ordinary-floor confirmation. Removing any required component
scope withholds the year. No new tokens are inferred from old ones.

## Guard discrepancies

- Legacy 1997/98/2006 mandates check each base against its reporting span
  times the daily ceiling; general post-1996 payment-only mandate composition
  instead checks the aggregate shared cap. In `concurrentMandateCareer(1998)`,
  change the final 90,000 HUF mandate to May 1–May 1. The legacy adapter
  rejects it (daily reference 4,290 HUF); the current composed adapter accepts
  750,000 HUF total gross, 365 days and capDays 365. The annual ceiling is
  1,565,850 HUF. This is a reproduced guard difference, not an independently
  established legal error or endorsement of the broader path. Determine
  whether the individual screen is justified by payment-envelope semantics,
  then align the relevant standalone and mixed paths if warranted. Do not
  remove a restriction merely by deleting the legacy adapter.
- The disjoint-payment version of `concurrentMandateCareer(2006)` with its
  original 600,000 HUF ordinary annual wage is accepted by the legacy path
  but blocked by the composed minimum-wage screen (12 × 62,500 = 750,000).
  The comparable case instead uses 900,000 HUF. Do not weaken the newer
  minimum screen or assume the old path established full amount-service.
- The exact historical leave components do not classify the 2007 `other`
  absence as unpaid leave. Preserve that separate hypothesis until a scoped
  classification component can express it without modifying source records.

## Recommended migration sequence

1. EFO compatibility boundary first: prove or deliberately deprecate its old
   narrow acceptance contract, with a separate floor confirmation. Compare
   edge cases beyond the common fixtures and preserve diagnostics/exports.
   The UI already prefers general EFO when available; the legacy entry point
   still has callers.
2. Reconcile historical mandate cap/minimum screens. Investigate payment-only
   overlap identity, distinct from overlapping recognised insurance. Do not
   reclassify other-work or unidentified absences solely to obtain a result.
3. Extract a reusable scoped distinct-wage-payment component before migrating
   the 2011–14 EKHO and 2010 mandate cases that depend on it. Separately
   reconcile exact/unidentified absences and historical cap capacity.
4. Migrate the 2007 absence hypothesis, historical JENYI/JEL and cooperative
   cases and benefit/missing-earnings decisions only when their evidence is
   represented in the component contracts. Missing wages remain incomplete.
5. After behavioural and evidence parity, remove adapter dispatch, legacy
   assumptions, UI/diagnostic/CLI callers and dead trace fields in small steps;
   retain synthetic regressions and historical documentation.

Phase 261 adds comparison and gap regressions, not calculation changes.
Existing tests continue to exercise other accepted/rejected shapes. Do not
remove any adapter on the strength of the sampled parity alone. Evidence
classifications, provisional EFO/EKHO netting and public release and official
calculator export gates are unchanged.

Phase 262 implements the independent review corrections before the first
retirement. See [PREPARATION-ARCHITECTURE](PREPARATION-ARCHITECTURE.md#phase-262--independent-review-corrections).
The EFO cross-year fix does not establish legacy compatibility or justify
removing the separate modern floor confirmation. The mandate payment-window
and minimum-wage discrepancies remain open.

## Phase 263 — concurrent EFO retired

The table above describes phase 261, not the current adapter inventory.
`concurrent-efo` is now removed from `LegacyAssumptionRule`, leaving nine
legacy rule IDs. Delete `concurrent-efo-scenario.ts`, the old dispatch,
UI fallback and diagnostic fallback. The composed trace is owned by
`efo-composition.ts`; complete monetary accounting and the ordinary-floor
flag are required. The existing diagnostic/status names
`concurrentEfoScenarioAvailable`, `concurrent-efo-scenario` and
`confirmed-concurrent-efo-scenario` remain stable for downstream tools;
they no longer indicate a year-only legacy assumption. Mixed EFO continues
to use the existing mixed-regime component.

### Compatibility boundary

The old development-only acceptance contract is deliberately retired, not
translated. A number array, `legacyYears`, an exact old `concurrent-efo`
record token, or any combination of these cannot authorise EFO. A caller
must display the current `composedEfoPreparation(review, entry).scopes` and
obtain explicit acceptance before issuing each scoped confirmation. In the
modern multi-month wage case this includes `composed-efo-ordinary-floor`
separately. The existing browser offer already follows this policy. The
hypothetical local coverage audit may evaluate existing scopes, but does
not constitute applicant acceptance. The year-only private CLI is not a
scope acceptance API; EFO export to the official form remains blocked even
with valid component confirmations. Other legacy adapters are unaffected.

Before removal, a local synthetic matrix compared 384 variations: the three
old years, four bonus values (blank, zero, 1, 40,000), four ordinary paid
contribution values (1, 364,000, zero, blank), and eight source variations
(ordinary, exact annual minimum, minimum minus one, two payments, duplicate
source reference, negative workday count, missing EFO evidence flag,
one-day payment). The old path accepted 144; 96 were accepted by both with
identical prepared rows. All 48 old-only cases had duplicate source IDs
or negative ten-hour workday counts. These malformed records must remain
blocked; do not broaden monetary ownership or accept impossible workdays.
104 cases were composed-only and 136 neither. These are sampled software
observations, not a proof of legal coverage. The composed-only domain was
already present before retirement and is not expanded in this phase.

Retain the 96 valid sampled old-domain cases and malformed-source controls
as regressions; preserve previous rejection controls and test exact
sickness outside EFO dates on the already-existing composed path. Freeze
actual phase 262 synthetic calculation checkpoints before deleting the old
implementation (no self-comparison through the new engine):

| EFO year | Annual eligible gross | Annual net | Valorised net | Simplified/detailed final |
|---|---:|---:|---:|---:|
| 2017 | 3645480 | 2525406 | 6187245 | 274625 |
| 2021 | 3645480 | 2525406 | 4184598 | 274580 |
| 2022 | 3645480 | 2525406 | 3560822 | 274565 |

All use the invented full-year ordinary wage plus 5,480 EFO base, 365
annual divisor days and 7,305 entitlement and amount-service days for the
career. These are local regression checkpoints, not official observations.
No change to the EFO statutory reference, netting, divisor, cap or service
formula, evidence classification or release gates. The remaining unresolved
legal questions in CASUAL-EMPLOYMENT remain unresolved. Next: investigate
historical mandate payment-envelope ceiling discrepancies before retiring
that adapter.

## Phase 264 — historical mandate ceiling guard audit

See [CONCURRENT-CONTRIBUTIONS](CONCURRENT-CONTRIBUTIONS.md#phase-264--historical-mandate-reporting-window-ceiling-audit)
for the primary-source audit. The annual shared ceiling is established in
principle, but source dates do not settle the relationship-specific payroll
cap or subsequent refunds. The difference is now explicitly represented in
the general mandate and mixed paths: 1997–2012 above-window reported bases
require the extra `mandate-reporting-window-ceiling` scope. The old adapter
retains its more conservative screen; no new year-only acceptance is
allowed, no cap allocation is inferred and no amount/day formula changes.
This resolves the undisclosed acceptance difference, not the underlying
historical source-field uncertainty. Keep the mandate adapter until distinct
payment identity, absence and low-wage gaps have been addressed. Next:
reusable distinct overlapping wage-payment preparation.

## Phase 265 — distinct overlapping wage payments

The new shared component replaces the 2002 and 2019 wage-only calculations
and the 2014 EKHO overlapping-wage calculation on the respective synthetic
fixtures, with explicitly scoped confirmation and complete monetary accounting.
It also composes with ordinary mandates in absence-free matched cases.
The 2003 legacy fixture has two exact-window wage candidates; it is retained
rather than choosing an anchor by amount/order. No adapter is deleted.
The 2011–2013 EKHO and 2010 mandate absence/payment combinations still need
absence and payment reconciliation. EFO/mixed composition integration remains
pending. See [OVERLAPPING-EARNINGS](OVERLAPPING-EARNINGS.md#phase-265--reusable-distinct-wage-payment-component).

## Phase 266 — unidentified absence composition

The 2007 historical unpaid-leave and 2004 concurrent mandate reference
fixtures now have composed alternatives. Annual netting, divisor, service
and final simplified/detailed calculation parity is regression-tested; the
composed annual cap days and separate scoped assumptions remain explicit.
Retain both legacy adapters until a compatibility audit and acceptance
migration. The unidentified 2012 EKHO reference still has overlapping wage
reports and an EKHO envelope overlapping leave; it is not yet a common case.
New simpler EKHO cases support exact unidentified ordinary absences only
outside EKHO payment periods. No statutory reclassification, guessed residual
absence dates or weakened minimum/ceiling guard. Next: combine distinct wage
payment identity with absence reconciliation (including unresolved ownership
and special-payment overlap). See PARTIAL-INSURANCE phase 266.

## Phase 267 — combine exact absence and distinct wage components

Standalone ordinary, mandate and EKHO preparation can now use a unique
exact wage anchor with reconciled leave/sickness (including the existing
scoped unidentified absence regime) and distinct additional payments on
other dates. Scope absence evidence separately. The existing annual cap,
minimum, service and special-payment overlap guards remain; exact absence
dates cannot be inferred inside an additional payment envelope. Regression
comparisons use synthetic single-payment reference histories with identical
aggregate gross and days. The original 2010 and 2011–2013 legacy fixtures
still have independent blockers; see OVERLAPPING-EARNINGS phase 267.
No adapter removed, evidence promotion or release change. Next: EFO and
mixed-regime integration with the reusable wage-payment component, then
revisit the remaining payment ownership and absence coverage gaps.

## Phase 268 — integrate distinct wages into EFO and mixed preparation

The two remaining general callers now consume the shared distinct-wage
component with its existing acceptance scopes, including exactly reconciled
absences under the restrictions in OVERLAPPING-EARNINGS phase 268. No
legacy adapter has been removed. The original 2003 wage anchor ambiguity,
2010 mandate and 2011–2013 EKHO payment/absence conflicts remain unresolved.
Next: audit same-window wage ownership and payments spanning absence dates
before any further adapter retirement. Retain the evidence classifications
and official-export/public-release gates.

## Phase 269 — same-window wage ownership

The synthetic 2003 overlapping wage fixture now has a composed replacement
with identical prepared annual rows and simplified/detailed calculations.
Multiple exact-window wage records may jointly establish the period minimum
under their own record-scoped hypothesis, without choosing a primary amount.
All five preparation paths share the new grouped relationship result. Retain
the legacy overlapping-wage adapter until its wider acceptance-contract and
boundary audit is complete. Same-window groups with any absence in that year
remain unsupported, so the 2013 EKHO fixture is still pending. No new legal
rule or release change. Next: payment envelopes spanning absence dates.
See OVERLAPPING-EARNINGS phase 269 for scope and exclusions.

## Phase 270 — payment reporting envelopes and absences

The shared wage component can now accept distinct extra ordinary wage money
spanning exactly reconciled absences of one uniquely matched relationship,
with an additional scope, nonempty paid-window and reduced historical
window screens. Equivalent-money/day synthetic comparisons pass across all
five families. This does not resolve the original 2010 mandate or 2011–2013
EKHO legacy conflicts: bonus/special payment overlaps, nonmatching or
same-window anchors with absences and inconsistent recognition remain
independent blockers. No adapter removed; the 2002/2003/2019 overlapping
wage family is still the next retirement candidate, subject to acceptance
and broader boundary audit. See OVERLAPPING-EARNINGS phase 270.
