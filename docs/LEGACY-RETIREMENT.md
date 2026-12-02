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

## Phase 271 — legacy overlapping wages retired

The second legacy rule ID (`overlapping-wages`) and its implementation
`overlapping-wage-scenario.ts` are removed. Eight legacy rule IDs remain.
`composedOverlappingWagePreparation` is now the sole wage-only overlapping
payment path. Its trace owns mandatory monetary cells and the ordinary-floor
flag. Keep `overlapping-wage-scenario`, `confirmed-overlapping-wage-scenario`,
`overlappingWageScenarioAvailable` and `composedOverlappingWageAvailable`
as existing result/diagnostic identifiers; none authorizes a year-only
confirmation. UI and probe no longer offer the retired fallback.

### Compatibility and safety decisions

Before removal, compare both paths on the three synthetic phase 165/2019
fixtures, varying the first anchor amount (1, 100000, 500000, 900000,
1800000, 2500000), extra payment (1, 100000, 300000, 900000), and six
record variants (normal, duplicate earnings source reference, negative
insurance ten-hour workday count, duplicate dates and amount, missing paid
contribution, bonus). This gives 432 samples. Observed before removal:

| Acceptance | Cases |
|---|---:|
| Both, identical prepared annual row | 31 |
| Legacy only | 98 |
| Composed only | 0 |
| Neither | 303 |

This matrix fixes the original insurance geometry; other already-supported
composed geometries (multiple extras, spanning adjacent relationships,
partial months, same-window groups and later years) were not sampled by
this matrix. The 98 legacy-only samples split into 43 duplicate-reference,
43 negative-workday and 12 otherwise well-formed normal samples. Of the
latter, ten fail the existing monetary minimum screen (2002: eight;
2003: two), and two fail the existing combined same-window cap screen
(2003 first anchor 1800000, extra 300000 or 900000). The legacy adapter
did not establish full amount-service for the low-pay samples, and its
individual-row and annual cap checks did not establish the combined
matched-window screen. Do not retain a bypass to those guards. The 12
otherwise well-formed cases intentionally become unresolved, not zero
income, rather than automatically applying a full-service hypothesis or
loosening conservative historical cap checks. The group cap screen is a
conservative implementation restriction, not a separately verified
statutory rule. Revisit these cases if reliable proportional-service or
payer-level settlement evidence permits a more complete component.

The 432-case regression freezes the common acceptance set and annual
rows; the other 401 cases must remain rejected on the current composed
path. Preserve original invalid-record controls and test already supported
2019 geometries which were excluded by the old narrow adapter.

Actual legacy calculation checkpoints captured before deletion:

| Year | Regular | Divisor | Career entitlement/amount days | Annual net | Valorised net | Simplified/detailed final |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2002 | 2300000 | 365 | 7670 | 1487750 | 9311827 | 289615 |
| 2003 | 2300000 | 365 | 7670 | 1558266 | 8540856 | 288270 |
| 2019 | 3600000 | 365 | 7305 | 2493900 | 4927946 | 274490 |

These are synthetic local results, not independent legal validation.

The year-array API, `legacyYears` and even an exact issued old
`overlapping-wages` token cannot approve this path. Use the actual composed
scopes, including `distinct-wage-historical-ceiling`,
`distinct-wage-same-window`, `distinct-wage-ordinary-floor`, and any
absence scopes as required; never synthesize acceptance of omitted scopes.
The browser uses these scoped offers, and the coverage audit may evaluate
hypothetical scopes. The local private CLI's `--confirm-years` is not a
scope acceptance mechanism; it no longer supports wage-only overlap
comparison on these legacy years. The official MÁK export restriction
remains unchanged, including with all new scopes. Other legacy adapters
are untouched. No new legal rule, rate, evidence upgrade or release gate
change; unresolved ORD-27 evidence remains D/U.

## Phase 272 — legacy historical unpaid leave retired

Retire the `historical-unpaid-leave` assumption and its 2000/2007/2009
fallback. Historical ordinary absence calculations now exclusively use
`ordinaryAbsencePreparation` and the issued `capped-ordinary-absence` or
`unidentified-non-earning-absence` scope. Keep `partial-insurance-baseline`
and the old `historicalUnpaidLeaveScenarioAvailable` diagnostic (for the
original three years) as stable identifiers; the latter now reflects the
composed offer. The separate automatic 2013–2019 fallback is unchanged.

### Compatibility audit

Before removal, compare the direct old adapter with the scoped composed
component on `leave2000Career`, `unidentifiedAbsenceCareer` and
`historicalLeaveCareer`. For each original insurance geometry, vary regular
earnings (1, 100000, 600000, 1200000, 1900000, 3600000, 7242000), bonus
(0, 25000), and eight source variants: normal, duplicate earnings source
reference, negative insurance ten-hour workday count, missing paid
contribution, negative bonus, monetary absence, wrong count and count-only
absence envelope. Observed before removal (336 cases):

| Acceptance | Cases |
|---|---:|
| Both, identical row except explicit capDays, identical annual netting | 13 |
| Legacy only | 26 |
| Composed only | 19 |
| Neither | 278 |

All 26 legacy-only samples contain malformed evidence: 13 duplicate
source references and 13 negative ten-hour workday counts. Do not retain
those bypasses. The 19 composed-only samples consist of 13 count-only
and six normal additional-bonus cases, already covered by the existing
component under its scoped contract. No otherwise well-formed legacy-only
samples in this matrix; not a proof over all possible input shapes.

Actual legacy checkpoints captured before deletion:

| Year | Regular | Bonus | Divisor | Career entitlement/amount days | Annual net | Valorised net | Simplified/detailed final |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2000 | 600000 | 25000 | 359 | 7298 | 468413 | 4075193 | 213425 |
| 2007 | 3600000 | 0 | 345 | 7285 | 2303635 | 9776627 | 264580 |
| 2009 | 3600000 | 0 | 355 | 7295 | 2377302 | 9266723 | 264350 |

Freeze the annual outputs and career finals in both calculation branches,
including explicit cap days, full monetary accounting, source immutability,
UI and audit availability, and rejection of missing, partial, stale or
retired confirmation tokens. The matrix preserves the 32 accepted composed
cases and rejects all other samples. The unidentified 2007 interval still
requires its original unresolved-cause hypothesis, now through the scope.

Neither year-only acceptance, `legacyYears`, nor a previously issued token
with the old rule can authorize the historical absence calculation. The
private developer CLI's `--confirm-years` does not accept scoped component
confirmations and consequently no longer authorizes these historical
cases; the automatic absence comparison remains unchanged. Official MÁK
export is still blocked with the proper scopes. No new legal rules, rates,
evidence upgrade, or public gate change; existing ORD-08 and associated
absence evidence remains D/U. Seven legacy assumption families remain.

## Phase 273 — overlapping payment-only mandate migration

The original 1997 and 1998 `concurrentMandateCareer` overlapping-payment
fixtures now have numerically equivalent composed replacements; the 2006
fixture also has an equivalent composed result when ordinary earnings are
raised from HUF 600,000 to HUF 900,000 to meet the existing minimum screen.
The untouched low-pay 2006 legacy case remains unmatched. Compare annual
netting, divisor, both service totals and both final calculations, not
identical deduction markers or acceptance contracts. The new composed
alternative requires `distinct-overlapping-mandate-payments` in addition
to the existing scopes; it does not translate old year-only acceptance.
The same shared component supports mixed payment-only ordinary mandate/EKHO
and EFO combinations in their existing regimes. The original 2011 EKHO
fixture remains unmatched (other-work label, unmatched wage anchor and
absence overlaps); 2010 mandate and 2012/13 EKHO blockers remain. Keep all
seven remaining legacy adapters, including their separate acceptance
contracts, until their compatibility and evidence audits justify retirement.
The phase 264 reporting-window caveat, conservative minimum guard, and
all legal/export/release restrictions remain. Synthetic tests only.

## Phase 274 — special-income payments spanning absences

Ordinary mandate, EKHO and mixed preparation now accept money-only special
payment envelopes overlapping exact ordinary absences under a separate
record-scoped hypothesis and conservative reduced historical window screens.
Synthetic equivalent-money/day references produce identical annual rows and
both pension calculations; earlier rejection tests are narrowed to the
remaining unsupported cases or explicit missing confirmations. The original
2010 mandate and 2011–2013 EKHO fixtures still have other blockers (unmatched
wage anchors, bonus or special payment ownership, ambiguous recognition,
same-window wage groups with absences). Retain all seven legacy families.
No evidence/release promotion. Next: nonmatching wage and insurance reporting
windows, without inferring which dates actually carried earnings.

## Phase 275 — collective ordinary wage coverage

Regular wage records can jointly cover one longer, fully recognised
ordinary insurance period without an exact-window wage anchor. Require a
month-aligned disjoint partition, per-segment monetary minimum and window
cap checks, complete monetary accounting, no absences and a scoped
ownership/paid-period hypothesis. Reuse across mandate, EKHO, EFO, mixed
preparation and the ordinary overlapping-wage path (where a different owner
has overlapping wage payments). The clean split-wage baseline is unchanged.
Synthetic single-report equivalents establish identical annual rows and
both pension calculations across the tested families; the 1997 concurrent
mandate legacy reference also agrees after splitting its ordinary wages.

The original 2011 EKHO fixture is **not** migrated: its second wage report
starts April 15 but its purported insurance owner starts May 1, crossing
the preceding relationship. It also contains full recognition despite
reported unpaid leave and unresolved `other-work` classification. The
partition rule cannot establish the owner or allocate that report across
relationships. The 2010 and 2012/13 blockers from phase 274 also remain.
Keep all seven remaining legacy adapters and separate confirmation
contracts. Synthetic software validation only; D/U and release restrictions
unchanged. Next candidate: same-window wage groups with exact absences.

## Phase 276 — same-window groups and absence reconciliation

The ordinary, mandate, EKHO, EFO and mixed paths now compose an exact-window
wage group with independently reconciled exact absences. Reuse existing
scopes, include absence references in the group scope and check combined
regular pay against the reduced paid-period minimum and historical cap.
The original `ekhoLeaveCareer()` 2013 legacy fixture has eight explicitly
unpaid days but full recognised service. It remains general-path-ineligible;
a synthetic variant with eight fewer recognised days and matching career
statement now prepares 4,000,000 Ft wages, 1,200,000 Ft original EKHO and
357 divisor days. This is not numerical pension equivalence to the original
legacy career, which preserves its different authority service total. Do not
change source recognition to force migration. Retain all seven adapters,
including EKHO. No statutory rule or evidence status change. Next: audit
cross-owner wage envelopes; do not infer payment allocation from dates alone.

## Phase 277 — cross-owner wage reporting envelopes

The phase 275 gap is partially closed: one otherwise unmatched fully
recognised ordinary owner may now use a single complete wage reporting
envelope that spills into one adjacent, uniquely anchored owner. Require
explicit whole-payment ownership and distinct-payment scopes, independent
monetary minima, the actual owner-window ceiling and modern floor screen.
The original 2011 legacy EKHO fixture still includes five days of leave
without a recognition deficit, and ambiguous `other-work` records. Its
special-income reporting windows also cross owners, which the mixed path
still restricts. No numerical equivalence with that original fixture is
claimed. Synthetic two-owner histories in all five preparation families
are compared with separately supplied exact-window references. For the
ordinary exact-window reference that has no detailed refinement, compare
the composed detailed calculation against the reference baseline. Retain
all seven legacy assumption families and release restrictions.

## Phase 278 — recognition/absence discrepancy audit

The old Tbj §8 exceptions show why insurance suspension, recognition and
absence from earnings must not be conflated. They do not prove an exception
in the synthetic 2011–2013 EKHO histories. Keep the existing conditional
legacy paths and the stricter general reconciliation; do not subtract days
again from authority-recognised service or extend a ceiling from recognition
alone. The new blocked-year diagnostic distinguishes the two relationships
in the 2012 fixture and the full-recognition conflicts in 2011/2013; UI
explicitly discloses the unresolved legal ground. No preparation calculation
change, retirement or evidence promotion. See [PARTIAL-INSURANCE](PARTIAL-INSURANCE.md#phase-278--recognition-versus-absence-evidence-audit).

## Phase 279 — generic annual absence reconciliation

The clean generic wage proposal no longer bypasses the absence evidence
requirements by subtracting fully recognised leave, unclassified unpaid
records or overlapping absences. The partial generic candidate receives the
same relationship-level screen for affected wages. Dedicated legacy EKHO
and mandate hypotheses remain unchanged; the 2011–2013 recognition conflicts
are not legally resolved by this correction. The concurrent ordinary
baseline's independent divisor-draft assumptions warrant a separate audit.
All seven legacy assumption families retained.

### Phase 280 — other-work regime hypothesis

Corroborated payment-only broad work records in 2010–12 can now enter
standalone mandate and mixed composition under a separate scoped hypothesis.
No automatic relabelling or independent service. Original 2010 mandate and
2011 EKHO fixtures still require separate compatibility work; in particular,
the 2011 cross-owner special payment windows and recognition discrepancy are
not resolved. All seven legacy families retained. See CONTRACTUAL-ELIGIBILITY.

### Phase 282 — special-income envelopes spanning successive employment

The shared crossing scope now supports payment-only mandate and EKHO
records across contiguous independently prepared ordinary relationships;
corroborated other-work records (2010–12) and distinct overlapping mandate
payments may use it with their additional scopes. The original 2011 fixture
still has the full-recognition/leave conflict and cross-owner wage/absence
combination. Crossing payments intersecting absence dates are deliberately
not supported. Retain all seven legacy assumption families; equivalent
synthetic annual rows and pension calculations are software evidence only.

## Phase 283 — concurrent mandate retirement audit

**Retain the adapter.** The original 1997, 1998 and 2004 fixtures have
composed equivalents without changing source records. Their two calculation
branches agree separately (the simplified and detailed branches need not
agree with each other). The original 2006 and both 2010 fixtures remain
legacy-only. Freeze these pre-change synthetic checkpoints:

| Fixture | Regular | Bonus | Divisor | Both service totals | Simplified net / valorised / final | Detailed net / valorised / final |
|---|---:|---:|---:|---:|---|---|
| 1997 | 750000 | 0 | 365 | 7670 | 526637 / 6812050 / 285255 | 528100 / 6830974 / 285285 |
| 1998 | 750000 | 0 | 365 | 7670 | 545453 / 5959074 / 283765 | 546955 / 5975483 / 283795 |
| 2004 | 1300000 | 0 | 356 | 7661 | 999430 / 5178047 / 272405 | 1000170 / 5181881 / 272410 |
| 2006 | 750000 | 0 | 365 | 7305 | 635670 / 2780421 / 261145 | 637023 / 2786339 / 261155 |
| 2010 exact leave | 2150000 | 100000 | 355 | 7295 | 1640542 / 5984697 / 258955 | 1642894 / 5993277 / 258970 |
| 2010 additional deficit | 2150000 | 100000 | 351 | 7291 | 1638557 / 5977456 / 259060 | 1640908 / 5986032 / 259075 |

Two controlled modifications isolate the gaps: 900,000 Ft ordinary wages
instead of 600,000 in 2006, and removal of the 100,000 Ft ordinary wage
bonus in the exact-leave 2010 history. Both then compose with numerical
parity, but neither establishes coverage of its original input. The 2010
no-bonus path combines eligibility, historical cap and standard deductions,
other-work classification, special-payment absence envelope, distinct wage
payments and exact absence scopes. The overlapping-wage helper currently
requires zero/absent bonus on every wage; independently reconciled leave
alone does not remove that restriction. The additional unidentified deficit
remains blocked even without bonus: recognition is not reconciled by the
documented leave. Preserve the legacy worst-case reduced mandate-window
screen when eventually representing this hypothesis, without inventing
absence dates or reducing recognised service twice.

The 290-variation synthetic audit covers 192 full-year cases (three years,
eight wage values, eight source/payment variants), 35 cases in 2004 and
63 in 2010. Before the structural correction: 31 both, 84 legacy-only,
28 composed-only, 147 neither. Of the 84 legacy-only cases, 53 had duplicate
source references or inappropriate negative ten-hour workday counts.
After the correction:

| Year | Both | Legacy only | Composed only | Neither |
|---|---:|---:|---:|---:|
| 1997 | 10 | 4 | 9 | 41 |
| 1998 | 10 | 4 | 9 | 41 |
| 2004 | 2 | 0 | 3 | 30 |
| 2006 | 8 | 6 | 7 | 43 |
| 2010 | 1 | 17 | 0 | 45 |
| Total | 31 | 31 | 28 | 200 |

Validate the complete annual source-reference scope and require blank/zero
historical ten-hour workdays on ordinary insurance even through the legacy
year-only entry point. This closes malformed-source acceptance, not the
legacy confirmation API. No valid sampled common case is lost. Invalid
source references, including zero IDs, cannot be authorised by `legacyYears`
or the number-array API. The 2010 diagnostic uses its existing source-rows
failure (or an earlier review-issues failure). The 31 remaining legacy-only
samples comprise 14 low-wage cases, eight 2010 bonus/deficit combinations,
and nine 2010 cases with deliberately mismatched reported contribution
(positive but different from the composed other-work corroboration screen).
That last difference is a guard discrepancy, not proof of the actual legal
contribution due; do not broaden the composed classification by fitting a
positive amount. The composed-only domain already existed: scoped reporting
window excess, overlapping absence envelope and ordinary bonus cases.

Next: migrate the bonus-bearing wage group with independently established
regular-pay minimum and cap accounting; address unidentified recognition
and contribution corroboration separately. Do not remove the minimum or
other-work evidence guards to obtain compatibility. All seven legacy families
remain, with their existing confirmation contracts. No new legal rules,
evidence upgrade, public release, or official export change. Matrix parity is
software validation only, not a proof over all source shapes.

## Phase 284 — bonus-bearing overlapping wages

The Phase 283 checkpoints above remain immutable observations. The original
2010 exact-leave fixture now has a composed equivalent with its original
100,000 Ft bonus, 2,150,000 Ft regular (including mandate base), 355 divisor
and ceiling days, 7,249,100 Ft ceiling and 7,295 service days in both measures.
The complete simplified and detailed calculations agree with their respective
legacy observations (258,955 / 258,970 Ft final pensions). The explicit
composed deduction marker and cap days remain distinct from the legacy
contract. No year-only acceptance is added to the composed path.

Rerunning the same 290-case mandate matrix gives 33 both, 29 legacy-only,
28 composed-only and 200 neither. The two gained cases are 2010 exact
leave with positive bonus; no previous common case is lost. Remaining legacy
only: 14 low-wage cases, six unexplained recognition deficits with otherwise
compatible contribution evidence, nine contradictory other-work contribution
cases. Retain the adapter. The next migration target is unexplained
recognition deficits with explicit count-only evidence and the conservative
reduced mandate-window screen; do not infer missing dates or weaken other
screens. The original 2006 and 2010 additional-deficit fixtures remain blocked
in composition. All counts describe synthetic software compatibility only.

## Phase 285 — residual recognition deficit composition

The unchanged 2010 additional-deficit fixture now composes: 10 documented
leave days, four additional unexplained non-recognised days, 351 divisor and
cap days, 7,167,420 Ft ceiling and 7,291 days of both service measures. The
2,150,000 Ft regular (including 200,000 Ft mandate base), 100,000 Ft bonus
and all frozen simplified/detailed checkpoints remain unchanged (259,060 /
259,075 Ft final). The residual count requires its own scoped hypothesis;
no dates, absence categories, or extra service reductions are manufactured.
The known-leave minimum and worst-case reduced mandate-window ceiling
remain mandatory; additional wage windows also undergo that conservative
screen. The legacy compatibility API is retained, not used to authorise
this new component.

The unchanged 290-case matrix now gives 39 both, 23 legacy-only, 28
composed-only and 200 neither. Six previously legacy-only 2010 cases gain
parity, with no sampled common case lost. Five of the six original fixtures
now have composed equivalents. The original 2006 below-minimum wage case
remains blocked, as do the other low-wage cases (14 in the matrix) and
contradictory 2010 other-work contribution evidence (nine). Do not relax
these guards simply to retire the adapter. Review whether the available
historical source evidence justifies an amount-service/low-pay preparation
or an explicitly documented limitation, and independently address the
contribution discrepancy before making a retirement decision. Synthetic
software compatibility only; all legal, privacy and release gates remain.

## Phase 286 — proportional-service evidence audit

The original 2006 concurrent mandate fixture's 600,000 Ft ordinary wage
and two contained 60,000 / 90,000 Ft mandate bases total exactly the
750,000 Ft general annual minimum. The new ELTE legal textbook evidence
supports pooling eligible proportional incomes (PROPORTIONAL-SERVICE Phase
286, SRV-04), consistent with the award-date primary rules. It does not
establish that earnings-only mandate records prove insurance, or that all
reported amounts are eligible service bases. The 365-day result is
conditional on those facts. The wage-only monetary guard is a coverage
boundary, not a demonstrated prohibition on pooling. No general relaxation
of that shared guard, new automatic service reduction or adapter retirement
in this evidence-only phase. The 290-case matrix remains at 39 both, 23
legacy-only, 28 composed-only, 200 neither; original checkpoints unchanged.
Next: a narrow scoped pooled-service composition for eligible full-year
anchors reaching the minimum, then reassess below-total-minimum cases and
contradictory 2010 other-work contribution evidence separately. Retain all
seven legacy families and release/export restrictions.

## Phase 287 — full-year pooled mandate service

The unchanged 2006 original fixture now has a composed equivalent: all
six original concurrent mandate fixtures have numerical parity. The
new scoped hypothesis pools the ordinary wage and contained ordinary
mandate bases only if the combined amount actually reaches the annual
minimum; see PROPORTIONAL-SERVICE Phase 287. Do not relax the shared
ordinary wage screens. The unchanged 290-case matrix gives 47 both,
15 legacy-only, 28 composed-only and 200 neither (eight gained parity).
The remaining six below-total-minimum samples and nine contradictory
2010 other-work contribution samples are not migrated. A rounded full
service day count is not evidence that the monetary minimum is met.
Retain all seven adapters, including their separate legacy acceptance
contract, until the remaining evidence differences are resolved or
explicitly retired. No legal evidence promotion, authentic-document
validation or release approval.

## Phase 288 — below-minimum pooled mandate service

Extend the existing narrow Phase 287 pooled-service hypothesis to combined
bases below the monetary reference. Reduce amount-specific service only;
see PROPORTIONAL-SERVICE Phase 288. The unchanged 290-input matrix now
contains 47 both with amount-service parity, six both with intentionally
reduced composed amount-service days, nine legacy-only, 28 composed-only
and 200 neither. The six new common cases preserve prepared monetary rows,
divisor and cap days but must not be described as numerical pension parity.
Their extreme synthetic wage/contribution combinations test preparation
behaviour, not actual payroll plausibility or eligibility. All six original
fixtures retain their full numerical checkpoints. Test a separate 700,000
Ft combined-base 2006 career with genuine reduction crossing a completed
service-year boundary. The legacy API remains for comparative audit; do
not offer its unreduced fallback in the UI for an available reduced pooled
case. The nine 2010 other-work contribution discrepancies are next; do
not relax the corroboration screen solely to retire the adapter. All seven
legacy families remain. No release approval or evidence status promotion.

## Phase 289 — other-work contribution discrepancies

Close the nine remaining legacy-only cases by refusing unresolved
other-work contribution evidence in the legacy 2010 mandate adapter,
using the same exact rounded standard component as Phase 280 composition.
See CONTRACTUAL-ELIGIBILITY Phase 289 for private-fund, exemption,
ceiling/settlement and source-field limitations. All nine synthetic cases
report 1 HUF on a 200,000 HUF base; no alternative regime is established.
The 290-input matrix now contains 47 both with amount-service parity,
six both with intentional composed reduction, zero legacy-only, 28
composed-only and 209 neither. No previously common sampled case is lost;
all six original numerical checkpoints remain. The change deliberately
withholds uncorroborated legacy estimates, not a new coverage claim.
All seven legacy families remain. Next: reassess the full dispatch and
acceptance surfaces and additional unsampled legacy cases before retiring
the concurrent mandate adapter; do not infer exhaustive coverage from a
finite synthetic matrix. Audit the separate legacy EKHO family later.

## Phase 290 — expanded concurrent mandate retirement reassessment

Retirement deferred. The original 290-input matrix has zero legacy-only
cases but fixed the number/shape of payments and sampled residual deficits
of only 0, 1 and 4 days. Before changing the adapter, execute the expanded
756-input domain in `pdf-estimate-mandate-retirement.test.mjs`: 432 full-year
1997/1998/2006 cases (three wages, four last-mandate windows, four bases,
one/two/three payments), 108 2004 cases (three wages, four absence
intervals, three bases, one/two/three payments), and 216 2010 cases (four
deficits, two bonuses, three bases, two/three/four wages, three mandate
windows). These independently constructed shapes are synthetic controls,
not claims about genuine payroll plausibility.

| Year | Both | Legacy only | Composed only | Neither |
|---|---:|---:|---:|---:|
| 1997 | 66 | 42 | 12 | 24 |
| 1998 | 66 | 45 | 12 | 21 |
| 2004 | 27 | 49 | 0 | 32 |
| 2006 | 66 | 45 | 6 | 27 |
| 2010 | 90 | 24 | 6 | 96 |
| Total | 315 | 205 | 36 | 200 |

Common raw proposals agree on the annual row apart from explicit cap
days. Of 205 legacy-only cases, 181 have different mandate bases in
identical reporting windows. The legacy duplicate key includes the amount,
whereas `overlappingMandatePaymentScope` rejects every exact-window pair.
Do not simply remove the latter guard: corrections, replacement reports
and payer identity are unresolved. The other 24 legacy-only cases have 30
unexplained days and an extra wage reported over the 30 days of June.
The composed lower bound is zero, even when the annual and mandate caps
pass. The legacy adapter checked that extra against the known leave but
not against the residual deficit.

Reuse `conservativePaidEnvelopeDays` in the legacy 2010 guard, including
regular and bonus on each non-anchor wage, only when unexplained days are
present. Return the amount-free `additional-wage-reduced-cap` reason.
A separate safety correction for the full-year 1997/1998/2006 legacy
adapter: under the existing conditional pooled-service interpretation,
even the sum of all eligible-looking wage and mandate bases may not
support full amount service after exact upward rounding. Reject the old
unreduced alternative in this case, even if the composed path is itself
unavailable (e.g. same-window payments). This is a conservative upper
bound under the proportional hypothesis, not proof that the bases are
eligible or a new automatic proportional-service rule. Phase 288's
previous legacy results remain frozen historical software observations,
not an obtainable alternative. Only the scoped composed path calculates
a reduced service result. No assumption token overrides these guards;
UI, dispatch and probe all use the guarded legacy function. Private MÁK
export restrictions remain intact.

After the corrections:

| Year | Both | Legacy only | Composed only | Neither |
|---|---:|---:|---:|---:|
| 1997 | 46 | 34 | 32 | 32 |
| 1998 | 44 | 36 | 34 | 30 |
| 2004 | 27 | 49 | 0 | 32 |
| 2006 | 29 | 25 | 43 | 47 |
| 2010 | 90 | 0 | 6 | 120 |
| Total | 236 | 144 | 115 | 261 |

The 79 newly composed-only cases previously had an unjustified full-day
legacy result; 37 legacy-only same-window cases also fail the optimistic
pooled-service bound, and 24 legacy-only 2010 cases fail the residual wage
window guard. No change to composed eligibility or monetary rules. The
original 290-input matrix now contains 47 both, 34 composed-only (six
explicitly reduced), zero legacy-only and 209 neither. All six original
numerical checkpoints remain. Preserve the 144 remaining legacy-only
same-window samples pending review of payment identity and scope; do not
claim that distinct amounts establish independent payments. Next: audit
same-window mandate reports and their shared cap/absence/pooled-service
constraints. Seven legacy families remain. No new legal source, rate,
independent validation, evidence promotion or public release approval.

## Phase 291 — same-window mandate payment composition

Introduce `distinct-mandate-same-window` as a separate exact-source
assumption shared by the standalone mandate and mixed-regime components.
Require distinct positive bases, validated ordinary owners, no overlapping
independent mandate insurance, exact absence evidence, complete ledger and
a single conservative group-window reference in capped years. Keep the
annual cap, the residual-day check, different-window overlap and pooled
service scopes; never add days or cap capacity because there are more
reports. The legacy adapter now rejects same-window groups instead of
letting the compatibility confirmation bypass the new scope.

Direct before/after comparison of the Phase 290 756-input domain:

| Year | Both | Legacy only | Composed only | Neither |
|---|---:|---:|---:|---:|
| 1997 | 46 | 0 | 72 | 26 |
| 1998 | 44 | 0 | 79 | 21 |
| 2004 | 27 | 0 | 36 | 45 |
| 2006 | 29 | 0 | 88 | 27 |
| 2010 | 90 | 0 | 6 | 120 |
| Total | 236 | 0 | 281 | 239 |

Transition counts: 236 both remain both; 115 composed-only remain
composed-only; 129 legacy-only become composed-only; 15 legacy-only
become neither (each exceeds the shared window reference); 37 neither
become composed-only; 224 neither remain neither. All 351 previously
composed annual rows agree exactly with their prior results. The 15
intentional rejections are not silently omitted or individually clipped.
Original checkpoints and the original 290-input matrix remain regression
controls. Synthetic compatibility is not evidence that genuine reporting
corrections or payroll are resolved. Seven legacy families remain pending
the final retirement/dispatch audit. Independent authority and authentic
PDF field validation remain open; no release approval.

## Phase 292 — concurrent mandate adapter retirement

Remove the year-specific `concurrent-mandate` preparation adapter and its
legacy dispatch, assumption ID, prepared-year status, detailed-plan branch
and Hungarian year-wide action. Ordinary recognised concurrent/sequential
baseline paths, mixed-regime composition and the separate EKHO adapter
are not retired here. Retain the pure-engine historical deduction markers
and their direct arithmetic tests; they are not preparation permissions.
Six legacy assumption families remain: `ekho`, `cooperative`,
`missing-earnings`, `sequential-1996`, `mixed-1998` and `jenyi-sickness`.
No old token is translated into a component token. The generic confirmation
issuer can still create an arbitrary rule-labelled object for a valid
scope; a retired rule label has no consumer and authorises nothing.

Freeze the Phase 291 raw observations from the synthetic review/year
inputs before deleting the executable adapter. The test-only
`tests/fixtures/phase-291-mandate-observations.json` contains 1,076 distinct
review/year keys (SHA-256 of JSON.stringify([review, year])), the old raw
row/trace or null, and the SHA-256 of the entire composed proposal (row,
trace, scopes) or null. It includes both audit matrices and additional
boundary/comparison inputs. These are frozen software observations, not
new official fixtures, and contain no authentic registry data. The
fingerprint intentionally detects even scope or ledger changes on the
same synthetic inputs; if the fixture/schema or composed evidence
changes, review the affected cases and document the reason before
updating it. No legacy computation is executed by the test fixture.

| Matrix | Composed available | Composed unavailable | Former legacy-only |
|---|---:|---:|---:|
| Original 290 | 81 | 209 | 0 |
| Expanded 756 | 517 | 239 | 0 |

All original six and two additional Phase 283 numerical checkpoints now
run exclusively through scoped composition. Verify old annual/legacy
scope acceptance, partial/stale component scopes, the individual and
combined UI actions, reduced amount service and private export denial.
The 15 intentionally rejected Phase 291 same-window cases remain withheld.
The diagnostic `concurrentMandateScenarioAvailable` remains an availability
field for the composed proposal only. Replace the old first-failed-guard
`mandate2010ScenarioCheck` with `composedMandateCheck` (available,
mandate-contribution-unresolved if the standard other-work corroboration
screen fails, otherwise unresolved). This is not a full composed failure
trace and emits no amounts or dates. The source-window boolean remains.
The private year-only `--compare-modes` and `--mak-fill` interfaces cannot
select the retired scenario; scoped composed mandate MÁK export is still
explicitly forbidden. Coverage audit already uses the composed scopes.

Retirement is a software/evidence-boundary decision, not an exhaustive
proof of the old adapter's domain or approval of the conditional legal
interpretation. No changes to composed eligibility, accounting, rates,
independent authority validation, authentic-document validation or public
release restrictions. Next: reassess remaining capped/mixed EKHO cases.

## Phase 293 — remaining EKHO compatibility reassessment

Retain the EKHO adapter. Recheck the four original Phase 261 synthetic
legacy-only cases against the Phase 292 standalone and mixed components.
The 2014 case already composes with separate netting, distinct wage and
cross-relationship scopes; the other three remain legacy-only. Freeze these
observations as literal numerical checkpoints in the regression tests:

| Year | Regular gross | EKHO original base | Divisor | Ceiling | Both service totals | Simplified net / final | Detailed net / final |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2011 | 4610000 | 1000000 | 360 | 7560000 | 7305 | 3231966 / 279010 | 3236747 / 279040 |
| 2012 | 4732000 | 1200000 | 358 | 7768600 | 7300 | 3251174 / 279545 | 3251174 / 279545 |
| 2013 | 4732000 | 1200000 | 357 | — | 7305 | 3319462 / 279580 | 3319462 / 279580 |
| 2014 | 4732000 | 1200000 | 365 | — | 7305 | 3319462 / 279180 | 3319462 / 279180 |

2011 regular includes 400000 Ft of broad other-work base; its detailed
branch uses the legacy 2011–2012 concurrent-standard deduction marker.
Freeze annual valorised earnings as well. These are legacy software
observations, not official award data or a normative correctness claim.

- 2012: first owner has 182 calendar/177 recognised days and five exact
  absence days (three explicit, two unidentified); second has 184 calendar
  and recognised days but three explicit leave days. The shared ordinary
  relationship rejects the latter conflict. A separately invented
  counterfactual reducing the second recognised count to 181 and updating
  the synthetic statement composes the identical monetary row and divisor,
  but both career service totals fall to 7297. This is not a source repair.
- 2013: full recognition of 365 days conflicts with eight explicit leave
  days. A counterfactual with 357 recognised days and corresponding service
  statement composes the same monetary row and divisor, but 7297 career
  service days. Existing same-window wages and absence scopes suffice once
  recognition is consistent. No authority-recognised service may be changed
  to manufacture compatibility.
- 2011: full recognition plus five leave days, a wage envelope spilling
  into the previous insurance owner, and two cross-owner other-work
  payments intersecting leave. Removing the leave in a counterfactual
  allows mixed composition with all the original monetary records and
  365 divisor days, but does not migrate the 360-day original. Correcting
  just the wage reporting window does not resolve it. The cross-owner wage
  helper currently refuses absences; the special crossing and absence
  helpers also refuse their combination. Mixed composition assumes the
  relationship divisor equals recognition minus sickness; this would need
  separate review for a full-recognition leave hypothesis. The legacy
  other-work contribution check accepts any positive amount: a synthetic
  1 Ft report for the 240000 Ft base still passes, while the otherwise
  composable absence-free counterpart is rejected by the shared screen.

Next: revisit Phase 278 recognition/absence evidence and assess whether
full recognition with non-earning dates can be expressed safely with a
separate scoped assumption that preserves both service totals. Do not
relax generic reconciliation. Separately audit the 2011 contribution
bypass and then cross-owner wage/payment envelopes with absences, including
reduced historical cap capacity and mixed netting. If the evidence does
not support a legacy hypothesis, explicitly withhold it rather than
forcing parity. Audit a wider legacy domain before retirement. All six
remaining legacy families, official export restrictions and release gates
are unchanged; no executable preparation or legal evidence change here.

## Phase 294 — fully recognised non-earning periods evidence audit

The Phase 293 recognition conflict is not established as a statutory
exception. The ELTE textbook explains pre-1998 unpaid leave recognition;
MÁK's guides support treating formally recognised service separately from
the divisor, with positive sickness examples. Neither supports automatically
preserving ordinary unpaid-leave service after 1997. See
[PARTIAL-INSURANCE](PARTIAL-INSURANCE.md#phase-294--fully-recognised-non-earning-periods-evidence-audit).
Retain strict composed guards and all frozen numerical observations. The
existing parser does not certify finality or the specific service ground.
Do not treat matching aggregate counts as independent evidence. Do not
introduce a new generic confirmation until provenance and the source of
recognition are addressed; otherwise withhold disputed cases on retirement.
The 2011 contribution bypass can be addressed first without changing the
recognition decision. All six legacy families retained, with legacy EKHO
leave hypotheses still explicitly unresolved; no production/export changes.

## Phase 295 — mixed EKHO contribution corroboration

Close the positive-only contribution bypass identified in Phase 293 by
sharing `hasStandardOtherWorkContribution()` with the legacy 2011 mixed
adapter. The original two reported bases (240000 and 160000 Ft) and
contributions (24000 and 16000 Ft) pass unchanged; the synthetic 1 Ft
contradiction is now withheld. Preserve the four frozen numerical
checkpoints and existing structural/ceiling diagnostics. Test ten positive
mismatch variations and five exact-rounding variations, including the
otherwise composable absence-free counterpart. Neither year-only nor
source-scoped legacy acceptance, UI action, all-existing-scenarios audit
or private export bypasses the check. No new legal eligibility or
recognition-preserving assumption. All six legacy families retained.
Next: service statement provenance and decision-reliance evidence review
before attempting the disputed 2011–13 leave migration; cross-owner
absence combinations remain separate. See EKHO and CONTRACTUAL-ELIGIBILITY
Phase 295. Release restrictions unchanged.

## Phase 296 — authority statement provenance audit

Tny §67 and the Phase 91 Kúria judgment provide a legal basis for relying
on finally recognised entitlement service, but not unrestricted amount-service
preservation. The parser captures numeric entitlement only; anonymization
removes decision provenance. See PDF-IMPORT Phase 296 and PARTIAL-INSURANCE.
Eight synthetic tests characterize the boundary. All six legacy families
retained, with 2011–2013 recognition conflicts unresolved. Next: design
an explicit evidence contract for conditional reliance and separately verify
amount service and absence ownership before implementation. If unavailable,
withhold rather than invent provenance or force parity. Release restrictions
unchanged.

## Phase 297 — document-neutral estimation policy

Do not implement the Phase 296 final-decision evidence contract. Use reported
entitlement as the estimation starting point irrespective of administrative
heading; do not infer a statutory leave exception or change the independent
amount-service, divisor and cap screens. Next: narrowly scoped conditional
recognition-preserving absence composition, then cross-owner wage and special
payment envelopes and expanded EKHO retirement audit. All six legacy families
retained; no runtime or release gate change.

## Phase 298 — recognition-preserving absence composition

The unchanged 2012 and 2013 EKHO originals now compose with an additional
annual source-scoped `recognition-preserving-leave` assumption; both frozen
pension amounts, divisor and service totals match. The corrected-recognition
counterfactuals still compose without this assumption. Full-envelope regular
minimum, exact leave and independent owner reconciliation are required.
No document-type classifier. Legacy adapter and confirmation compatibility
are retained pending retirement audit (including the old UI action); new
composed paths require their own scopes. The 2011 mixed case still needs
cross-owner wage and special-payment envelopes with absences. Next: Phase
299 cross-owner wage envelopes with absences. No release gate change.

## Phase 299 — cross-owner wage envelopes with absences

The original 2011 wage group now composes with the reported recognition
preserved and all five leave days excluded from divisor and ceiling. The
full fixture still fails the separate special-payment cross-absence screen.
A counterfactual moving both mandate starts beyond the first owner gives
the frozen 2011 monetary and pension checkpoints. No original fixture was
changed; original 2012–14 composed compatibility and all six legacy
families are retained. Next: Phase 300 cross-owner special-payment envelopes
with exact absences and conservative payment-window checks. No change in
public release or private export restrictions.

## Phase 300 — cross-owner special-payment envelopes with absences

All four original outstanding EKHO fixtures (2011–2014) now compose. The
original 2011 mixed case uses the Phase 280 other-work corroboration,
Phase 298 recognition preservation, Phase 299 cross-owner wage reconciliation
and both Phase 274/282 special-payment scopes. The scoped composed result
reproduces the frozen Phase 293 annual gross/net/valorisation, cap, service
and pension checkpoints. Neither the old year-only nor old scoped EKHO
confirmation can activate it via preparation; the legacy function remains
for broader audit. The old pure-engine netting marker is still tested
separately. The private mode comparison function accepts only explicitly
issued, complete and nonduplicate mixed scopes for the new path; the
legacy year-only CLI does not mint these tokens. Official-form export
remains blocked. Exact non-overlapping mixed wage anchors with absences
are still withheld by the existing mixed preparation requirement for a
wage group. Next: broader EKHO compatibility audit before retirement,
including independent recognition, payment counts, envelope permutations,
ratio boundaries and intentional rejection of unsafe legacy behaviour.
All six legacy families and release gates remain in place.

## Phase 301 — expanded EKHO compatibility audit

Audit-only phase: retain all six legacy families. Compare the direct
`ekhoScenario` result to mixed-regime-first / standalone EKHO composition
for the legacy income-year interval 2011–21 (2026 award). Do not confuse
an available direct legacy function with dispatch: Phase 300 already
requires composed scopes when mixed preparation is available. The audit
also calls actual year-only preparation for every legacy-only observation.
The existing four original Phase 293 pension checkpoints stay frozen.

The new labelled matrix contains 1,347 variations (1,030 distinct synthetic
review/year inputs). Some ratio probes round to the same positive reported
forint amount; some interaction combinations repeat original evidence.
The counts are observations of labelled variants, not independent samples
or a prevalence estimate. Payment counts (1–3), equal/nested/disjoint/
crossing/one-day windows, contribution corroboration, regular pay and bonus,
missing/duplicated evidence, recognised days and exact absence placement,
annual and short-window cap boundaries, a selected payment/bonus/recognition
interaction grid, and later disjoint owners with and without gaps are tested.
All prepared annual rows are frozen per case; common cases also compare the
complete simplified annual netting result. Normalise only the two explicit
mixed-cap markers (`capDays`, `assumedCappedMixedRegime`) for row comparison;
netting is compared without normalisation. This is not exhaustive coverage
of all possible histories or independent legal validation.

| Income year | Both | Legacy only | Composed only | Neither |
| --- | ---: | ---: | ---: | ---: |
| 2011 | 69 | 17 | 28 | 46 |
| 2012 | 71 | 17 | 14 | 58 |
| 2013 | 93 | 2 | 15 | 41 |
| 2014 | 66 | 6 | 0 | 27 |
| 2015–21 (each year) | 72 | 9 | 0 | 30 |
| Total | 803 | 105 | 57 | 382 |

Legacy-only differences (labelled observations):

- 29 structural cases: 11 category/explicit EKHO marker inconsistencies,
  11 duplicate source references, and seven post-2014 same-window/same-base
  reports with different reported contribution amounts. The later legacy
  duplicate key includes the contribution amount; the composed key does not.
  Different contribution-field values do not prove independent payments.
  Duplicate references also invalidate scoped tokens, but the year-only API
  can still reach the legacy annual branch. Review and close these bypasses
  first; no basis to relax composed monetary/source identity evidence.
- 22 capped ratio observations (11 each in 2011/12), concentrated at invented
  bases of 5, 26 and 100 Ft. Several labels round to identical positive
  reported amounts. The capped composed component additionally rejects
  coincident rounding matches to alternative contribution regimes. Retain
  this ambiguity screen; a positive full-rate match alone is insufficient.
- 50 wage variations: 49 below the individual ordinary full-service screen,
  one 2011 anchor exceeding its own conservative ceiling. A low wage does
  not prove reduced service or establish how EKHO/mandate bases may pool.
  The legacy full-service assumption must not be used as evidence for
  migration. Investigate proportional-service and modern floor treatment
  separately, including the interaction of converted EKHO earnings and
  eligibility. Do not extrapolate Phase 287/288 mandate pooling to EKHO.
- Four annual-cap variations in 2011/12 (exact and one forint below) fail
  the ordinary owner-window ceiling, not the shared annual cap itself.
  A separate counterfactual per year preserves the exact annual cap and all
  other amounts except redistribution of invented wages between the two
  owners: 2011 first owner capped at 2,415,000 Ft (115 paid days); 2012 first
  owner capped at 3,840,900 Ft (177 paid days). Both then compose and net
  identically. This is an isolation experiment, never a repair of actual
  records. Keep conservative ownership/cap checks pending evidence review.

All 105 direct legacy-only observations reach `ekho-scenario` in year-only
annual dispatch. This does not certify the whole career or the legal
validity of the result. The 57 composed-only observations include bonus
and reconciled-recognition combinations not admitted by the original
adapter. The mixed exact nonoverlapping wage-anchor plus absence case
identified in Phase 300 remains separately unresolved; the legacy 2011
adapter itself requires overlapping earnings, so zero legacy-only cases
would not by itself establish complete composed coverage.

Next: structural and capped-ratio legacy corroboration audit/guards, then
EKHO full/partial amount-service evidence (including modern floor), owner
ceiling evidence and exact mixed-anchor absence composition. Reassess the
remaining domain, confirmations, diagnostics, private exports and retirement
only after those audits. No statutory rule, runtime, evidence status or
release gate change in Phase 301.

## Phase 302 — legacy EKHO structural and ratio safeguards

Retain the legacy adapter (2011–21 income years) but require the same
explicit EKHO marker, valid and unique table-scoped source references, and
same-window/same-original-base duplicate rejection as the composed paths.
Different reported contributions are not proof of distinct payments. The
legacy year-only API must not bypass source identity validation. Extract the
existing capped alternative-rate rounding screen into `ambiguousCappedEkhoRatio`
(2006–12, unchanged effective boundaries); both composed paths and the capped
legacy branch now use it. A match is ambiguous evidence, not a finding of
which rate actually applied. Diagnostics are amount-free; capped ambiguity
has its own `ekho-ratio-ambiguous` failure. The standard full-rate
corroboration and rounding tolerance are unchanged.

The immutable Phase 301 observations are retained, and the same 1,347
labelled variants (1,030 distinct review/year inputs) are compared per case:

| Outcome | Phase 301 | Phase 302 |
| --- | ---: | ---: |
| Both | 803 | 803 |
| Legacy only | 105 | 54 |
| Composed only | 57 | 57 |
| Neither | 382 | 433 |

Exactly 29 structural and 22 capped ratio legacy-only observations are now
withheld under both legacy confirmation mechanisms. All other annual rows
and composed observations stay unchanged. Nine focused workflow regressions
cover the direct diagnostic, scoped/year-only acceptance, UI, coverage and
private exports. The four original pension checkpoints remain frozen.
The remaining 54 legacy-only observations comprise 49 low ordinary wages,
one owner-window wage excess and four annual-cap/owner-window conflicts.
Next investigate EKHO proportional service, including the modern floor;
owner-window ceilings and exact mixed-anchor absences remain separate tasks.
No legal evidence promotion, adapter retirement or release approval.

## Phase 303 — partition the remaining EKHO low-wage cases

The Phase 302 baseline remains 803 both, 54 legacy-only, 57 composed-only,
433 neither. Of the 54, five remain owner-window ceiling issues (including
2011/wage/3600000/0). Partition the 49 low ordinary wage observations:

| Synthetic geometry | Count |
| --- | ---: |
| 2011/2012/2014 complex multi-record histories | 7 |
| 2015–2019 full-year ordinary anchor + contained EKHO | 30 |
| 2020–2021 annual histories spanning the contribution floor | 12 |

The 30 pre-floor variants change regular wages and bonus but retain the
invented 360,000 Ft ordinary paid contribution. They are coverage probes,
not corroborated payroll examples. With ordinary regular+bonus taken
hypothetically as complete qualifying bases and the 1,000,000 original /
610,000 converted EKHO, three candidate numerators yield these counts:
13 reach full rounded service under none, 6 only under original-base
pooling, 10 under both pooling alternatives, 1 under all three. In 19 of
30 all three rounded day results differ; in 10 two distinct results arise;
in one they coincide. These are arithmetic sensitivity counts only, not
new compatible inputs. The one full-service case under all three uses the
2015 1,200,000 regular + 100,000 bonus example, if the bonus qualifies.

See EKHO and PROPORTIONAL-SERVICE Phase 303 for legal uncertainty. Retain
all six legacy families and current guards. Next investigate ordinary
bonus-inclusive contribution-base evidence, then revisit the EKHO-specific
numerator with an explicit legal/authority example if available. No blanket
legacy migration, inferred insurance or full-service assumption. Modern
floor, complex multi-owner and owner-window ceiling evidence, and exact
mixed wage anchors with absences remain separate tasks. No runtime change;
immutable Phase 301 observations remain unchanged.

## Phase 304 — corroborated ordinary bonus threshold

The Phase 303 2015 sensitivity candidate is not a defensible payroll
observation as-is: its 1,200,000 regular + 100,000 bonus still carries
the invented high-wage control's 360,000 paid contribution. Preserve
that record and the immutable Phase 301 matrix. Independently invented
matching contribution examples now compose in 2013–2019 (including a
partial-year owner); require an exact scoped bonus-service hypothesis.
Where this new composed proposal is available, legacy EKHO no longer
bypasses its confirmation. No changes expected to the 1,347 labelled
matrix cases (803 both, 54 legacy-only, 57 composed-only, 433 neither).
Existing uncorroborated legacy low-wage acceptance remains a known gap,
not evidence of eligibility. Continue EKHO-specific service research,
modern floor and owner-window work before retirement. See
PROPORTIONAL-SERVICE Phase 304 for scope and exclusions.

## Phase 305 — remaining EKHO numerator evidence

No runtime change to the 1,347-case matrix. Additional authority and
historical source checks in EKHO Phase 305 do not uniquely establish the
service numerator. Independent corrected-contribution sensitivity inputs
(30 simple pre-floor cases, not changes to the immutable observations)
leave 24 legacy-only, one scoped composed-only and five rejected by both.
Sixteen hypothetical service choices cross the synthetic career's 19/20
completed-year boundary. Do not equate reported contribution corroboration
with service eligibility or preserve the legacy full-service result solely
for numerical parity. Keep six legacy families and release/export gates.
Proceed with independent exact mixed wage anchors with absences and
owner-window ceiling evidence while the EKHO service question remains
open. Review unsupported legacy low-wage dispatch before retirement; no
blanket confirmation bypass or inferred payroll allocations.

## Phase 306 — exact mixed wage anchors

The independently invented exact-anchor 2011 mixed variant (previously
withheld despite matching each ordinary owner) now composes; no new
legacy adapter or legacy confirmation path. The original four EKHO
checkpoints and all 1,347 Phase 301/302 labelled observations remain
unchanged (803 both, 54 legacy-only, 57 composed-only, 433 neither).
Retain all six legacy families. The 49 low-wage discrepancies and five
owner-window ceiling discrepancies remain unresolved; the separate modern
contribution-floor task is not addressed here. Next audit the conservative
owner-window ceiling assumption against applicable law and field evidence.

## Phase 307 — owner-window ceiling evidence

All five owner-cap legacy-only observations (three 2011 and two 2012)
exceed the first ordinary owner's unreduced calendar reference as well as
its reduced paid-day reference, despite satisfying the annual original-base
cap. Their first wage contribution is unchanged from the lower-wage control;
these are synthetic probes, not verified historical payroll data. Five
regressions preserve these exact observations and show that independently
invented 10% contribution variants do not resolve the composed cap guard.
See EKHO and CONCURRENT-CONTRIBUTIONS Phase 307. The statutory annual and
relationship-duration rules do not justify simply removing all owner screens;
the actual eligible-base mapping and successive settlement remain unverified.
No runtime change, no altered Phase 301 observations, no adapter retirement.
The matrix expectation remains 803 both, 54 legacy-only (49 low ordinary
wage, five owner cap), 57 composed-only, 433 neither. Next investigate the
modern contribution floor independently; then reassess unsupported legacy
acceptance before retirement. Preserve all six families and release gates.

## Phase 308 — modern contribution-floor evidence reassessment

Twelve remaining legacy-only low-wage observations (six 2020, six 2021) fail the ordinary full-service screen even under maximum hypothetical floor uplift. See PROPORTIONAL-SERVICE Phase 308. Employer-funded difference has primary-law benefit-payment support and separate NAV reporting fields; annual source totals do not determine actual monthly top-ups. The EKHO service numerator remains unresolved. The immutable matrix remains 803 both, 54 legacy-only, 57 composed-only, 433 neither. No change to production preparation or confirmation paths. Next investigate month-resolved ordinary floor composition; do not require preserving unsupported legacy full-service results. Retain all six families and release gates.

## Phase 309 — month-resolved ordinary floor

Reusable ordinary-only floor proposal supports contiguous month-resolved
regular wage records within one fully recognised owner. No change to the
legacy EKHO adapter or mixed-income floor guards; the Phase 301 low-wage
observations remain annual aggregates and their unresolved service
numerator is not settled by this component. Independent validation remains
outstanding; next review mixed-income integration.

## Phase 310 — modern mixed monthly floor integration

Support one fully recognised ordinary owner with a complete month-resolved
wage partition and contained special payments when the adjusted ordinary
base independently establishes full amount-service. Keep the existing
family scopes and require the monthly floor scope; the legacy EKHO
confirmation cannot bypass a newly available monthly proposal. No reduced
mixed service or special-base pooling. The remaining annual low-wage
legacy probes are not fixed by this slice. Reassess the defensibility of
remaining legacy low-wage and owner-window ceiling acceptance separately
before retirement. No adapter removal or release-gate change.

## Phase 311 — remaining EKHO legacy acceptance reassessment

The Phase 303/305 service-numerator research, Phase 307 owner-window
research and Phase 308–310 floor work do not support the remaining
legacy-only full-service/annual-cap estimates. Retain the immutable
Phase 301 observations. Restrict `ekhoScenario()` to histories having
an independently available composed mixed or EKHO proposal with the same
annual monetary row and divisor. The capped mixed cap-day marker is
allowed only for the same day union; no other monetary/day marker may
change. Preserve earlier structural and ratio diagnostic precedence.
This is a compatibility guard, not a new legal rule, and it does not
establish that a real low-wage or ceiling-discrepant record is invalid.
The old year-only and legacy scope cannot enable unsupported estimates.

| Outcome | Phase 310 | Phase 311 |
|---|---:|---:|
| Both | 803 | 803 |
| Legacy only | 54 | 0 |
| Composed only | 57 | 57 |
| Neither | 433 | 487 |
| Total labelled observations | 1,347 | 1,347 |

All 49 low-wage and five owner-window cases are withheld. The 30
independently corroborated Phase 305 probes now give one composed-only
and 29 neither (24 newly withheld). Preserve the historical observations
and arithmetic sensitivity, not the unsupported legacy conclusions.
All composed rows in this matrix remain unchanged. Eight new workflow
regressions check representative withheld histories through the old
confirmation contracts, UI, amount-free probe, coverage audit and both
private export helpers. The amount-free `ekhoLegacyCheck` reports the
legacy screen for every EKHO review year; `composed-evidence-unresolved`
is intentionally generic, not a diagnosis of a particular missing fact.

All six legacy families remain. The still-equivalent EKHO compatibility
entry points retain their historical confirmation contract in this phase;
remove that contract and the adapter in a separately audited retirement.
The matrix is not exhaustive and does not establish historical payroll
plausibility or independent legal/award validation. No release or private
MÁK export permission changes. Next inventory all remaining EKHO adapter
callers and freeze the composed proposals and numerical checkpoints before
retirement, following Phase 292.

## Phase 312 — retire the EKHO compatibility adapter

The Phase 311 compatibility restriction made the old path redundant. Before
removal, execute 373 selected synthetic regressions on the unchanged
implementation; freeze 1,077 distinct review/year observations, including
all 1,030 inputs of the 1,347-labelled Phase 301 matrix, in
`tests/fixtures/phase-311-ekho-retirement-observations.json`. Each observation
contains the old row/trace or rejection reason and a SHA-256 digest of the
complete composed proposal (row, trace, ledger and scopes), or null. These
are synthetic software observations, not authority data. Retain the original
Phase 301 observations unchanged. Verify composed proposals against the
frozen digests, and retain the original four pension checkpoints. The matrix
has 860 available composed observations and 487 withheld; former legacy-only
cases remain withheld. No legacy implementation is used by the tests.

Remove `ekho-scenario.ts`, its legacy rule/dispatch, detailed mandate branch
and UI batch action. Move the composed trace to `ekho-composition.ts`; the
monetary ledger is required. The `ekho-scenario` prepared status and pure
engine deduction markers remain for the composed calculation and independent
arithmetic fixtures. Obsolete year-only and `ekho` tokens do not authorise
preparation; all applicable issued component scopes must be supplied. The
private mode comparison accepts exact issued standalone EKHO or mixed scopes;
no year-to-token conversion. MÁK form export remains unavailable. Coverage
continues using composed scopes. `composedEkhoCheck` reports availability or
generic unresolved evidence; the older year-specific check keys are retained
as compatibility aliases, no longer legacy first-failure reasons. The
existing earnings-row ratio diagnostics remain separate. The Phase 264
above-reporting-window mandate hypothesis remains separately scoped, rather
than becoming a new rejection at retirement.

Five legacy families remain: `cooperative`, `missing-earnings`,
`sequential-1996`, `mixed-1998`, `jenyi-sickness`. The retirement is an
implementation change, not legal validation of EKHO. The unresolved EKHO
proportional-service numerator, historical settlement and authentic field
semantics remain open; no public release or private MÁK export change.
Next inventory one remaining adapter's evidence and preparation domain.

## Phase 313 — independent review integration fixes

Before the next retirement, address the Phase 312 review's cross-year
monthly-floor blocker and obsolete recognition tests. Keep the 1,077
frozen EKHO observations and earlier retirement matrices unchanged. The
monthly path may coexist with a separately reconciled overlap in another
year; it does not authorise the overlap or change an individual annual
proposal. Rejection of a stale year-only EKHO confirmation remains explicit.
The standalone EKHO monetary threshold policy remains open for Phase 314,
followed by broader whole-career composition auditing before cooperative
migration. Five legacy assumption families remain.

## Phase 316 — whole-career audit before further retirement

Postpone the cooperative migration until cross-year reconciliation gaps
are addressed. The 153-pair matrix has 18 blocked pairs despite both
annual fragments calculating separately. The cooperative, mixed 1998 and
JENYI sickness paths are among the disjoint preparers rejecting an otherwise
reconciled overlap. Non-monthly pooled mandates and overlapping wages
have the same guard issue; four other cases instead lose the global
unique-day proof due to unrelated partial recognition. Keep all five
remaining legacy families and all previous frozen retirement observations.
See PREPARATION-ARCHITECTURE Phase 316 for the two separate follow-up tasks.

## Phase 317 — disjoint recognised-day proof

The service proof now accepts disjoint positive partial recognition counts
without inferring missing dates; actual overlapping intervals must remain
fully recognised. All eight Phase 316 proof failures reconcile, two of
which calculate completely. Six join the ten guard-only pairs awaiting
Phase 318. The entire 18-fragment career remains withheld due to eight
annual guards, not the global recognised-day proof. Retain all five legacy
families and all prior frozen retirement observations; no retirement or
release gate change in this phase.

## Phase 318 — disjoint annual guard reconciliation

The 16 remaining blocked pairs now prepare with the unchanged isolated annual
rows, service traces and scope requirements. All 153 pairs and the complete
18-fragment career calculate. Cooperative, mixed 1998 and JENYI sickness
no longer reject a reconciled overlap in a different year. Keep all five
remaining legacy families and original frozen retirement observations; the
change concerns cross-year service diagnostics, not the legal scope or
retirement of those families. Reassess whole-career compatibility before
resuming the cooperative migration.

## Phase 320 — agricultural cooperative compatibility inventory

Resume migration after Phase 319's whole-career integration work. The
Phase 205 `cooperativeScenario` has a small isolated domain (1994–1996,
one exactly matched fully recognised cooperative insurance and earnings
interval, equal regular and contribution-base amounts, rounded 6%
corroboration and daily ceiling). A 235-variation synthetic audit finds
60 available legacy observations with valid scope references, 18 malformed
references accepted through year-only/legacyYears, no composed replacement,
and 157 withheld observations. These are labelled observations, not distinct
or authenticated records. The three original numerical checkpoints are
frozen, including annual net/valorisation, divisor, cap and service totals;
see AGRICULTURAL-COOPERATIVE Phase 320. The 18 invalid-reference observations
are defects to close rather than calculations to preserve. The migration
should retain the original conditional netting and source category, using
shared cell accounting, day geometry and issued source scopes. Do not infer
employment subtype, widen income years or convert workday units. No runtime
or legal changes; all five remaining legacy families retained.

## Phase 321 — retire cooperative year acceptance

The dedicated `composed-cooperative-netting` scope and seven-cell ledger
replace the legacy cooperative adapter. All 60 valid-reference cases in the
Phase 320 matrix preserve the conditional annual rows and three frozen pension
checkpoints; the 157 unsupported cases remain blocked. The 18 invalid-reference
observations now correctly fail. No automatic translation of legacy year or
rule confirmations is provided. UI, structural diagnostics, hypothetical
coverage audit and private scoped mode comparison use the new component;
private official-form export is still refused. The existing year-only CLI
cannot authorize this component. Four legacy assumption families remain:
`missing-earnings`, `sequential-1996`, `mixed-1998`, `jenyi-sickness`.
No legal evidence or release approval change. See AGRICULTURAL-COOPERATIVE.

## Phase 322 — sequential 1996 compatibility inventory

Freeze 232 labelled observations of the unchanged Phase 321 sequential
JENYI/JEL adapter: 74 supported annual proposals (one with a separately blocked
career), 24 malformed-reference acceptances, six invalid paid-contribution
values, three contrary cooperative subtype hints, and 125 without a proposal.
The 33 accepted defective inputs are proposed rejection cases, not compatibility
requirements. No audited component replaces the supported annual proposals.
Both original pension checkpoints (simplified and conditional detailed),
separate paid-period ceiling capacity, recognised service vs earning divisor,
private comparison/export and unrelated-year overlap composition are frozen.
See PRIMARY-OCCUPATION Phase 322 for the matrix, policy and remaining legal
uncertainties. The next migration should account for all 14 monetary cells
and require an issued source scope without inventing earnings or dates for
uncovered recognised days. No runtime, legal or release change; four legacy
families remain.

## Phase 323 — retire sequential 1996 year acceptance

The Phase 322 matrix is preserved as an immutable software observation. The
new `composedSequential1996Preparation` preserves all 74 valid proposals and
both frozen pension amounts; rejects all 24 malformed references, six invalid
paid-contribution values and three conflicting subtype hints; and preserves
all 125 prior non-proposals. All 14 source money cells are accounted for; two
occupation-specific ceiling checks and unknown uncovered service days remain
separate. The old year/rule acceptance is retired. Private simplified export
requires the issued scope; the year-only CLI is no longer sufficient. See
PRIMARY-OCCUPATION Phase 323. Three of the original ten legacy families remain:
`mixed-1998`, `jenyi-sickness`, `missing-earnings`. No evidence or release change.

## Phase 324 — mixed 1998 compatibility inventory

Freeze 358 labelled observations of the unchanged Phase 323 mixed 1998
wage/mandate/GYES adapter: 102 supported annual proposals (one with a
separately blocked career), 30 malformed-reference acceptances, five
contradictory cooperative subtype acceptances, and 221 without a proposal.
The 35 defective acceptances should be rejected, not preserved. See
CONCURRENT-CONTRIBUTIONS Phase 324 for frozen annual rows, both pension
modes, research GYES alternatives, cap boundary and private export behaviour.
The next component must account for all 28 monetary cells and retain the
separate aggregate cap reduction, benefit exclusion, service and divisor;
never invent an allocation of clipped money. A one-forint clip disables the
conditional detailed mandate rate and historical included GYES reference.
Preserve the favourable research unknown state and require all five source
references in an issued scope. No runtime, legal evidence or release change;
three legacy assumption families remain.

## Phase 325 — retire mixed 1998 year acceptance

The new source-scoped component preserves the 102 supported Phase 324
proposals and all frozen calculation/research observations for their 101
complete careers. All 35 defective acceptances and 221 prior non-proposals
are withheld. Account for all 28 monetary cells, separate the excluded GYES
bases from the aggregate ceiling reduction, and preserve the original service
and divisor decisions. The retired `mixed-1998` scope and year lists cannot
authorize preparation. Retain private simplified export with exact issued
consent, and preserve the one-forint cap boundary. See
CONCURRENT-CONTRIBUTIONS Phase 325. Two legacy families remain:
`jenyi-sickness` and `missing-earnings`. No legal or release gate change.

## Phase 326 — JENYI sickness compatibility inventory

Freeze 342 labelled observations of the unchanged Phase 325 sickness
adapter: 108 supported annual proposals (107 complete careers), 24
malformed-reference acceptances, four contradictory cooperative subtype
acceptances and 206 non-proposals. One non-proposal retains the ordinary
automatic JENYI route. Close the 28 defective acceptances rather than
preserve them. See PRIMARY-OCCUPATION Phase 326 for complete monetary-cell
accounting requirements, variable absence counts, service/divisor separation,
monthly/daily ceiling geometry and five frozen pension checkpoints in both
modes. Preserve the explicit detailed fallback, private comparison with
issued consent after migration and the existing private official-form
export refusal. No production calculation, legal evidence or release gate
change; two legacy families remain.

## Phase 327 — retire JENYI sickness year acceptance

The new `composed-jenyi-sickness-netting` scope covers the insurance,
salary and every sickness record. Retain all 108 supported Phase 326
proposals and frozen results for 107 complete careers. Reject all 28
malformed-reference/subtype acceptances; preserve the 206 non-proposals,
including independent automatic ordinary JENYI. Account for all seven
monetary cells per earnings record, retain recognised service and the
conditional hybrid ceiling screen, and reject excess rather than clip it.
Private mode comparison requires the issued component scope; private MÁK
form export remains refused. See PRIMARY-OCCUPATION Phase 327.
Only `missing-earnings` remains of the original ten legacy families. No
legal evidence or release gate change.

## Phase 328 — missing earnings compatibility inventory

Freeze 169 labelled observations of the final legacy adapter: 55 supported
annual proposals (51 complete careers), 15 defective acceptances (nine
malformed/duplicate source references, two contradictory cooperative
subtypes, two invalid workday values and two impossible dates), and 99
non-proposals. The latter include an independent automatic positive wage
route. See MISSING-EARNINGS Phase 328 for cross-year slices, source-scope
identity, both modes, half-coverage boundaries and the private helper
asymmetry. Missing earnings require a distinct incomplete-evidence trace,
not a completed empty monetary ledger or synthetic zero row. Next retire
the final legacy rule and year-only acceptance infrastructure, preserving
explicit per-year insurance-only consent, service and known earnings, all
blockers and private export limitations. No runtime or legal evidence change;
one legacy family remains and public release gates are unchanged.

## Phase 329 — final conditional legacy family retired

The missing-earnings adapter is now an insurance-scoped incomplete-evidence
component, not a monetary alternative. All 55 valid Phase 328 proposals
survive; all 15 defective acceptances are rejected and 99 non-proposals stay
outside this component. Retain all supported calculation fingerprints and
private-helper coverage restrictions. See MISSING-EARNINGS Phase 329.

All ten original conditional legacy assumption families are retired. Remove
`LegacyAssumptionRule`, `legacyAssumptionAccepted`, `legacyYears` and the
year-array alternative from `PreparationAcceptance`. Untyped obsolete
array callers provide no consent. UI and coverage audit select exact scopes;
private helper callers require issued confirmations, and the CLI's old
`--confirm-years` option is rejected before file lookup. This milestone does
not retire the automatic evidence-based preparation paths, resolve remaining
legal uncertainties, or authorize public release. The Phase 261–328 frozen
observations remain historical software evidence.
